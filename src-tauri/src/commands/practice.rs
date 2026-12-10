//! IPC commands for practicing with the learning engines.
use tauri::State;

use crate::db::practice::{
    self as repo, AttemptFilter, AttemptInput, AttemptRecord, AttemptResult, DimensionSummary,
    GenerateInput, PortfolioEntry, RevealInput,
};
use crate::db::DbState;
use crate::domain::exercise::{Feedback, Generated};
use crate::error::AppResult;

#[tauri::command]
pub async fn generate_exercise(
    db: State<'_, DbState>,
    input: GenerateInput,
) -> AppResult<Generated> {
    db.with(|c| repo::generate_exercise(c, &input))
}

#[tauri::command]
pub async fn submit_practice_attempt(
    db: State<'_, DbState>,
    input: AttemptInput,
) -> AppResult<AttemptResult> {
    db.with(|c| repo::submit_attempt(c, &input))
}

#[tauri::command]
pub async fn list_practice_attempts(
    db: State<'_, DbState>,
    filter: Option<AttemptFilter>,
) -> AppResult<Vec<AttemptRecord>> {
    db.with(|c| repo::list_attempts(c, &filter.unwrap_or_default()))
}

#[tauri::command]
pub async fn get_capability_summary(
    db: State<'_, DbState>,
    domain_id: String,
) -> AppResult<Vec<DimensionSummary>> {
    db.with(|c| repo::capability_summary(c, &domain_id))
}

#[tauri::command]
pub async fn list_portfolio(
    db: State<'_, DbState>,
    domain_id: String,
) -> AppResult<Vec<PortfolioEntry>> {
    db.with(|c| repo::portfolio(c, &domain_id))
}

#[tauri::command]
pub async fn reveal_exercise_feedback(
    db: State<'_, DbState>,
    input: RevealInput,
) -> AppResult<Feedback> {
    db.with(|c| repo::reveal_feedback(c, &input))
}
