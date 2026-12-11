use super::*;

fn dom(id: &str) -> DomainInput {
    DomainInput {
        id: id.into(),
        name: id.to_uppercase(),
        weekly_minutes: 120,
        priority_rank: None,
        preferred_format: "focus".into(),
        spent_week_minutes: 0,
        due_reviews: 0,
        review_minutes: 0,
        new_cards: 0,
        skills_due: vec![],
        goals: vec![],
        video_available: false,
    }
}

fn input(domains: Vec<DomainInput>) -> PlanInput {
    PlanInput {
        date: "2026-12-11".into(),
        is_study_day: true,
        rest_reason: None,
        available_today: 60,
        daily_minutes: 60,
        weekly_minutes: 300,
        spent_today: 0,
        spent_week: 0,
        review_share_pct: 50,
        max_new_concepts: 10,
        session_max: 45,
        domains,
        launchable: ["focus", "video"].iter().map(|s| s.to_string()).collect(),
        light: false,
    }
}

fn full_domain() -> DomainInput {
    let mut d = dom("en");
    d.due_reviews = 40;
    d.review_minutes = 40;
    d.new_cards = 6;
    d.skills_due = vec![SkillBrief {
        plan_id: 3,
        label: "Speaking".into(),
    }];
    d
}

#[test]
fn plan_is_deterministic() {
    let i = input(vec![full_domain(), {
        let mut d = dom("hi");
        d.new_cards = 4;
        d
    }]);
    assert_eq!(build_plan(&i), build_plan(&i));
}

#[test]
fn review_is_capped_and_plan_mixes_kinds() {
    let p = build_plan(&input(vec![full_domain()]));
    let sum = |k: &str| {
        p.blocks
            .iter()
            .filter(|b| b.kind == k)
            .map(|b| b.minutes)
            .sum::<u32>()
    };
    assert_eq!(sum("review"), 30);
    assert!(sum("new") > 0 && sum("skill") > 0);
    assert!(p.planned_minutes <= p.budget_minutes);
    assert!(p.notes.iter().any(|n| n.contains("se limita")));
}

#[test]
fn only_review_when_nothing_else() {
    let mut d = dom("en");
    d.review_minutes = 20;
    d.due_reviews = 20;
    let p = build_plan(&input(vec![d]));
    assert_eq!(p.planned_minutes, 20);
    assert!(p.blocks.iter().all(|b| b.kind == "review"));
}

#[test]
fn weekly_cap_limits_budget() {
    let mut i = input(vec![full_domain()]);
    i.spent_week = 290;
    let p = build_plan(&i);
    assert_eq!(p.budget_minutes, 10);
    assert!(p.planned_minutes <= 10);
}

#[test]
fn already_studied_today_reduces_budget() {
    let mut i = input(vec![full_domain()]);
    i.spent_today = 50;
    assert_eq!(build_plan(&i).budget_minutes, 10);
    i.spent_today = 60;
    let p = build_plan(&i);
    assert!(p.blocks.is_empty());
}

#[test]
fn rest_day_has_no_plan_but_light_plan_is_half() {
    let mut i = input(vec![full_domain()]);
    i.is_study_day = false;
    i.rest_reason = Some("domingo".into());
    let p = build_plan(&i);
    assert_eq!(p.status, "rest");
    assert!(p.blocks.is_empty());
    i.light = true;
    let l = build_plan(&i);
    assert_eq!(l.status, "ready");
    assert_eq!(l.budget_minutes, 30);
    assert!(l.light);
}

#[test]
fn walk_talk_falls_back_to_focus_with_reason() {
    let mut d = full_domain();
    d.preferred_format = "walk_talk".into();
    let p = build_plan(&input(vec![d]));
    let nw = p.blocks.iter().find(|b| b.kind == "new").unwrap();
    assert_eq!(nw.entry_kind, "focus");
    assert!(nw.reasons.iter().any(|r| r.rule == "format"));
}

#[test]
fn video_preference_used_when_available() {
    let mut d = full_domain();
    d.preferred_format = "video".into();
    d.video_available = true;
    let p = build_plan(&input(vec![d]));
    assert_eq!(
        p.blocks
            .iter()
            .find(|b| b.kind == "new")
            .unwrap()
            .entry_kind,
        "video"
    );
}

#[test]
fn blocks_respect_session_max() {
    let mut i = input(vec![{
        let mut d = dom("en");
        d.review_minutes = 90;
        d.due_reviews = 90;
        d
    }]);
    i.daily_minutes = 120;
    i.available_today = 120;
    i.weekly_minutes = 600;
    i.review_share_pct = 100;
    i.session_max = 30;
    let p = build_plan(&i);
    assert!(p.blocks.len() >= 3);
    assert!(p.blocks.iter().all(|b| b.minutes <= 30));
    assert!(p
        .blocks
        .iter()
        .all(|b| b.reasons.iter().any(|r| r.rule == "session_max")));
}

#[test]
fn every_block_has_visible_reasons() {
    let p = build_plan(&input(vec![full_domain()]));
    assert!(!p.blocks.is_empty());
    assert!(p.blocks.iter().all(|b| b.reasons.len() >= 2));
}

#[test]
fn heavier_domain_gets_more_time() {
    let mut a = dom("a");
    a.review_minutes = 60;
    a.priority_rank = Some(1);
    let mut b = dom("b");
    b.review_minutes = 60;
    b.priority_rank = Some(9);
    let p = build_plan(&input(vec![a, b]));
    let m = |id: &str| {
        p.blocks
            .iter()
            .filter(|x| x.domain_id == id)
            .map(|x| x.minutes)
            .sum::<u32>()
    };
    assert!(m("a") > m("b"));
}

#[test]
fn allocate_respects_caps_and_total() {
    let out = allocate(30, &[(10, 8), (10, 40), (10, 40)]);
    assert!(out[0] <= 8);
    assert_eq!(out.iter().sum::<u32>(), 30);
    assert_eq!(allocate(30, &[(10, 8), (10, 40), (10, 40)]), out);
}

#[test]
fn allocate_never_gives_less_than_minimum() {
    let out = allocate(12, &[(1, 40), (1, 40), (1, 40)]);
    assert!(out.iter().all(|m| *m == 0 || *m >= MIN_BLOCK));
    assert!(out.iter().sum::<u32>() <= 12);
}

#[test]
fn no_pending_work_says_so() {
    let p = build_plan(&input(vec![dom("en")]));
    assert!(p.blocks.is_empty());
    assert!(!p.notes.is_empty());
}
