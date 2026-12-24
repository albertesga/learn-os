use super::*;
use serde_json::json;

fn entry(key: &str, url: &str) -> serde_json::Value {
    json!({
        "key": key, "domainId": "history", "kind": "documentary", "title": "Pompeya",
        "channel": "Museo", "url": url, "language": "es", "minutes": 52,
        "about": "La ciudad antes de la erupción.",
        "questions": ["¿Cómo vivían?", "¿Qué la enterró?"], "modules": ["hi-03-life"]
    })
}

fn catalog_of(items: Vec<serde_json::Value>) -> Catalog {
    let file =
        json!({"format": CATALOG_FORMAT, "version": 1, "checkedOn": "2026-12-24", "items": items});
    parse(&file.to_string()).unwrap()
}

fn problems(items: Vec<serde_json::Value>) -> Vec<String> {
    validate(&catalog_of(items), &bundled_modules())
}

#[test]
fn a_complete_entry_is_valid() {
    assert_eq!(
        problems(vec![entry("pompeya", "https://example.org/v")]),
        Vec::<String>::new()
    );
}

#[test]
fn an_unknown_topic_is_reported_with_the_key() {
    let mut e = entry("pompeya", "https://example.org/v");
    e["modules"] = json!(["hi-99"]);
    let p = problems(vec![e]);
    assert_eq!(p.len(), 1);
    assert!(p[0].contains("pompeya") && p[0].contains("hi-99"), "{p:?}");
}

#[test]
fn the_same_video_twice_names_both_entries() {
    let p = problems(vec![
        entry("uno", "https://example.org/v"),
        entry("dos", "https://example.org/v"),
    ]);
    assert_eq!(p.len(), 1);
    assert!(p[0].contains("uno") && p[0].contains("dos"), "{p:?}");
}

#[test]
fn incomplete_entries_are_rejected() {
    for (field, value) in [
        ("url", json!("http://example.org/v")),
        ("language", json!("fr")),
        ("minutes", json!(0)),
        ("channel", json!(" ")),
        ("questions", json!(["¿Solo una?"])),
        ("questions", json!(["¿Bien?", "Sin interrogación"])),
        ("modules", json!([])),
        ("key", json!("Con Espacios")),
    ] {
        let mut e = entry("pompeya", "https://example.org/v");
        e[field] = value;
        assert!(!problems(vec![e]).is_empty(), "{field}");
    }
}

#[test]
fn unknown_fields_and_versions_are_rejected() {
    assert!(parse(r#"{"format":"otro","version":1,"checkedOn":"2026-12-24","items":[]}"#).is_err());
    assert!(parse(
        r#"{"format":"learn-os.documentaries","version":2,"checkedOn":"2026-12-24","items":[]}"#
    )
    .is_err());
}

#[test]
fn the_bundled_catalog_is_valid() {
    let c = catalog().unwrap();
    assert_eq!(validate(c, &bundled_modules()), Vec::<String>::new());
}
