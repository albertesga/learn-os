//! IPC commands of the learning calendar: thin wrappers over `db::calendar`.
use tauri::State;

use crate::db::calendar::{self as repo, Calendar, EntryEvent, EntryKind};
use crate::db::DbState;
use crate::domain::calendar::EntryInput;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_calendar(
    db: State<'_, DbState>,
    from: String,
    to: String,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Calendar> {
    db.with(|c| repo::get_calendar(c, &from, &to, utc_offset_minutes))
}

#[tauri::command]
pub async fn list_entry_kinds(db: State<'_, DbState>) -> AppResult<Vec<EntryKind>> {
    db.with(|c| repo::list_kinds(c))
}

#[tauri::command]
pub async fn create_calendar_entry(db: State<'_, DbState>, input: EntryInput) -> AppResult<i64> {
    db.with(|c| repo::create_entry(c, &input, "manual"))
}

#[tauri::command]
pub async fn update_calendar_entry(
    db: State<'_, DbState>,
    id: i64,
    input: EntryInput,
) -> AppResult<()> {
    db.with(|c| repo::update_entry(c, id, &input))
}

#[tauri::command]
pub async fn set_entry_status(
    db: State<'_, DbState>,
    id: i64,
    status: String,
    note: Option<String>,
) -> AppResult<()> {
    db.with(|c| repo::set_entry_status(c, id, &status, note.as_deref().unwrap_or("")))
}

/// `to_on = None` moves to the next study day with room.
#[tauri::command]
pub async fn move_calendar_entry(
    db: State<'_, DbState>,
    id: i64,
    to_on: Option<String>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<String> {
    db.with(|c| repo::move_entry(c, id, to_on.as_deref(), utc_offset_minutes))
}

#[tauri::command]
pub async fn get_entry_events(db: State<'_, DbState>, id: i64) -> AppResult<Vec<EntryEvent>> {
    db.with(|c| repo::entry_events(c, id))
}

#[tauri::command]
pub async fn get_session_max_minutes(db: State<'_, DbState>) -> AppResult<u32> {
    db.with(|c| repo::session_max(c))
}

#[tauri::command]
pub async fn set_session_max_minutes(db: State<'_, DbState>, minutes: u32) -> AppResult<u32> {
    db.with(|c| repo::set_session_max(c, minutes))
}

#[tauri::command]
pub async fn add_rest_day(
    db: State<'_, DbState>,
    date: String,
    reason: Option<String>,
) -> AppResult<()> {
    db.with(|c| repo::add_rest_day(c, &date, reason.as_deref().unwrap_or("")))
}

#[tauri::command]
pub async fn remove_rest_day(db: State<'_, DbState>, date: String) -> AppResult<()> {
    db.with(|c| repo::remove_rest_day(c, &date))
}
