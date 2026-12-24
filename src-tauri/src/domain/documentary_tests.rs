use super::*;
use serde_json::json;

fn entry(key: &str, url: &str) -> serde_json::Value {
    json!({
        "key": key, "domainId": "history", "kind": "documentary", "title": "Pompeya", "minutes": 52,
        "watch": {"channel": "Museo", "url": url, "language": "es"},
        "about": "La ciudad antes de la erupción.",
        "questions": ["¿Cómo vivían?", "¿Qué la enterró?"], "modules": ["hi-03-life"]
    })
}

/// One that can only be found through its page.
fn film(key: &str) -> serde_json::Value {
    json!({
        "key": key, "domainId": "history", "kind": "documentary", "title": "Pompeya",
        "by": "Ana Ruiz", "year": 2003,
        "filmaffinity": {"url": "https://www.filmaffinity.com/es/film468267.html", "rating": 5.8, "votes": 679},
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
    for (path, value) in [
        ("/watch/url", json!("http://example.org/v")),
        ("/watch/language", json!("fr")),
        ("/watch/channel", json!(" ")),
        ("/minutes", json!(0)),
        ("/minutes", json!(null)),
        ("/questions", json!(["¿Solo una?"])),
        ("/questions", json!(["¿Bien?", "Sin interrogación"])),
        ("/modules", json!([])),
        ("/key", json!("Con Espacios")),
    ] {
        let mut e = entry("pompeya", "https://example.org/v");
        *e.pointer_mut(path).unwrap() = value;
        assert!(!problems(vec![e]).is_empty(), "{path}");
    }
}

#[test]
fn a_film_without_a_free_video_needs_its_page_author_and_year() {
    assert_eq!(problems(vec![film("pompeya")]), Vec::<String>::new());
    for (path, value) in [
        ("/filmaffinity", json!(null)),
        ("/by", json!(null)),
        ("/year", json!(null)),
        (
            "/filmaffinity/url",
            json!("https://example.org/es/film1.html"),
        ),
        (
            "/filmaffinity/url",
            json!("https://www.filmaffinity.com/es/film1.html?x=.html"),
        ),
        ("/filmaffinity/rating", json!(11.0)),
        ("/filmaffinity/rating", json!(null)),
        ("/filmaffinity/votes", json!(0)),
    ] {
        let mut e = film("pompeya");
        *e.pointer_mut(path).unwrap() = value;
        assert!(!problems(vec![e]).is_empty(), "{path}");
    }
}

#[test]
fn a_video_out_of_time_leaves_its_page_or_goes() {
    let dated = |mut e: serde_json::Value| {
        e["minutes"] = json!(52);
        e["watch"] = json!({"channel": "3Cat", "url": "https://example.org/v", "language": "ca", "until": "2027-03-30"});
        e
    };
    let c = catalog_of(vec![
        entry("siempre", "https://example.org/s"),
        dated(film("con-ficha")),
        dated(entry("sin-ficha", "")),
    ]);
    let on = |day: &str| -> Vec<(String, bool)> {
        offered_on(&c, day)
            .items
            .into_iter()
            .map(|d| (d.key, d.watch.is_some()))
            .collect()
    };
    let s = |k: &str, w: bool| (k.to_string(), w);
    assert_eq!(
        on("2027-03-30"),
        [
            s("siempre", true),
            s("con-ficha", true),
            s("sin-ficha", true)
        ]
    );
    assert_eq!(
        on("2027-03-31"),
        [s("siempre", true), s("con-ficha", false)]
    );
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
