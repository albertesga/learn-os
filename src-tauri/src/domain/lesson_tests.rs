use super::*;
use KnowledgeState::*;

fn ask(id: i64, item: i64, state: KnowledgeState) -> Ask {
    Ask {
        prompt_id: id,
        item_id: item,
        state,
        est_seconds: 20,
    }
}

fn fresh(n: i64) -> Vec<Fresh> {
    (0..n)
        .map(|i| Fresh {
            item_id: 100 + i,
            recognition: Some(ask(1000 + 2 * i, 100 + i, Recognition)),
            meaning: Some(ask(1001 + 2 * i, 100 + i, MeaningRecall)),
        })
        .collect()
}

fn room(new_room: usize) -> Available {
    Available {
        new_room,
        review_room: 100,
        ..Default::default()
    }
}

#[test]
fn sizes_and_default() {
    assert_eq!([5, 10, 12, 20, 45].map(new_cards_for), [2, 2, 4, 5, 5]);
    assert_eq!([5, 8, 15, 60].map(default_minutes), [5, 5, 12, 20]);
}

#[test]
fn a_session_mixes_new_cards_and_reviews_that_fit() {
    let a = Available {
        fresh: fresh(8),
        due: (0..40).map(|i| ask(i, i, MeaningRecall)).collect(),
        ..room(10)
    };
    let s = select(12, &a);
    assert_eq!(s.fresh.len(), 4);
    assert!(s.reviews > 5 && s.reviews == s.asks.len());
    let secs: u32 = s.asks.iter().map(|x| x.est_seconds).sum::<u32>() + 4 * 65 + USE_SECS;
    assert!(secs <= 12 * 60);
}

#[test]
fn new_questions_respect_the_daily_room() {
    // Room for three questions: two cards, the second one without the recognition question.
    let a = Available {
        fresh: fresh(8),
        ..room(3)
    };
    let s = select(20, &a);
    assert_eq!(s.fresh.len(), 2);
    assert!(s.fresh[0].recognition.is_some() && s.fresh[1].recognition.is_none());
    assert!(select(
        20,
        &Available {
            fresh: fresh(8),
            ..room(0)
        }
    )
    .fresh
    .is_empty());
    let paused = Available {
        fresh: fresh(8),
        new_paused: true,
        ..room(10)
    };
    assert!(select(20, &paused).fresh.is_empty());
}

#[test]
fn started_cards_get_their_deeper_questions() {
    let a = Available {
        fresh: fresh(8),
        deeper: (0..8).map(|i| ask(i, i, FormRecall)).collect(),
        ..room(10)
    };
    let s = select(20, &a);
    let new: usize = s.asks.len()
        + s.fresh
            .iter()
            .map(|f| usize::from(f.recognition.is_some()) + 1)
            .sum::<usize>();
    assert!(
        new <= 10 && !s.asks.is_empty() && !s.fresh.is_empty(),
        "{new}"
    );
    // Without new cards, the whole room goes to them.
    let s = select(20, &Available { fresh: vec![], ..a });
    assert_eq!(s.asks.len(), 8);
}

#[test]
fn at_most_two_different_questions_per_card() {
    let a = Available {
        due: vec![
            ask(1, 1, Recognition),
            ask(2, 1, Recognition),
            ask(3, 1, MeaningRecall),
            ask(4, 1, FormRecall),
        ],
        ..room(10)
    };
    let ids: Vec<i64> = select(12, &a).asks.iter().map(|x| x.prompt_id).collect();
    assert_eq!(ids, vec![1, 3]);
}

#[test]
fn review_limit_is_respected() {
    let a = Available {
        due: (0..40).map(|i| ask(i, i, MeaningRecall)).collect(),
        review_room: 3,
        ..room(10)
    };
    assert_eq!(select(20, &a).reviews, 3);
}

#[test]
fn spread_avoids_repeating_a_card() {
    let out = spread(vec![1, 1, 1, 2, 3], |x| *x);
    assert!(out.windows(2).all(|w| w[0] != w[1]), "{out:?}");
    let out = spread(vec![2, 3, 1, 1], |x| *x);
    assert!(out.windows(2).all(|w| w[0] != w[1]), "{out:?}");
    assert_eq!(spread(vec![7, 7], |x| *x), vec![7, 7]);
}
