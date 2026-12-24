//! Documentaries, lectures and talks that go with the topics of the starter path. Bundled content:
//! links and descriptions only, never the video itself.
use std::collections::{HashMap, HashSet};
use std::sync::OnceLock;

use serde::{Deserialize, Serialize};

use super::source::validate_web_url;
use super::starter_pack::{parse_pack, BUNDLED};

pub const CATALOG_FORMAT: &str = "learn-os.documentaries";
pub const CATALOG_VERSION: u32 = 1;
const BUNDLED_CATALOG: &str = include_str!("../../starter-pack/documentaries.json");

/// The guiding questions become the objective of the session, which has this limit.
const MAX_QUESTIONS_CHARS: usize = 450;
const MAX_MINUTES: u32 = 240;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DocumentaryKind {
    Documentary,
    Lecture,
    Talk,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Documentary {
    pub key: String,
    pub domain_id: String,
    pub kind: DocumentaryKind,
    pub title: String,
    /// Channel or institution that published it.
    pub channel: String,
    pub url: String,
    /// `es` or `en`.
    pub language: String,
    pub minutes: u32,
    /// What it tells, in one sentence.
    pub about: String,
    /// What to look for while watching.
    pub questions: Vec<String>,
    /// Modules of the path it goes with; the first one is practised afterwards.
    pub modules: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Catalog {
    pub format: String,
    pub version: u32,
    /// Day (`YYYY-MM-DD`) when every link was opened for the last time.
    pub checked_on: String,
    pub items: Vec<Documentary>,
}

/// The bundled catalog, parsed once. A broken file is caught by the tests.
pub fn catalog() -> Result<&'static Catalog, String> {
    static CATALOG: OnceLock<Result<Catalog, String>> = OnceLock::new();
    CATALOG
        .get_or_init(|| parse(BUNDLED_CATALOG))
        .as_ref()
        .map_err(Clone::clone)
}

pub fn parse(text: &str) -> Result<Catalog, String> {
    let c: Catalog = serde_json::from_str(text).map_err(|e| format!("Catálogo no válido: {e}"))?;
    if c.format != CATALOG_FORMAT || c.version != CATALOG_VERSION {
        return Err("Formato o versión del catálogo no soportados".into());
    }
    Ok(c)
}

/// Module keys of every bundled pack, by domain.
pub fn bundled_modules() -> HashMap<String, HashSet<String>> {
    BUNDLED
        .iter()
        .filter_map(|(_, text)| parse_pack(text).ok())
        .map(|p| (p.domain_id, p.modules.into_iter().map(|m| m.key).collect()))
        .collect()
}

fn is_key(s: &str) -> bool {
    !s.is_empty()
        && s.bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

fn is_day(s: &str) -> bool {
    s.len() == 10
        && s.bytes().enumerate().all(|(i, b)| {
            if i == 4 || i == 7 {
                b == b'-'
            } else {
                b.is_ascii_digit()
            }
        })
}

/// Problems of a catalog, each with the key of its entry. Empty = valid.
pub fn validate(c: &Catalog, modules: &HashMap<String, HashSet<String>>) -> Vec<String> {
    let mut out = vec![];
    if !is_day(&c.checked_on) {
        out.push("falta el día de la comprobación de los enlaces".into());
    }
    let mut keys = HashSet::new();
    let mut urls: HashMap<&str, &str> = HashMap::new();
    for d in &c.items {
        let mut bad = |m: String| out.push(format!("«{}»: {m}", d.key));
        if !is_key(&d.key) || !keys.insert(d.key.as_str()) {
            bad("clave no válida o repetida".into());
        }
        if let Some(other) = urls.insert(d.url.as_str(), &d.key) {
            bad(format!("mismo enlace que «{other}»"));
        }
        if !d.url.starts_with("https://") || !validate_web_url(&d.url) {
            bad("el enlace no es https".into());
        }
        for (name, text) in [
            ("título", &d.title),
            ("canal", &d.channel),
            ("descripción", &d.about),
        ] {
            if text.trim().is_empty() || text.contains("TODO") {
                bad(format!("falta {name}"));
            }
        }
        if !["es", "en"].contains(&d.language.as_str()) {
            bad(format!("idioma «{}» no admitido", d.language));
        }
        if !(1..=MAX_MINUTES).contains(&d.minutes) {
            bad(format!("duración de {} min no válida", d.minutes));
        }
        let chars: usize = d.questions.iter().map(|q| q.chars().count() + 1).sum();
        if !(2..=3).contains(&d.questions.len())
            || d.questions.iter().any(|q| !q.trim().ends_with('?'))
            || chars > MAX_QUESTIONS_CHARS
        {
            bad("necesita dos o tres preguntas breves".into());
        }
        let known = modules.get(&d.domain_id);
        if d.modules.is_empty() {
            bad("sin tema".into());
        }
        for m in &d.modules {
            if !known.is_some_and(|k| k.contains(m)) {
                bad(format!("el tema «{m}» no existe en «{}»", d.domain_id));
            }
        }
    }
    out
}

#[cfg(test)]
#[path = "documentary_tests.rs"]
mod tests;
