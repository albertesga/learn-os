//! IPC commands of the bundled documentary catalog, compiled into the binary.
use tauri::{AppHandle, State};
use tauri_plugin_opener::OpenerExt;

use crate::db::DbState;
use crate::domain::documentary::{catalog, offered_on, Catalog};
use crate::error::{AppError, AppResult};

#[tauri::command]
pub async fn documentaries_list(db: State<'_, DbState>) -> AppResult<Catalog> {
    let today: String =
        db.with(|c| Ok(c.query_row("SELECT date('now', 'localtime')", [], |r| r.get(0))?))?;
    catalog()
        .map(|c| offered_on(c, &today))
        .map_err(AppError::Internal)
}

/// Opens the FilmAffinity page of a bundled documentary in the system browser. Takes the key, never a
/// URL: only the pages of the catalog can be opened.
#[tauri::command]
pub async fn documentary_open_page(app: AppHandle, key: String) -> AppResult<()> {
    let page = catalog()
        .map_err(AppError::Internal)?
        .items
        .iter()
        .find(|d| d.key == key)
        .and_then(|d| d.filmaffinity.as_ref())
        .ok_or_else(|| AppError::validation("Este documental no tiene ficha"))?;
    app.opener()
        .open_url(page.url.clone(), None::<&str>)
        .map_err(|e| AppError::Internal(format!("No se pudo abrir el navegador: {e}")))
}
