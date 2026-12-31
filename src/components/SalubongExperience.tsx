'use client';

import { useEffect, useState } from 'react';
import { FireworksCanvas, type LaunchTarget } from './FireworksCanvas';
import { CountdownStage } from './CountdownStage';
import { FinalTenStage } from './FinalTenStage';
import { FamilyGreetingStage } from './FamilyGreetingStage';
import {
  FINAL_COUNTDOWN_START,
  calculateFinalTenState,
  calculateLiveCountdown,
  resolveCountdownTargetMs,
  resolveFinalCountdownStart,
  resolveInitialPhase,
  type GreetingPhase,
} from '../utils/countdownStage';
import {
  LOUD_FIREWORKS_PHASE_SECONDS,
  computeCelebrationSoundscape,
  resolveLoudFireworksDurationMs,
} from '../utils/realFireworksAudio';

export function SalubongExperience() {
  const [hydrated, setHydrated] = useState(false);
  const [targetMs, setTargetMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(0);
  const [phase, setPhase] = useState<GreetingPhase>('countdown');

  const [finalStartNumber, setFinalStartNumber] = useState<number>(FINAL_COUNTDOWN_START);
  const [loudDurationMs, setLoudDurationMs] = useState<number>(
    LOUD_FIREWORKS_PHASE_SECONDS * 1000
  );

  const [finalTenStartedAtMs, setFinalTenStartedAtMs] = useState<number | null>(null);
  const [finalTenElapsedMs, setFinalTenElapsedMs] = useState<number>(0);

  const [celebrationStartedAtMs, setCelebrationStartedAtMs] = useState<number | null>(null);
  const [celebrationElapsedMs, setCelebrationElapsedMs] = useState<number>(0);

  const [salvoSignal, setSalvoSignal] = useState<number>(0);
  const [launchTarget, setLaunchTarget] = useState<LaunchTarget | null>(null);
  const [audioUnlockSignal, setAudioUnlockSignal] = useState<number>(0);

  // Hydrate live Philippine Standard Time clock and query params cleanly on client mount
  useEffect(() => {
    const now = Date.now();
    const search = window.location.search;
    const initialPhase = resolveInitialPhase(search);

    setNowMs(now);
    setTargetMs(resolveCountdownTargetMs(now, search));
    setFinalStartNumber(resolveFinalCountdownStart(search));
    setLoudDurationMs(resolveLoudFireworksDurationMs(search));
    setPhase(initialPhase);
    if (initialPhase === 'final-ten') {
      setFinalTenStartedAtMs(now);
      setFinalTenElapsedMs(0);
    }
    setHydrated(true);
  }, []);

  // Tick real-time clock cleanly at 250ms resolution while in the main countdown phase
  useEffect(() => {
    if (!hydrated || phase !== 'countdown') return;

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);

    return () => window.clearInterval(timer);
  }, [hydrated, phase]);

  // Tick 10-to-0 reveal countdown smoothly at 80ms resolution for crisp ring & exact second transitions
  useEffect(() => {
    if (!hydrated || phase !== 'final-ten' || finalTenStartedAtMs === null) return;

    const updateFinalTen = () => {
      setFinalTenElapsedMs(Math.max(0, Date.now() - finalTenStartedAtMs));
    };

    updateFinalTen();
    const timer = window.setInterval(updateFinalTen, 80);

    return () => window.clearInterval(timer);
  }, [hydrated, phase, finalTenStartedAtMs]);

  // Track elapsed celebration duration until the 60-second soundscape transition triggers
  useEffect(() => {
    if (!hydrated || phase !== 'celebration' || celebrationStartedAtMs === null) {
      return;
    }

    const updateElapsed = () => {
      const elapsed = Math.max(0, Date.now() - celebrationStartedAtMs);
      setCelebrationElapsedMs(elapsed);
      return elapsed >= loudDurationMs;
    };

    if (updateElapsed()) return;

    const timer = window.setInterval(() => {
      if (updateElapsed()) {
        window.clearInterval(timer);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [hydrated, phase, celebrationStartedAtMs, loudDurationMs]);

  const countdown = calculateLiveCountdown(nowMs, targetMs);
  const finalTenState = calculateFinalTenState(finalTenElapsedMs, finalStartNumber);

  // When the 12:00 AM PHT countdown completes, enter the 10-to-0 final reveal countdown
  useEffect(() => {
    if (hydrated && phase === 'countdown' && countdown.isComplete) {
      setPhase('final-ten');
      setFinalTenStartedAtMs(Date.now());
      setFinalTenElapsedMs(0);
    }
  }, [hydrated, phase, countdown.isComplete]);

  // When the 10-to-0 countdown reaches 0, reveal the Enriquez Family greeting & launch fireworks
  useEffect(() => {
    if (hydrated && phase === 'final-ten' && finalTenState.isComplete) {
      setPhase('celebration');
      setCelebrationStartedAtMs(Date.now());
      setCelebrationElapsedMs(0);
      setSalvoSignal((s) => s + 1);
    }
  }, [hydrated, phase, finalTenState.isComplete]);

  const unlockAudioOnGesture = () => {
    setAudioUnlockSignal((prev) => prev + 1);
  };

  const handleSkyClick = (clientX: number, clientY: number) => {
    if (phase !== 'celebration') return;
    unlockAudioOnGesture();
    setLaunchTarget({
      x: clientX,
      y: Math.min(clientY, window.innerHeight * 0.45),
      id: Date.now() + Math.random(),
    });
  };

  const isCelebration = hydrated && phase === 'celebration';
  const soundscape = computeCelebrationSoundscape(celebrationElapsedMs, loudDurationMs);

  return (
    <div
      data-phase={phase}
      data-soundscape={isCelebration ? soundscape.stage : phase}
      className="min-h-screen bg-[#0A0D16] text-[#F7F1E4]"
    >
      <FireworksCanvas
        ambientEnabled={isCelebration}
        salvoSignal={salvoSignal}
        launchTarget={launchTarget}
        soundEnabled={true}
        soundVolume={soundscape.fireworksVolumePercent}
        audioUnlockSignal={audioUnlockSignal}
      />

      {!hydrated || phase === 'countdown' ? (
        <CountdownStage countdown={countdown} nowMs={nowMs} isHydrated={hydrated} />
      ) : phase === 'final-ten' ? (
        <FinalTenStage state={finalTenState} />
      ) : (
        <FamilyGreetingStage onSkyClick={handleSkyClick} />
      )}
    </div>
  );
}
