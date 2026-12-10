//! IPC commands for the methodology registry (read-only).
use tauri::State;

use crate::db::methodology::{self as repo, DomainRegistry};
use crate::db::DbState;
use crate::domain::methodology::EvidenceReference;
use crate::error::AppResult;

#[tauri::command]
pub async fn get_methodology_registry(
    db: State<'_, DbState>,
    domain_id: String,
) -> AppResult<DomainRegistry> {
    db.with(|c| repo::registry_for_domain(c, &domain_id))
}

#[tauri::command]
pub async fn list_evidence_references(db: State<'_, DbState>) -> AppResult<Vec<EvidenceReference>> {
    db.with(|c| repo::list_references(c))
}
