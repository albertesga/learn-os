pub mod commands;
pub mod db;
pub mod domain;
pub mod error;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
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
        ])
        .run(tauri::generate_context!())
        .unwrap_or_else(|e| {
            eprintln!("error while running LEARN OS: {e}");
            std::process::exit(1);
        });
}
