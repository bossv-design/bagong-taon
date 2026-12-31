import { useEffect, useState } from 'react';
import { FireworksCanvas, type LaunchTarget } from './components/FireworksCanvas';
import { CountdownStage } from './components/CountdownStage';
import { FinalTenStage } from './components/FinalTenStage';
import { FamilyGreetingStage } from './components/FamilyGreetingStage';
import {
  calculateFinalTenState,
  calculateLiveCountdown,
  resolveCountdownTargetMs,
  resolveFinalCountdownStart,
  resolveInitialPhase,
  type GreetingPhase,
} from './utils/countdownStage';
import {
  computeCelebrationSoundscape,
  resolveLoudFireworksDurationMs,
} from './utils/realFireworksAudio';

function createInitialTargetMs(): number {
  const now = Date.now();
  if (typeof window === 'undefined') {
    return resolveCountdownTargetMs(now);
  }
  return resolveCountdownTargetMs(now, window.location.search);
}

function getInitialPhase(): GreetingPhase {
  if (typeof window === 'undefined') {
    return resolveInitialPhase();
  }
  return resolveInitialPhase(window.location.search);
}

function getFinalCountdownStart(): number {
  if (typeof window === 'undefined') {
    return resolveFinalCountdownStart();
  }
  return resolveFinalCountdownStart(window.location.search);
}

function getLoudPhaseDurationMs(): number {
  if (typeof window === 'undefined') {
    return resolveLoudFireworksDurationMs();
  }
  return resolveLoudFireworksDurationMs(window.location.search);
}

export default function App() {
  const [targetMs] = useState<number>(createInitialTargetMs);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [phase, setPhase] = useState<GreetingPhase>(getInitialPhase);

  const [finalTenStartedAtMs, setFinalTenStartedAtMs] = useState<number | null>(() =>
    getInitialPhase() === 'final-ten' ? Date.now() : null
  );
  const [finalTenElapsedMs, setFinalTenElapsedMs] = useState<number>(0);

  const [celebrationStartedAtMs, setCelebrationStartedAtMs] = useState<number | null>(null);
  const [celebrationElapsedMs, setCelebrationElapsedMs] = useState<number>(0);

  const [salvoSignal, setSalvoSignal] = useState<number>(0);
  const [launchTarget, setLaunchTarget] = useState<LaunchTarget | null>(null);

  const [audioUnlockSignal, setAudioUnlockSignal] = useState<number>(0);

  const finalStartNumber = getFinalCountdownStart();
  const loudDurationMs = getLoudPhaseDurationMs();

  // Tick real-time clock cleanly at 250ms resolution while in the main countdown phase
  useEffect(() => {
    if (phase !== 'countdown') return;

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);

    return () => window.clearInterval(timer);
  }, [phase]);

  // Tick 10-to-0 reveal countdown smoothly at 80ms resolution for crisp ring & exact second transitions
  useEffect(() => {
    if (phase !== 'final-ten' || finalTenStartedAtMs === null) return;

    const updateFinalTen = () => {
      setFinalTenElapsedMs(Math.max(0, Date.now() - finalTenStartedAtMs));
    };

    updateFinalTen();
    const timer = window.setInterval(updateFinalTen, 80);

    return () => window.clearInterval(timer);
  }, [phase, finalTenStartedAtMs]);

  // Track elapsed celebration duration until the 60-second soundscape transition triggers
  useEffect(() => {
    if (phase !== 'celebration' || celebrationStartedAtMs === null) {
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
  }, [phase, celebrationStartedAtMs, loudDurationMs]);

  const countdown = calculateLiveCountdown(nowMs, targetMs);
  const finalTenState = calculateFinalTenState(finalTenElapsedMs, finalStartNumber);

  // When the main countdown completes, enter the 10-to-0 final reveal countdown
  useEffect(() => {
    if (phase === 'countdown' && countdown.isComplete) {
      setPhase('final-ten');
      setFinalTenStartedAtMs(Date.now());
      setFinalTenElapsedMs(0);
    }
  }, [phase, countdown.isComplete]);

  // When the 10-to-0 countdown reaches 0, reveal the Enriquez Family greeting & launch fireworks
  useEffect(() => {
    if (phase === 'final-ten' && finalTenState.isComplete) {
      setPhase('celebration');
      setCelebrationStartedAtMs(Date.now());
      setCelebrationElapsedMs(0);
      setSalvoSignal((s) => s + 1);
    }
  }, [phase, finalTenState.isComplete]);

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

  const isCelebration = phase === 'celebration';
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

      {phase === 'countdown' ? (
        <CountdownStage countdown={countdown} nowMs={nowMs} />
      ) : phase === 'final-ten' ? (
        <FinalTenStage state={finalTenState} />
      ) : (
        <FamilyGreetingStage onSkyClick={handleSkyClick} />
      )}
    </div>
  );
}
