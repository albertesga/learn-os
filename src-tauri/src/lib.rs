pub mod commands;
pub mod db;
pub mod domain;
pub mod error;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Dialogs are opened from Rust only; the webview gets no dialog permission.
        .plugin(tauri_plugin_dialog::init())
        .manage(commands::import::ImportPreviews::default())
        .setup(|app| {
            // A database failure is reported in the UI (every command returns it) instead of crashing.
            let state = app
                .path()
                .app_data_dir()
                .map_err(|e| e.to_string())
                .and_then(|dir| {
                    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
                    db::open(&dir.join(db::DB_FILE_NAME)).map_err(|e| e.to_string())
                })
                .map(db::DbState::ready)
                .unwrap_or_else(|e| {
                    eprintln!("[learn-os] database startup failed: {e}");
                    db::DbState::failed(e)
                });
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::app::app_info,
            commands::profile::get_learning_profile,
            commands::profile::save_learning_profile,
            commands::profile::create_custom_domain,
            commands::profile::add_domain_option,
            commands::profile::list_profile_snapshots,
            commands::knowledge::list_card_types,
            commands::knowledge::create_card_type,
            commands::knowledge::update_card_type,
            commands::knowledge::list_knowledge_items,
            commands::knowledge::get_knowledge_item,
            commands::knowledge::create_knowledge_item,
            commands::knowledge::update_knowledge_item,
            commands::knowledge::set_item_archived,
            commands::knowledge::list_item_versions,
            commands::knowledge::get_item_version,
            commands::knowledge::restore_item_version,
            commands::knowledge::list_sources,
            commands::knowledge::record_evidence,
            commands::knowledge::record_application,
            commands::knowledge::change_item_status,
            commands::knowledge::list_status_history,
            commands::organization::search_knowledge,
            commands::organization::list_topics,
            commands::organization::create_topic,
            commands::organization::update_topic,
            commands::organization::list_collections,
            commands::organization::create_collection,
            commands::organization::update_collection,
            commands::organization::set_collection_items,
            commands::organization::list_tags,
            commands::organization::rename_tag,
            commands::organization::merge_tags,
            commands::organization::set_item_favorite,
            commands::organization::list_recent_items,
            commands::import::pick_import_file,
            commands::import::commit_import,
            commands::import::cancel_import,
            commands::import::list_imports,
            commands::import::get_import_record,
            commands::import::check_duplicates,
            commands::import::export_knowledge,
            commands::methodology::get_methodology_registry,
            commands::methodology::list_evidence_references,
            commands::practice::generate_exercise,
            commands::practice::submit_practice_attempt,
            commands::practice::reveal_exercise_feedback,
            commands::practice::list_practice_attempts,
            commands::practice::get_capability_summary,
            commands::practice::list_portfolio,
        ])
        .run(tauri::generate_context!())
        .unwrap_or_else(|e| {
            eprintln!("error while running LEARN OS: {e}");
            std::process::exit(1);
        });
}
