//! IPC commands of the knowledge graph: thin wrappers over `db::graph`.
use tauri::State;

use crate::db::graph::{self as repo, Graph, GraphFilter, LinkHistory, LinkInput, LinkUpdate};
use crate::db::DbState;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_graph(db: State<'_, DbState>, filter: GraphFilter) -> AppResult<Graph> {
    db.with(|c| repo::get_graph(c, &filter))
}

#[tauri::command]
pub async fn create_graph_link(db: State<'_, DbState>, input: LinkInput) -> AppResult<i64> {
    db.with(|c| repo::create_link(c, &input))
}

#[tauri::command]
pub async fn update_graph_link(
    db: State<'_, DbState>,
    id: i64,
    input: LinkUpdate,
) -> AppResult<()> {
    db.with(|c| repo::update_link(c, id, &input))
}

#[tauri::command]
pub async fn remove_graph_link(db: State<'_, DbState>, id: i64) -> AppResult<()> {
    db.with(|c| repo::remove_link(c, id))
}

#[tauri::command]
pub async fn get_graph_link_history(
    db: State<'_, DbState>,
    id: i64,
) -> AppResult<Vec<LinkHistory>> {
    db.with(|c| repo::link_history(c, id))
}
