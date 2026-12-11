//! IPC commands of learning analytics: read-only wrappers over `db::analytics`.
use tauri::State;

use crate::db::analytics::{self as repo, CrossDomain, Dashboard, DomainAnalytics};
use crate::db::DbState;
use crate::domain::analytics::period::Period;
use crate::error::AppResult;

#[tauri::command]
pub async fn analytics_dashboard(
    db: State<'_, DbState>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Dashboard> {
    db.with(|c| repo::dashboard(c, utc_offset_minutes))
}

#[tauri::command]
pub async fn analytics_domain(
    db: State<'_, DbState>,
    domain_id: String,
    period: Period,
    utc_offset_minutes: Option<i32>,
) -> AppResult<DomainAnalytics> {
    db.with(|c| repo::domain_analytics(c, &domain_id, period, utc_offset_minutes))
}

#[tauri::command]
pub async fn analytics_cross_domain(
    db: State<'_, DbState>,
    period: Period,
    utc_offset_minutes: Option<i32>,
) -> AppResult<CrossDomain> {
    db.with(|c| repo::cross_domain(c, period, utc_offset_minutes))
}
