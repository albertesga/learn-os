//! IPC commands for structured transcripts. The transcript file is chosen in a native dialog
//! opened from Rust and read here (size checked before reading, UTF-8 only): the webview gets no
//! file-system or dialog permission. Nothing is downloaded.
use std::io::Read;
use std::path::Path;

use serde::Serialize;
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

use crate::db::transcripts::{self as repo, ExcerptFromSegments, Transcript, TranscriptInput};
use crate::db::DbState;
use crate::domain::knowledge_import::decode_text;
use crate::domain::transcript::MAX_TRANSCRIPT_BYTES;
use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct TranscriptFile {
    pub file_name: String,
    pub text: String,
}

/// Reads a user-chosen `.srt`, `.vtt` or `.txt` file: at most 2 MB (checked before reading),
/// UTF-8 text only.
pub fn read_transcript_file(path: &Path) -> AppResult<TranscriptFile> {
    let ext = path
        .extension()
        .map(|e| e.to_string_lossy().to_ascii_lowercase())
        .unwrap_or_default();
    if !["srt", "vtt", "txt"].contains(&ext.as_str()) {
        return Err(AppError::validation(
            "Formato no admitido; usa .srt, .vtt o .txt",
        ));
    }
    let meta = std::fs::metadata(path)
        .map_err(|e| AppError::validation(format!("No se pudo leer el archivo: {e}")))?;
    if !meta.is_file() {
        return Err(AppError::validation("Elige un archivo"));
    }
    let limit_mb = MAX_TRANSCRIPT_BYTES / (1024 * 1024);
    if meta.len() > MAX_TRANSCRIPT_BYTES {
        return Err(AppError::validation(format!(
            "El archivo pesa {:.1} MB; el máximo es {limit_mb} MB",
            meta.len() as f64 / (1024.0 * 1024.0)
        )));
    }
    let mut bytes = vec![];
    std::fs::File::open(path)
        .and_then(|f| f.take(MAX_TRANSCRIPT_BYTES + 1).read_to_end(&mut bytes))
        .map_err(|e| AppError::validation(format!("No se pudo leer el archivo: {e}")))?;
    if bytes.len() as u64 > MAX_TRANSCRIPT_BYTES {
        return Err(AppError::validation(format!(
            "El archivo supera el máximo de {limit_mb} MB"
        )));
    }
    let text = decode_text(&bytes)
        .map_err(AppError::validation)?
        .to_string();
    Ok(TranscriptFile {
        file_name: path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_default(),
        text,
    })
}

#[tauri::command]
pub async fn pick_transcript_file(app: AppHandle) -> AppResult<Option<TranscriptFile>> {
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Importar transcripción")
        .add_filter("Transcripción", &["srt", "vtt", "txt"])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = picked
        .into_path()
        .map_err(|e| AppError::validation(format!("Ruta no válida: {e}")))?;
    read_transcript_file(&path).map(Some)
}

#[tauri::command]
pub async fn add_transcript(
    db: State<'_, DbState>,
    source_id: i64,
    input: TranscriptInput,
) -> AppResult<Transcript> {
    db.with(|c| repo::add_transcript(c, source_id, &input))
}

#[tauri::command]
pub async fn get_transcripts(db: State<'_, DbState>, source_id: i64) -> AppResult<Vec<Transcript>> {
    db.with(|c| repo::get_transcripts(c, source_id))
}

#[tauri::command]
pub async fn create_excerpt_from_segments(
    db: State<'_, DbState>,
    attachment_id: i64,
    ordinals: Vec<i64>,
) -> AppResult<ExcerptFromSegments> {
    db.with(|c| repo::create_excerpt_from_segments(c, attachment_id, &ordinals))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn write(dir: &tempfile::TempDir, name: &str, bytes: &[u8]) -> std::path::PathBuf {
        let p = dir.path().join(name);
        std::fs::write(&p, bytes).unwrap();
        p
    }

    #[test]
    fn reads_a_small_utf8_srt_and_drops_the_bom() {
        let dir = tempfile::tempdir().unwrap();
        let p = write(
            &dir,
            "a.SRT",
            "\u{feff}1\n00:00:01,000 --> 00:00:02,000\nHola\n".as_bytes(),
        );
        let f = read_transcript_file(&p).unwrap();
        assert_eq!(f.file_name, "a.SRT");
        assert!(f.text.starts_with("1\n"));
    }

    #[test]
    fn rejects_a_3_mb_file_without_reading_it() {
        let dir = tempfile::tempdir().unwrap();
        let p = write(&dir, "big.txt", &vec![b'a'; 3 * 1024 * 1024]);
        let e = read_transcript_file(&p).unwrap_err();
        assert!(e.to_string().contains("máximo es 2 MB"));
    }

    #[test]
    fn rejects_other_extensions_binary_and_non_utf8() {
        let dir = tempfile::tempdir().unwrap();
        assert!(read_transcript_file(&write(&dir, "a.pdf", b"x")).is_err());
        assert!(read_transcript_file(&write(&dir, "a.txt", &[0xff, 0xfe, 0x41])).is_err());
        assert!(read_transcript_file(&write(&dir, "b.txt", b"a\0b")).is_err());
        assert!(read_transcript_file(&dir.path().join("missing.txt")).is_err());
    }
}
