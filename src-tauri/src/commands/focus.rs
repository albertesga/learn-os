//! IPC commands for Focus sessions. Thin: validation and rules live in `db::focus` and
//! `domain::focus`.
use tauri::State;

use crate::db::focus::{
    self as repo, CompleteInput, EventInput, FocusSessionDetail, FocusSessionSummary, FocusSetup,
    FocusStartInput, MarkItemInput, NotesInput, PlanPreviewStage, ReviewQueueItem, ScopeItems,
    SessionFilter,
};
use crate::db::DbState;
use crate::domain::focus::DailyPlan;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_focus_setup(db: State<'_, DbState>, domain_id: String) -> AppResult<FocusSetup> {
    db.with(|c| repo::get_setup(c, &domain_id))
}

#[tauri::command]
pub async fn get_focus_daily_plan(db: State<'_, DbState>) -> AppResult<DailyPlan> {
    db.with(|c| repo::daily_plan(c))
}

#[tauri::command]
pub async fn list_review_queue(
    db: State<'_, DbState>,
    domain_id: String,
) -> AppResult<Vec<ReviewQueueItem>> {
    db.with(|c| repo::review_queue(c, &domain_id))
}

#[tauri::command]
pub async fn preview_focus_plan(
    db: State<'_, DbState>,
    input: FocusStartInput,
) -> AppResult<Vec<PlanPreviewStage>> {
    db.with(|c| repo::preview_plan(c, &input))
}

#[tauri::command]
pub async fn start_focus_session(
    db: State<'_, DbState>,
    input: FocusStartInput,
) -> AppResult<FocusSessionDetail> {
    db.with(|c| repo::start_session(c, &input))
}

#[tauri::command]
pub async fn get_open_focus_session(
    db: State<'_, DbState>,
) -> AppResult<Option<FocusSessionDetail>> {
    db.with(repo::get_open_session)
}

#[tauri::command]
pub async fn get_focus_session(
    db: State<'_, DbState>,
    session_id: i64,
) -> AppResult<FocusSessionDetail> {
    db.with(|c| repo::get_session(c, session_id))
}

#[tauri::command]
pub async fn record_focus_event(
    db: State<'_, DbState>,
    input: EventInput,
) -> AppResult<FocusSessionDetail> {
    db.with(|c| repo::record_event(c, &input))
}

#[tauri::command]
pub async fn save_focus_notes(db: State<'_, DbState>, input: NotesInput) -> AppResult<()> {
    db.with(|c| repo::save_notes(c, &input))
}

#[tauri::command]
pub async fn list_focus_scope_items(
    db: State<'_, DbState>,
    session_id: i64,
) -> AppResult<ScopeItems> {
    db.with(|c| repo::scope_items(c, session_id))
}

#[tauri::command]
pub async fn mark_focus_item(db: State<'_, DbState>, input: MarkItemInput) -> AppResult<()> {
    db.with(|c| repo::mark_item(c, &input))
}

#[tauri::command]
pub async fn complete_focus_session(
    db: State<'_, DbState>,
    input: CompleteInput,
) -> AppResult<FocusSessionDetail> {
    db.with(|c| repo::complete_session(c, &input))
}

#[tauri::command]
pub async fn list_focus_sessions(
    db: State<'_, DbState>,
    filter: Option<SessionFilter>,
) -> AppResult<Vec<FocusSessionSummary>> {
    db.with(|c| repo::list_sessions(c, &filter.unwrap_or_default()))
}
