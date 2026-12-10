//! IPC commands to import and export knowledge cards. File paths never come from the webview:
//! they are chosen in native dialogs opened from Rust, so the webview gets no file-system or
//! dialog permissions (the `main` capability is unchanged).
use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::Serialize;
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

use crate::db::knowledge_import::{
    self as imp, CardDecision, DuplicateMatch, ImportMeta, ImportPreview, ImportRecord,
    ImportSummary, PendingImport,
};
use crate::db::knowledge_search::SearchQuery;
use crate::db::DbState;
use crate::domain::knowledge_import::{decode_text, ImportFormat, MAX_IMPORT_BYTES};
use crate::error::{AppError, AppResult};

/// Previews waiting for confirmation, in memory only.
#[derive(Default)]
pub struct ImportPreviews {
    pending: Mutex<HashMap<String, PendingImport>>,
    counter: AtomicU64,
}

impl ImportPreviews {
    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashMap<String, PendingImport>>> {
        self.pending
            .lock()
            .map_err(|_| AppError::Internal("import state poisoned".into()))
    }

    pub fn insert(&self, pending: PendingImport) -> AppResult<ImportPreview> {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or_default();
        let id = format!("{nanos:x}-{}", self.counter.fetch_add(1, Ordering::Relaxed));
        let preview = pending.preview(&id);
        let mut map = self.lock()?;
        map.retain(|_, p| !p.expired());
        map.insert(id, pending);
        Ok(preview)
    }

    /// Takes a preview out (a preview can be confirmed or cancelled only once).
    pub fn take(&self, id: &str) -> AppResult<PendingImport> {
        let mut map = self.lock()?;
        match map.remove(id) {
            Some(p) if !p.expired() => Ok(p),
            _ => Err(AppError::NotFound(
                "La vista previa ha caducado. Vuelve a elegir el archivo.".into(),
            )),
        }
    }
}

/// Reads a user-chosen file: at most `MAX_IMPORT_BYTES`, checked before reading it, UTF-8 text only.
pub fn read_import_file(path: &Path) -> AppResult<(String, String)> {
    let meta = std::fs::metadata(path)
        .map_err(|e| AppError::validation(format!("No se pudo leer el archivo: {e}")))?;
    let limit_mb = MAX_IMPORT_BYTES / (1024 * 1024);
    if !meta.is_file() {
        return Err(AppError::validation("Elige un archivo"));
    }
    if meta.len() > MAX_IMPORT_BYTES {
        return Err(AppError::validation(format!(
            "El archivo pesa {:.1} MB; el máximo es {limit_mb} MB",
            meta.len() as f64 / (1024.0 * 1024.0)
        )));
    }
    let mut bytes = vec![];
    std::fs::File::open(path)
        .and_then(|f| f.take(MAX_IMPORT_BYTES + 1).read_to_end(&mut bytes))
        .map_err(|e| AppError::validation(format!("No se pudo leer el archivo: {e}")))?;
    if bytes.len() as u64 > MAX_IMPORT_BYTES {
        return Err(AppError::validation(format!(
            "El archivo supera el máximo de {limit_mb} MB"
        )));
    }
    let text = decode_text(&bytes)
        .map_err(AppError::validation)?
        .to_string();
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    Ok((name, text))
}

pub fn preview_file(
    db: &DbState,
    previews: &ImportPreviews,
    path: &Path,
    format: ImportFormat,
) -> AppResult<ImportPreview> {
    let (name, text) = read_import_file(path)?;
    let pending = db.with(|c| imp::prepare(c, format, &name, text))?;
    previews.insert(pending)
}

/// Writes a fresh temporary file (random name, created exclusively) next to the target and renames
/// it, so a failed write never leaves a half-written file.
pub fn write_atomic(path: &Path, bytes: &[u8]) -> AppResult<()> {
    let io = |e: std::io::Error| AppError::Internal(format!("No se pudo guardar el archivo: {e}"));
    let dir = path
        .parent()
        .filter(|d| !d.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    let mut tmp = tempfile::Builder::new()
        .prefix(".learn-os-export")
        .tempfile_in(dir)
        .map_err(io)?;
    tmp.write_all(bytes).map_err(io)?;
    tmp.as_file().sync_all().map_err(io)?;
    tmp.persist(path).map_err(|e| io(e.error))?;
    Ok(())
}

#[tauri::command]
pub async fn pick_import_file(
    app: AppHandle,
    db: State<'_, DbState>,
    previews: State<'_, ImportPreviews>,
    format: ImportFormat,
) -> AppResult<Option<ImportPreview>> {
    let (name, exts): (&str, &[&str]) = match format {
        ImportFormat::Markdown => ("Markdown", &["md", "markdown", "txt"]),
        ImportFormat::Csv => ("CSV", &["csv", "txt"]),
        ImportFormat::Json => ("JSON", &["json"]),
    };
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Importar tarjetas")
        .add_filter(name, exts)
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = picked
        .into_path()
        .map_err(|e| AppError::validation(format!("Ruta no válida: {e}")))?;
    preview_file(&db, &previews, &path, format).map(Some)
}

#[tauri::command]
pub async fn commit_import(
    db: State<'_, DbState>,
    previews: State<'_, ImportPreviews>,
    preview_id: String,
    decisions: Vec<CardDecision>,
) -> AppResult<ImportSummary> {
    if decisions.len() > crate::domain::knowledge_import::MAX_CARDS {
        return Err(AppError::validation("Demasiadas decisiones"));
    }
    let pending = previews.take(&preview_id)?;
    db.with(|c| imp::commit(c, &pending, &decisions))
}

#[tauri::command]
pub async fn cancel_import(
    previews: State<'_, ImportPreviews>,
    preview_id: String,
) -> AppResult<()> {
    let _ = previews.take(&preview_id);
    Ok(())
}

#[tauri::command]
pub async fn list_imports(db: State<'_, DbState>) -> AppResult<Vec<ImportMeta>> {
    db.with(|c| imp::list_imports(c))
}

#[tauri::command]
pub async fn get_import_record(db: State<'_, DbState>, id: i64) -> AppResult<ImportRecord> {
    db.with(|c| imp::get_import_record(c, id))
}

#[tauri::command]
pub async fn check_duplicates(
    db: State<'_, DbState>,
    title: String,
    domain_id: String,
    card_type_id: i64,
    exclude_id: Option<i64>,
) -> AppResult<Vec<DuplicateMatch>> {
    db.with(|c| imp::check_duplicates(c, &title, &domain_id, card_type_id, exclude_id))
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    pub path: String,
    pub item_count: usize,
}

pub fn export_to(
    db: &DbState,
    path: &Path,
    filters: Option<&SearchQuery>,
) -> AppResult<ExportResult> {
    let file = db.with(|c| imp::export_file(c, filters))?;
    write_atomic(path, serde_json::to_string_pretty(&file)?.as_bytes())?;
    Ok(ExportResult {
        path: path.display().to_string(),
        item_count: file.items.len(),
    })
}

#[tauri::command]
pub async fn export_knowledge(
    app: AppHandle,
    db: State<'_, DbState>,
    filters: Option<SearchQuery>,
) -> AppResult<Option<ExportResult>> {
    let today = db.with(|c| {
        Ok(c.query_row("SELECT date('now', 'localtime')", [], |r| {
            r.get::<_, String>(0)
        })?)
    })?;
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Exportar biblioteca")
        .add_filter("JSON", &["json"])
        .set_file_name(format!("learn-os-{today}.json"))
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = picked
        .into_path()
        .map_err(|e| AppError::validation(format!("Ruta no válida: {e}")))?;
    export_to(&db, &path, filters.as_ref()).map(Some)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;

    fn state() -> DbState {
        DbState::ready(db::open_in_memory().unwrap())
    }

    #[test]
    fn rejects_oversized_files_without_reading_them() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("big.csv");
        let f = std::fs::File::create(&path).unwrap();
        f.set_len(MAX_IMPORT_BYTES + 1).unwrap();
        let e = read_import_file(&path).unwrap_err();
        assert!(e.to_string().contains("máximo"), "{e}");
    }

    #[test]
    fn rejects_binary_and_non_utf8() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("x.csv");
        std::fs::write(&path, [0xff, 0xfe, 0x00]).unwrap();
        assert!(read_import_file(&path).is_err());
    }

    #[test]
    fn preview_commit_once_and_cancel() {
        let db = state();
        let previews = ImportPreviews::default();
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("cards.csv");
        std::fs::write(&path, "title,domain,type\nbreak the ice,english,idiom\n").unwrap();
        let p = preview_file(&db, &previews, &path, ImportFormat::Csv).unwrap();
        assert_eq!((p.file_name.as_str(), p.cards.len()), ("cards.csv", 1));
        let pending = previews.take(&p.preview_id).unwrap();
        let s = db.with(|c| imp::commit(c, &pending, &[])).unwrap();
        assert_eq!(s.created, 1);
        assert!(previews.take(&p.preview_id).is_err());

        // Cancelling leaves no trace.
        let p2 = preview_file(&db, &previews, &path, ImportFormat::Csv).unwrap();
        previews.take(&p2.preview_id).unwrap();
        let imports = db.with(|c| imp::list_imports(c)).unwrap();
        assert_eq!(imports.len(), 1);
    }

    #[test]
    fn export_writes_atomically_and_reimports() {
        let db = state();
        let dir = tempfile::tempdir().unwrap();
        let src = dir.path().join("cards.md");
        std::fs::write(
            &src,
            "# Ethos\ndominio: rhetoric\n\n## Definición\nCredibilidad.\n",
        )
        .unwrap();
        let previews = ImportPreviews::default();
        let p = preview_file(&db, &previews, &src, ImportFormat::Markdown).unwrap();
        let pending = previews.take(&p.preview_id).unwrap();
        db.with(|c| imp::commit(c, &pending, &[])).unwrap();

        let out = dir.path().join("export.json");
        std::fs::write(&out, "old").unwrap();
        let r = export_to(&db, &out, None).unwrap();
        assert_eq!(r.item_count, 1);
        assert!(std::fs::read_to_string(&out)
            .unwrap()
            .contains("\"learn-os.knowledge\""));
        assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 2);

        let other = state();
        let p = preview_file(&other, &previews, &out, ImportFormat::Json).unwrap();
        assert_eq!(p.cards[0].title, "Ethos");
    }
}
