import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCountdown,
  calculateFruitProgress,
  filterWishes,
  formatShareableGreeting,
  hasValidationErrors,
  padTwoDigits,
  toggleFruitSelection,
  toggleWishCheers,
  validateGreetingInput,
} from './newYearLogic';
import { INITIAL_WISHES } from '../data/filipinoNewYearData';

test('calculateCountdown accurately computes remaining time in Manila (UTC+8)', () => {
  // Dec 31, 2026 at 23:58:30 PHT = 15:58:30 UTC
  const nowUtc = Date.UTC(2026, 11, 31, 15, 58, 30);
  const state = calculateCountdown(nowUtc, 'manila');

  assert.equal(state.targetYear, 2027);
  assert.equal(state.days, 0);
  assert.equal(state.hours, 0);
  assert.equal(state.minutes, 1);
  assert.equal(state.seconds, 30);
  assert.equal(state.isMidnightReached, false);
});

test('calculateCountdown detects New Year Day in Manila (UTC+8)', () => {
  // Jan 1, 2027 at 00:05:00 PHT = Dec 31, 2026 at 16:05:00 UTC
  const nowUtc = Date.UTC(2026, 11, 31, 16, 5, 0);
  const state = calculateCountdown(nowUtc, 'manila');

  assert.equal(state.targetYear, 2027);
  assert.equal(state.days, 0);
  assert.equal(state.hours, 0);
  assert.equal(state.minutes, 0);
  assert.equal(state.seconds, 0);
  assert.equal(state.isMidnightReached, true);
});

test('padTwoDigits zero-pads single digits cleanly', () => {
  assert.equal(padTwoDigits(4), '04');
  assert.equal(padTwoDigits(12), '12');
  assert.equal(padTwoDigits(-2), '00');
});

test('validateGreetingInput rejects blank fields and accepts valid input', () => {
  const invalid = validateGreetingInput({
    recipient: '   ',
    sender: '',
    message: 'Hi',
  });
  assert.equal(hasValidationErrors(invalid), true);
  assert.ok(invalid.recipient);
  assert.ok(invalid.sender);
  assert.ok(invalid.message);

  const valid = validateGreetingInput({
    recipient: 'Tita Lorna',
    sender: 'Pamilya Santos',
    message: 'Manigong Bagong Taon po sa inyong buong pamilya!',
  });
  assert.equal(hasValidationErrors(valid), false);
});

test('formatShareableGreeting creates clean multi-line Filipino greeting text per dialect', () => {
  const tagalog = formatShareableGreeting(
    {
      recipient: 'Lola Rosa',
      sender: 'Carlo',
      salutation: 'Manigong Bagong Taon',
      headline: 'Bagong Pag-asa',
      message: 'Nawa ay maging masaya at malusog ang buong taon.',
      dialect: 'Tagalog',
    },
    2027
  );

  assert.ok(tagalog.includes('Manigong Bagong Taon 2027!'));
  assert.ok(tagalog.includes('Para kay Lola Rosa,'));
  assert.ok(tagalog.includes('Nagmamahal, Carlo'));

  const bisaya = formatShareableGreeting(
    {
      recipient: 'Lola Rosa',
      sender: 'Carlo',
      salutation: 'Malipayong Bag-ong Tuig',
      headline: 'Mauswagong Tuig',
      message: 'Hinaut nga puno sa grasya ang inyong pamilya.',
      dialect: 'Bisaya',
    },
    2027
  );

  assert.ok(bisaya.includes('Alang kang Lola Rosa,'));
  assert.ok(bisaya.includes('Nagmahal, Carlo'));
});

test('filterWishes filters accurately by dialect', () => {
  const all = filterWishes(INITIAL_WISHES, 'All');
  assert.equal(all.length, INITIAL_WISHES.length);

  const bisayaOnly = filterWishes(INITIAL_WISHES, 'Bisaya');
  assert.ok(bisayaOnly.length >= 1);
  assert.ok(bisayaOnly.every((w) => w.dialect === 'Bisaya'));
});

test('toggleWishCheers increments and decrements cheers idempotently', () => {
  const firstId = INITIAL_WISHES[0].id;
  const initialCount = INITIAL_WISHES[0].cheers;

  const afterLike = toggleWishCheers(INITIAL_WISHES, firstId);
  assert.equal(afterLike[0].cheers, initialCount + 1);
  assert.equal(afterLike[0].cheeredByMe, true);

  const afterUnlike = toggleWishCheers(afterLike, firstId);
  assert.equal(afterUnlike[0].cheers, initialCount);
  assert.equal(afterUnlike[0].cheeredByMe, false);
});

test('toggleFruitSelection and calculateFruitProgress track Media Noche checklist', () => {
  let selected: string[] = [];
  selected = toggleFruitSelection(selected, 'ubas');
  selected = toggleFruitSelection(selected, 'mansanas');
  assert.deepEqual(selected, ['ubas', 'mansanas']);

  const progress = calculateFruitProgress(selected, 12);
  assert.equal(progress.count, 2);
  assert.equal(progress.total, 12);
  assert.equal(progress.percent, 17);
  assert.equal(progress.isComplete, false);

  selected = toggleFruitSelection(selected, 'ubas');
  assert.deepEqual(selected, ['mansanas']);
});
