import {
  DIALECT_LABELS,
  type DialectFilter,
  type DialectKey,
  type WishItem,
} from '../data/filipinoNewYearData';

export type TimezoneMode = 'manila' | 'local';

export interface CountdownState {
  targetYear: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isMidnightReached: boolean;
  formattedZoneLabel: string;
}

export interface GreetingFormInput {
  recipient: string;
  sender: string;
  salutation: string;
  headline: string;
  message: string;
  dialect: DialectKey;
}

export interface GreetingValidationErrors {
  recipient?: string;
  sender?: string;
  message?: string;
}

export interface FruitProgress {
  count: number;
  total: number;
  percent: number;
  isComplete: boolean;
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

/**
 * Computes the upcoming January 1 midnight timestamp and target year
 * for either Philippine Standard Time (UTC+8) or the user's local clock.
 */
export function calculateCountdown(nowMs: number, mode: TimezoneMode): CountdownState {
  let targetYear: number;
  let targetMs: number;
  let isNewYearDay = false;

  if (mode === 'manila') {
    const manilaNow = new Date(nowMs + MANILA_OFFSET_MS);
    const manilaYear = manilaNow.getUTCFullYear();
    const manilaMonth = manilaNow.getUTCMonth();
    const manilaDate = manilaNow.getUTCDate();

    if (manilaMonth === 0 && manilaDate === 1) {
      targetYear = manilaYear;
      targetMs = nowMs;
      isNewYearDay = true;
    } else {
      targetYear = manilaYear + 1;
      targetMs = Date.UTC(targetYear, 0, 1, 0, 0, 0) - MANILA_OFFSET_MS;
    }
  } else {
    const localNow = new Date(nowMs);
    const localYear = localNow.getFullYear();
    const localMonth = localNow.getMonth();
    const localDate = localNow.getDate();

    if (localMonth === 0 && localDate === 1) {
      targetYear = localYear;
      targetMs = nowMs;
      isNewYearDay = true;
    } else {
      targetYear = localYear + 1;
      targetMs = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
    }
  }

  const diffMs = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    targetYear,
    days,
    hours,
    minutes,
    seconds,
    isMidnightReached: isNewYearDay || diffMs === 0,
    formattedZoneLabel:
      mode === 'manila' ? 'Philippine Standard Time (UTC+8)' : 'Your Local Timezone',
  };
}

export function padTwoDigits(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function validateGreetingInput(input: {
  recipient: string;
  sender: string;
  message: string;
}): GreetingValidationErrors {
  const errors: GreetingValidationErrors = {};

  if (!input.recipient.trim()) {
    errors.recipient = 'Please enter who this greeting is for.';
  } else if (input.recipient.trim().length > 60) {
    errors.recipient = 'Recipient name must be 60 characters or fewer.';
  }

  if (!input.sender.trim()) {
    errors.sender = 'Please enter your name or family name.';
  } else if (input.sender.trim().length > 60) {
    errors.sender = 'Sender name must be 60 characters or fewer.';
  }

  if (!input.message.trim()) {
    errors.message = 'Please write a New Year message.';
  } else if (input.message.trim().length < 8) {
    errors.message = 'Message should be at least 8 characters long.';
  } else if (input.message.trim().length > 280) {
    errors.message = 'Keep your message within 280 characters so it prints cleanly.';
  }

  return errors;
}

export function hasValidationErrors(errors: GreetingValidationErrors): boolean {
  return Boolean(errors.recipient || errors.sender || errors.message);
}

export function formatShareableGreeting(
  input: GreetingFormInput,
  targetYear: number
): string {
  const labels = DIALECT_LABELS[input.dialect];
  const lines = [
    `${input.salutation.trim()} ${targetYear}!`,
    `${labels.recipientPrefix} ${input.recipient.trim()},`,
    '',
    input.message.trim(),
    '',
    `${labels.signOffPrefix}, ${input.sender.trim()}`,
  ];
  return lines.join('\n');
}

export function filterWishes(wishes: WishItem[], dialect: DialectFilter): WishItem[] {
  if (dialect === 'All') {
    return wishes;
  }
  return wishes.filter((item) => item.dialect === dialect);
}

export function toggleWishCheers(wishes: WishItem[], wishId: string): WishItem[] {
  return wishes.map((item) => {
    if (item.id !== wishId) return item;
    const nextCheered = !item.cheeredByMe;
    return {
      ...item,
      cheeredByMe: nextCheered,
      cheers: Math.max(0, item.cheers + (nextCheered ? 1 : -1)),
    };
  });
}

export function toggleFruitSelection(selectedIds: string[], fruitId: string): string[] {
  if (selectedIds.includes(fruitId)) {
    return selectedIds.filter((id) => id !== fruitId);
  }
  return [...selectedIds, fruitId];
}

export function calculateFruitProgress(
  selectedIds: string[],
  totalCount: number
): FruitProgress {
  const uniqueCount = new Set(selectedIds).size;
  const safeTotal = Math.max(1, totalCount);
  const clampedCount = Math.min(uniqueCount, safeTotal);
  const percent = Math.round((clampedCount / safeTotal) * 100);
  return {
    count: clampedCount,
    total: safeTotal,
    percent,
    isComplete: clampedCount >= safeTotal,
  };
}
