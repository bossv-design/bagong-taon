'use client';

import { GENERATED_IMAGES } from '../data/filipinoNewYearData';
import {
  TARGET_NEW_YEAR,
  formatCountdownDigit,
  formatPhilippineClockTime,
  getFilipinoCountdownWord,
  type LiveCountdown,
} from '../utils/countdownStage';
import { ResilientImage } from './ResilientImage';

interface CountdownStageProps {
  countdown: LiveCountdown;
  nowMs: number;
  isHydrated?: boolean;
}

export function CountdownStage({
  countdown,
  nowMs,
  isHydrated = true,
}: CountdownStageProps) {
  const filipinoWord =
    isHydrated && countdown.isFinalTenSeconds
      ? getFilipinoCountdownWord(countdown.totalSecondsRemaining)
      : '';

  const timeUnits = [
    {
      id: 'hours',
      label: 'Hours',
      value: isHydrated ? formatCountdownDigit(countdown.hours) : '--',
    },
    {
      id: 'minutes',
      label: 'Minutes',
      value: isHydrated ? formatCountdownDigit(countdown.minutes) : '--',
    },
    {
      id: 'seconds',
      label: 'Seconds',
      value: isHydrated ? formatCountdownDigit(countdown.seconds) : '--',
    },
  ];

  return (
    <main
      data-testid="countdown-stage"
      className="relative flex min-h-screen w-full flex-col items-center justify-between overflow-hidden bg-[#0A0D16] px-5 py-10 text-[#F7F1E4] sm:px-8"
    >
      {/* Subtle atmospheric Manila night backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <ResilientImage
          src={GENERATED_IMAGES.heroManila}
          alt=""
          fallbackTitle=""
          className="h-full w-full object-cover opacity-18"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0D16]/90 via-[#0C101C]/82 to-[#0A0D16]/96" />
      </div>

      {/* Top quiet Filipino New Year kicker */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <p className="text-xs font-medium tracking-[0.2em] text-[#E7B14B]">
          Salubong {TARGET_NEW_YEAR} · Philippine Standard Time
        </p>
      </div>

      {/* Central live countdown from current Philippine time to 12:00 AM Midnight PHT */}
      <section
        aria-label={`Live countdown to ${countdown.targetLabel}`}
        className="relative z-10 my-auto flex w-full max-w-3xl flex-col items-center text-center"
      >
        <h1 className="font-display text-[clamp(1.9rem,4vw,3.15rem)] font-medium tracking-tight text-[#FAF4E8] [text-wrap:balance]">
          Countdown to New Year {TARGET_NEW_YEAR}
        </h1>

        <div
          role="timer"
          aria-live="off"
          data-testid="countdown-timer"
          className="mt-8 flex items-center justify-center gap-3 sm:gap-5"
        >
          {timeUnits.map((unit, index) => (
            <div key={unit.id} className="flex items-center gap-3 sm:gap-5">
              <div className="flex min-w-[88px] flex-col items-center rounded-xl border border-[#F5EFE4]/14 bg-[#111524]/88 px-4 py-5 backdrop-blur-sm sm:min-w-[144px] sm:px-6 sm:py-7">
                <span
                  data-testid={`countdown-${unit.id}`}
                  className="font-mono-num text-4xl font-semibold tracking-tight text-[#FAF4E8] sm:text-7xl"
                >
                  {unit.value}
                </span>
                <span className="mt-2 text-xs font-medium tracking-wider text-[#B8B0A2] sm:text-sm">
                  {unit.label}
                </span>
              </div>
              {index < timeUnits.length - 1 && (
                <span
                  aria-hidden="true"
                  className="font-mono-num text-3xl font-light text-[#E7B14B]/70 sm:text-5xl"
                >
                  :
                </span>
              )}
            </div>
          ))}
        </div>

        {filipinoWord ? (
          <p
            data-testid="countdown-word"
            className="mt-6 font-display text-2xl italic text-[#E7B14B] sm:text-3xl"
          >
            {filipinoWord}
          </p>
        ) : (
          <p
            data-testid="countdown-clock-meta"
            className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#BDB5A6] sm:text-sm"
          >
            <span>
              Philippine Time:{' '}
              <span className="font-mono-num text-[#F7F1E4]">
                {isHydrated ? formatPhilippineClockTime(nowMs) : '--:--:-- PHT'}
              </span>
            </span>
            <span aria-hidden="true" className="text-[#E7B14B]/60">
              ·
            </span>
            <span>
              Target:{' '}
              <span className="font-mono-num text-[#E7B14B]">
                {countdown.targetLabel}
              </span>
            </span>
          </p>
        )}
      </section>

      <div aria-hidden="true" className="relative z-10 h-4" />
    </main>
  );
}
