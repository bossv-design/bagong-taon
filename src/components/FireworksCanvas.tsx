'use client';

import { useEffect, useRef } from 'react';
import {
  createFireworksWorld,
  launchRocket,
  stepFireworksWorld,
  type FireworksWorld,
  type ShellType,
} from '../utils/fireworksEngine';
import { FireworksSamplePlayer } from '../utils/realFireworksAudio';

export interface LaunchTarget {
  x: number;
  y: number;
  id: number;
}

interface FireworksCanvasProps {
  ambientEnabled: boolean;
  salvoSignal: number;
  launchTarget: LaunchTarget | null;
  soundEnabled: boolean;
  soundVolume: number;
  audioUnlockSignal: number;
  clearSignal?: number;
  onAudioUnlocked?: () => void;
}

const SALVO_SEQUENCE: Array<{ delayMs: number; shellType: ShellType; xFrac: number; yFrac: number }> = [
  { delayMs: 0, shellType: 'chrysanthemum', xFrac: 0.24, yFrac: 0.24 },
  { delayMs: 220, shellType: 'willow', xFrac: 0.72, yFrac: 0.21 },
  { delayMs: 460, shellType: 'ring', xFrac: 0.5, yFrac: 0.18 },
  { delayMs: 780, shellType: 'crackle', xFrac: 0.34, yFrac: 0.28 },
  { delayMs: 1050, shellType: 'peony', xFrac: 0.66, yFrac: 0.25 },
  { delayMs: 1380, shellType: 'willow', xFrac: 0.48, yFrac: 0.16 },
  { delayMs: 1680, shellType: 'chrysanthemum', xFrac: 0.2, yFrac: 0.26 },
  { delayMs: 1920, shellType: 'crackle', xFrac: 0.78, yFrac: 0.23 },
];

function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: FireworksWorld,
  width: number,
  height: number
) {
  ctx.clearRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Soft atmospheric sky flashes from detonations
  for (const flash of world.flashes) {
    const grad = ctx.createRadialGradient(
      flash.x,
      flash.y,
      2,
      flash.x,
      flash.y,
      flash.radius
    );
    grad.addColorStop(0, `hsla(${flash.hue}, 100%, 82%, ${flash.alpha})`);
    grad.addColorStop(0.45, `hsla(${flash.hue}, 95%, 60%, ${flash.alpha * 0.38})`);
    grad.addColorStop(1, `hsla(${flash.hue}, 90%, 50%, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Rising rockets with golden fuse trails
  ctx.lineCap = 'round';
  for (const rocket of world.rockets) {
    if (rocket.trail.length > 1) {
      for (let i = 1; i < rocket.trail.length; i++) {
        const prev = rocket.trail[i - 1];
        const curr = rocket.trail[i];
        const ratio = i / rocket.trail.length;
        ctx.strokeStyle = `hsla(42, 100%, ${58 + ratio * 32}%, ${ratio * 0.85})`;
        ctx.lineWidth = 1.1 + ratio * 1.9;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
    }

    // Incandescent rocket tip
    ctx.fillStyle = 'hsla(48, 100%, 94%, 0.98)';
    ctx.beginPath();
    ctx.arc(rocket.x, rocket.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Exploded pyrotechnic sparks with luminous comet streaks
  for (const spark of world.sparks) {
    const strobeMultiplier = spark.strobe
      ? 0.45 + 0.55 * Math.abs(Math.sin(spark.strobePhase))
      : 1;
    const effectiveAlpha = Math.max(0, Math.min(1, spark.alpha * strobeMultiplier));

    if (spark.trail.length > 1) {
      for (let i = 1; i < spark.trail.length; i++) {
        const prev = spark.trail[i - 1];
        const curr = spark.trail[i];
        const segRatio = i / spark.trail.length;
        ctx.strokeStyle = `hsla(${spark.hue}, ${spark.saturation}%, ${spark.lightness}%, ${
          effectiveAlpha * segRatio * 0.78
        })`;
        ctx.lineWidth = Math.max(0.7, spark.size * segRatio);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
    }

    // Bright hot ember head
    ctx.fillStyle = `hsla(${spark.hue}, ${spark.saturation}%, ${Math.min(
      96,
      spark.lightness + 18
    )}%, ${effectiveAlpha})`;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function FireworksCanvas({
  ambientEnabled,
  salvoSignal,
  launchTarget,
  soundEnabled,
  soundVolume,
  audioUnlockSignal,
  clearSignal = 0,
  onAudioUnlocked,
}: FireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<FireworksWorld>(createFireworksWorld());
  const playerRef = useRef<FireworksSamplePlayer | null>(null);
  const onAudioUnlockedRef = useRef(onAudioUnlocked);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const viewportRef = useRef<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  });
  const ambientRef = useRef<boolean>(ambientEnabled);
  const timersRef = useRef<number[]>([]);

  ambientRef.current = ambientEnabled;
  onAudioUnlockedRef.current = onAudioUnlocked;

  const syncCanvasAudioAttributes = () => {
    const canvas = canvasRef.current;
    const player = playerRef.current;
    if (!canvas || !player) return;
    canvas.dataset.audioUnlocked = player.isUnlocked() ? 'true' : 'false';
    canvas.dataset.samplesLoaded = player.areSamplesLoaded() ? 'true' : 'false';
    canvas.dataset.soundsPlayed = String(player.getSoundsPlayed());
  };

  // Initialize sample-based firework audio player, pre-fetch & auto-arm immediately by default
  useEffect(() => {
    const player = new FireworksSamplePlayer();
    player.setEnabled(soundEnabled);
    player.setVolume(soundVolume);
    playerRef.current = player;

    let notifiedUnlock = false;
    const markUnlocked = () => {
      syncCanvasAudioAttributes();
      if (!notifiedUnlock) {
        notifiedUnlock = true;
        onAudioUnlockedRef.current?.();
        window.removeEventListener('pointerdown', handleGestureUnlock, true);
        window.removeEventListener('touchstart', handleGestureUnlock, true);
        window.removeEventListener('keydown', handleGestureUnlock, true);
      }
    };

    const tryAutoUnlock = () => {
      void player.unlock().then((ok) => {
        if (ok) {
          markUnlocked();
        } else {
          syncCanvasAudioAttributes();
        }
      });
    };

    const handleGestureUnlock = (event: Event) => {
      const target = event.target as Element | null;
      if (target?.closest?.('[data-sound-toggle="true"]')) {
        return;
      }
      tryAutoUnlock();
    };

    // Pre-fetch all firework samples immediately and arm audio right away where permitted
    void player.prefetch().then(() => {
      tryAutoUnlock();
    });

    window.addEventListener('pointerdown', handleGestureUnlock, true);
    window.addEventListener('touchstart', handleGestureUnlock, true);
    window.addEventListener('keydown', handleGestureUnlock, true);

    return () => {
      window.removeEventListener('pointerdown', handleGestureUnlock, true);
      window.removeEventListener('touchstart', handleGestureUnlock, true);
      window.removeEventListener('keydown', handleGestureUnlock, true);
      player.dispose();
      playerRef.current = null;
    };
    // Intentionally initialize once; live prop updates are synced below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ensure audio is unlocked automatically when the celebration fireworks begin
  useEffect(() => {
    if (!ambientEnabled || !soundEnabled) return;
    const player = playerRef.current;
    if (!player) return;
    void player.unlock().then((ok) => {
      syncCanvasAudioAttributes();
      if (ok) {
        onAudioUnlockedRef.current?.();
      }
    });
  }, [ambientEnabled, soundEnabled]);

  // Sync mute & volume changes immediately
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    player.setEnabled(soundEnabled);
    player.setVolume(soundVolume);
    syncCanvasAudioAttributes();
  }, [soundEnabled, soundVolume]);

  // Explicit unlock signal from interactive controls (Celebrate Midnight, Sky Click, Enable Sound)
  useEffect(() => {
    if (audioUnlockSignal === 0) return;
    const player = playerRef.current;
    if (!player) return;
    void player.unlock().then((ok) => {
      syncCanvasAudioAttributes();
      if (ok) {
        onAudioUnlockedRef.current?.();
      }
    });
  }, [audioUnlockSignal]);

  const fireRocket = (options?: {
    targetX?: number;
    targetY?: number;
    shellType?: ShellType;
  }) => {
    const { width, height } = viewportRef.current;
    const rocket = launchRocket(worldRef.current, width, height, options);
    playerRef.current?.playLaunch(rocket.id, rocket.x, width, rocket.flightDurationSec);
    syncCanvasAudioAttributes();
    ensureLoopRunning();
  };

  const ensureLoopRunning = () => {
    if (rafRef.current !== null) return;
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      const elapsedMs = Math.min(48, Math.max(4, now - lastFrameRef.current));
      lastFrameRef.current = now;
      const dtScale = elapsedMs / 16.667;

      const world = worldRef.current;
      const events = stepFireworksWorld(world, dtScale);
      const { width, height } = viewportRef.current;

      if (events.explodedRockets.length > 0 && playerRef.current) {
        for (const exploded of events.explodedRockets) {
          playerRef.current.playExplosion(
            exploded.id,
            exploded.x,
            width,
            exploded.shellType
          );
        }
      }

      renderWorld(ctx, world, width, height);

      // Update DOM attributes without React setState inside rAF
      canvas.dataset.rocketsLaunched = String(world.totalLaunched);
      canvas.dataset.explosions = String(world.totalExplosions);
      canvas.dataset.activeParticles = String(world.sparks.length + world.rockets.length);
      syncCanvasAudioAttributes();

      if (world.rockets.length > 0 || world.sparks.length > 0 || world.flashes.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  // Resize & DPR sync
  useEffect(() => {
    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewportRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize);
    return () => {
      window.removeEventListener('resize', syncCanvasSize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      for (const t of timersRef.current) {
        window.clearTimeout(t);
      }
      timersRef.current = [];
    };
  }, []);

  // Ambient Filipino New Year's Eve sky show
  useEffect(() => {
    if (!ambientEnabled) return;

    // Opening welcome rockets shortly after mount/resume
    const welcome1 = window.setTimeout(() => {
      if (!ambientRef.current) return;
      const { width, height } = viewportRef.current;
      fireRocket({
        targetX: width * 0.68,
        targetY: height * 0.2,
        shellType: 'willow',
      });
    }, 350);

    const welcome2 = window.setTimeout(() => {
      if (!ambientRef.current) return;
      const { width, height } = viewportRef.current;
      fireRocket({
        targetX: width * 0.3,
        targetY: height * 0.24,
        shellType: 'chrysanthemum',
      });
    }, 1050);

    const interval = window.setInterval(() => {
      if (!ambientRef.current || document.hidden) return;
      fireRocket();
      if (Math.random() < 0.35) {
        const pairTimer = window.setTimeout(() => {
          if (!ambientRef.current) return;
          fireRocket();
        }, 280);
        timersRef.current.push(pairTimer);
      }
    }, 2200);

    return () => {
      window.clearTimeout(welcome1);
      window.clearTimeout(welcome2);
      window.clearInterval(interval);
    };
  }, [ambientEnabled]);

  // Choreographed Grand Finale Salvo (Celebrate Midnight / Post Wish)
  useEffect(() => {
    if (salvoSignal === 0) return;

    const scheduled: number[] = [];
    for (const cue of SALVO_SEQUENCE) {
      const id = window.setTimeout(() => {
        const { width, height } = viewportRef.current;
        fireRocket({
          targetX: width * cue.xFrac,
          targetY: height * cue.yFrac,
          shellType: cue.shellType,
        });
      }, cue.delayMs);
      scheduled.push(id);
      timersRef.current.push(id);
    }

    return () => {
      for (const id of scheduled) {
        window.clearTimeout(id);
      }
    };
  }, [salvoSignal]);

  // Direct targeted launch when user clicks the night sky
  useEffect(() => {
    if (!launchTarget) return;
    fireRocket({
      targetX: launchTarget.x,
      targetY: launchTarget.y,
    });
  }, [launchTarget]);

  // Immediately clear active rockets/sparks & scheduled salvo cues when replaying countdown
  useEffect(() => {
    if (clearSignal === 0) return;
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
    playerRef.current?.stopAllLaunches();
    worldRef.current = createFireworksWorld();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const { width, height } = viewportRef.current;
      ctx?.clearRect(0, 0, width, height);
      canvas.dataset.rocketsLaunched = '0';
      canvas.dataset.explosions = '0';
      canvas.dataset.activeParticles = '0';
    }
  }, [clearSignal]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="fireworks-canvas"
      data-fireworks-active={ambientEnabled ? 'true' : 'false'}
      data-sound-enabled={soundEnabled ? 'true' : 'false'}
      data-fireworks-volume={String(soundVolume)}
      data-audio-unlocked="false"
      data-samples-loaded="false"
      data-sounds-played="0"
      data-rockets-launched="0"
      data-explosions="0"
      data-active-particles="0"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
