import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENRIQUEZ_FAMILY_GREETING,
  FINAL_COUNTDOWN_ZERO_HOLD_MS,
  TARGET_CLOCK_LABEL,
  calculateFinalTenState,
  calculateLiveCountdown,
  formatCountdownDigit,
  formatPhilippineClockTime,
  getFilipinoCountdownWord,
  resolveCountdownTargetMs,
  resolveFinalCountdownStart,
  resolveInitialPhase,
  resolveNextPhilippineMidnightMs,
} from './countdownStage';

test('resolveNextPhilippineMidnightMs computes ~6h20m from 5:40 PM PHT on Dec 31 to 12:00 AM Jan 1 PHT', () => {
  // Dec 31, 2026 17:40:30 PHT = 09:40:30 UTC
  const nowUtc = Date.UTC(2026, 11, 31, 9, 40, 30, 0);
  const target = resolveNextPhilippineMidnightMs(nowUtc);

  // Midnight Jan 1, 2027 PHT = Dec 31, 2026 16:00:00 UTC
  assert.equal(target, Date.UTC(2026, 11, 31, 16, 0, 0, 0));

  const countdown = calculateLiveCountdown(nowUtc, target);
  assert.equal(countdown.hours, 6);
  assert.equal(countdown.minutes, 19);
  assert.equal(countdown.seconds, 30);
  assert.equal(countdown.isComplete, false);
  assert.equal(countdown.targetLabel, TARGET_CLOCK_LABEL);
});

test('formatPhilippineClockTime always formats in Asia/Manila (PHT)', () => {
  // Dec 31, 2026 09:40:30 UTC = 5:40:30 PM PHT
  const nowUtc = Date.UTC(2026, 11, 31, 9, 40, 30, 0);
  const formatted = formatPhilippineClockTime(nowUtc);
  assert.equal(formatted, '5:40:30 PM PHT');
});

test('calculateLiveCountdown flags final ten seconds and triggers completion at Philippine midnight', () => {
  const target = Date.UTC(2026, 11, 31, 16, 0, 0, 0);

  const tenSecBefore = calculateLiveCountdown(target - 10_000, target);
  assert.equal(tenSecBefore.hours, 0);
  assert.equal(tenSecBefore.minutes, 0);
  assert.equal(tenSecBefore.seconds, 10);
  assert.equal(tenSecBefore.isFinalTenSeconds, true);
  assert.equal(tenSecBefore.isComplete, false);
  assert.equal(getFilipinoCountdownWord(tenSecBefore.seconds), 'Sampu');

  const exactMidnight = calculateLiveCountdown(target, target);
  assert.equal(exactMidnight.hours, 0);
  assert.equal(exactMidnight.minutes, 0);
  assert.equal(exactMidnight.seconds, 0);
  assert.equal(exactMidnight.isComplete, true);
});

test('calculateFinalTenState counts cleanly from 10 down to 0 and completes after zero hold', () => {
  const atStart = calculateFinalTenState(0);
  assert.equal(atStart.currentNumber, 10);
  assert.equal(atStart.filipinoWord, 'Sampu');
  assert.equal(atStart.isComplete, false);

  const atFive = calculateFinalTenState(5_200);
  assert.equal(atFive.currentNumber, 5);
  assert.equal(atFive.filipinoWord, 'Lima');
  assert.equal(atFive.isComplete, false);

  const atOne = calculateFinalTenState(9_500);
  assert.equal(atOne.currentNumber, 1);
  assert.equal(atOne.filipinoWord, 'Isa');
  assert.equal(atOne.isComplete, false);

  const atZero = calculateFinalTenState(10_000);
  assert.equal(atZero.currentNumber, 0);
  assert.equal(atZero.filipinoWord, 'Manigong Bagong Taon!');
  assert.equal(atZero.isComplete, false);

  const done = calculateFinalTenState(10_000 + FINAL_COUNTDOWN_ZERO_HOLD_MS);
  assert.equal(done.currentNumber, 0);
  assert.equal(done.isComplete, true);
});

test('resolveInitialPhase defaults to live 12:00 AM PHT countdown and resolveFinalCountdownStart defaults to 10', () => {
  assert.equal(resolveInitialPhase(''), 'countdown');
  assert.equal(resolveInitialPhase('', false), 'countdown');
  assert.equal(resolveInitialPhase('', true), 'final-ten');
  assert.equal(resolveInitialPhase('?countdownSeconds=3', true), 'countdown');
  assert.equal(resolveFinalCountdownStart(''), 10);
  assert.equal(resolveFinalCountdownStart('?finalSeconds=3'), 3);
  assert.equal(resolveFinalCountdownStart('?finalSeconds=99'), 10);
});

test('resolveCountdownTargetMs defaults to Philippine midnight and supports valid override', () => {
  const now = Date.UTC(2026, 11, 31, 9, 40, 0, 0);
  assert.equal(resolveCountdownTargetMs(now, ''), resolveNextPhilippineMidnightMs(now));
  assert.equal(resolveCountdownTargetMs(now, '?countdownSeconds=5'), now + 5000);
  assert.equal(resolveCountdownTargetMs(now, '?countdownSeconds=bad'), resolveNextPhilippineMidnightMs(now));
});

test('formatCountdownDigit and Enriquez Family greeting data are clean', () => {
  assert.equal(formatCountdownDigit(6), '06');
  assert.equal(ENRIQUEZ_FAMILY_GREETING.sender, 'Enriquez Family');
});
