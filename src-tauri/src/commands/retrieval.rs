//! IPC commands for retrieval prompts: thin wrappers over `db::retrieval_prompts`.
use tauri::State;

use crate::db::retrieval_prompts::{self as repo, PromptInput, PromptTemplate, RetrievalPrompt};
use crate::db::DbState;
use crate::error::AppResult;

#[tauri::command]
pub async fn list_retrieval_prompts(
    db: State<'_, DbState>,
    item_id: i64,
    include_archived: Option<bool>,
) -> AppResult<Vec<RetrievalPrompt>> {
    db.with(|c| repo::list_prompts(c, item_id, include_archived.unwrap_or(false)))
}

#[tauri::command]
pub async fn create_retrieval_prompt(
    db: State<'_, DbState>,
    item_id: i64,
    input: PromptInput,
) -> AppResult<RetrievalPrompt> {
    db.with(|c| repo::create_prompt(c, item_id, &input))
}

#[tauri::command]
pub async fn update_retrieval_prompt(
    db: State<'_, DbState>,
    id: i64,
    input: PromptInput,
) -> AppResult<RetrievalPrompt> {
    db.with(|c| repo::update_prompt(c, id, &input))
}

#[tauri::command]
pub async fn archive_retrieval_prompt(db: State<'_, DbState>, id: i64) -> AppResult<()> {
    db.with(|c| repo::archive_prompt(c, id))
}

#[tauri::command]
pub async fn regenerate_retrieval_prompts(
    db: State<'_, DbState>,
    item_id: i64,
) -> AppResult<Vec<RetrievalPrompt>> {
    db.with(|c| repo::regenerate(c, item_id))
}

#[tauri::command]
pub async fn list_prompt_templates(
    db: State<'_, DbState>,
    domain_id: Option<String>,
) -> AppResult<Vec<PromptTemplate>> {
    db.with(|c| repo::list_templates(c, domain_id.as_deref()))
}
