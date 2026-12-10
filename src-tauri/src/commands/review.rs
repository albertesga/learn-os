//! IPC commands of the review engine: thin wrappers over `db::review`.
use tauri::State;

use crate::db::review::{
    self as repo, CardMemory, ConsolidationPolicy, IntervalPreview, PostponeInput, PostponeResult,
    ReviewInput, ReviewLogEntry, ReviewQueue, ReviewResult,
};
use crate::db::DbState;
use crate::domain::review::Settings;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_review_queue(
    db: State<'_, DbState>,
    domain_id: Option<String>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<ReviewQueue> {
    db.with(|c| repo::get_queue(c, domain_id.as_deref(), utc_offset_minutes))
}

#[tauri::command]
pub async fn record_review(db: State<'_, DbState>, input: ReviewInput) -> AppResult<ReviewResult> {
    db.with(|c| repo::record_review(c, &input))
}

#[tauri::command]
pub async fn preview_review_intervals(
    db: State<'_, DbState>,
    prompt_id: i64,
) -> AppResult<Vec<IntervalPreview>> {
    db.with(|c| repo::preview_intervals(c, prompt_id))
}

#[tauri::command]
pub async fn correct_review(
    db: State<'_, DbState>,
    review_id: i64,
    rating: i64,
) -> AppResult<ReviewResult> {
    db.with(|c| repo::correct_review(c, review_id, rating))
}

#[tauri::command]
pub async fn postpone_reviews(
    db: State<'_, DbState>,
    input: PostponeInput,
) -> AppResult<PostponeResult> {
    db.with(|c| repo::postpone(c, &input))
}

#[tauri::command]
pub async fn set_card_review_date(
    db: State<'_, DbState>,
    item_id: i64,
    date: String,
    utc_offset_minutes: Option<i32>,
) -> AppResult<()> {
    db.with(|c| repo::set_card_review_date(c, item_id, &date, utc_offset_minutes))
}

#[tauri::command]
pub async fn set_card_review_priority(
    db: State<'_, DbState>,
    item_id: i64,
    priority: u8,
) -> AppResult<()> {
    db.with(|c| repo::set_card_priority(c, item_id, priority))
}

#[tauri::command]
pub async fn get_prompt_history(
    db: State<'_, DbState>,
    prompt_id: i64,
) -> AppResult<Vec<ReviewLogEntry>> {
    db.with(|c| repo::prompt_history(c, prompt_id))
}

#[tauri::command]
pub async fn get_card_memory(db: State<'_, DbState>, item_id: i64) -> AppResult<CardMemory> {
    db.with(|c| repo::card_memory(c, item_id))
}

#[tauri::command]
pub async fn get_review_settings(db: State<'_, DbState>) -> AppResult<Settings> {
    db.with(|c| repo::get_settings(c))
}

#[tauri::command]
pub async fn update_review_settings(
    db: State<'_, DbState>,
    settings: Settings,
) -> AppResult<Settings> {
    db.with(|c| repo::update_settings(c, &settings))
}

#[tauri::command]
pub async fn list_consolidation_policies(
    db: State<'_, DbState>,
) -> AppResult<Vec<ConsolidationPolicy>> {
    db.with(|c| repo::list_policies(c))
}

#[tauri::command]
pub async fn update_consolidation_policy(
    db: State<'_, DbState>,
    policy: ConsolidationPolicy,
) -> AppResult<ConsolidationPolicy> {
    db.with(|c| repo::update_policy(c, &policy))
}
