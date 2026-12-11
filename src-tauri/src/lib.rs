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
        // The opener is used from Rust only (open_source_url); the webview gets no opener
        // permission and no injected link handler.
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
        .manage(commands::import::ImportPreviews::default())
        .manage(commands::video::PickedVideos::default())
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
            commands::focus::get_focus_setup,
            commands::focus::get_focus_daily_plan,
            commands::focus::list_review_queue,
            commands::focus::preview_focus_plan,
            commands::focus::start_focus_session,
            commands::focus::get_open_focus_session,
            commands::focus::get_focus_session,
            commands::focus::record_focus_event,
            commands::focus::save_focus_notes,
            commands::focus::list_focus_scope_items,
            commands::focus::mark_focus_item,
            commands::focus::complete_focus_session,
            commands::focus::list_focus_sessions,
            commands::graph::get_graph,
            commands::graph::create_graph_link,
            commands::graph::update_graph_link,
            commands::graph::remove_graph_link,
            commands::graph::get_graph_link_history,
            commands::calendar::get_calendar,
            commands::calendar::list_entry_kinds,
            commands::calendar::create_calendar_entry,
            commands::calendar::update_calendar_entry,
            commands::calendar::set_entry_status,
            commands::calendar::move_calendar_entry,
            commands::calendar::get_entry_events,
            commands::calendar::get_session_max_minutes,
            commands::calendar::set_session_max_minutes,
            commands::calendar::add_rest_day,
            commands::calendar::remove_rest_day,
            commands::goals::list_goals,
            commands::goals::get_goal,
            commands::goals::save_goal,
            commands::goals::set_goal_status,
            commands::goals::set_milestone_done,
            commands::goals::add_goal_check,
            commands::goals::void_goal_check,
            commands::goals::get_goal_history,
            commands::goals::list_goal_templates,
            commands::retrieval::list_retrieval_prompts,
            commands::retrieval::create_retrieval_prompt,
            commands::retrieval::update_retrieval_prompt,
            commands::retrieval::archive_retrieval_prompt,
            commands::retrieval::regenerate_retrieval_prompts,
            commands::retrieval::list_prompt_templates,
            commands::review::get_review_queue,
            commands::review::record_review,
            commands::review::preview_review_intervals,
            commands::review::correct_review,
            commands::review::postpone_reviews,
            commands::review::set_card_review_date,
            commands::review::set_card_review_priority,
            commands::review::get_prompt_history,
            commands::review::get_card_memory,
            commands::review::get_review_settings,
            commands::review::update_review_settings,
            commands::review::list_consolidation_policies,
            commands::review::update_consolidation_policy,
            commands::skills::list_practice_skills,
            commands::skills::list_skill_plans,
            commands::skills::create_skill_plan,
            commands::skills::update_skill_plan,
            commands::skills::set_skill_plan_status,
            commands::skills::get_skill_queue,
            commands::skills::get_skill_plan_history,
            commands::skills::log_prompt_practice,
            commands::skills::get_prompt_practices,
            commands::skills::get_skill_settings,
            commands::skills::update_skill_settings,
            commands::sources::list_learning_sources,
            commands::sources::get_learning_source,
            commands::sources::create_learning_source,
            commands::sources::update_learning_source,
            commands::sources::set_source_archived,
            commands::sources::add_source_excerpt,
            commands::sources::add_video_timestamp,
            commands::sources::add_source_attachment,
            commands::sources::set_source_part_archived,
            commands::sources::link_source_to_item,
            commands::sources::open_source_url,
            commands::sources::generate_candidates,
            commands::sources::list_candidates,
            commands::sources::add_manual_candidate,
            commands::sources::prepare_card_from_candidate,
            commands::sources::approve_candidate,
            commands::sources::set_candidate_rejected,
            commands::video::get_video_player,
            commands::video::create_video_source,
            commands::video::update_video_source,
            commands::video::add_video_marker,
            commands::video::get_youtube_embed,
            commands::video::pick_local_video,
            commands::video::prepare_local_video,
            commands::video::open_local_video,
            commands::video::open_video_at,
            commands::transcripts::pick_transcript_file,
            commands::transcripts::add_transcript,
            commands::transcripts::get_transcripts,
            commands::transcripts::create_excerpt_from_segments,
            commands::video_sessions::get_video_setup,
            commands::video_sessions::start_video_session,
            commands::video_sessions::get_open_video_session,
            commands::video_sessions::get_video_session,
            commands::video_sessions::video_session_event,
            commands::video_sessions::touch_video_session,
            commands::video_sessions::set_video_pause_mode,
            commands::video_sessions::next_video_prompt,
            commands::video_sessions::resolve_video_prompt,
            commands::video_sessions::add_video_note,
            commands::video_sessions::set_video_note_archived,
            commands::video_sessions::record_video_activity,
            commands::video_sessions::save_activity_self_check,
            commands::video_sessions::set_prediction_outcome,
            commands::video_sessions::finish_video_session,
            commands::video_consolidation::get_video_consolidation,
            commands::video_consolidation::confirm_video_concepts,
            commands::video_consolidation::generate_video_candidates,
            commands::video_consolidation::verify_video_note,
            commands::video_consolidation::list_pending_verification,
            commands::video_consolidation::schedule_video_follow_up,
            commands::video_consolidation::list_due_video_follow_ups,
            commands::video_consolidation::get_video_follow_up,
            commands::video_consolidation::complete_video_follow_up,
            commands::video_consolidation::list_video_sessions,
            commands::capture::create_capture,
            commands::capture::update_capture,
            commands::capture::list_captures,
            commands::capture::get_capture,
            commands::capture::postpone_capture,
            commands::capture::reactivate_capture,
            commands::capture::set_capture_archived,
            commands::capture::delete_capture,
            commands::capture::create_source_from_capture,
            commands::capture::list_capture_duplicates,
            commands::capture::merge_captures,
            commands::capture::prepare_card_from_capture,
            commands::capture::create_knowledge_item_from_capture,
        ])
        .run(tauri::generate_context!())
        .unwrap_or_else(|e| {
            eprintln!("error while running LEARN OS: {e}");
            std::process::exit(1);
        });
}
