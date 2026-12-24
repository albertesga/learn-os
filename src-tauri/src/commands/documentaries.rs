//! IPC command of the bundled documentary catalog: read only, compiled into the binary.
use crate::domain::documentary::{catalog, Catalog};
use crate::error::{AppError, AppResult};

#[tauri::command]
pub async fn documentaries_list() -> AppResult<Catalog> {
    catalog().cloned().map_err(AppError::Internal)
}
