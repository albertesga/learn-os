//! IPC commands of reports and milestones: thin wrappers over `db::reports`.
use tauri::State;

use crate::db::reports::{self as repo, ReportSummary, StoredReport, TimelineEvent};
use crate::db::DbState;
use crate::error::AppResult;

#[tauri::command]
pub async fn generate_report(
    db: State<'_, DbState>,
    kind: String,
    year: i64,
    month: Option<u32>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<StoredReport> {
    db.with(|c| repo::generate(c, &kind, year, month, utc_offset_minutes))
}

#[tauri::command]
pub async fn list_reports(db: State<'_, DbState>) -> AppResult<Vec<ReportSummary>> {
    db.with(|c| repo::list(c))
}

#[tauri::command]
pub async fn get_report(db: State<'_, DbState>, id: i64) -> AppResult<StoredReport> {
    db.with(|c| repo::get(c, id))
}

#[tauri::command]
pub async fn list_timeline(
    db: State<'_, DbState>,
    from: Option<String>,
    to: Option<String>,
) -> AppResult<Vec<TimelineEvent>> {
    db.with(|c| repo::timeline(c, from.as_deref(), to.as_deref()))
}

#[tauri::command]
pub async fn add_milestone(
    db: State<'_, DbState>,
    occurred_on: String,
    title: String,
    domain_id: Option<String>,
    note: Option<String>,
    supersedes_id: Option<i64>,
) -> AppResult<i64> {
    db.with(|c| {
        repo::add_milestone(
            c,
            &occurred_on,
            &title,
            domain_id.as_deref(),
            note.as_deref().unwrap_or(""),
            supersedes_id,
        )
    })
}
