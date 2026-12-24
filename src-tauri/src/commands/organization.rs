//! IPC commands for organizing and searching the knowledge library.
use tauri::State;

use crate::db::knowledge::ItemSummary;
use crate::db::knowledge_organization::{self as org, NodeInput, NodeUpdate, Tag, TreeNode};
use crate::db::knowledge_search::{self as search, LibraryArea, SearchQuery, SearchResult};
use crate::db::DbState;
use crate::error::AppResult;

#[tauri::command]
pub async fn search_knowledge(
    db: State<'_, DbState>,
    query: SearchQuery,
) -> AppResult<SearchResult> {
    db.with(|c| search::search(c, &query))
}

/// Cards of each domain and how many are remembered, in progress or not started.
#[tauri::command]
pub async fn list_library_areas(db: State<'_, DbState>) -> AppResult<Vec<LibraryArea>> {
    db.with(|c| search::library_areas(c))
}

#[tauri::command]
pub async fn list_topics(
    db: State<'_, DbState>,
    include_archived: Option<bool>,
) -> AppResult<Vec<TreeNode>> {
    db.with(|c| org::list_topics(c, include_archived.unwrap_or(false)))
}

#[tauri::command]
pub async fn create_topic(db: State<'_, DbState>, input: NodeInput) -> AppResult<TreeNode> {
    db.with(|c| org::create_topic(c, &input))
}

#[tauri::command]
pub async fn update_topic(
    db: State<'_, DbState>,
    id: i64,
    update: NodeUpdate,
) -> AppResult<TreeNode> {
    db.with(|c| org::update_topic(c, id, &update))
}

#[tauri::command]
pub async fn list_collections(
    db: State<'_, DbState>,
    include_archived: Option<bool>,
) -> AppResult<Vec<TreeNode>> {
    db.with(|c| org::list_collections(c, include_archived.unwrap_or(false)))
}

#[tauri::command]
pub async fn create_collection(db: State<'_, DbState>, input: NodeInput) -> AppResult<TreeNode> {
    db.with(|c| org::create_collection(c, &input))
}

#[tauri::command]
pub async fn update_collection(
    db: State<'_, DbState>,
    id: i64,
    update: NodeUpdate,
) -> AppResult<TreeNode> {
    db.with(|c| org::update_collection(c, id, &update))
}

#[tauri::command]
pub async fn set_collection_items(
    db: State<'_, DbState>,
    collection_id: i64,
    item_ids: Vec<i64>,
) -> AppResult<Vec<ItemSummary>> {
    db.with(|c| org::set_collection_items(c, collection_id, &item_ids))
}

#[tauri::command]
pub async fn list_tags(db: State<'_, DbState>) -> AppResult<Vec<Tag>> {
    db.with(|c| org::list_tags(c))
}

#[tauri::command]
pub async fn rename_tag(db: State<'_, DbState>, id: i64, name: String) -> AppResult<Vec<Tag>> {
    db.with(|c| org::rename_tag(c, id, &name))
}

#[tauri::command]
pub async fn merge_tags(
    db: State<'_, DbState>,
    source_id: i64,
    target_id: i64,
) -> AppResult<Vec<Tag>> {
    db.with(|c| org::merge_tags(c, source_id, target_id))
}

#[tauri::command]
pub async fn set_item_favorite(
    db: State<'_, DbState>,
    id: i64,
    favorite: bool,
) -> AppResult<ItemSummary> {
    db.with(|c| org::set_favorite(c, id, favorite))
}

#[tauri::command]
pub async fn list_recent_items(
    db: State<'_, DbState>,
    limit: Option<u32>,
) -> AppResult<Vec<ItemSummary>> {
    db.with(|c| org::list_recent(c, limit.unwrap_or(20)))
}

#[cfg(test)]
mod tests {
    use serde_json::json;
    use tauri::ipc::{CallbackFn, InvokeBody};
    use tauri::test::{mock_builder, mock_context, noop_assets, INVOKE_KEY};
    use tauri::webview::InvokeRequest;
    use tauri::Manager;

    fn invoke(
        w: &tauri::WebviewWindow<tauri::test::MockRuntime>,
        cmd: &str,
        body: serde_json::Value,
    ) -> Result<serde_json::Value, serde_json::Value> {
        tauri::test::get_ipc_response(
            w,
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
    fn ipc_round_trip_for_search_and_organization() {
        let app = mock_builder()
            .invoke_handler(tauri::generate_handler![
                crate::commands::knowledge::create_knowledge_item,
                crate::commands::knowledge::list_card_types,
                super::search_knowledge,
                super::create_topic,
                super::update_topic,
                super::list_topics,
                super::set_item_favorite,
                super::list_recent_items,
            ])
            .build(mock_context(noop_assets()))
            .unwrap();
        app.manage(crate::db::DbState::ready(
            crate::db::open_in_memory().unwrap(),
        ));
        let w = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .unwrap();
        let types = invoke(&w, "list_card_types", json!({ "domainId": "history" })).unwrap();
        let event = types
            .as_array()
            .unwrap()
            .iter()
            .find(|t| t["key"] == "event")
            .unwrap()["id"]
            .clone();
        let roma = invoke(
            &w,
            "create_topic",
            json!({ "input": { "name": "Roma", "domainId": "history" } }),
        )
        .unwrap();
        let item = invoke(
            &w,
            "create_knowledge_item",
            json!({ "input": { "title": "Batalla de Maratón", "domainId": "history", "cardTypeId": event, "topicIds": [roma["id"]] } }),
        )
        .unwrap();
        let r = invoke(
            &w,
            "search_knowledge",
            json!({ "query": { "text": "maraton", "topicId": roma["id"] } }),
        )
        .unwrap();
        assert_eq!(r["total"], 1);
        assert_eq!(r["items"][0]["title"], "Batalla de Maratón");
        assert!(r["items"][0]["snippet"].as_str().unwrap().contains('\u{2}'));
        let moved = invoke(
            &w,
            "update_topic",
            json!({ "id": roma["id"], "update": { "parentId": null, "name": "Roma antigua" } }),
        )
        .unwrap();
        assert_eq!(moved["name"], "Roma antigua");
        let fav = invoke(
            &w,
            "set_item_favorite",
            json!({ "id": item["id"], "favorite": true }),
        )
        .unwrap();
        assert_eq!(fav["isFavorite"], true);
        let recent = invoke(&w, "list_recent_items", json!({})).unwrap();
        assert_eq!(recent.as_array().unwrap().len(), 1);
        let topics = invoke(&w, "list_topics", json!({})).unwrap();
        assert_eq!(topics[0]["itemCount"], 1);
    }
}
