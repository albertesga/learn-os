//! IPC commands for the video player: thin wrappers over `db::video`. The webview gets no file,
//! dialog or opener permission: the file dialog, the asset-scope grant and the opening of URLs and
//! files all happen here, in Rust, after revalidating what the database holds.
use serde::Serialize;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

use crate::db::video::{self as repo, VideoPlayer};
use crate::db::DbState;
use crate::domain::source::{
    format_timestamp, validate_web_url, video_url_at, LearningSourceInput,
};
use crate::domain::video::{
    validate_local_video_path, MarkerKind, VideoLocation, VideoSourceInput,
};
use crate::error::{AppError, AppResult};

/// Paths the user chose in the native dialog during this run. A local video can only be saved with
/// one of these (or with the path it already has), so the webview cannot name arbitrary files.
#[derive(Default)]
pub struct PickedVideos(std::sync::Mutex<std::collections::HashSet<String>>);

/// Canonical path with a re-validated extension (resolves `..` and symlinks).
fn canonical_video(path: &str) -> AppResult<String> {
    let real = std::fs::canonicalize(path)
        .map_err(|_| AppError::validation("No se encuentra el archivo"))?
        .to_string_lossy()
        .to_string();
    validate_local_video_path(&real).map_err(AppError::validation)?;
    Ok(real)
}

fn check_local(
    picked: &PickedVideos,
    db: &DbState,
    video: &VideoSourceInput,
    id: Option<i64>,
) -> AppResult<()> {
    if video.location != VideoLocation::Local {
        return Ok(());
    }
    let known = picked
        .0
        .lock()
        .map_err(|_| AppError::Internal("estado no disponible".into()))?
        .contains(&video.local_path);
    let unchanged = match id {
        Some(id) => db
            .with(|c| repo::local_video_path(c, id))
            .is_ok_and(|p| p == video.local_path),
        None => false,
    };
    if known || unchanged {
        Ok(())
    } else {
        Err(AppError::validation(
            "Elige el archivo con el botón «Elegir archivo»",
        ))
    }
}

#[tauri::command]
pub async fn get_video_player(db: State<'_, DbState>, source_id: i64) -> AppResult<VideoPlayer> {
    db.with(|c| repo::get_player(c, source_id))
}

#[tauri::command]
pub async fn create_video_source(
    db: State<'_, DbState>,
    picked: State<'_, PickedVideos>,
    input: LearningSourceInput,
    video: VideoSourceInput,
) -> AppResult<VideoPlayer> {
    check_local(&picked, &db, &video, None)?;
    db.with(|c| repo::create_video_source(c, &input, &video))
}

#[tauri::command]
pub async fn update_video_source(
    db: State<'_, DbState>,
    picked: State<'_, PickedVideos>,
    id: i64,
    input: LearningSourceInput,
    video: VideoSourceInput,
) -> AppResult<VideoPlayer> {
    check_local(&picked, &db, &video, Some(id))?;
    db.with(|c| repo::update_video_source(c, id, &input, &video))
}

#[tauri::command]
pub async fn add_video_marker(
    db: State<'_, DbState>,
    source_id: i64,
    kind: MarkerKind,
    at: String,
    label: Option<String>,
    notes: Option<String>,
) -> AppResult<VideoPlayer> {
    db.with(|c| {
        repo::add_marker(
            c,
            source_id,
            kind,
            &at,
            label.as_deref().unwrap_or(""),
            notes.as_deref().unwrap_or(""),
        )
    })
}

/// Official embed URL (youtube-nocookie) starting at `start_seconds`.
#[tauri::command]
pub async fn get_youtube_embed(
    db: State<'_, DbState>,
    source_id: i64,
    start_seconds: u32,
) -> AppResult<String> {
    db.with(|c| repo::youtube_embed(c, source_id, start_seconds))
}

/// Native file dialog for a local video. Returns the chosen path (or `None` if cancelled); the
/// file is only referenced, never read or copied.
#[tauri::command]
pub async fn pick_local_video(
    app: AppHandle,
    allowed: State<'_, PickedVideos>,
) -> AppResult<Option<String>> {
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Elegir un vídeo")
        .add_filter("Vídeo", &crate::domain::video::LOCAL_VIDEO_EXTENSIONS)
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = picked
        .into_path()
        .map_err(|e| AppError::validation(format!("Ruta no válida: {e}")))?;
    let path = canonical_video(&path.to_string_lossy())?;
    allowed
        .0
        .lock()
        .map_err(|_| AppError::Internal("estado no disponible".into()))?
        .insert(path.clone());
    Ok(Some(path))
}

/// Allows the `asset:` protocol to serve exactly the saved file of this local video (the scope is
/// empty at startup and only ever grows with files the user chose) and returns its path.
#[tauri::command]
pub async fn prepare_local_video(
    app: AppHandle,
    db: State<'_, DbState>,
    source_id: i64,
) -> AppResult<String> {
    let path = canonical_video(&db.with(|c| repo::local_video_path(c, source_id))?)?;
    app.asset_protocol_scope()
        .allow_file(&path)
        .map_err(|e| AppError::Internal(format!("No se pudo autorizar el vídeo: {e}")))?;
    Ok(path)
}

/// Opens a local video with the system's default app.
#[tauri::command]
pub async fn open_local_video(
    app: AppHandle,
    db: State<'_, DbState>,
    source_id: i64,
) -> AppResult<()> {
    let path = canonical_video(&db.with(|c| repo::local_video_path(c, source_id))?)?;
    app.opener()
        .open_path(path, None::<&str>)
        .map_err(|e| AppError::Internal(format!("No se pudo abrir el vídeo: {e}")))
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OpenedAt {
    pub seek_hint: Option<String>,
}

/// Opens a web video in the system browser at `seconds` (YouTube only supports the deep link;
/// other platforms open the base URL and the UI shows the minute to look for).
#[tauri::command]
pub async fn open_video_at(
    app: AppHandle,
    db: State<'_, DbState>,
    source_id: i64,
    seconds: u32,
) -> AppResult<OpenedAt> {
    let player = db.with(|c| repo::get_player(c, source_id))?;
    if player.video.location != VideoLocation::Web {
        return Err(AppError::validation("Este vídeo es un archivo local"));
    }
    let base = player.source.input.base.url.trim().to_string();
    if !validate_web_url(&base) {
        return Err(AppError::validation("Solo se pueden abrir enlaces web"));
    }
    let (url, seek_hint) = match video_url_at(&base, seconds) {
        Some(u) => (u, None),
        None => (
            base,
            Some(format!("Ve al minuto {}", format_timestamp(seconds))),
        ),
    };
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| AppError::Internal(format!("No se pudo abrir el navegador: {e}")))?;
    Ok(OpenedAt { seek_hint })
}
