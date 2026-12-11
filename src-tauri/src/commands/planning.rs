//! IPC commands of the daily plan and recommendations: thin wrappers over `db::planning`.
use tauri::State;

use crate::db::planning::{self as repo, AcceptBlock, FeedbackInput};
use crate::db::DbState;
use crate::domain::daily_plan::Plan;
use crate::domain::recommendations::Recommendations;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_daily_plan(
    db: State<'_, DbState>,
    date: Option<String>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Plan> {
    db.with(|c| repo::get_plan(c, date.as_deref(), false, utc_offset_minutes))
}

#[tauri::command]
pub async fn get_light_plan(
    db: State<'_, DbState>,
    date: Option<String>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Plan> {
    db.with(|c| repo::get_plan(c, date.as_deref(), true, utc_offset_minutes))
}

#[tauri::command]
pub async fn accept_plan_blocks(
    db: State<'_, DbState>,
    date: String,
    blocks: Vec<AcceptBlock>,
) -> AppResult<Vec<i64>> {
    db.with(|c| repo::accept_blocks(c, &date, &blocks))
}

#[tauri::command]
pub async fn get_recommendations(
    db: State<'_, DbState>,
    show_all: Option<bool>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Recommendations> {
    db.with(|c| repo::get_recommendations(c, show_all.unwrap_or(false), utc_offset_minutes))
}

#[tauri::command]
pub async fn dismiss_recommendation(db: State<'_, DbState>, input: FeedbackInput) -> AppResult<()> {
    db.with(|c| repo::dismiss(c, &input))
}

#[tauri::command]
pub async fn snooze_recommendation(
    db: State<'_, DbState>,
    input: FeedbackInput,
    utc_offset_minutes: Option<i32>,
) -> AppResult<()> {
    db.with(|c| repo::snooze(c, &input, utc_offset_minutes))
}
