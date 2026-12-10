pub mod commands;
pub mod db;
pub mod domain;
pub mod error;

use std::sync::Mutex;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let conn = db::open(&dir.join(db::DB_FILE_NAME))?;
            app.manage::<db::DbState>(Mutex::new(conn));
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
