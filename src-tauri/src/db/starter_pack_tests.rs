use super::*;
use crate::db::{self, knowledge as kn};
use crate::domain::knowledge::ItemInput;
use crate::domain::starter_pack::{quality_problems, validate};

fn fresh() -> Connection {
    db::open_in_memory().unwrap()
}

fn module_sel(domain: &str, keys: &[&str]) -> StarterSelection {
    StarterSelection {
        domain_id: Some(domain.into()),
        module_keys: keys.iter().map(|k| k.to_string()).collect(),
    }
}

fn import(conn: &mut Connection, sel: &StarterSelection) -> ImportSummary {
    let p = prepare(conn, sel).unwrap();
    commit(conn, &p, &[]).unwrap()
}

fn domain<'a>(path: &'a StarterPath, id: &str) -> &'a DomainPath {
    path.domains.iter().find(|d| d.domain_id == id).unwrap()
}

#[test]
fn bundled_packs_are_valid_and_meet_the_content_rules() {
    let conn = fresh();
    assert_eq!(packs().len(), BUNDLED.len(), "every bundled file parses");
    for (id, text) in BUNDLED {
        let pack = sp::parse_pack(text).unwrap();
        assert_eq!(pack.domain_id, *id);
        let types: BTreeSet<String> = conn
            .prepare("SELECT key FROM knowledge_card_type WHERE domain_id = ?1")
            .unwrap()
            .query_map([id], |r| r.get(0))
            .unwrap()
            .collect::<Result<_, _>>()
            .unwrap();
        let options: BTreeSet<String> = conn
            .prepare("SELECT key FROM domain_option WHERE domain_id = ?1")
            .unwrap()
            .query_map([id], |r| r.get(0))
            .unwrap()
            .collect::<Result<_, _>>()
            .unwrap();
        assert_eq!(
            validate(&pack, &types, &options),
            Vec::<String>::new(),
            "{id}"
        );
        assert_eq!(quality_problems(&pack, text), Vec::<String>::new(), "{id}");
    }
}

#[test]
fn core_pack_covers_the_module_map() {
    let shape: Vec<(String, usize, usize)> = packs()
        .iter()
        .map(|p| {
            let cards = p.modules.iter().map(|m| m.cards.len()).sum();
            (p.domain_id.clone(), p.modules.len(), cards)
        })
        .collect();
    assert_eq!(
        shape,
        [
            ("english".to_string(), 12, 120),
            ("history".into(), 33, 132),
            ("rhetoric".into(), 8, 64),
            ("humor".into(), 7, 49)
        ]
    );
    let history = packs().iter().find(|p| p.domain_id == "history").unwrap();
    let eras: BTreeSet<&str> = history
        .modules
        .iter()
        .filter_map(|m| m.era.as_deref())
        .collect();
    assert_eq!(eras.len(), 11);
    let english = packs().iter().find(|p| p.domain_id == "english").unwrap();
    let bands: Vec<(u8, u8)> = english
        .modules
        .iter()
        .map(|m| sp::level_band(m.level.as_deref().unwrap()).unwrap())
        .collect();
    assert!(
        bands.windows(2).all(|w| w[0].0 <= w[1].0),
        "English goes from lower to higher level"
    );
}

#[test]
fn first_use_recommends_module_one_everywhere() {
    let conn = fresh();
    let path = get_path(&conn).unwrap();
    assert!(path.library_empty);
    assert_eq!(path.domains.len(), 4);
    for d in &path.domains {
        let next = d.next.as_ref().unwrap();
        assert_eq!(next.key, d.modules[0].key, "{}", d.domain_id);
        assert!(d.modules.iter().all(|m| !m.imported));
    }
}

#[test]
fn importing_a_module_creates_cards_topics_and_path_order_without_evidence() {
    let mut conn = fresh();
    let key = "hi-03-07"; // Roma · Monarquía y República
    let s = import(&mut conn, &module_sel("history", &[key]));
    assert_eq!(s.created, 4);
    let ev: i64 = conn
        .query_row("SELECT count(*) FROM knowledge_evidence", [], |r| r.get(0))
        .unwrap();
    assert_eq!(ev, 0);
    let statuses: Vec<String> = conn
        .prepare("SELECT DISTINCT status FROM knowledge_item")
        .unwrap()
        .query_map([], |r| r.get(0))
        .unwrap()
        .collect::<Result<_, _>>()
        .unwrap();
    assert_eq!(statuses, ["captured"]);
    let orders: Vec<i64> = conn
        .prepare("SELECT card_order FROM starter_pack_item ORDER BY card_order")
        .unwrap()
        .query_map([], |r| r.get(0))
        .unwrap()
        .collect::<Result<_, _>>()
        .unwrap();
    assert_eq!(orders, [1, 2, 3, 4]);
    let path = get_path(&conn).unwrap();
    let h = domain(&path, "history");
    let m = h.modules.iter().find(|m| m.key == key).unwrap();
    assert!(m.imported && m.topic_id.is_some());
    assert_eq!(m.pending_new, 4);
    assert_eq!(m.status_counts.get("captured"), Some(&4));
    // A module in progress is recommended even if module 1 is not imported.
    assert_eq!(h.next.as_ref().unwrap().key, key);
    assert_eq!(h.next.as_ref().unwrap().rule, "in_progress");
    // The import is kept like any other one.
    let imports = imp::list_imports(&conn).unwrap();
    assert!(imports[0].file_name.starts_with("starter-pack/core@"));
}

#[test]
fn an_existing_card_is_linked_not_duplicated() {
    let mut conn = fresh();
    let type_id: i64 = conn
        .query_row(
            "SELECT id FROM knowledge_card_type WHERE domain_id = 'english' AND key = 'phrasal_verb'",
            [],
            |r| r.get(0),
        )
        .unwrap();
    let mine = kn::create_item(
        &mut conn,
        &ItemInput {
            title: "Give up".into(),
            domain_id: "english".into(),
            card_type_id: type_id,
            ..Default::default()
        },
    )
    .unwrap()
    .id;
    let p = prepare(&conn, &module_sel("english", &["en-05-phrasal-1"])).unwrap();
    let preview = p.pending.preview("x");
    let dup = preview.cards.iter().find(|c| c.title == "give up").unwrap();
    assert!(dup.duplicate.is_some());
    let s = commit(&mut conn, &p, &[]).unwrap();
    assert_eq!((s.created, s.skipped_duplicate), (9, 1));
    let linked: (i64, bool) = conn
        .query_row(
            "SELECT item_id, linked_existing FROM starter_pack_item WHERE uid = 'starter-core-en-05-02'",
            [],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap();
    assert_eq!(linked, (mine, true));
}

#[test]
fn reimporting_the_same_module_creates_nothing() {
    let mut conn = fresh();
    import(&mut conn, &module_sel("humor", &["hu-01-anatomy"]));
    let s = import(&mut conn, &module_sel("humor", &["hu-01-anatomy"]));
    assert_eq!((s.created, s.skipped_duplicate), (0, 7));
}

#[test]
fn whole_pack_import_and_starter_tables_are_append_only() {
    let mut conn = fresh();
    let s = import(&mut conn, &StarterSelection::default());
    assert_eq!(s.created, 365);
    assert!(conn.execute("DELETE FROM starter_pack_item", []).is_err());
    assert!(conn
        .execute("UPDATE starter_pack_import SET module_key = 'x'", [])
        .is_err());
    let path = get_path(&conn).unwrap();
    assert!(path
        .domains
        .iter()
        .all(|d| d.modules.iter().all(|m| m.imported)));
}

#[test]
fn unknown_module_or_missing_domain_is_a_validation_error() {
    let conn = fresh();
    assert!(prepare(&conn, &module_sel("history", &["nope"])).is_err());
    let sel = StarterSelection {
        domain_id: None,
        module_keys: vec!["hi-01-01".into()],
    };
    assert!(prepare(&conn, &sel).is_err());
    assert!(module_cards("english", "nope").is_err());
    assert_eq!(module_cards("english", "en-01-survival").unwrap().len(), 10);
}

#[test]
fn profile_affinity_picks_rome_after_the_base_module() {
    let mut conn = fresh();
    for (key, imp) in [("roman", 5), ("medieval", 2)] {
        conn.execute(
            "INSERT INTO user_domain_option (domain_id, option_id, importance)
             SELECT 'history', id, ?2 FROM domain_option WHERE domain_id = 'history' AND key = ?1",
            params![key, imp],
        )
        .unwrap();
    }
    // Module 1 (base) imported and studied.
    import(&mut conn, &module_sel("history", &["hi-01-01"]));
    let ids: Vec<i64> = conn
        .prepare("SELECT item_id FROM starter_pack_item")
        .unwrap()
        .query_map([], |r| r.get(0))
        .unwrap()
        .collect::<Result<_, _>>()
        .unwrap();
    for id in ids {
        kn::record_evidence(
            &mut conn,
            &kn::EvidenceInput {
                item_id: id,
                kind: "practice".into(),
                outcome: None,
                notes: String::new(),
                occurred_at: "2026-12-01T10:00:00Z".into(),
                corrects_id: None,
            },
        )
        .unwrap();
    }
    let path = get_path(&conn).unwrap();
    let next = domain(&path, "history").next.clone().unwrap();
    assert_eq!(next.rule, "affinity");
    assert!(next.title.starts_with("Roma"), "{next:?}");
    assert!(next.reason.contains("importancia 5"), "{next:?}");
}

#[test]
fn english_level_marks_lower_modules_as_optional() {
    let conn = fresh();
    conn.execute(
        "INSERT INTO learning_goal (domain_id, skill_key, framework, current_level, target_level) VALUES ('english', NULL, 'cefr', 'B1', 'B2')",
        [],
    )
    .unwrap();
    let path = get_path(&conn).unwrap();
    let en = domain(&path, "english");
    let below: Vec<&str> = en
        .modules
        .iter()
        .filter(|m| m.below_level)
        .map(|m| m.level.as_deref().unwrap())
        .collect();
    assert!(
        below.iter().all(|l| l.starts_with('A') && !l.contains('B')),
        "{below:?}"
    );
    assert!(!below.is_empty());
    // Module 1 is base, but below the level: the first B1 module comes next.
    let next = en.next.as_ref().unwrap();
    let m = en.modules.iter().find(|m| m.key == next.key).unwrap();
    assert!(
        m.level.as_deref().unwrap().starts_with("A2–B1")
            || m.level.as_deref().unwrap().starts_with('B')
    );
}

#[test]
fn plan_info_reports_current_and_next_module() {
    let mut conn = fresh();
    let info = plan_info(&conn, "rhetoric").unwrap().unwrap();
    assert_eq!(info.current, None);
    assert_eq!(info.unimported.as_ref().map(|u| u.1), Some(1));
    import(&mut conn, &module_sel("rhetoric", &["rh-01-foundations"]));
    let info = plan_info(&conn, "rhetoric").unwrap().unwrap();
    let (topic, title, order, pending) = info.current.unwrap();
    assert!(topic.is_some());
    assert_eq!((title.as_str(), order, pending), ("Fundamentos", 1, 8));
    assert_eq!(info.unimported, None);
}

#[test]
fn focus_scope_puts_path_cards_first_in_path_order() {
    let mut conn = fresh();
    let type_id: i64 = conn
        .query_row(
            "SELECT id FROM knowledge_card_type WHERE domain_id = 'humor' AND key = 'joke'",
            [],
            |r| r.get(0),
        )
        .unwrap();
    let own = kn::create_item(
        &mut conn,
        &ItemInput {
            title: "Mi chiste".into(),
            domain_id: "humor".into(),
            card_type_id: type_id,
            ..Default::default()
        },
    )
    .unwrap()
    .id;
    import(&mut conn, &module_sel("humor", &["hu-02-structures"]));
    import(&mut conn, &module_sel("humor", &["hu-01-anatomy"]));
    let ids = crate::db::focus::domain_item_ids(&conn, "humor").unwrap();
    let uid = |id: i64| -> String {
        conn.query_row("SELECT uid FROM knowledge_item WHERE id = ?1", [id], |r| {
            r.get(0)
        })
        .unwrap()
    };
    assert_eq!(uid(ids[0]), "starter-core-hu-01-01");
    assert_eq!(uid(ids[7]), "starter-core-hu-02-01");
    assert_eq!(*ids.last().unwrap(), own);
}
