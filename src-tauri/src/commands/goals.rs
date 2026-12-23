//! IPC commands of learning goals: thin wrappers over `db::goals`.
use tauri::State;

use crate::db::goals::{self as repo, Goal, HistoryEntry};
use crate::db::DbState;
use crate::domain::goal_templates::Template;
use crate::domain::goals::GoalInput;
use crate::error::AppResult;

#[tauri::command]
pub async fn list_goals(
    db: State<'_, DbState>,
    domain_id: Option<String>,
    status: Option<String>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Vec<Goal>> {
    db.with(|c| {
        repo::list_goals(
            c,
            domain_id.as_deref(),
            status.as_deref(),
            utc_offset_minutes,
        )
    })
}

#[tauri::command]
pub async fn get_goal(
    db: State<'_, DbState>,
    id: i64,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Goal> {
    db.with(|c| repo::get_goal(c, id, utc_offset_minutes))
}

#[tauri::command]
pub async fn save_goal(
    db: State<'_, DbState>,
    id: Option<i64>,
    input: GoalInput,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Goal> {
    db.with(|c| repo::save_goal(c, id, &input, utc_offset_minutes))
}

#[tauri::command]
pub async fn set_goal_status(
    db: State<'_, DbState>,
    id: i64,
    status: String,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Goal> {
    db.with(|c| repo::set_status(c, id, &status, utc_offset_minutes))
}

#[tauri::command]
pub async fn set_milestone_done(
    db: State<'_, DbState>,
    milestone_id: i64,
    done: bool,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Goal> {
    db.with(|c| repo::set_milestone_done(c, milestone_id, done, utc_offset_minutes))
}

#[tauri::command]
pub async fn add_goal_check(
    db: State<'_, DbState>,
    goal_id: i64,
    occurred_on: Option<String>,
    note: String,
    rubric_ratio: Option<f64>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Goal> {
    db.with(|c| {
        repo::add_check(
            c,
            goal_id,
            occurred_on.as_deref(),
            &note,
            rubric_ratio,
            utc_offset_minutes,
        )
    })
}

#[tauri::command]
pub async fn void_goal_check(
    db: State<'_, DbState>,
    check_id: i64,
    utc_offset_minutes: Option<i32>,
) -> AppResult<Goal> {
    db.with(|c| repo::void_check(c, check_id, utc_offset_minutes))
}

#[tauri::command]
pub async fn get_goal_history(
    db: State<'_, DbState>,
    goal_id: i64,
) -> AppResult<Vec<HistoryEntry>> {
    db.with(|c| repo::history(c, goal_id))
}

#[tauri::command]
pub async fn list_goal_templates(
    db: State<'_, DbState>,
    domain_id: Option<String>,
) -> AppResult<Vec<Template>> {
    db.with(|c| repo::templates(c, domain_id.as_deref()))
}
