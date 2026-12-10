//! IPC commands of the productive-skill scheduler: thin wrappers over `db::skill_practice`.
use tauri::State;

use crate::db::skill_practice::{
    self as repo, PlanHistory, PlanInput, PracticeSkill, PromptPractice, SkillPlan,
    SkillPracticeLog, SkillQueue,
};
use crate::db::DbState;
use crate::domain::skill_schedule::SkillSettings;
use crate::error::AppResult;

#[tauri::command]
pub async fn list_practice_skills(db: State<'_, DbState>) -> AppResult<Vec<PracticeSkill>> {
    db.with(|c| repo::list_skills(c))
}

#[tauri::command]
pub async fn list_skill_plans(
    db: State<'_, DbState>,
    domain_id: Option<String>,
) -> AppResult<Vec<SkillPlan>> {
    db.with(|c| repo::list_plans(c, domain_id.as_deref()))
}

#[tauri::command]
pub async fn create_skill_plan(db: State<'_, DbState>, input: PlanInput) -> AppResult<SkillPlan> {
    db.with(|c| repo::create_plan(c, &input))
}

#[tauri::command]
pub async fn update_skill_plan(
    db: State<'_, DbState>,
    id: i64,
    input: PlanInput,
) -> AppResult<SkillPlan> {
    db.with(|c| repo::update_plan(c, id, &input))
}

#[tauri::command]
pub async fn set_skill_plan_status(
    db: State<'_, DbState>,
    id: i64,
    status: String,
) -> AppResult<SkillPlan> {
    db.with(|c| repo::set_plan_status(c, id, &status))
}

#[tauri::command]
pub async fn get_skill_queue(
    db: State<'_, DbState>,
    domain_id: Option<String>,
    utc_offset_minutes: Option<i32>,
) -> AppResult<SkillQueue> {
    db.with(|c| repo::get_queue(c, domain_id.as_deref(), utc_offset_minutes))
}

#[tauri::command]
pub async fn get_skill_plan_history(
    db: State<'_, DbState>,
    plan_id: i64,
) -> AppResult<PlanHistory> {
    db.with(|c| repo::plan_history(c, plan_id))
}

#[tauri::command]
pub async fn log_prompt_practice(
    db: State<'_, DbState>,
    prompt_id: i64,
    attempt_id: i64,
) -> AppResult<PromptPractice> {
    db.with(|c| repo::log_prompt_practice(c, prompt_id, attempt_id))
}

#[tauri::command]
pub async fn get_prompt_practices(
    db: State<'_, DbState>,
    prompt_id: i64,
) -> AppResult<Vec<SkillPracticeLog>> {
    db.with(|c| repo::prompt_practices(c, prompt_id))
}

#[tauri::command]
pub async fn get_skill_settings(db: State<'_, DbState>) -> AppResult<SkillSettings> {
    db.with(|c| repo::get_settings(c))
}

#[tauri::command]
pub async fn update_skill_settings(
    db: State<'_, DbState>,
    settings: SkillSettings,
) -> AppResult<SkillSettings> {
    db.with(|c| repo::update_settings(c, &settings))
}
