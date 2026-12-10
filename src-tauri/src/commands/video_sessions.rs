//! IPC commands for active video sessions: thin wrappers over `db::video_sessions`. The clock is
//! read here and passed in, so the repository stays deterministic.
use serde::Deserialize;
use tauri::State;

use crate::db::video_sessions::{
    self as repo, Activity, ActivityInput, ActivityResult, NoteInput, Prompt, PromptAction,
    Session, Setup, StartInput,
};
use crate::db::DbState;
use crate::domain::focus::EventKind;
use crate::domain::video_session::{Outcome, SelfCheck};
use crate::error::AppResult;

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PlayEvent {
    Pause,
    Resume,
}

#[tauri::command]
pub async fn get_video_setup(db: State<'_, DbState>, domain_id: String) -> AppResult<Setup> {
    db.with(|c| repo::get_setup(c, &domain_id))
}

#[tauri::command]
pub async fn start_video_session(db: State<'_, DbState>, input: StartInput) -> AppResult<Session> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::start_session(c, &input, now)
    })
}

#[tauri::command]
pub async fn get_open_video_session(db: State<'_, DbState>) -> AppResult<Option<Session>> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::get_open_session(c, now)
    })
}

#[tauri::command]
pub async fn get_video_session(db: State<'_, DbState>, id: i64) -> AppResult<Session> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::get_session(c, id, now)
    })
}

#[tauri::command]
pub async fn video_session_event(
    db: State<'_, DbState>,
    id: i64,
    event: PlayEvent,
    position: Option<u32>,
) -> AppResult<Session> {
    let kind = match event {
        PlayEvent::Pause => EventKind::Pause,
        PlayEvent::Resume => EventKind::Resume,
    };
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::record_event(c, id, kind, position, now)
    })
}

#[tauri::command]
pub async fn touch_video_session(db: State<'_, DbState>, id: i64, position: u32) -> AppResult<()> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::touch(c, id, position, now)
    })
}

#[tauri::command]
pub async fn set_video_pause_mode(
    db: State<'_, DbState>,
    id: i64,
    interval: Option<u32>,
    activity_keys: Option<Vec<String>>,
    position: u32,
) -> AppResult<Session> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::set_pause_mode(c, id, interval, activity_keys, position, now)
    })
}

#[tauri::command]
pub async fn next_video_prompt(
    db: State<'_, DbState>,
    id: i64,
    position: u32,
) -> AppResult<Option<Prompt>> {
    db.with(|c| repo::next_prompt(c, id, position))
}

#[tauri::command]
pub async fn resolve_video_prompt(
    db: State<'_, DbState>,
    id: i64,
    position: u32,
    action: PromptAction,
) -> AppResult<Session> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::resolve_prompt(c, id, position, action, now)
    })
}

#[tauri::command]
pub async fn add_video_note(
    db: State<'_, DbState>,
    id: i64,
    input: NoteInput,
) -> AppResult<Session> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::add_note(c, id, &input, now)
    })
}

#[tauri::command]
pub async fn set_video_note_archived(
    db: State<'_, DbState>,
    note_id: i64,
    archived: bool,
) -> AppResult<Session> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::set_note_archived(c, note_id, archived, now)
    })
}

#[tauri::command]
pub async fn record_video_activity(
    db: State<'_, DbState>,
    input: ActivityInput,
) -> AppResult<ActivityResult> {
    db.with(|c| repo::record_activity(c, &input))
}

#[tauri::command]
pub async fn save_activity_self_check(
    db: State<'_, DbState>,
    activity_id: i64,
    check: SelfCheck,
) -> AppResult<Activity> {
    db.with(|c| repo::save_self_check(c, activity_id, &check))
}

#[tauri::command]
pub async fn set_prediction_outcome(
    db: State<'_, DbState>,
    activity_id: i64,
    outcome: Outcome,
) -> AppResult<Activity> {
    db.with(|c| repo::set_prediction_outcome(c, activity_id, outcome))
}

#[tauri::command]
pub async fn finish_video_session(
    db: State<'_, DbState>,
    id: i64,
    reflection: Option<String>,
    position: Option<u32>,
) -> AppResult<Session> {
    db.with(|c| {
        let now = repo::now_secs(c)?;
        repo::finish_session(c, id, reflection.as_deref().unwrap_or(""), position, now)
    })
}
