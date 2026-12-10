use serde::Deserialize;
use tauri::State;

use crate::db::profile::{self, SaveResult, SnapshotMeta};
use crate::db::DbState;
use crate::domain::profile::{DomainOption, LearningDomain, LearningProfile, SaveProfileInput};
use crate::error::{AppError, AppResult};

fn lock(db: &DbState) -> AppResult<std::sync::MutexGuard<'_, rusqlite::Connection>> {
    db.lock()
        .map_err(|_| AppError::Internal("database lock poisoned".into()))
}

#[tauri::command]
pub async fn get_learning_profile(db: State<'_, DbState>) -> AppResult<LearningProfile> {
    let conn = lock(&db)?;
    profile::load(&conn)
}

#[tauri::command]
pub async fn save_learning_profile(
    db: State<'_, DbState>,
    input: SaveProfileInput,
) -> AppResult<SaveResult> {
    let mut conn = lock(&db)?;
    profile::save(&mut conn, &input)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewDomainInput {
    pub name: String,
}

#[tauri::command]
pub async fn create_custom_domain(
    db: State<'_, DbState>,
    input: NewDomainInput,
) -> AppResult<LearningDomain> {
    let mut conn = lock(&db)?;
    profile::create_custom_domain(&mut conn, &input.name)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewOptionInput {
    pub domain_id: String,
    pub group_key: String,
    pub label: String,
}

#[tauri::command]
pub async fn add_domain_option(
    db: State<'_, DbState>,
    input: NewOptionInput,
) -> AppResult<DomainOption> {
    let mut conn = lock(&db)?;
    profile::add_domain_option(&mut conn, &input.domain_id, &input.group_key, &input.label)
}

#[tauri::command]
pub async fn list_profile_snapshots(
    db: State<'_, DbState>,
    limit: Option<u32>,
) -> AppResult<Vec<SnapshotMeta>> {
    let conn = lock(&db)?;
    profile::list_snapshots(&conn, limit.unwrap_or(50))
}

#[cfg(test)]
mod tests {
    use std::sync::Mutex;

    use tauri::ipc::{CallbackFn, InvokeBody};
    use tauri::test::{mock_builder, mock_context, noop_assets, INVOKE_KEY};
    use tauri::webview::InvokeRequest;
    use tauri::Manager;

    fn app() -> tauri::App<tauri::test::MockRuntime> {
        let app = mock_builder()
            .invoke_handler(tauri::generate_handler![
                super::get_learning_profile,
                super::save_learning_profile,
                super::create_custom_domain,
                super::add_domain_option,
                super::list_profile_snapshots,
            ])
            .build(mock_context(noop_assets()))
            .unwrap();
        app.manage::<crate::db::DbState>(Mutex::new(crate::db::open_in_memory().unwrap()));
        app
    }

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
                url: "tauri://localhost".parse().unwrap(),
                body: InvokeBody::Json(body),
                headers: Default::default(),
                invoke_key: INVOKE_KEY.to_string(),
            },
        )
        .map(|b| b.deserialize::<serde_json::Value>().unwrap())
    }

    #[test]
    fn ipc_round_trip_for_profile_commands() {
        let app = app();
        let webview = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .unwrap();

        let profile = invoke(&webview, "get_learning_profile", serde_json::json!({})).unwrap();
        assert_eq!(profile["catalog"].as_array().unwrap().len(), 4);
        assert_eq!(profile["onboardingStep"], 0);

        let mut data = profile["data"].clone();
        data["profile"]["nickname"] = "Tito".into();
        data["domainConfigs"][0]["isSelected"] = true.into();
        data["domainConfigs"][0]["priorityRank"] = 1.into();
        let saved = invoke(
            &webview,
            "save_learning_profile",
            serde_json::json!({ "input": { "data": data, "completedStep": 2, "complete": false } }),
        )
        .unwrap();
        assert_eq!(saved["profile"]["onboardingStep"], 2);
        assert_eq!(saved["warnings"], serde_json::json!([]));

        data["sessions"][0]["defaultMinutes"] = 30.into();
        let err = invoke(
            &webview,
            "save_learning_profile",
            serde_json::json!({ "input": { "data": data, "completedStep": 2, "complete": false } }),
        )
        .unwrap_err();
        assert_eq!(err["kind"], "validation");
        assert_eq!(err["issues"][0]["path"], "sessions.0.defaultMinutes");

        let dom = invoke(
            &webview,
            "create_custom_domain",
            serde_json::json!({ "input": { "name": "Filosofía" } }),
        )
        .unwrap();
        assert_eq!(dom["id"], "filosofia");
        let dup = invoke(
            &webview,
            "create_custom_domain",
            serde_json::json!({ "input": { "name": "filosofía" } }),
        )
        .unwrap_err();
        assert_eq!(dup["kind"], "validation");

        let opt = invoke(
            &webview,
            "add_domain_option",
            serde_json::json!({ "input": { "domainId": "history", "groupKey": "topic", "label": "Imperio otomano" } }),
        )
        .unwrap();
        assert_eq!(opt["groupKey"], "topic");

        let snaps = invoke(
            &webview,
            "list_profile_snapshots",
            serde_json::json!({ "limit": 10 }),
        )
        .unwrap();
        assert_eq!(snaps.as_array().unwrap().len(), 1);
    }
}
