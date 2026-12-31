export type GreetingPhase = 'countdown' | 'final-ten' | 'celebration';

export const TARGET_NEW_YEAR = 2027;
export const TARGET_CLOCK_LABEL = '12:00 AM PHT';
export const PHILIPPINE_OFFSET_MS = 8 * 60 * 60 * 1000;
export const FINAL_COUNTDOWN_START = 10;
export const FINAL_COUNTDOWN_ZERO_HOLD_MS = 500;

export interface LiveCountdown {
  hours: number;
  minutes: number;
  seconds: number;
  totalSecondsRemaining: number;
  isComplete: boolean;
  isFinalTenSeconds: boolean;
  targetLabel: string;
}

export interface FinalTenState {
  currentNumber: number;
  filipinoWord: string;
  progressRatio: number;
  isComplete: boolean;
}

const FILIPINO_COUNTDOWN_WORDS: Record<number, string> = {
  10: 'Sampu',
  9: 'Siyam',
  8: 'Walo',
  7: 'Pito',
  6: 'Anim',
  5: 'Lima',
  4: 'Apat',
  3: 'Tatlo',
  2: 'Dalawa',
  1: 'Isa',
  0: 'Manigong Bagong Taon!',
};

export function getFilipinoCountdownWord(secondsRemaining: number): string {
  const clamped = Math.max(0, Math.floor(secondsRemaining));
  return FILIPINO_COUNTDOWN_WORDS[clamped] ?? '';
}

export function formatCountdownDigit(value: number): string {
  const clamped = Math.max(0, Math.floor(value));
  return String(clamped).padStart(2, '0');
}

/**
 * Resolves the initial phase on load. Visitors always start on the live Philippine
 * Standard Time countdown to 12:00 AM PHT; once that countdown finishes, it
 * automatically enters the 10-to-0 final reveal countdown.
 */
export function resolveInitialPhase(
  search: string = '',
  assumeMainCountdownDone: boolean = false
): GreetingPhase {
  if (search) {
    try {
      const params = new URLSearchParams(search);
      const raw = params.get('countdownSeconds');
      if (raw !== null) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 1) {
          return 'countdown';
        }
      }
    } catch {
      // Ignore malformed query string
    }
  }
  return assumeMainCountdownDone ? 'final-ten' : 'countdown';
}

/**
 * Optional `?finalSeconds=N` (1..10) override for fast automated testing;
 * defaults to 10 for the full 10-to-0 countdown reveal.
 */
export function resolveFinalCountdownStart(search: string = ''): number {
  if (!search) return FINAL_COUNTDOWN_START;
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('finalSeconds');
    if (raw === null || raw.trim() === '') return FINAL_COUNTDOWN_START;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > FINAL_COUNTDOWN_START) {
      return FINAL_COUNTDOWN_START;
    }
    return parsed;
  } catch {
    return FINAL_COUNTDOWN_START;
  }
}

/**
 * Computes the exact number (10 down to 0), Filipino word, ring progress, and
 * completion flag for the dramatic final reveal countdown. Holds on 0 briefly
 * so visitors clearly see 0 right as the fireworks and message burst open.
 */
export function calculateFinalTenState(
  elapsedMs: number,
  startFrom: number = FINAL_COUNTDOWN_START
): FinalTenState {
  const safeStart = Math.max(1, Math.floor(startFrom));
  const safeElapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const secondsElapsed = Math.floor(safeElapsed / 1000);
  const currentNumber = Math.max(0, safeStart - secondsElapsed);
  const totalDurationMs = safeStart * 1000 + FINAL_COUNTDOWN_ZERO_HOLD_MS;
  const progressRatio = Math.max(0, Math.min(1, 1 - safeElapsed / (safeStart * 1000)));

  return {
    currentNumber,
    filipinoWord: getFilipinoCountdownWord(currentNumber),
    progressRatio: Number(progressRatio.toFixed(4)),
    isComplete: safeElapsed >= totalDurationMs,
  };
}

/**
 * Resolves the upcoming 12:00:00 AM Midnight in Philippine Standard Time (UTC+8, Asia/Manila)
 * relative to `nowMs`, regardless of the visitor's device timezone.
 */
export function resolveNextPhilippineMidnightMs(nowMs: number): number {
  const phtNow = new Date(nowMs + PHILIPPINE_OFFSET_MS);
  const year = phtNow.getUTCFullYear();
  const month = phtNow.getUTCMonth();
  const day = phtNow.getUTCDate();

  // Next 00:00:00 in UTC+8 (Philippines does not observe Daylight Saving Time)
  return Date.UTC(year, month, day + 1, 0, 0, 0, 0) - PHILIPPINE_OFFSET_MS;
}

/**
 * Optional query override (`?countdownSeconds=N`) strictly for automated verification
 * of the zero-crossing celebration transition. On normal loads, always targets
 * 12:00 AM Midnight Philippine Standard Time (UTC+8).
 */
export function resolveCountdownTargetMs(nowMs: number, search: string = ''): number {
  if (search) {
    try {
      const params = new URLSearchParams(search);
      const raw = params.get('countdownSeconds');
      if (raw !== null) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 1) {
          const clamped = Math.min(3600, parsed);
          return nowMs + clamped * 1000;
        }
      }
    } catch {
      // Fall back to Philippine midnight target
    }
  }
  return resolveNextPhilippineMidnightMs(nowMs);
}

/**
 * Calculates live remaining Hours, Minutes, and Seconds from `nowMs` to the locked `targetMs`.
 */
export function calculateLiveCountdown(nowMs: number, targetMs: number): LiveCountdown {
  const remainingMs = Math.max(0, targetMs - nowMs);
  const totalSecondsRemaining = remainingMs === 0 ? 0 : Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSecondsRemaining / 3600);
  const minutes = Math.floor((totalSecondsRemaining % 3600) / 60);
  const seconds = totalSecondsRemaining % 60;

  return {
    hours,
    minutes,
    seconds,
    totalSecondsRemaining,
    isComplete: remainingMs === 0,
    isFinalTenSeconds: totalSecondsRemaining > 0 && totalSecondsRemaining <= 10,
    targetLabel: TARGET_CLOCK_LABEL,
  };
}

/**
 * Formats `nowMs` explicitly in Philippine Standard Time (Asia/Manila, UTC+8).
 */
export function formatPhilippineClockTime(nowMs: number): string {
  const formatted = new Date(nowMs).toLocaleTimeString('en-US', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${formatted} PHT`;
}

export const ENRIQUEZ_FAMILY_GREETING = {
  kicker: `Bagong Taon ${TARGET_NEW_YEAR} · Pilipinas`,
  headline: `Manigong Bagong Taon ${TARGET_NEW_YEAR}!`,
  tagalogMessage:
    'Nawa ay mapuno ng biyaya, magandang kalusugan, kapayapaan, at walang hanggang pagmamahalan ang inyong tahanan ngayong bagong taon. Maraming salamat sa pagiging bahagi ng aming buhay—sabay-sabay nating salubungin ang mas maliwanag at masaganang bukas.',
  englishMessage:
    'Wishing you and your loved ones warmth, good health, and overflowing blessings in every month ahead.',
  signOffPrefix: 'Nagmamahal at bumabati,',
  sender: 'Enriquez Family',
} as const;
