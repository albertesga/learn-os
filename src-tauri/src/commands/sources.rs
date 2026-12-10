//! IPC commands for learning sources: thin wrappers over `db::sources`.
use tauri::{AppHandle, State};
use tauri_plugin_opener::OpenerExt;

use crate::db::extraction::{self as extraction, Candidate, GenerateResult, ManualCandidateInput};
use crate::db::knowledge::ItemDetail;
use crate::db::sources::{
    self as repo, LinkInput, OpenTarget, SourceDetail, SourceFilter, SourcePart, SourceSummary,
};
use crate::db::DbState;
use crate::domain::knowledge::ItemInput;
use crate::domain::source::{
    validate_web_url, AttachmentInput, ExcerptInput, LearningSourceInput, TimestampInput,
};
use crate::error::{AppError, AppResult};

#[tauri::command]
pub async fn list_learning_sources(
    db: State<'_, DbState>,
    filter: Option<SourceFilter>,
) -> AppResult<Vec<SourceSummary>> {
    db.with(|c| repo::list_sources(c, &filter.unwrap_or_default()))
}

#[tauri::command]
pub async fn get_learning_source(db: State<'_, DbState>, id: i64) -> AppResult<SourceDetail> {
    db.with(|c| repo::get_detail(c, id))
}

#[tauri::command]
pub async fn create_learning_source(
    db: State<'_, DbState>,
    input: LearningSourceInput,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::create_source(c, &input))
}

#[tauri::command]
pub async fn update_learning_source(
    db: State<'_, DbState>,
    id: i64,
    input: LearningSourceInput,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::update_source(c, id, &input))
}

#[tauri::command]
pub async fn set_source_archived(
    db: State<'_, DbState>,
    id: i64,
    archived: bool,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::set_archived(c, id, archived))
}

#[tauri::command]
pub async fn add_source_excerpt(
    db: State<'_, DbState>,
    source_id: i64,
    input: ExcerptInput,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::add_excerpt(c, source_id, &input))
}

#[tauri::command]
pub async fn add_video_timestamp(
    db: State<'_, DbState>,
    source_id: i64,
    input: TimestampInput,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::add_timestamp(c, source_id, &input))
}

#[tauri::command]
pub async fn add_source_attachment(
    db: State<'_, DbState>,
    source_id: i64,
    input: AttachmentInput,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::add_attachment(c, source_id, &input))
}

#[tauri::command]
pub async fn set_source_part_archived(
    db: State<'_, DbState>,
    part: SourcePart,
    id: i64,
    archived: bool,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::set_part_archived(c, part, id, archived))
}

#[tauri::command]
pub async fn link_source_to_item(
    db: State<'_, DbState>,
    input: LinkInput,
) -> AppResult<SourceDetail> {
    db.with(|c| repo::link_to_item(c, &input))
}

/// Opens the source URL in the system browser (never in the webview). Only http/https URLs,
/// revalidated here; nothing is downloaded.
#[tauri::command]
pub async fn open_source_url(
    app: AppHandle,
    db: State<'_, DbState>,
    source_id: i64,
    timestamp_id: Option<i64>,
) -> AppResult<OpenTarget> {
    let target = db.with(|c| repo::open_target(c, source_id, timestamp_id))?;
    if !validate_web_url(&target.url) {
        return Err(AppError::validation("Solo se pueden abrir enlaces web"));
    }
    app.opener()
        .open_url(target.url.clone(), None::<&str>)
        .map_err(|e| AppError::Internal(format!("No se pudo abrir el navegador: {e}")))?;
    Ok(target)
}

// ---------- card extraction ----------

#[tauri::command]
pub async fn generate_candidates(
    db: State<'_, DbState>,
    source_id: i64,
) -> AppResult<GenerateResult> {
    db.with(|c| extraction::generate(c, source_id))
}

#[tauri::command]
pub async fn list_candidates(db: State<'_, DbState>, source_id: i64) -> AppResult<Vec<Candidate>> {
    db.with(|c| extraction::list_candidates(c, source_id))
}

#[tauri::command]
pub async fn add_manual_candidate(
    db: State<'_, DbState>,
    input: ManualCandidateInput,
) -> AppResult<Candidate> {
    db.with(|c| extraction::add_manual(c, &input))
}

#[tauri::command]
pub async fn prepare_card_from_candidate(
    db: State<'_, DbState>,
    candidate_id: i64,
    domain_id: String,
    card_type_id: i64,
) -> AppResult<ItemInput> {
    db.with(|c| extraction::prepare_card(c, candidate_id, &domain_id, card_type_id))
}

#[tauri::command]
pub async fn approve_candidate(
    db: State<'_, DbState>,
    candidate_id: i64,
    input: ItemInput,
) -> AppResult<ItemDetail> {
    db.with(|c| extraction::approve(c, candidate_id, &input))
}

#[tauri::command]
pub async fn set_candidate_rejected(
    db: State<'_, DbState>,
    candidate_id: i64,
    rejected: bool,
) -> AppResult<Candidate> {
    db.with(|c| extraction::set_rejected(c, candidate_id, rejected))
}
