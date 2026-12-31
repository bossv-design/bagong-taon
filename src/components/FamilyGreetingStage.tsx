'use client';

import { type MouseEvent } from 'react';
import { GENERATED_IMAGES } from '../data/filipinoNewYearData';
import { ENRIQUEZ_FAMILY_GREETING } from '../utils/countdownStage';
import { ResilientImage } from './ResilientImage';

interface FamilyGreetingStageProps {
  onSkyClick: (clientX: number, clientY: number) => void;
}

export function FamilyGreetingStage({ onSkyClick }: FamilyGreetingStageProps) {

  const handleBackdropClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as Element | null;
    if (target?.closest('button, input, label, [data-greeting-card="true"]')) {
      return;
    }
    onSkyClick(event.clientX, event.clientY);
  };

  return (
    <main
      data-testid="celebration-stage"
      onClick={handleBackdropClick}
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#0A0D16] px-5 py-10 text-[#F7F1E4] sm:px-8 cursor-crosshair"
    >
      {/* Atmospheric Manila New Year sky photography behind live fireworks */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <ResilientImage
          src={GENERATED_IMAGES.heroManila}
          alt="Festive Filipino Capiz parol lanterns glowing under New Year fireworks over Manila"
          fallbackTitle="Manigong Bagong Taon — Pilipinas"
          className="h-full w-full object-cover opacity-38"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0D16]/78 via-[#0E1322]/68 to-[#0A0D16]/90" />
      </div>

      {/* Centered Enriquez Family New Year Greeting Card */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
        <article
          data-greeting-card="true"
          data-testid="enriquez-greeting-card"
          className="w-full cursor-default rounded-2xl border border-[#F5D07A]/28 bg-[#0B0F1A]/36 px-7 py-10 text-center shadow-[0_24px_80px_rgba(0,0,0,0.5)] ring-1 ring-inset ring-white/10 backdrop-blur-[3px] backdrop-saturate-150 sm:px-12 sm:py-12"
        >
          <p className="text-xs font-medium tracking-[0.2em] text-[#E7B14B]">
            {ENRIQUEZ_FAMILY_GREETING.kicker}
          </p>

          <h1 className="mt-4 font-display text-[clamp(2.25rem,5vw,3.85rem)] font-semibold leading-[1.08] tracking-tight text-[#FAF4E8] [text-wrap:balance]">
            {ENRIQUEZ_FAMILY_GREETING.headline}
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#E3DACB] sm:text-lg">
            {ENRIQUEZ_FAMILY_GREETING.tagalogMessage}
          </p>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#BEB6A7] sm:text-base">
            {ENRIQUEZ_FAMILY_GREETING.englishMessage}
          </p>

          <div
            aria-hidden="true"
            className="mx-auto my-7 h-px w-24 bg-[#E7B14B]/40"
          />

          <p className="text-sm text-[#C8C0B0]">
            {ENRIQUEZ_FAMILY_GREETING.signOffPrefix}
          </p>
          <p
            data-testid="greeting-sender"
            className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#F5D07A] sm:text-4xl"
          >
            {ENRIQUEZ_FAMILY_GREETING.sender}
          </p>
        </article>

        <p className="mt-6 text-xs text-[#9E9689]">
          Click anywhere on the night sky to launch another firework
        </p>
      </div>
    </main>
  );
}
