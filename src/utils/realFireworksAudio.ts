import type { ShellType } from './fireworksEngine';

export const REAL_FIREWORK_BOOM_URLS = [
  '/audio/firework-boom-1.mp3?v=3',
  '/audio/firework-boom-2.mp3?v=3',
  '/audio/firework-boom-3.mp3?v=3',
  '/audio/firework-boom-4.mp3?v=3',
] as const;

export const REAL_FIREWORK_LAUNCH_URL = '/audio/firework-launch.mp3?v=3';

export const LOUD_FIREWORKS_PHASE_SECONDS = 60;
export const LOUD_FIREWORKS_VOLUME_PERCENT = 100;
export const AFTER_SIXTY_FIREWORKS_VOLUME_PERCENT = 50;

export type CelebrationSoundscapeStage = 'loud_fireworks' | 'after_sixty_fireworks';

export interface CelebrationSoundscapeState {
  stage: CelebrationSoundscapeStage;
  fireworksVolumePercent: number;
}

export function resolveLoudFireworksDurationMs(search: string = ''): number {
  const defaultMs = LOUD_FIREWORKS_PHASE_SECONDS * 1000;
  if (!search) return defaultMs;
  const params = new URLSearchParams(search);
  const raw = params.get('loudSeconds');
  if (raw === null || raw.trim() === '') return defaultMs;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 600) {
    return defaultMs;
  }
  return Math.round(parsed * 1000);
}

export function computeCelebrationSoundscape(
  elapsedMs: number,
  loudDurationMs: number = LOUD_FIREWORKS_PHASE_SECONDS * 1000
): CelebrationSoundscapeState {
  const safeElapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const safeThreshold =
    Number.isFinite(loudDurationMs) && loudDurationMs > 0
      ? loudDurationMs
      : LOUD_FIREWORKS_PHASE_SECONDS * 1000;

  if (safeElapsed >= safeThreshold) {
    return {
      stage: 'after_sixty_fireworks',
      fireworksVolumePercent: AFTER_SIXTY_FIREWORKS_VOLUME_PERCENT,
    };
  }

  return {
    stage: 'loud_fireworks',
    fireworksVolumePercent: LOUD_FIREWORKS_VOLUME_PERCENT,
  };
}

export function clampVolumePercent(volume: number): number {
  if (!Number.isFinite(volume)) return 100;
  return Math.max(0, Math.min(100, Math.round(volume)));
}

export function volumePercentToGain(volume: number): number {
  const normalized = clampVolumePercent(volume) / 100;
  if (normalized === 0) return 0;
  // High-impact perceptual loudness curve with clean headroom through the limiter
  return Number((Math.pow(normalized, 1.35) * 1.55).toFixed(4));
}

export function computeStereoPan(x: number, viewportWidth: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return 0;
  }
  const normalized = (x / viewportWidth) * 2 - 1;
  return Number(Math.max(-0.75, Math.min(0.75, normalized * 0.75)).toFixed(3));
}

export function pickBoomSampleIndex(shellType: ShellType, sequenceNumber: number): number {
  const count = REAL_FIREWORK_BOOM_URLS.length;
  const safeSeq = Math.abs(Math.floor(sequenceNumber));

  switch (shellType) {
    case 'willow':
      return (1 + (safeSeq % 2)) % count;
    case 'crackle':
      return (2 + (safeSeq % 2)) % count;
    case 'chrysanthemum':
      return safeSeq % 3;
    case 'ring':
      return safeSeq % 2 === 0 ? 3 : 0;
    case 'peony':
    default:
      return safeSeq % count;
  }
}

export function computeNaturalPlaybackRate(sequenceNumber: number, isLaunch = false): number {
  const pattern = isLaunch
    ? [0.96, 1.03, 0.93, 1.05, 0.99]
    : [1.0, 0.95, 1.04, 0.92, 1.03, 0.97, 1.06];
  const idx = Math.abs(Math.floor(sequenceNumber)) % pattern.length;
  return pattern[idx];
}

export function computeExplosionGain(shellType: ShellType): number {
  switch (shellType) {
    case 'willow':
    case 'chrysanthemum':
      return 1.25;
    case 'crackle':
      return 1.2;
    case 'ring':
      return 1.12;
    case 'peony':
    default:
      return 1.1;
  }
}

interface ActiveLaunchVoice {
  source: AudioBufferSourceNode;
  gainNode: GainNode;
}

/**
 * Sample-based real firework sound effects engine with exact 1-to-1 rocket timing.
 * - On rocket release: starts the real rising skyrocket whoosh synced to the rocket's flight duration.
 * - On exact detonation frame: cleanly hands off the rocket's whoosh into a strictly single-hit
 *   zero-latency real firework burst panned to where the shell explodes.
 */
export class FireworksSamplePlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private rawBoomBytes: Array<ArrayBuffer | null> = REAL_FIREWORK_BOOM_URLS.map(() => null);
  private rawLaunchBytes: ArrayBuffer | null = null;
  private prefetchPromise: Promise<void> | null = null;

  private boomBuffers: Array<AudioBuffer | null> = REAL_FIREWORK_BOOM_URLS.map(() => null);
  private launchBuffer: AudioBuffer | null = null;
  private decodePromise: Promise<void> | null = null;

  private activeLaunches = new Map<number, ActiveLaunchVoice>();

  private enabled = false;
  private volumePercent = 100;
  private unlocked = false;
  private samplesReady = false;
  private sequenceCounter = 0;
  private soundsPlayed = 0;
  private disposed = false;

  public prefetch(): Promise<void> {
    if (this.prefetchPromise) return this.prefetchPromise;
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      return Promise.resolve();
    }

    this.prefetchPromise = (async () => {
      const boomPromises = REAL_FIREWORK_BOOM_URLS.map(async (url, idx) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          this.rawBoomBytes[idx] = await res.arrayBuffer();
        } catch {
          // Ignore transient fetch errors
        }
      });

      const launchPromise = (async () => {
        try {
          const res = await fetch(REAL_FIREWORK_LAUNCH_URL);
          if (!res.ok) return;
          this.rawLaunchBytes = await res.arrayBuffer();
        } catch {
          // Ignore transient fetch errors
        }
      })();

      await Promise.all([...boomPromises, launchPromise]);
    })();

    return this.prefetchPromise;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.syncMasterGain();
  }

  public setVolume(volumePercent: number): void {
    this.volumePercent = clampVolumePercent(volumePercent);
    this.syncMasterGain();
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public areSamplesLoaded(): boolean {
    return this.samplesReady;
  }

  public getSoundsPlayed(): number {
    return this.soundsPlayed;
  }

  public async unlock(): Promise<boolean> {
    if (this.disposed || typeof window === 'undefined') return false;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -2;
      this.compressor.knee.value = 6;
      this.compressor.ratio.value = 10;
      this.compressor.attack.value = 0.002;
      this.compressor.release.value = 0.12;

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
      this.syncMasterGain();
    }

    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.unlocked = this.ctx.state === 'running';
    } catch {
      this.unlocked = false;
      return false;
    }

    if (this.unlocked) {
      await this.ensureDecoded();
    }

    return this.unlocked;
  }

  private async ensureDecoded(): Promise<void> {
    if (this.samplesReady || !this.ctx || this.disposed) return;
    if (this.decodePromise) return this.decodePromise;

    this.decodePromise = (async () => {
      await this.prefetch();
      if (!this.ctx || this.disposed) return;
      const ctx = this.ctx;

      const decodeTasks: Array<Promise<void>> = this.rawBoomBytes.map(async (raw, idx) => {
        if (!raw || this.boomBuffers[idx]) return;
        try {
          const copy = raw.slice(0);
          this.boomBuffers[idx] = await ctx.decodeAudioData(copy);
        } catch {
          // Ignore decode failure for individual clip
        }
      });

      if (this.rawLaunchBytes && !this.launchBuffer) {
        decodeTasks.push(
          (async () => {
            try {
              const copy = this.rawLaunchBytes!.slice(0);
              this.launchBuffer = await ctx.decodeAudioData(copy);
            } catch {
              // Ignore launch decode failure
            }
          })()
        );
      }

      await Promise.all(decodeTasks);
      this.samplesReady = this.boomBuffers.some((buf) => buf !== null);
      this.decodePromise = null;
    })();

    return this.decodePromise;
  }

  private syncMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.enabled ? volumePercentToGain(this.volumePercent) : 0;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    // Smooth 0.25s time constant so dropping from 100% to 50% at 60s sounds natural and click-free
    this.masterGain.gain.setTargetAtTime(target, now, 0.25);
  }

  private stopLaunchVoice(rocketId: number): void {
    const active = this.activeLaunches.get(rocketId);
    if (!active || !this.ctx) return;
    this.activeLaunches.delete(rocketId);

    const now = this.ctx.currentTime;
    try {
      active.gainNode.gain.cancelScheduledValues(now);
      active.gainNode.gain.setValueAtTime(active.gainNode.gain.value, now);
      active.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.025);
      active.source.stop(now + 0.03);
    } catch {
      // Ignore already-stopped source
    }
  }

  public stopAllLaunches(): void {
    for (const id of Array.from(this.activeLaunches.keys())) {
      this.stopLaunchVoice(id);
    }
  }

  public playLaunch(
    rocketId: number,
    x: number,
    viewportWidth: number,
    flightDurationSec: number = 0.65
  ): void {
    if (!this.enabled || this.disposed || !this.unlocked || !this.samplesReady) return;
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || !this.launchBuffer) {
      return;
    }

    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.launchBuffer;
    this.sequenceCounter += 1;
    const rate = computeNaturalPlaybackRate(this.sequenceCounter, true);
    source.playbackRate.value = rate;

    const voiceGain = this.ctx.createGain();
    const clampedFlight = Math.max(0.28, Math.min(0.95, flightDurationSec));
    voiceGain.gain.setValueAtTime(0.001, now);
    voiceGain.gain.linearRampToValueAtTime(0.55, now + 0.035);
    voiceGain.gain.setValueAtTime(0.55, now + Math.max(0.06, clampedFlight - 0.08));
    voiceGain.gain.linearRampToValueAtTime(0.0001, now + clampedFlight);

    const pan = computeStereoPan(x, viewportWidth);
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      source.connect(voiceGain);
      voiceGain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      source.connect(voiceGain);
      voiceGain.connect(this.masterGain);
    }

    this.activeLaunches.set(rocketId, { source, gainNode: voiceGain });
    source.onended = () => {
      const current = this.activeLaunches.get(rocketId);
      if (current?.source === source) {
        this.activeLaunches.delete(rocketId);
      }
    };

    source.start(now);
    source.stop(now + clampedFlight + 0.02);
    this.soundsPlayed += 1;
  }

  public playExplosion(
    rocketId: number,
    x: number,
    viewportWidth: number,
    shellType: ShellType
  ): void {
    // Immediately cut the matching rocket's rising whoosh at the exact detonation frame
    this.stopLaunchVoice(rocketId);

    if (!this.enabled || this.disposed || !this.unlocked || !this.samplesReady) return;
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    this.sequenceCounter += 1;
    const preferredIdx = pickBoomSampleIndex(shellType, this.sequenceCounter);
    const buffer =
      this.boomBuffers[preferredIdx] ??
      this.boomBuffers.find((candidate): candidate is AudioBuffer => candidate !== null);
    if (!buffer) return;

    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = computeNaturalPlaybackRate(this.sequenceCounter, false);

    const voiceGain = this.ctx.createGain();
    voiceGain.gain.setValueAtTime(computeExplosionGain(shellType), now);

    const pan = computeStereoPan(x, viewportWidth);
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      source.connect(voiceGain);
      voiceGain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      source.connect(voiceGain);
      voiceGain.connect(this.masterGain);
    }

    source.start(now);
    this.soundsPlayed += 1;
  }

  public dispose(): void {
    this.disposed = true;
    this.stopAllLaunches();
    if (this.ctx) {
      this.ctx.close().catch(() => {
        // Ignore close errors during unmount
      });
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
    }
  }
}
