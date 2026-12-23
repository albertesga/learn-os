//! Checks a written answer against the accepted ones without any AI: case, accents, punctuation,
//! leading articles and parenthetical notes do not matter, any of the listed meanings is valid and
//! a slight typo is forgiven. Tolerances are product conventions, not evidence.
use serde::Serialize;

use super::knowledge::normalize;

pub const GIVEN_MAX: usize = 500;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Verdict {
    Correct,
    /// Accepted with a slight typo: the right form is shown.
    Typo,
    Wrong,
}

const ARTICLES: [&str; 11] = [
    "the", "a", "an", "to", "el", "la", "los", "las", "un", "una", "lo",
];

/// Text without parenthetical notes, e.g. "dejar (un hábito)" → "dejar ".
fn without_notes(s: &str) -> String {
    let mut depth = 0u32;
    s.chars()
        .filter(|c| match c {
            '(' | '[' => {
                depth += 1;
                false
            }
            ')' | ']' => {
                depth = depth.saturating_sub(1);
                false
            }
            _ => depth == 0,
        })
        .collect()
}

/// Comparable form: lowercase, no accents, no punctuation, no leading article.
pub fn canonical(s: &str) -> String {
    let plain: String = normalize(&without_notes(s))
        .chars()
        .filter(|c| !matches!(c, '\'' | '’'))
        .map(|c| if c.is_alphanumeric() { c } else { ' ' })
        .collect();
    let mut words: Vec<&str> = plain.split_whitespace().collect();
    if words.len() > 1 && ARTICLES.contains(&words[0]) {
        words.remove(0);
    }
    words.join(" ")
}

/// Every valid wording inside an expected answer: the whole text and each alternative separated by
/// commas, semicolons or slashes.
pub fn variants(expected: &str) -> Vec<String> {
    let clean = without_notes(expected);
    let mut out = vec![canonical(&clean)];
    out.extend(clean.split([',', ';', '/', '·']).map(canonical));
    out.retain(|v| !v.is_empty());
    let mut seen = std::collections::BTreeSet::new();
    out.retain(|v| seen.insert(v.clone()));
    out
}

/// Edits (insert, delete, replace, swap of neighbours) between two texts.
fn distance(a: &str, b: &str) -> usize {
    let (a, b): (Vec<char>, Vec<char>) = (a.chars().collect(), b.chars().collect());
    let mut d = vec![vec![0usize; b.len() + 1]; a.len() + 1];
    for (i, row) in d.iter_mut().enumerate() {
        row[0] = i;
    }
    for (j, cell) in d[0].iter_mut().enumerate() {
        *cell = j;
    }
    for i in 1..=a.len() {
        for j in 1..=b.len() {
            let cost = usize::from(a[i - 1] != b[j - 1]);
            let mut best = (d[i - 1][j] + 1)
                .min(d[i][j - 1] + 1)
                .min(d[i - 1][j - 1] + cost);
            if i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1] {
                best = best.min(d[i - 2][j - 2] + 1);
            }
            d[i][j] = best;
        }
    }
    d[a.len()][b.len()]
}

/// Edits forgiven for an answer of this length (convention).
fn tolerance(v: &str) -> usize {
    match v.chars().filter(|c| !c.is_whitespace()).count() {
        0..=4 => 0,
        5..=8 => 1,
        _ => 2,
    }
}

/// `others` are answers of the user's other cards: matching one of them is never "a typo".
pub fn check(accepted: &[String], given: &str, others: &[String]) -> Verdict {
    let g = canonical(given);
    if g.is_empty() {
        return Verdict::Wrong;
    }
    let valid: Vec<String> = accepted.iter().flat_map(|a| variants(a)).collect();
    if valid.contains(&g) {
        return Verdict::Correct;
    }
    if others.iter().any(|o| canonical(o) == g) {
        return Verdict::Wrong;
    }
    if valid.iter().any(|v| distance(v, &g) <= tolerance(v)) {
        Verdict::Typo
    } else {
        Verdict::Wrong
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ok(accepted: &str, given: &str) -> Verdict {
        check(&[accepted.to_string()], given, &[])
    }

    #[test]
    fn case_accents_articles_and_notes_do_not_matter() {
        assert_eq!(ok("rendirse, dejar (un hábito)", "Dejar"), Verdict::Correct);
        assert_eq!(ok("to make ends meet", "make ends meet"), Verdict::Correct);
        assert_eq!(ok("Relación", "la relacion"), Verdict::Correct);
        assert_eq!(ok("What do you do?", "what do you do"), Verdict::Correct);
        assert_eq!(ok("Don't mention it", "dont mention it"), Verdict::Correct);
    }

    #[test]
    fn any_listed_meaning_is_valid() {
        for m in ["enterarse", "averiguar", "enterarse, averiguar"] {
            assert_eq!(ok("enterarse, averiguar", m), Verdict::Correct, "{m}");
        }
    }

    #[test]
    fn slight_typos_are_accepted_and_reported() {
        assert_eq!(ok("to run out of", "run out off"), Verdict::Typo);
        assert_eq!(ok("averiguar", "averigaur"), Verdict::Typo);
        assert_eq!(ok("dejar", "dehar"), Verdict::Typo);
        assert_eq!(ok("dejar", "bajar"), Verdict::Wrong);
        // Short answers have no margin.
        assert_eq!(ok("then", "than"), Verdict::Wrong);
    }

    #[test]
    fn another_card_is_never_a_typo() {
        let others = vec!["look after".to_string()];
        assert_eq!(
            check(&["look alter".into()], "look after", &others),
            Verdict::Wrong
        );
    }

    #[test]
    fn empty_is_wrong() {
        assert_eq!(ok("algo", "  "), Verdict::Wrong);
        assert_eq!(ok("", "algo"), Verdict::Wrong);
    }
}
