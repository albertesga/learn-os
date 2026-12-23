use serde_json::json;

use super::*;
use crate::db::practice::{submit_attempt, AttemptInput};
use crate::db::review::{record_review_at, ReviewInput};
use crate::db::{self, knowledge as kn};
use crate::domain::exercise_format::Phase;
use crate::domain::knowledge::KnowledgeStatus;

const DAY: i64 = 86_400;
const DOMAINS: [&str; 4] = ["english", "history", "rhetoric", "humor"];

fn fresh_db() -> Connection {
    let c = db::open_in_memory().unwrap();
    c.execute_batch(
        "INSERT OR IGNORE INTO user_profile (id) VALUES (1);
         UPDATE user_profile SET onboarding_completed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = 1;
         UPDATE learning_budget SET daily_minutes = 15, sessions_per_week = 5, weekly_minutes = 75, review_share_pct = 40, max_new_concepts = 10;",
    )
    .unwrap();
    for (i, d) in DOMAINS.iter().enumerate() {
        c.execute(
            "INSERT OR REPLACE INTO user_domain_config (domain_id, is_selected, weekly_minutes, preferred_format, priority_rank) VALUES (?1, 1, 15, 'focus', ?2)",
            params![d, i as i64 + 1],
        )
        .unwrap();
    }
    for d in 0..7 {
        c.execute("INSERT OR REPLACE INTO weekly_availability (day_of_week, is_study_day, available_minutes) VALUES (?1, 1, 15)", [d]).unwrap();
    }
    c
}

fn input(domain: &str, minutes: u32) -> LessonInput {
    LessonInput {
        domain_id: domain.into(),
        module_key: None,
        minutes,
        seed: 7,
        audio: true,
        utc_offset_minutes: Some(0),
    }
}

fn count(c: &Connection, sql: &str) -> i64 {
    c.query_row(sql, [], |r| r.get(0)).unwrap()
}

fn answer(c: &mut Connection, prompt_id: i64, rating: i64, session: i64, now: i64) {
    let i: ReviewInput = serde_json::from_value(
        json!({"promptId": prompt_id, "rating": rating, "origin": "focus", "focusSessionId": session}),
    )
    .unwrap();
    record_review_at(c, &i, now).unwrap();
}

/// Prompts of the steps that are saved as a review, in the order they are asked.
fn review_prompts(steps: &[Step]) -> Vec<i64> {
    steps
        .iter()
        .flat_map(|s| {
            let own = match s.record {
                Record::Review { prompt_id } => Some(prompt_id),
                _ => None,
            };
            s.pairs.iter().filter_map(|p| p.prompt_id).chain(own)
        })
        .collect()
}

fn answer_all(c: &mut Connection, run: &LessonRun, now: i64) {
    for p in review_prompts(&run.steps) {
        answer(c, p, 3, run.session_id, now);
    }
}

#[test]
fn first_session_adds_the_suggested_topic_and_covers_the_four_phases() {
    for d in DOMAINS {
        let mut c = fresh_db();
        let t = today(&c, Some(0)).unwrap();
        let info = t.domains.iter().find(|x| x.domain_id == d).unwrap().clone();
        assert!(info.adds_cards > 0, "{d}: the button says what it adds");
        let run = start(&mut c, &input(d, 12)).unwrap();
        assert_eq!(run.added_cards, info.adds_cards, "{d}");
        assert_eq!(Some(&run.title), info.module_title.as_ref());
        let phase = |p: Phase| run.steps.iter().filter(|s| s.phase == p).count();
        let preview = info.sizes.iter().find(|s| s.minutes == 12).unwrap();
        assert_eq!(
            phase(Phase::Meet),
            preview.new_cards,
            "{d}: the preview is what happens"
        );
        assert_eq!(phase(Phase::Meet), 4, "{d}");
        assert!(phase(Phase::Recognise) >= 2, "{d}");
        assert_eq!(phase(Phase::Recall), 4, "{d}");
        assert_eq!(phase(Phase::Use), 1, "{d}");
        let order: Vec<_> = run.steps.iter().map(|s| s.phase as u8).collect();
        assert!(order.windows(2).all(|w| w[0] <= w[1]), "{d}: {order:?}");
    }
}

#[test]
fn every_scored_question_can_be_recorded_and_counts_as_study_time() {
    for d in DOMAINS {
        let mut c = fresh_db();
        let run = start(&mut c, &input(d, 12)).unwrap();
        let now = db_now(&c).unwrap();
        answer_all(&mut c, &run, now);
        for s in &run.steps {
            let Record::Practice {
                method_key,
                item_ids,
                ..
            } = &s.record
            else {
                continue;
            };
            let ans = match method_key.as_str() {
                "hi_timeline" => json!({"order": item_ids}),
                "en_productive_vocab" => {
                    json!({"fields": {"sentence_1": "One.", "sentence_2": "Two."}})
                }
                "rh_one_minute" => json!({"text": ""}),
                _ => json!({"responses": ["a"]}),
            };
            let mut ans = ans;
            if !s.criteria.is_empty() {
                let r: serde_json::Map<_, _> = s
                    .criteria
                    .iter()
                    .map(|x| (x.key.clone(), json!(true)))
                    .collect();
                ans["rubric"] = json!(r);
            }
            let a: AttemptInput = serde_json::from_value(json!({
                "domainId": d, "methodKey": method_key, "itemIds": item_ids, "seed": 1, "answer": ans,
                "durationSeconds": 30, "focusSessionId": run.session_id, "stagePosition": 0,
            }))
            .unwrap();
            submit_attempt(&mut c, &a).unwrap_or_else(|e| panic!("{d} {method_key}: {e:?}"));
        }
        let s = finish(&mut c, run.session_id, Some(0)).unwrap();
        assert_eq!(
            (s.asked, s.recalled),
            (4, 4),
            "{d}: recognising does not count as recalling"
        );
        assert_eq!(s.new_cards.len(), 4, "{d}");
        assert!(s.next_review.is_some());
        assert_eq!(
            count(
                &c,
                "SELECT count(*) FROM focus_session WHERE status = 'completed'"
            ),
            1
        );
        // Remembered cards move up on their own; recognised ones would not.
        let retrieved = count(
            &c,
            "SELECT count(*) FROM knowledge_item WHERE status IN ('retrieved', 'applied')",
        );
        assert_eq!(retrieved, 4, "{d}");
        assert_eq!(
            finish(&mut c, run.session_id, Some(0)).unwrap(),
            s,
            "finishing twice changes nothing"
        );
    }
}

#[test]
fn next_day_mixes_reviews_with_deeper_and_new_questions() {
    let mut c = fresh_db();
    let run = start(&mut c, &input("english", 12)).unwrap();
    // Everything of the first session happened three days ago.
    let now = db_now(&c).unwrap() - 3 * DAY;
    answer_all(&mut c, &run, now);
    finish(&mut c, run.session_id, Some(0)).unwrap();
    let run = start(&mut c, &input("english", 20)).unwrap();
    assert_eq!(run.added_cards, 0, "the topic still has cards to start");
    let first: HashSet<i64> = run
        .steps
        .iter()
        .filter(|s| s.phase == Phase::Meet)
        .flat_map(|s| s.item_ids.clone())
        .collect();
    assert!(!first.is_empty());
    let started = run
        .steps
        .iter()
        .filter(|s| s.phase == Phase::Recall && !first.contains(&s.item_ids[0]))
        .count();
    assert!(started > 0, "cards of the other day come back");
}

#[test]
fn daily_limit_and_backlog_leave_out_new_cards() {
    let mut c = fresh_db();
    c.execute("UPDATE review_settings SET new_per_day = 0", [])
        .unwrap();
    let t = today(&c, Some(0)).unwrap();
    assert!(t
        .domains
        .iter()
        .all(|d| d.adds_cards == 0 && d.sizes.iter().all(|s| s.new_cards == 0)));
    let e = start(&mut c, &input("english", 5));
    assert!(
        e.is_err(),
        "nothing in the library and no room for new cards"
    );
    assert_eq!(count(&c, "SELECT count(*) FROM focus_session"), 0);
}

#[test]
fn with_nothing_left_today_it_practises_without_recording() {
    let mut c = fresh_db();
    add_module(&mut c, "humor", "hu-01-anatomy").unwrap();
    c.execute("UPDATE review_settings SET new_per_day = 0", [])
        .unwrap();
    let run = start(&mut c, &input("humor", 5)).unwrap();
    assert!(!run.steps.is_empty() && review_prompts(&run.steps).is_empty());
    assert!(run.note.is_some());
}

#[test]
fn adding_a_topic_twice_does_nothing() {
    let mut c = fresh_db();
    let a = add_module(&mut c, "rhetoric", "rh-01-foundations").unwrap();
    assert_eq!(a.created, 8);
    assert_eq!(
        add_module(&mut c, "rhetoric", "rh-01-foundations")
            .unwrap()
            .created,
        0
    );
    assert!(add_module(&mut c, "rhetoric", "nope").is_err());
    assert_eq!(count(&c, "SELECT count(*) FROM knowledge_item"), 8);
}

#[test]
fn a_chosen_topic_brings_its_own_cards() {
    let mut c = fresh_db();
    let mut i = input("history", 12);
    i.module_key = Some("hi-03-07".into());
    let run = start(&mut c, &i).unwrap();
    assert_eq!(run.title, "Roma · Monarquía y República");
    let ids: HashSet<i64> = module_items(&c, "history")
        .unwrap()
        .into_iter()
        .map(|x| x.0)
        .collect();
    assert!(run
        .steps
        .iter()
        .filter(|s| s.phase == Phase::Meet)
        .all(|s| ids.contains(&s.item_ids[0])));
}

#[test]
fn only_guided_sessions_are_closed_on_their_own() {
    let mut c = fresh_db();
    let run = start(&mut c, &input("humor", 5)).unwrap();
    assert!(close_abandoned(&mut c).unwrap());
    assert!(!close_abandoned(&mut c).unwrap());
    let status: String = c
        .query_row(
            "SELECT status FROM focus_session WHERE id = ?1",
            [run.session_id],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(status, "completed");
    let own = focus::start_session(
        &mut c,
        &FocusStartInput {
            domain_id: "humor".into(),
            origin: "domain".into(),
            topic_id: None,
            item_id: None,
            objective: "Mi sesión".into(),
            planned_minutes: 25,
            stages: vec![StageRequest {
                stage: "retrieval".into(),
                method_key: None,
                minutes: None,
            }],
        },
    )
    .unwrap();
    assert!(!close_abandoned(&mut c).unwrap());
    assert!(matches!(
        start(&mut c, &input("humor", 5)),
        Err(AppError::Conflict(_))
    ));
    assert!(finish(&mut c, own.id, None).is_err());
}

#[test]
fn written_answers_never_forgive_another_card() {
    let mut c = fresh_db();
    add_module(&mut c, "english", "en-02-core-verbs").unwrap();
    let (id, title): (i64, String) = c
        .query_row(
            "SELECT id, title FROM knowledge_item ORDER BY id LIMIT 1",
            [],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap();
    let other: String = c
        .query_row(
            "SELECT title FROM knowledge_item WHERE id <> ?1 ORDER BY id LIMIT 1",
            [id],
            |r| r.get(0),
        )
        .unwrap();
    let ok = [title.clone()];
    assert_eq!(
        check_answer(&c, id, &ok, &title.to_uppercase()).unwrap(),
        Verdict::Correct
    );
    assert_eq!(check_answer(&c, id, &ok, &other).unwrap(), Verdict::Wrong);
    assert!(check_answer(&c, id, &ok, &"a".repeat(501)).is_err());
    assert!(check_answer(&c, id, &[], "x").is_err());
}

#[test]
fn every_format_of_the_gallery_works_with_the_starter_cards() {
    let mut c = fresh_db();
    let empty = list_formats(&c).unwrap();
    assert!(
        empty.iter().all(|f| f.available == (f.key == "minute")),
        "{empty:?}"
    );
    for d in &sp::get_path(&c).unwrap().domains {
        for m in &d.modules {
            add_module(&mut c, &d.domain_id, &m.key).unwrap();
        }
    }
    let all = list_formats(&c).unwrap();
    assert!(all.iter().all(|f| f.available), "{all:?}");
    for f in &all {
        for seed in 1..6 {
            let r = compose_round(
                &c,
                &RoundInput {
                    format: f.key.clone(),
                    domain_id: f.domain_id.clone(),
                    count: None,
                    seed,
                },
            )
            .unwrap_or_else(|e| panic!("{f:?}: {e:?}"));
            assert_eq!(
                r.steps.len(),
                default_count(Format::parse(&f.key).unwrap()),
                "{f:?}"
            );
            for s in &r.steps {
                consistent(s);
            }
        }
    }
    let r = compose_round(
        &c,
        &RoundInput {
            format: "device".into(),
            domain_id: "humor".into(),
            count: None,
            seed: 1,
        },
    );
    assert!(r.is_err(), "formats belong to their domain");
}

/// What the interface relies on to show and correct a step.
fn consistent(s: &Step) {
    let ids: HashSet<&String> = s.options.iter().map(|o| &o.id).collect();
    assert_eq!(ids.len(), s.options.len(), "{s:?}");
    if s.format != Format::OrderWords {
        let texts: HashSet<&String> = s.options.iter().map(|o| &o.text).collect();
        assert_eq!(texts.len(), s.options.len(), "two equal options: {s:?}");
    }
    assert!(s.correct.iter().all(|x| ids.contains(x)), "{s:?}");
    assert!(
        s.options.is_empty() || !s.correct.is_empty() || !s.pairs.is_empty(),
        "{s:?}"
    );
    assert!(s.options.iter().all(|o| !o.text.trim().is_empty()), "{s:?}");
    if matches!(
        s.format,
        Format::Translate | Format::Dictation | Format::Gap
    ) {
        assert!(!s.accepted.is_empty() && !s.answer.is_empty(), "{s:?}");
    }
    let reveals = s.question.to_lowercase().contains(&s.answer.to_lowercase());
    if matches!(
        s.format,
        Format::Device | Format::Technique | Format::Translate
    ) {
        assert!(!reveals, "the question gives the answer away: {s:?}");
    }
}

#[test]
fn rounds_only_record_what_is_due_or_allowed() {
    let mut c = fresh_db();
    add_module(&mut c, "english", "en-02-core-verbs").unwrap();
    let round = |c: &Connection| {
        compose_round(
            c,
            &RoundInput {
                format: "match".into(),
                domain_id: "english".into(),
                count: Some(2),
                seed: 1,
            },
        )
        .unwrap()
    };
    c.execute("UPDATE review_settings SET new_per_day = 5", [])
        .unwrap();
    let prompts = review_prompts(&round(&c).steps);
    assert_eq!(prompts.len(), 5);
    let now = db_now(&c).unwrap();
    for p in prompts {
        let i: ReviewInput = serde_json::from_value(json!({"promptId": p, "rating": 3})).unwrap();
        record_review_at(&mut c, &i, now).unwrap();
    }
    let again = round(&c);
    assert!(
        !again.steps.is_empty() && review_prompts(&again.steps).is_empty(),
        "nothing left of today's five"
    );
}

/// Reviews the first question of a state, `rating` 3 = success.
fn review_state(c: &mut Connection, state: &str) -> i64 {
    let (p, item): (i64, i64) = c
        .query_row(
            "SELECT id, item_id FROM retrieval_prompt WHERE knowledge_state = ?1 AND archived_at IS NULL ORDER BY item_id DESC, id LIMIT 1",
            [state],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap();
    let now = db_now(c).unwrap();
    let i: ReviewInput = serde_json::from_value(json!({"promptId": p, "rating": 3})).unwrap();
    record_review_at(c, &i, now).unwrap();
    item
}

#[test]
fn recalling_raises_the_card_and_recognising_does_not() {
    let mut c = fresh_db();
    add_module(&mut c, "english", "en-02-core-verbs").unwrap();
    let status = |c: &Connection, id: i64| kn::get_item(c, id).unwrap().status;
    let item = review_state(&mut c, "recognition");
    assert!(status(&c, item) < KnowledgeStatus::Retrieved);
    assert_eq!(review_state(&mut c, "meaning_recall"), item);
    assert_eq!(status(&c, item), KnowledgeStatus::Retrieved);
    let last: String = c
        .query_row("SELECT reason FROM knowledge_status_history WHERE item_id = ?1 ORDER BY id DESC LIMIT 1", [item], |r| r.get(0))
        .unwrap();
    assert!(last.starts_with("Automático"));
}

#[test]
fn a_card_lowered_by_the_user_is_not_raised_again() {
    let mut c = fresh_db();
    add_module(&mut c, "english", "en-02-core-verbs").unwrap();
    let item = review_state(&mut c, "meaning_recall");
    kn::change_status(&mut c, item, KnowledgeStatus::Captured, "No la sé").unwrap();
    review_state(&mut c, "meaning_recall");
    assert_eq!(
        kn::get_item(&c, item).unwrap().status,
        KnowledgeStatus::Captured
    );
}
