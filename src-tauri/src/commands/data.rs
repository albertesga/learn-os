//! IPC commands for export, complete backup, validated restore and data deletion. Every file path
//! comes from a native dialog opened here (or from the app data folder): the webview never passes
//! a path and receives no file-system or dialog permissions. Destructive commands need a typed
//! confirmation phrase.
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use serde::Serialize;
use serde_json::json;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

use crate::commands::import::write_atomic;
use crate::db::backup::{self as repo, RestoreOutcome};
use crate::db::{export, schema_version, DbState};
use crate::domain::backup::{Manifest, AUDIO_PREFIX, EXTENSION};
use crate::error::{AppError, AppResult};

pub const CONFIRM_RESTORE: &str = "RESTAURAR";
pub const CONFIRM_RESET: &str = "BORRAR TODO";
pub const CONFIRM_AUDIO: &str = "BORRAR AUDIO";

/// The backup file the user picked (and that was fully verified), kept only in memory.
#[derive(Default)]
pub struct PickedBackup(Mutex<Option<PathBuf>>);

impl PickedBackup {
    fn set(&self, p: Option<PathBuf>) {
        *self
            .0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner) = p;
    }
    fn get(&self) -> Option<PathBuf> {
        self.0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .clone()
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedFile {
    pub file_name: String,
    pub bytes: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupSummary {
    pub file_name: String,
    pub created_at: String,
    pub app_version: String,
    pub schema_version: i64,
    pub files: usize,
    pub audio_files: usize,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DataStatus {
    pub audio_files: usize,
    pub audio_bytes: u64,
    pub schema_version: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DataEvent {
    pub id: i64,
    pub kind: String,
    pub detail: serde_json::Value,
    pub created_at: String,
}

fn app_dir(app: &AppHandle) -> AppResult<PathBuf> {
    app.path()
        .app_data_dir()
        .map_err(|e| AppError::Internal(e.to_string()))
}

fn audio_dir(app: &AppHandle) -> AppResult<PathBuf> {
    Ok(app_dir(app)?.join("audio"))
}

fn safety_path(app: &AppHandle, db: &DbState, prefix: &str) -> AppResult<PathBuf> {
    let dir = app_dir(app)?.join("backups");
    fs::create_dir_all(&dir).map_err(|e| AppError::Internal(e.to_string()))?;
    let stamp = db.with(|c| repo::default_backup_name(c))?;
    Ok(dir.join(format!("{prefix}-{stamp}")))
}

fn picked_path(p: tauri_plugin_dialog::FilePath) -> AppResult<PathBuf> {
    p.into_path()
        .map_err(|e| AppError::validation(format!("Ruta no válida: {e}")))
}

fn require(phrase: &str, given: &str) -> AppResult<()> {
    if given.trim() == phrase {
        Ok(())
    } else {
        Err(AppError::validation(format!(
            "Escribe «{phrase}» para confirmar."
        )))
    }
}

fn file_name(p: &Path) -> String {
    p.file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default()
}

fn summary(path: &Path, m: &Manifest) -> BackupSummary {
    BackupSummary {
        file_name: file_name(path),
        created_at: m.created_at.clone(),
        app_version: m.app_version.clone(),
        schema_version: m.schema_version,
        files: m.files.len(),
        audio_files: m
            .files
            .iter()
            .filter(|f| f.path.starts_with(AUDIO_PREFIX))
            .count(),
    }
}

#[tauri::command]
pub async fn data_status(app: AppHandle, db: State<'_, DbState>) -> AppResult<DataStatus> {
    let dir = audio_dir(&app)?;
    let (mut files, mut bytes) = (0usize, 0u64);
    let mut stack = vec![dir];
    while let Some(d) = stack.pop() {
        let Ok(rd) = fs::read_dir(&d) else { continue };
        for e in rd.flatten() {
            let Ok(t) = e.file_type() else { continue };
            if t.is_dir() {
                stack.push(e.path());
            } else if t.is_file() {
                files += 1;
                bytes += e.metadata().map(|m| m.len()).unwrap_or(0);
            }
        }
    }
    Ok(DataStatus {
        audio_files: files,
        audio_bytes: bytes,
        schema_version: db.with(|c| schema_version(c))?,
    })
}

#[tauri::command]
pub async fn list_data_events(db: State<'_, DbState>) -> AppResult<Vec<DataEvent>> {
    db.with(|c| {
        let mut st = c.prepare(
            "SELECT id, kind, detail_json, created_at FROM data_event ORDER BY id DESC LIMIT 100",
        )?;
        let rows = st
            .query_map([], |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, String>(2)?,
                    r.get::<_, String>(3)?,
                ))
            })?
            .collect::<Result<Vec<_>, _>>()?;
        rows.into_iter()
            .map(|(id, kind, detail, created_at)| {
                Ok(DataEvent {
                    id,
                    kind,
                    detail: serde_json::from_str(&detail)?,
                    created_at,
                })
            })
            .collect()
    })
}

/// Exports everything as `json`, `csv` (ZIP of CSV files) or `markdown` (readable cards).
#[tauri::command]
pub async fn data_export(
    app: AppHandle,
    db: State<'_, DbState>,
    format: String,
) -> AppResult<Option<SavedFile>> {
    let (title, label, exts, ext): (&str, &str, &[&str], &str) = match format.as_str() {
        "json" => ("Exportar todos los datos (JSON)", "JSON", &["json"], "json"),
        "csv" => (
            "Exportar todos los datos (CSV en ZIP)",
            "ZIP de CSV",
            &["zip"],
            "zip",
        ),
        "markdown" => ("Exportar tarjetas (Markdown)", "Markdown", &["md"], "md"),
        _ => return Err(AppError::validation("Formato de exportación desconocido")),
    };
    let stamp = db
        .with(|c| repo::default_backup_name(c))?
        .replace(&format!(".{EXTENSION}"), "");
    let Some(picked) = app
        .dialog()
        .file()
        .set_title(title)
        .add_filter(label, exts)
        .set_file_name(format!("{stamp}.{ext}"))
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = picked_path(picked)?;
    let bytes = match format.as_str() {
        "json" => db.with(|c| export::export_json(c))?.into_bytes(),
        "markdown" => db.with(|c| export::export_markdown(c))?.into_bytes(),
        _ => {
            let mut buf = std::io::Cursor::new(Vec::new());
            db.with(|c| export::export_csv_zip(c, &mut buf))?;
            buf.into_inner()
        }
    };
    write_atomic(&path, &bytes)?;
    db.with(|c| {
        repo::log_event(
            c,
            "export",
            json!({ "format": format, "bytes": bytes.len() }),
        )
    })?;
    Ok(Some(SavedFile {
        file_name: file_name(&path),
        bytes: bytes.len() as u64,
    }))
}

#[tauri::command]
pub async fn backup_create(
    app: AppHandle,
    db: State<'_, DbState>,
) -> AppResult<Option<BackupSummary>> {
    let name = db.with(|c| repo::default_backup_name(c))?;
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Crear copia de seguridad")
        .add_filter("Copia de LEARN OS", &[EXTENSION])
        .set_file_name(name)
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = picked_path(picked)?;
    let audio = audio_dir(&app)?;
    let manifest = db.with(|c| {
        let m = repo::create_backup(c, Some(&audio), &path)?;
        repo::log_event(
            c,
            "backup",
            json!({ "files": m.files.len(), "schemaVersion": m.schema_version }),
        )?;
        Ok(m)
    })?;
    Ok(Some(summary(&path, &manifest)))
}

/// Lets the user pick a backup and verifies it completely; nothing is changed yet.
#[tauri::command]
pub async fn backup_pick(
    app: AppHandle,
    db: State<'_, DbState>,
    picked: State<'_, PickedBackup>,
) -> AppResult<Option<BackupSummary>> {
    picked.set(None);
    let Some(file) = app
        .dialog()
        .file()
        .set_title("Elegir copia de seguridad")
        .add_filter("Copia de LEARN OS", &[EXTENSION])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = picked_path(file)?;
    let app_schema = db.with(|c| schema_version(c))?;
    let manifest = repo::inspect_backup(&path, app_schema)?;
    let s = summary(&path, &manifest);
    picked.set(Some(path));
    Ok(Some(s))
}

#[tauri::command]
pub async fn backup_restore(
    app: AppHandle,
    db: State<'_, DbState>,
    picked: State<'_, PickedBackup>,
    confirmation: String,
) -> AppResult<RestoreOutcome> {
    require(CONFIRM_RESTORE, &confirmation)?;
    let path = picked
        .get()
        .ok_or_else(|| AppError::validation("Primero elige una copia de seguridad."))?;
    let pre = safety_path(&app, &db, "before-restore")?;
    let audio = audio_dir(&app)?;
    let outcome = db.with(|c| repo::restore_backup(c, &path, Some(&audio), &pre))?;
    picked.set(None);
    Ok(outcome)
}

/// Deletes all learning data (and audio). `keep_safety_copy` writes a backup to the app folder first.
#[tauri::command]
pub async fn data_reset(
    app: AppHandle,
    db: State<'_, DbState>,
    confirmation: String,
    keep_safety_copy: bool,
) -> AppResult<Option<String>> {
    require(CONFIRM_RESET, &confirmation)?;
    let audio = audio_dir(&app)?;
    let safety = if keep_safety_copy {
        Some(safety_path(&app, &db, "before-delete")?)
    } else {
        None
    };
    db.with(|c| repo::reset_all(c, Some(&audio), safety.as_deref()))?;
    Ok(safety.map(|p| file_name(&p)))
}

#[tauri::command]
pub async fn audio_delete_all(
    app: AppHandle,
    db: State<'_, DbState>,
    confirmation: String,
) -> AppResult<usize> {
    require(CONFIRM_AUDIO, &confirmation)?;
    let audio = audio_dir(&app)?;
    db.with(|c| repo::delete_audio(c, &audio))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn destructive_commands_need_the_exact_phrase() {
        assert!(require(CONFIRM_RESET, "borrar todo").is_err());
        assert!(require(CONFIRM_RESET, "").is_err());
        assert!(require(CONFIRM_RESET, " BORRAR TODO ").is_ok());
        assert!(require(CONFIRM_RESTORE, CONFIRM_RESET).is_err());
    }

    #[test]
    fn picked_backup_is_in_memory_and_clearable() {
        let p = PickedBackup::default();
        assert!(p.get().is_none());
        p.set(Some(PathBuf::from("/tmp/x.learnosbackup")));
        assert!(p.get().is_some());
        p.set(None);
        assert!(p.get().is_none());
    }
}
