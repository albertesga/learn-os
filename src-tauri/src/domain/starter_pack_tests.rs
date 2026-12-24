use super::*;

fn card(uid: &str) -> Value {
    serde_json::json!({
        "uid": uid, "type": "event", "title": format!("Tarjeta {uid}"),
        "definition": "Def.", "explanation": "Expl.",
        "examples": [{"text": "Ejemplo"}],
        "questions": [{"q": "¿Qué?", "a": "Esto"}, {"q": "¿Cuándo?", "a": "Entonces"}],
        "date": {"start": {"year": -509}, "precision": "year", "certainty": "approximate"},
        "sources": [{"title": "Ref", "url": "https://example.org/a"}]
    })
}

fn module(key: &str, order: u32, extra: Value) -> Value {
    let mut m = serde_json::json!({
        "key": key, "order": order, "title": format!("Módulo {key}"),
        "topicPath": ["Ruta de inicio · Historia", key], "cards": [card(&format!("{key}-1"))]
    });
    if let (Some(m), Value::Object(e)) = (m.as_object_mut(), extra) {
        m.extend(e);
    }
    m
}

fn pack(modules: Vec<Value>) -> String {
    serde_json::json!({
        "format": PACK_FORMAT, "version": 1, "packId": "core", "packVersion": "2026.12.1",
        "domainId": "history", "title": "Historia", "modules": modules
    })
    .to_string()
}

fn types() -> BTreeSet<String> {
    ["event", "person", "note"]
        .iter()
        .map(|s| s.to_string())
        .collect()
}

fn options() -> BTreeSet<String> {
    ["roman", "medieval", "greek"]
        .iter()
        .map(|s| s.to_string())
        .collect()
}

fn parsed(modules: Vec<Value>) -> PackFile {
    parse_pack(&pack(modules)).unwrap()
}

#[test]
fn valid_pack_has_no_problems() {
    let p = parsed(vec![
        module("a", 1, Value::Null),
        module("b", 2, Value::Null),
    ]);
    assert_eq!(validate(&p, &types(), &options()), Vec::<String>::new());
    assert_eq!(quality_problems(&p, ""), Vec::<String>::new());
}

#[test]
fn duplicate_keys_and_order_are_rejected() {
    let p = parsed(vec![
        module("a", 1, Value::Null),
        module("a", 3, Value::Null),
    ]);
    let problems = validate(&p, &types(), &options());
    assert!(
        problems.iter().any(|e| e.contains("repetida")),
        "{problems:?}"
    );
    assert!(
        problems.iter().any(|e| e.contains("orden 3")),
        "{problems:?}"
    );
}

#[test]
fn evidence_in_a_card_is_rejected_at_parse_time() {
    let mut m = module("a", 1, Value::Null);
    m["cards"][0]["evidence"] =
        serde_json::json!([{"kind": "practice", "occurredAt": "2026-01-01"}]);
    assert!(parse_pack(&pack(vec![m])).is_err());
}

#[test]
fn unknown_format_version_and_type_are_reported() {
    let text = pack(vec![module("a", 1, Value::Null)]).replace("\"version\":1", "\"version\":2");
    assert!(parse_pack(&text).unwrap_err().contains("no soportada"));
    let mut m = module("a", 1, serde_json::json!({"affinity": ["sports"]}));
    m["cards"][0]["type"] = "unicorn".into();
    let problems = validate(&parsed(vec![m]), &types(), &options());
    assert!(problems.iter().any(|e| e.contains("unicorn")));
    assert!(problems.iter().any(|e| e.contains("sports")));
}

#[test]
fn quality_rules_need_two_questions_history_date_and_no_todo() {
    let mut m = module("a", 1, Value::Null);
    m["cards"][0]["questions"] = serde_json::json!([{"q": "¿Qué?", "a": "Esto"}]);
    m["cards"][0].as_object_mut().unwrap().remove("date");
    let p = parsed(vec![m]);
    let problems = quality_problems(&p, "x TODO(verify) y");
    assert!(problems
        .iter()
        .any(|e| e.contains("a-1") && e.contains("1 preguntas")));
    assert!(problems.iter().any(|e| e.contains("fecha y fuente")));
    assert!(problems.iter().any(|e| e.contains("TODO(verify)")));
}

#[test]
fn import_file_keeps_order_uids_topics_and_no_evidence() {
    let p = parsed(vec![
        module("a", 1, Value::Null),
        module("b", 2, Value::Null),
    ]);
    let f = to_import_file(&p, &[]).unwrap();
    let uids: Vec<&str> = f.items.iter().map(|i| i.uid.as_str()).collect();
    assert_eq!(uids, ["starter-core-a-1", "starter-core-b-1"]);
    assert_eq!(
        f.items[0].topic_paths,
        vec![vec!["Ruta de inicio · Historia".to_string(), "a".into()]]
    );
    assert!(f
        .items
        .iter()
        .all(|i| i.evidence.is_empty() && i.applications.is_empty()));
    assert!(f.items[0].content.type_fields.contains_key("date"));
    let only_b = to_import_file(&p, &["b".into()]).unwrap();
    assert_eq!(only_b.items.len(), 1);
    assert!(to_import_file(&p, &["zzz".into()]).is_err());
    assert_eq!(
        path_positions(&p)["starter-core-b-1"],
        ("b".to_string(), 2, 1)
    );
}

fn profile(opts: &[(&str, &str, u8)], level: Option<&str>) -> ProfileAffinity {
    ProfileAffinity {
        options: opts
            .iter()
            .map(|(k, l, i)| (k.to_string(), (l.to_string(), *i)))
            .collect(),
        current_level: level.map(String::from),
    }
}

fn modules(specs: &[(&str, bool, &[&str], Option<&str>)]) -> Vec<Module> {
    specs
        .iter()
        .enumerate()
        .map(|(n, (key, base, aff, level))| {
            let extra = serde_json::json!({
                "base": base, "affinity": aff, "level": level
            });
            serde_json::from_value(module(key, n as u32 + 1, extra)).unwrap()
        })
        .collect()
}

#[test]
fn first_use_recommends_the_first_module() {
    let ms = modules(&[("a", false, &[], None), ("b", false, &[], None)]);
    let r = next_module(&ms, &[], &ProfileAffinity::default()).unwrap();
    assert_eq!((r.index, r.rule.as_str()), (0, "order"));
}

#[test]
fn affinity_picks_rome_after_the_base_module() {
    let ms = modules(&[
        ("base", true, &[], None),
        ("medieval", false, &["medieval"], None),
        ("rome", false, &["roman"], None),
    ]);
    let p = profile(&[("roman", "Roma", 5), ("medieval", "Edad Media", 2)], None);
    let r = next_module(&ms, &[], &p).unwrap();
    assert_eq!((r.index, r.rule.as_str()), (0, "base"));
    let done = ModuleProgress {
        imported: true,
        started: true,
        pending_new: 0,
    };
    let r = next_module(&ms, &[done], &p).unwrap();
    assert_eq!(r.index, 2);
    assert!(r.reason.contains("Roma (importancia 5)"), "{}", r.reason);
}

#[test]
fn module_in_progress_wins_over_affinity() {
    let ms = modules(&[("a", false, &[], None), ("rome", false, &["roman"], None)]);
    let p = profile(&[("roman", "Roma", 5)], None);
    let prog = [ModuleProgress {
        imported: true,
        started: true,
        pending_new: 4,
    }];
    let r = next_module(&ms, &prog, &p).unwrap();
    assert_eq!((r.index, r.rule.as_str()), (0, "in_progress"));
}

#[test]
fn modules_added_but_not_started_follow_the_same_rules_before_the_missing_ones() {
    let ms = modules(&[
        ("a1", true, &[], Some("A1")),
        ("b2", false, &[], Some("B2")),
        ("b2-pro", false, &["professional_english"], Some("B2")),
        ("c1", false, &[], Some("C1")),
    ]);
    let p = profile(
        &[("professional_english", "Inglés profesional", 5)],
        Some("B2"),
    );
    let waiting = ModuleProgress {
        imported: true,
        started: false,
        pending_new: 10,
    };
    let missing = ModuleProgress::default();
    // The whole library added, nothing started: the declared level and the interests decide.
    let r = next_module(&ms, &[waiting; 4], &p).unwrap();
    assert_eq!((r.index, r.rule.as_str()), (2, "affinity"));
    // Added beats missing, even if the missing one is a better match.
    let r = next_module(&ms, &[waiting, missing, missing, waiting], &p).unwrap();
    assert_eq!(r.index, 3);
    // Without interests, a topic of the declared level goes before one without level.
    let ms2 = modules(&[("sounds", false, &[], None), ("b2", false, &[], Some("B2"))]);
    let r = next_module(&ms2, &[waiting; 2], &profile(&[], Some("B2"))).unwrap();
    assert_eq!(r.index, 1);
    // Only modules below the level are waiting: a missing one that fits comes first.
    let r = next_module(&ms, &[waiting, missing, missing, missing], &p).unwrap();
    assert_eq!(r.index, 2);
}

#[test]
fn repeated_titles_expressions_and_questions_are_reported() {
    let mut a = module("a", 1, Value::Null);
    let mut b = module("b", 2, Value::Null);
    b["cards"][0]["title"] = "TARJETA A-1".into();
    for (m, text) in [(&mut a, "Look after"), (&mut b, "look after ")] {
        m["cards"][0]["fields"] =
            serde_json::json!({"english_text": text, "spanish_meaning": "Cuidar"});
    }
    b["cards"][0]["questions"][1]["q"] = "¿Qué? ".into();
    let problems = quality_problems(&parsed(vec![a, b]), "");
    for expected in ["mismo título", "misma expresión", "pregunta repetida"] {
        assert!(
            problems
                .iter()
                .any(|e| e.contains("b-1") && e.contains(expected)),
            "{expected}: {problems:?}"
        );
    }
}

#[test]
fn generic_types_are_allowed_and_need_a_source() {
    let mut m = module("a", 1, Value::Null);
    m["cards"][0]["type"] = "idea".into();
    let p = parsed(vec![m.clone()]);
    assert_eq!(validate(&p, &types(), &options()), Vec::<String>::new());
    let f = to_import_file(&p, &[]).unwrap();
    assert_eq!(f.items[0].card_type_domain_id, None);
    m["cards"][0]["sources"] = serde_json::json!([]);
    let problems = quality_problems(&parsed(vec![m]), "");
    assert!(problems.iter().any(|e| e.contains("requiere fuente")));
}

#[test]
fn english_level_floor_and_lowest_band() {
    let ms = modules(&[
        ("a1", false, &[], Some("A1")),
        ("a2", false, &[], Some("A2")),
        ("b1-grammar", false, &["grammar"], Some("B1")),
        ("b1-social", false, &["social_english"], Some("B1")),
        ("b2-pro", false, &["professional_english"], Some("B2")),
    ]);
    let p = profile(
        &[
            ("social_english", "Inglés social", 4),
            ("professional_english", "Inglés profesional", 5),
        ],
        Some("B1"),
    );
    assert!(below_level(&ms[0], &p) && below_level(&ms[1], &p) && !below_level(&ms[2], &p));
    let r = next_module(&ms, &[], &p).unwrap();
    // B2 professional is more important, but B1 comes first: lowest band not below the level.
    assert_eq!(r.index, 3);
    assert!(r.reason.contains("Inglés social"));
}

#[test]
fn completed_path_has_no_recommendation() {
    let ms = modules(&[("a", false, &[], None)]);
    let done = ModuleProgress {
        imported: true,
        started: true,
        pending_new: 0,
    };
    assert!(next_module(&ms, &[done], &ProfileAffinity::default()).is_none());
}

#[test]
fn level_bands() {
    assert_eq!(level_band("A2–B1"), Some((2, 3)));
    assert_eq!(level_band("B2"), Some((4, 4)));
    assert_eq!(level_band("C1-B2"), None);
    assert_eq!(level_band("X"), None);
}
