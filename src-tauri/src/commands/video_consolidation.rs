//! IPC commands for the after-video consolidation: thin wrappers over `db::video_consolidation`.
use tauri::State;

use crate::db::video_consolidation::{
    self as repo, Answer, Consolidation, DueFollowUp, FollowUpQuestions, FollowUpResult,
    HistoryRow, PendingVerification, ScheduleInput,
};
use crate::db::video_sessions::{self as vs, Note};
use crate::db::DbState;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_video_consolidation(
    db: State<'_, DbState>,
    session_id: i64,
) -> AppResult<Consolidation> {
    db.with(|c| repo::get_consolidation(c, session_id, vs::now_secs(c)?))
}

#[tauri::command]
pub async fn confirm_video_concepts(
    db: State<'_, DbState>,
    session_id: i64,
    concepts: Vec<String>,
) -> AppResult<Consolidation> {
    db.with(|c| {
        let now = vs::now_secs(c)?;
        repo::confirm_concepts(c, session_id, &concepts, now)
    })
}

#[tauri::command]
pub async fn generate_video_candidates(
    db: State<'_, DbState>,
    session_id: i64,
) -> AppResult<Consolidation> {
    db.with(|c| {
        let now = vs::now_secs(c)?;
        repo::generate_candidates(c, session_id, now)
    })
}

#[tauri::command]
pub async fn verify_video_note(db: State<'_, DbState>, note_id: i64) -> AppResult<Note> {
    db.with(|c| repo::verify_note(c, note_id))
}

#[tauri::command]
pub async fn list_pending_verification(
    db: State<'_, DbState>,
) -> AppResult<Vec<PendingVerification>> {
    db.with(|c| repo::list_pending_verification(c))
}

#[tauri::command]
pub async fn schedule_video_follow_up(
    db: State<'_, DbState>,
    input: ScheduleInput,
) -> AppResult<Consolidation> {
    db.with(|c| {
        let now = vs::now_secs(c)?;
        repo::schedule_follow_up(c, &input, now)
    })
}

#[tauri::command]
pub async fn list_due_video_follow_ups(db: State<'_, DbState>) -> AppResult<Vec<DueFollowUp>> {
    db.with(|c| repo::list_due_follow_ups(c))
}

#[tauri::command]
pub async fn get_video_follow_up(db: State<'_, DbState>, id: i64) -> AppResult<FollowUpQuestions> {
    db.with(|c| repo::get_follow_up(c, id, vs::now_secs(c)?))
}

#[tauri::command]
pub async fn complete_video_follow_up(
    db: State<'_, DbState>,
    id: i64,
    answers: Vec<Answer>,
) -> AppResult<FollowUpResult> {
    db.with(|c| {
        let now = vs::now_secs(c)?;
        repo::complete_follow_up(c, id, &answers, now)
    })
}

#[tauri::command]
pub async fn list_video_sessions(
    db: State<'_, DbState>,
    source_id: Option<i64>,
) -> AppResult<Vec<HistoryRow>> {
    db.with(|c| repo::list_sessions(c, source_id))
}
