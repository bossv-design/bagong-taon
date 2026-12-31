'use client';

import { GENERATED_IMAGES } from '../data/filipinoNewYearData';
import { TARGET_NEW_YEAR, type FinalTenState } from '../utils/countdownStage';
import { ResilientImage } from './ResilientImage';

interface FinalTenStageProps {
  state: FinalTenState;
}

const RING_RADIUS = 108;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function FinalTenStage({ state }: FinalTenStageProps) {
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - state.progressRatio);
  const isZero = state.currentNumber === 0;

  return (
    <main
      data-testid="final-ten-stage"
      className="relative flex min-h-screen w-full flex-col items-center justify-between overflow-hidden bg-[#0A0D16] px-5 py-10 text-[#F7F1E4] sm:px-8"
    >
      {/* Matching Manila New Year backdrop for a seamless reveal into fireworks */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <ResilientImage
          src={GENERATED_IMAGES.heroManila}
          alt=""
          fallbackTitle=""
          className="h-full w-full object-cover opacity-26"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0D16]/86 via-[#0C101C]/76 to-[#0A0D16]/94" />
      </div>

      {/* Quiet top kicker */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <p className="text-xs font-medium tracking-[0.22em] text-[#E7B14B]">
          Salubong {TARGET_NEW_YEAR} · Pilipinas
        </p>
      </div>

      {/* Dramatic 10 to 0 circular countdown reveal */}
      <section
        aria-label="Final 10 second New Year countdown"
        className="relative z-10 my-auto flex flex-col items-center text-center"
      >
        <div className="relative flex h-64 w-64 items-center justify-center sm:h-76 sm:w-76">
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            className="absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="120"
              cy="120"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(245, 239, 228, 0.12)"
              strokeWidth="2.5"
            />
            <circle
              cx="120"
              cy="120"
              r={RING_RADIUS}
              fill="none"
              stroke="#E7B14B"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-150 ease-linear"
            />
          </svg>

          <span
            key={state.currentNumber}
            data-testid="final-ten-number"
            role="timer"
            aria-live="polite"
            className={`font-mono-num select-none font-semibold leading-none tracking-tight transition-transform duration-200 ${
              isZero
                ? 'scale-105 text-[7rem] text-[#F5D07A] sm:text-[8.5rem]'
                : 'text-[6.5rem] text-[#FAF4E8] sm:text-[8rem]'
            }`}
          >
            {state.currentNumber}
          </span>
        </div>

        <p
          data-testid="final-ten-word"
          className={`mt-7 font-display text-2xl italic tracking-wide sm:text-3xl ${
            isZero ? 'text-[#F5D07A]' : 'text-[#E7B14B]'
          }`}
        >
          {state.filipinoWord}
        </p>
      </section>

      <div aria-hidden="true" className="relative z-10 h-4" />
    </main>
  );
}
