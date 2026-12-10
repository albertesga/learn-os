//! IPC commands for quick capture and the learning inbox: thin wrappers over `db::capture`.
use tauri::State;

use crate::db::capture::{self as repo, Capture, CaptureDetail, CapturePage, InboxView};
use crate::db::knowledge::ItemDetail;
use crate::db::DbState;
use crate::domain::capture::CaptureInput;
use crate::domain::knowledge::ItemInput;
use crate::error::AppResult;

#[tauri::command]
pub async fn create_capture(db: State<'_, DbState>, input: CaptureInput) -> AppResult<Capture> {
    db.with(|c| repo::create_capture(c, &input))
}

#[tauri::command]
pub async fn update_capture(
    db: State<'_, DbState>,
    id: i64,
    input: CaptureInput,
) -> AppResult<Capture> {
    db.with(|c| repo::update_capture(c, id, &input))
}

#[tauri::command]
pub async fn list_captures(
    db: State<'_, DbState>,
    view: Option<InboxView>,
    limit: Option<u32>,
    offset: Option<u32>,
) -> AppResult<CapturePage> {
    db.with(|c| {
        repo::list_captures(
            c,
            view.unwrap_or_default(),
            limit.unwrap_or(200),
            offset.unwrap_or(0),
        )
    })
}

#[tauri::command]
pub async fn get_capture(db: State<'_, DbState>, id: i64) -> AppResult<CaptureDetail> {
    db.with(|c| repo::get_detail(c, id))
}

#[tauri::command]
pub async fn postpone_capture(
    db: State<'_, DbState>,
    id: i64,
    until: Option<String>,
) -> AppResult<Capture> {
    db.with(|c| repo::postpone(c, id, until.as_deref()))
}

#[tauri::command]
pub async fn reactivate_capture(db: State<'_, DbState>, id: i64) -> AppResult<Capture> {
    db.with(|c| repo::reactivate(c, id))
}

#[tauri::command]
pub async fn set_capture_archived(
    db: State<'_, DbState>,
    id: i64,
    archived: bool,
) -> AppResult<Capture> {
    db.with(|c| repo::set_archived(c, id, archived))
}

#[tauri::command]
pub async fn delete_capture(db: State<'_, DbState>, id: i64) -> AppResult<()> {
    db.with(|c| repo::delete(c, id))
}

#[tauri::command]
pub async fn create_source_from_capture(
    db: State<'_, DbState>,
    id: i64,
) -> AppResult<CaptureDetail> {
    db.with(|c| repo::create_source_from_capture(c, id))
}

#[tauri::command]
pub async fn list_capture_duplicates(db: State<'_, DbState>) -> AppResult<Vec<Vec<i64>>> {
    db.with(|c| repo::duplicate_groups_open(c))
}

#[tauri::command]
pub async fn merge_captures(
    db: State<'_, DbState>,
    target_id: i64,
    other_ids: Vec<i64>,
) -> AppResult<CaptureDetail> {
    db.with(|c| repo::merge_captures(c, target_id, &other_ids))
}

#[tauri::command]
pub async fn prepare_card_from_capture(
    db: State<'_, DbState>,
    id: i64,
    domain_id: Option<String>,
    card_type_id: Option<i64>,
) -> AppResult<ItemInput> {
    db.with(|c| repo::prepare_card(c, id, domain_id.as_deref(), card_type_id))
}

#[tauri::command]
pub async fn create_knowledge_item_from_capture(
    db: State<'_, DbState>,
    capture_id: i64,
    input: ItemInput,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::create_item_from_capture(c, capture_id, &input))
}
