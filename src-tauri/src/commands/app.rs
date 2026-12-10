use serde::Serialize;
use tauri::State;

use crate::db::{self, DbState};
use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub app_version: String,
    pub schema_version: i64,
}

pub fn app_info_impl(conn: &rusqlite::Connection, app_version: &str) -> AppResult<AppInfo> {
    Ok(AppInfo {
        app_version: app_version.to_string(),
        schema_version: db::schema_version(conn)?,
    })
}

/// Diagnostic command: app version and database schema version.
#[tauri::command]
pub async fn app_info(app: tauri::AppHandle, db: State<'_, DbState>) -> AppResult<AppInfo> {
    let conn = db
        .lock()
        .map_err(|_| AppError::Internal("database lock poisoned".into()))?;
    app_info_impl(&conn, &app.package_info().version.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_versions() {
        let conn = crate::db::open_in_memory().unwrap();
        let info = app_info_impl(&conn, "0.1.0").unwrap();
        assert_eq!(info.app_version, "0.1.0");
        assert_eq!(
            info.schema_version as usize,
            crate::db::migrations::latest_version()
        );
    }
}
