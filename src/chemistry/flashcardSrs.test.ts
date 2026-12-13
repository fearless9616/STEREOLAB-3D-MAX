import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JEE_NAME_REACTION_FLASHCARDS,
  STEREO_OUTCOME_CATEGORIES,
} from '../data/jeeNameReactionFlashcards';
import {
  JEE_MECHANISM_BREAKDOWNS,
  MECHANISM_FAMILIES,
} from '../data/jeeMechanismBreakdowns';
import { ALL_PRESET_MAP } from './presets';
import {
  computeDeckStats,
  computeMechanismProfilePoints,
  filterAndOrderDeck,
  formatIntervalLabel,
  isCardDue,
  isCardMastered,
  previewNextIntervalDays,
  rateFlashcard,
  recordPredictAttempt,
  shuffleCards,
  toggleBookmarkProgress,
  type FlashcardProgressMap,
} from './flashcardSrs';

const NOW = 1_750_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

test('JEE name reaction flashcard deck has unique IDs, complete metadata, and valid 3D Lab preset links', () => {
  assert.ok(
    JEE_NAME_REACTION_FLASHCARDS.length >= 24,
    `Expected at least 24 high-yield cards, got ${JEE_NAME_REACTION_FLASHCARDS.length}`,
  );

  const seenIds = new Set<string>();
  const validOutcomes = new Set<string>(STEREO_OUTCOME_CATEGORIES);

  for (const card of JEE_NAME_REACTION_FLASHCARDS) {
    assert.ok(!seenIds.has(card.id), `Duplicate card id: ${card.id}`);
    seenIds.add(card.id);

    assert.ok(card.reactionName.trim().length > 3, `Missing reactionName on ${card.id}`);
    assert.ok(card.reagents.trim().length > 2, `Missing reagents on ${card.id}`);
    assert.ok(card.stereoRuleShort.trim().length > 5, `Missing stereoRuleShort on ${card.id}`);
    assert.ok(card.jeeTrap.trim().length > 10, `Missing jeeTrap on ${card.id}`);
    assert.ok(
      validOutcomes.has(card.stereoOutcome),
      `Invalid stereoOutcome "${card.stereoOutcome}" on ${card.id}`,
    );
    assert.equal(card.quickPredictChoices.length, 4, `Expected 4 choices on ${card.id}`);
    assert.ok(
      card.correctChoiceIndex >= 0 && card.correctChoiceIndex <= 3,
      `Invalid correctChoiceIndex on ${card.id}`,
    );
    assert.ok(
      ALL_PRESET_MAP[card.relatedPresetId],
      `Card ${card.id} points to unknown 3D preset "${card.relatedPresetId}"`,
    );
  }
});

test('SM-2 spaced repetition transitions accurately for again, hard, good, and easy', () => {
  const cardId = JEE_NAME_REACTION_FLASHCARDS[0].id;

  const afterGood = rateFlashcard(undefined, cardId, 'good', NOW);
  assert.equal(afterGood.reps, 1);
  assert.equal(afterGood.intervalDays, 3);
  assert.equal(afterGood.dueAt, NOW + 3 * DAY_MS);
  assert.equal(isCardMastered(afterGood), true);
  assert.equal(isCardDue(afterGood, NOW), false);
  assert.equal(isCardDue(afterGood, NOW + 3 * DAY_MS), true);

  const afterSecondGood = rateFlashcard(afterGood, cardId, 'good', NOW + 3 * DAY_MS);
  assert.ok(afterSecondGood.intervalDays > afterGood.intervalDays);
  assert.equal(afterSecondGood.reps, 2);

  const afterAgain = rateFlashcard(afterSecondGood, cardId, 'again', NOW + 4 * DAY_MS);
  assert.equal(afterAgain.intervalDays, 0);
  assert.equal(afterAgain.box, 0);
  assert.equal(afterAgain.lapses, 1);
  assert.equal(isCardMastered(afterAgain), false);
  assert.equal(isCardDue(afterAgain, NOW + 4 * DAY_MS), true);

  const afterHard = rateFlashcard(undefined, cardId, 'hard', NOW);
  assert.equal(afterHard.intervalDays, 1);
  assert.equal(isCardMastered(afterHard), false);

  const afterEasy = rateFlashcard(undefined, cardId, 'easy', NOW);
  assert.equal(afterEasy.intervalDays, 7);
  assert.equal(isCardMastered(afterEasy), true);
});

test('previewNextIntervalDays matches actual rateFlashcard output and formats cleanly', () => {
  const cardId = 'test-card';
  const ratings = ['again', 'hard', 'good', 'easy'] as const;
  for (const r of ratings) {
    const preview = previewNextIntervalDays(undefined, r);
    const actual = rateFlashcard(undefined, cardId, r, NOW).intervalDays;
    assert.equal(preview, actual);
  }
  assert.equal(formatIntervalLabel(0), 'Now');
  assert.equal(formatIntervalLabel(1), '1d');
  assert.equal(formatIntervalLabel(7), '7d');
  assert.equal(formatIntervalLabel(45), '1.5mo');
});

test('filtering and ordering prioritizes lapsed and due cards and respects outcome/search/bookmark filters', () => {
  const c0 = JEE_NAME_REACTION_FLASHCARDS[0];
  const c1 = JEE_NAME_REACTION_FLASHCARDS[1];
  const c2 = JEE_NAME_REACTION_FLASHCARDS[2];

  const progressMap: FlashcardProgressMap = {
    [c0.id]: rateFlashcard(undefined, c0.id, 'easy', NOW), // scheduled +7d (not due)
    [c1.id]: toggleBookmarkProgress(rateFlashcard(undefined, c1.id, 'again', NOW), c1.id), // lapsed + bookmarked
    [c2.id]: rateFlashcard(undefined, c2.id, 'good', NOW), // scheduled +3d (not due)
  };

  const orderedAll = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    progressMap,
    { mode: 'all', stereoOutcome: 'All', classLevel: 'All', searchQuery: '' },
    NOW,
  );
  assert.equal(orderedAll[0].id, c1.id, 'Lapsed card rated Again must appear first');

  const dueOnly = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    progressMap,
    { mode: 'due', stereoOutcome: 'All', classLevel: 'All', searchQuery: '' },
    NOW,
  );
  assert.ok(!dueOnly.some((c) => c.id === c0.id), 'Card due in 7d should not be in due queue now');
  assert.ok(dueOnly.some((c) => c.id === c1.id), 'Lapsed card should be in due queue');

  const bookmarkedOnly = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    progressMap,
    { mode: 'bookmarked', stereoOutcome: 'All', classLevel: 'All', searchQuery: '' },
    NOW,
  );
  assert.equal(bookmarkedOnly.length, 1);
  assert.equal(bookmarkedOnly[0].id, c1.id);

  const synOnly = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    progressMap,
    { mode: 'all', stereoOutcome: 'Syn-Addition', classLevel: 'All', searchQuery: '' },
    NOW,
  );
  assert.ok(synOnly.length >= 3);
  assert.ok(synOnly.every((c) => c.stereoOutcome === 'Syn-Addition'));

  const searchBeckmann = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    progressMap,
    { mode: 'all', stereoOutcome: 'All', classLevel: 'All', searchQuery: 'beckmann' },
    NOW,
  );
  assert.equal(searchBeckmann.length, 1);
  assert.match(searchBeckmann[0].reactionName, /Beckmann/i);
});

test('computeDeckStats accurately aggregates counts, outcomes, and self-test accuracy', () => {
  const c0 = JEE_NAME_REACTION_FLASHCARDS[0];
  const c1 = JEE_NAME_REACTION_FLASHCARDS[1];

  let p0 = rateFlashcard(undefined, c0.id, 'good', NOW);
  p0 = recordPredictAttempt(p0, c0.id, true);
  p0 = toggleBookmarkProgress(p0, c0.id);

  let p1 = rateFlashcard(undefined, c1.id, 'hard', NOW);
  p1 = recordPredictAttempt(p1, c1.id, false);

  const stats = computeDeckStats(
    JEE_NAME_REACTION_FLASHCARDS,
    { [c0.id]: p0, [c1.id]: p1 },
    NOW,
  );

  assert.equal(stats.total, JEE_NAME_REACTION_FLASHCARDS.length);
  assert.equal(stats.mastered, 1);
  assert.equal(stats.learning, 1);
  assert.equal(stats.newCards, JEE_NAME_REACTION_FLASHCARDS.length - 2);
  assert.equal(stats.mastered + stats.learning + stats.newCards, stats.total);
  assert.equal(stats.bookmarked, 1);
  assert.equal(stats.predictAttempts, 2);
  assert.equal(stats.predictCorrect, 1);
  assert.equal(stats.predictAccuracyPct, 50);
  assert.equal(stats.dueNow, JEE_NAME_REACTION_FLASHCARDS.length - 2);
});

test('shuffleCards preserves all elements without mutating source array', () => {
  const source = [1, 2, 3, 4, 5];
  let seed = 0.42;
  const deterministicRng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const shuffled = shuffleCards(source, deterministicRng);
  assert.deepEqual(source, [1, 2, 3, 4, 5]);
  assert.equal(shuffled.length, source.length);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), source);
});

test('every JEE name reaction card has a complete mechanism breakdown, single RDS, and valid mechanism quiz', () => {
  assert.ok(
    JEE_NAME_REACTION_FLASHCARDS.length >= 32,
    `Expected at least 32 cards, got ${JEE_NAME_REACTION_FLASHCARDS.length}`,
  );
  const validFamilies = new Set<string>(MECHANISM_FAMILIES);

  for (const card of JEE_NAME_REACTION_FLASHCARDS) {
    const mech = JEE_MECHANISM_BREAKDOWNS[card.id];
    assert.ok(mech, `Missing mechanism breakdown for card "${card.id}"`);
    assert.ok(
      validFamilies.has(mech.mechanismFamily),
      `Invalid mechanismFamily "${mech.mechanismFamily}" on ${card.id}`,
    );
    assert.ok(mech.keyIntermediate.trim().length > 4, `Missing keyIntermediate on ${card.id}`);
    assert.ok(mech.rateLaw.trim().length > 4, `Missing rateLaw on ${card.id}`);
    assert.ok(mech.steps.length >= 3, `Expected >= 3 mechanism steps on ${card.id}`);

    const rdsCount = mech.steps.filter((s) => s.isRds).length;
    assert.equal(rdsCount, 1, `Expected exactly 1 RDS step on ${card.id}, got ${rdsCount}`);

    mech.steps.forEach((step, idx) => {
      assert.equal(step.stepNumber, idx + 1, `Non-sequential stepNumber on ${card.id}`);
      assert.ok(step.title.trim().length > 3);
      assert.ok(step.arrowPush.trim().length > 5);
      assert.ok(step.species.trim().length > 2);
      assert.ok(step.energyLevel >= 0 && step.energyLevel <= 100);
    });

    assert.equal(mech.mechanismQuiz.choices.length, 4);
    assert.ok(mech.mechanismQuiz.correctIndex >= 0 && mech.mechanismQuiz.correctIndex <= 3);
    assert.ok(mech.mechanismQuiz.explanation.trim().length > 10);
  }
});

test('filterAndOrderDeck filters by mechanismFamily and matches intermediate/mechanism keywords', () => {
  const rearrangements = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    {},
    {
      mode: 'all',
      stereoOutcome: 'All',
      mechanismFamily: '1,2-Rearrangement',
      classLevel: 'All',
      searchQuery: '',
    },
    NOW,
  );
  assert.ok(rearrangements.length >= 5);
  assert.ok(
    rearrangements.every(
      (c) => JEE_MECHANISM_BREAKDOWNS[c.id]?.mechanismFamily === '1,2-Rearrangement',
    ),
  );

  const benzyneHits = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    {},
    {
      mode: 'all',
      stereoOutcome: 'All',
      mechanismFamily: 'All',
      classLevel: 'All',
      searchQuery: 'benzyne',
    },
    NOW,
  );
  assert.equal(benzyneHits.length, 1);
  assert.equal(benzyneHits[0].id, 'nrx-benzyne-cine');

  const criegeeHits = filterAndOrderDeck(
    JEE_NAME_REACTION_FLASHCARDS,
    {},
    {
      mode: 'all',
      stereoOutcome: 'All',
      mechanismFamily: 'All',
      classLevel: 'All',
      searchQuery: 'criegee',
    },
    NOW,
  );
  assert.equal(criegeeHits.length, 1);
  assert.equal(criegeeHits[0].id, 'nrx-baeyer-villiger');
});

test('computeMechanismProfilePoints generates monotonically increasing finite coordinates and valid SVG paths', () => {
  const sampleMech = JEE_MECHANISM_BREAKDOWNS['nrx-hofmann-bromamide'];
  const profile = computeMechanismProfilePoints(sampleMech.steps, 460, 128);

  assert.equal(profile.nodes.length, sampleMech.steps.length);
  assert.ok(profile.pathD.startsWith('M '));
  assert.ok(profile.areaD.endsWith(' Z'));
  assert.ok(profile.nodes.some((n) => n.isRds));

  let prevX = profile.reactantPoint.x;
  for (const node of profile.nodes) {
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y));
    assert.ok(node.x > prevX, 'Mechanism node X coordinates must increase monotonically');
    assert.ok(node.y >= 0 && node.y <= profile.height);
    prevX = node.x;
  }
  assert.ok(profile.productPoint.x > prevX);
});
