//! IPC commands for knowledge cards: thin wrappers that delegate to `db::knowledge`.
use tauri::State;

use crate::db::knowledge::{
    self as repo, ApplicationInput, EvidenceInput, ItemDetail, ItemSnapshot, ItemSummary,
    ListFilter, Source, StatusChange, VersionMeta,
};
use crate::db::DbState;
use crate::domain::knowledge::{CardType, CardTypeInput, ItemInput, KnowledgeStatus};
use crate::error::AppResult;

#[tauri::command]
pub async fn list_card_types(
    db: State<'_, DbState>,
    domain_id: Option<String>,
) -> AppResult<Vec<CardType>> {
    db.with(|c| repo::list_card_types(c, domain_id.as_deref()))
}

#[tauri::command]
pub async fn create_card_type(db: State<'_, DbState>, input: CardTypeInput) -> AppResult<CardType> {
    db.with(|c| repo::create_card_type(c, input))
}

#[tauri::command]
pub async fn update_card_type(
    db: State<'_, DbState>,
    id: i64,
    input: CardTypeInput,
) -> AppResult<CardType> {
    db.with(|c| repo::update_card_type(c, id, input))
}

#[tauri::command]
pub async fn list_knowledge_items(
    db: State<'_, DbState>,
    filter: Option<ListFilter>,
) -> AppResult<Vec<ItemSummary>> {
    db.with(|c| repo::list_items(c, &filter.unwrap_or_default()))
}

#[tauri::command]
pub async fn get_knowledge_item(db: State<'_, DbState>, id: i64) -> AppResult<ItemDetail> {
    db.with(|c| repo::open_item(c, id))
}

#[tauri::command]
pub async fn create_knowledge_item(
    db: State<'_, DbState>,
    input: ItemInput,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::create_item(c, &input))
}

#[tauri::command]
pub async fn update_knowledge_item(
    db: State<'_, DbState>,
    id: i64,
    expected_version: i64,
    input: ItemInput,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::update_item(c, id, expected_version, &input))
}

#[tauri::command]
pub async fn set_item_archived(
    db: State<'_, DbState>,
    id: i64,
    archived: bool,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::set_archived(c, id, archived))
}

#[tauri::command]
pub async fn list_item_versions(db: State<'_, DbState>, id: i64) -> AppResult<Vec<VersionMeta>> {
    db.with(|c| repo::list_versions(c, id))
}

#[tauri::command]
pub async fn get_item_version(
    db: State<'_, DbState>,
    id: i64,
    version_no: i64,
) -> AppResult<ItemSnapshot> {
    db.with(|c| repo::get_version(c, id, version_no))
}

#[tauri::command]
pub async fn restore_item_version(
    db: State<'_, DbState>,
    id: i64,
    version_no: i64,
    expected_version: i64,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::restore_version(c, id, version_no, expected_version))
}

#[tauri::command]
pub async fn list_sources(
    db: State<'_, DbState>,
    query: Option<String>,
    limit: Option<u32>,
) -> AppResult<Vec<Source>> {
    db.with(|c| repo::list_sources(c, query.as_deref(), limit.unwrap_or(50)))
}

#[tauri::command]
pub async fn record_evidence(
    db: State<'_, DbState>,
    input: EvidenceInput,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::record_evidence(c, &input))
}

#[tauri::command]
pub async fn record_application(
    db: State<'_, DbState>,
    input: ApplicationInput,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::record_application(c, &input))
}

#[tauri::command]
pub async fn change_item_status(
    db: State<'_, DbState>,
    id: i64,
    to: KnowledgeStatus,
    reason: Option<String>,
) -> AppResult<ItemDetail> {
    db.with(|c| repo::change_status(c, id, to, reason.as_deref().unwrap_or("")))
}

#[tauri::command]
pub async fn list_status_history(db: State<'_, DbState>, id: i64) -> AppResult<Vec<StatusChange>> {
    db.with(|c| repo::list_status_history(c, id))
}

#[cfg(test)]
mod tests {
    use serde_json::json;
    use tauri::ipc::{CallbackFn, InvokeBody};
    use tauri::test::{mock_builder, mock_context, noop_assets, INVOKE_KEY};
    use tauri::webview::InvokeRequest;
    use tauri::Manager;

    fn invoke(
        webview: &tauri::WebviewWindow<tauri::test::MockRuntime>,
        cmd: &str,
        body: serde_json::Value,
    ) -> Result<serde_json::Value, serde_json::Value> {
        tauri::test::get_ipc_response(
            webview,
            InvokeRequest {
                cmd: cmd.into(),
                callback: CallbackFn(0),
                error: CallbackFn(1),
                url: if cfg!(windows) {
                    "http://tauri.localhost"
                } else {
                    "tauri://localhost"
                }
                .parse()
                .unwrap(),
                body: InvokeBody::Json(body),
                headers: Default::default(),
                invoke_key: INVOKE_KEY.to_string(),
            },
        )
        .map(|b| b.deserialize::<serde_json::Value>().unwrap())
    }

    #[test]
    fn ipc_round_trip_for_knowledge_commands() {
        let app = mock_builder()
            .invoke_handler(tauri::generate_handler![
                super::list_card_types,
                super::create_knowledge_item,
                super::update_knowledge_item,
                super::get_knowledge_item,
                super::list_knowledge_items,
                super::change_item_status,
                super::record_evidence,
                super::list_item_versions,
            ])
            .build(mock_context(noop_assets()))
            .unwrap();
        app.manage(crate::db::DbState::ready(
            crate::db::open_in_memory().unwrap(),
        ));
        let w = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .unwrap();

        let types = invoke(&w, "list_card_types", json!({ "domainId": "english" })).unwrap();
        let idiom = types
            .as_array()
            .unwrap()
            .iter()
            .find(|t| t["key"] == "idiom")
            .unwrap();
        let created = invoke(
            &w,
            "create_knowledge_item",
            json!({ "input": { "title": "Break the ice", "domainId": "english", "cardTypeId": idiom["id"],
                               "typeFields": { "register": "informal" }, "tags": ["social"] } }),
        )
        .unwrap();
        assert_eq!(created["status"], "captured");
        assert_eq!(created["content"]["tags"], json!(["social"]));
        let id = created["id"].clone();

        let mut content = created["content"].clone();
        content["ownExplanation"] = "Hacer que la gente se relaje al empezar".into();
        let updated = invoke(
            &w,
            "update_knowledge_item",
            json!({ "id": id, "expectedVersion": 1, "input": content }),
        )
        .unwrap();
        assert_eq!(updated["currentVersion"], 2);
        let conflict = invoke(
            &w,
            "update_knowledge_item",
            json!({ "id": id, "expectedVersion": 1, "input": content }),
        )
        .unwrap_err();
        assert_eq!(conflict["kind"], "conflict");

        let denied = invoke(
            &w,
            "change_item_status",
            json!({ "id": id, "to": "consolidated" }),
        )
        .unwrap_err();
        assert_eq!(denied["kind"], "validation");
        assert!(denied["issues"].as_array().unwrap().len() >= 3);
        let ok = invoke(
            &w,
            "change_item_status",
            json!({ "id": id, "to": "understanding" }),
        )
        .unwrap();
        assert_eq!(ok["status"], "understanding");

        let ev = invoke(
            &w,
            "record_evidence",
            json!({ "input": { "itemId": id, "kind": "retrieval", "outcome": "success", "occurredAt": "2026-12-10T10:00:00Z" } }),
        )
        .unwrap();
        assert_eq!(ev["lastReviewedAt"], "2026-12-10T10:00:00Z");

        let list = invoke(&w, "list_knowledge_items", json!({})).unwrap();
        assert_eq!(list[0]["title"], "Break the ice");
        let versions = invoke(&w, "list_item_versions", json!({ "id": id })).unwrap();
        assert_eq!(versions.as_array().unwrap().len(), 2);
        let missing = invoke(&w, "get_knowledge_item", json!({ "id": 999 })).unwrap_err();
        assert_eq!(missing["kind"], "notFound");
    }
}
