//! IPC commands of the guided session and the exercise gallery. Answers are saved with the review
//! and practice commands; here only the session itself is opened and closed.
use tauri::State;

use crate::db::lesson::{
    self as repo, FormatStatus, LessonInput, LessonRun, LessonSummary, ModuleAdded, Round,
    RoundInput, Today,
};
use crate::db::DbState;
use crate::domain::answer_check::Verdict;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_today(
    db: State<'_, DbState>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Today> {
    db.with(|c| repo::today(c, utc_offset_minutes))
}

#[tauri::command]
pub async fn start_lesson(db: State<'_, DbState>, input: LessonInput) -> AppResult<LessonRun> {
    db.with(|c| repo::start(c, &input))
}

#[tauri::command]
pub async fn finish_lesson(
    db: State<'_, DbState>,
    session_id: i64,
    utc_offset_minutes: Option<i32>,
) -> AppResult<LessonSummary> {
    db.with(|c| repo::finish(c, session_id, utc_offset_minutes))
}

/// Closes a guided session left open by an unexpected exit. Called once when the app opens.
#[tauri::command]
pub async fn close_abandoned_lesson(db: State<'_, DbState>) -> AppResult<bool> {
    db.with(repo::close_abandoned)
}

#[tauri::command]
pub async fn add_path_module(
    db: State<'_, DbState>,
    domain_id: String,
    module_key: String,
) -> AppResult<ModuleAdded> {
    db.with(|c| repo::add_module(c, &domain_id, &module_key))
}

/// Adds every topic that is still missing from the library.
#[tauri::command]
pub async fn add_all_path_modules(db: State<'_, DbState>) -> AppResult<ModuleAdded> {
    db.with(repo::add_all_modules)
}

#[tauri::command]
pub async fn check_answer(
    db: State<'_, DbState>,
    item_id: i64,
    accepted: Vec<String>,
    given: String,
) -> AppResult<Verdict> {
    db.with(|c| repo::check_answer(c, item_id, &accepted, &given))
}

#[tauri::command]
pub async fn list_exercise_formats(db: State<'_, DbState>) -> AppResult<Vec<FormatStatus>> {
    db.with(|c| repo::list_formats(c))
}

#[tauri::command]
pub async fn compose_round(db: State<'_, DbState>, input: RoundInput) -> AppResult<Round> {
    db.with(|c| repo::compose_round(c, &input))
}
