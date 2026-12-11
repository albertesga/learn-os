//! IPC commands of the starter path ("Ruta de inicio"). The pack is compiled into the binary:
//! no file-system, dialog or resource permission is involved.
use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;

use tauri::State;

use crate::db::knowledge_import::{CardDecision, ImportPreview, ImportSummary};
use crate::db::starter_pack::{
    self as sp, ModuleCard, PendingStarter, StarterPath, StarterSelection,
};
use crate::db::DbState;
use crate::error::{AppError, AppResult};

/// Starter previews waiting for confirmation, in memory only.
#[derive(Default)]
pub struct StarterPreviews {
    pending: Mutex<HashMap<String, PendingStarter>>,
    counter: AtomicU64,
}

impl StarterPreviews {
    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashMap<String, PendingStarter>>> {
        self.pending
            .lock()
            .map_err(|_| AppError::Internal("starter state poisoned".into()))
    }

    pub fn insert(&self, p: PendingStarter) -> AppResult<ImportPreview> {
        let id = format!("starter-{}", self.counter.fetch_add(1, Ordering::Relaxed));
        let preview = p.pending.preview(&id);
        let mut map = self.lock()?;
        map.retain(|_, p| !p.pending.expired());
        map.insert(id, p);
        Ok(preview)
    }

    pub fn take(&self, id: &str) -> AppResult<PendingStarter> {
        match self.lock()?.remove(id) {
            Some(p) if !p.pending.expired() => Ok(p),
            _ => Err(AppError::NotFound(
                "La vista previa ha caducado. Vuelve a empezar.".into(),
            )),
        }
    }
}

#[tauri::command]
pub async fn starter_path_get(db: State<'_, DbState>) -> AppResult<StarterPath> {
    db.with(|c| sp::get_path(c))
}

#[tauri::command]
pub async fn starter_module_cards(
    domain_id: String,
    module_key: String,
) -> AppResult<Vec<ModuleCard>> {
    sp::module_cards(&domain_id, &module_key)
}

#[tauri::command]
pub async fn starter_pack_preview(
    db: State<'_, DbState>,
    previews: State<'_, StarterPreviews>,
    selection: StarterSelection,
) -> AppResult<ImportPreview> {
    if selection.module_keys.len() > 200 {
        return Err(AppError::validation("Demasiados módulos"));
    }
    let p = db.with(|c| sp::prepare(c, &selection))?;
    previews.insert(p)
}

#[tauri::command]
pub async fn starter_pack_import(
    db: State<'_, DbState>,
    previews: State<'_, StarterPreviews>,
    preview_id: String,
    decisions: Vec<CardDecision>,
) -> AppResult<ImportSummary> {
    if decisions.len() > crate::domain::knowledge_import::MAX_CARDS {
        return Err(AppError::validation("Demasiadas decisiones"));
    }
    let p = previews.take(&preview_id)?;
    db.with(|c| sp::commit(c, &p, &decisions))
}

#[tauri::command]
pub async fn starter_pack_cancel(
    previews: State<'_, StarterPreviews>,
    preview_id: String,
) -> AppResult<()> {
    let _ = previews.take(&preview_id);
    Ok(())
}
