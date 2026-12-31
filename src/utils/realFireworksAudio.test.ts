import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AFTER_SIXTY_FIREWORKS_VOLUME_PERCENT,
  LOUD_FIREWORKS_PHASE_SECONDS,
  LOUD_FIREWORKS_VOLUME_PERCENT,
  REAL_FIREWORK_BOOM_URLS,
  REAL_FIREWORK_LAUNCH_URL,
  clampVolumePercent,
  computeCelebrationSoundscape,
  computeExplosionGain,
  computeNaturalPlaybackRate,
  computeStereoPan,
  pickBoomSampleIndex,
  resolveLoudFireworksDurationMs,
  volumePercentToGain,
} from './realFireworksAudio';

test('real firework sample URLs point to bundled single-shot MP3 assets', () => {
  assert.equal(REAL_FIREWORK_BOOM_URLS.length, 4);
  for (const url of REAL_FIREWORK_BOOM_URLS) {
    assert.ok(url.startsWith('/audio/firework-boom-'));
    assert.ok(url.split('?')[0].endsWith('.mp3'));
  }
  assert.ok(REAL_FIREWORK_LAUNCH_URL.startsWith('/audio/firework-launch.mp3'));
});

test('computeCelebrationSoundscape keeps 100% loud fireworks for 60s then drops to 50%', () => {
  assert.equal(LOUD_FIREWORKS_PHASE_SECONDS, 60);

  const start = computeCelebrationSoundscape(0);
  assert.equal(start.stage, 'loud_fireworks');
  assert.equal(start.fireworksVolumePercent, LOUD_FIREWORKS_VOLUME_PERCENT);

  const at59s = computeCelebrationSoundscape(59_999);
  assert.equal(at59s.stage, 'loud_fireworks');
  assert.equal(at59s.fireworksVolumePercent, 100);

  const at60s = computeCelebrationSoundscape(60_000);
  assert.equal(at60s.stage, 'after_sixty_fireworks');
  assert.equal(at60s.fireworksVolumePercent, AFTER_SIXTY_FIREWORKS_VOLUME_PERCENT);
  assert.equal(at60s.fireworksVolumePercent, 50);

  const later = computeCelebrationSoundscape(120_000);
  assert.equal(later.fireworksVolumePercent, 50);
});

test('resolveLoudFireworksDurationMs defaults to 60s and validates optional test override', () => {
  assert.equal(resolveLoudFireworksDurationMs(''), 60_000);
  assert.equal(resolveLoudFireworksDurationMs('?loudSeconds=3'), 3_000);
  assert.equal(resolveLoudFireworksDurationMs('?loudSeconds=0'), 60_000);
  assert.equal(resolveLoudFireworksDurationMs('?loudSeconds=abc'), 60_000);
});

test('clampVolumePercent and volumePercentToGain stay in safe boosted range', () => {
  assert.equal(clampVolumePercent(-20), 0);
  assert.equal(clampVolumePercent(140), 100);
  assert.equal(clampVolumePercent(Number.NaN), 100);
  assert.equal(volumePercentToGain(0), 0);
  assert.ok(volumePercentToGain(100) >= 1.4 && volumePercentToGain(100) <= 2);
  assert.ok(volumePercentToGain(100) > volumePercentToGain(50));
  assert.ok(volumePercentToGain(50) > 0.4 && volumePercentToGain(50) < 0.9);
  assert.ok(volumePercentToGain(80) > volumePercentToGain(40));
});

test('computeStereoPan maps horizontal sky position to left-right stereo field', () => {
  assert.equal(computeStereoPan(0, 1440), -0.75);
  assert.equal(computeStereoPan(720, 1440), 0);
  assert.equal(computeStereoPan(1440, 1440), 0.75);
  assert.equal(computeStereoPan(500, 0), 0);
});

test('pickBoomSampleIndex and computeNaturalPlaybackRate return valid varied values', () => {
  const shells = ['peony', 'chrysanthemum', 'willow', 'ring', 'crackle'] as const;
  for (const shell of shells) {
    for (let i = 0; i < 6; i++) {
      const idx = pickBoomSampleIndex(shell, i);
      assert.ok(idx >= 0 && idx < REAL_FIREWORK_BOOM_URLS.length);
    }
    const gain = computeExplosionGain(shell);
    assert.ok(gain >= 1.0 && gain <= 1.4);
  }

  const rate = computeNaturalPlaybackRate(3, false);
  assert.ok(rate >= 0.85 && rate <= 1.15);
  const launchRate = computeNaturalPlaybackRate(2, true);
  assert.ok(launchRate >= 0.85 && launchRate <= 1.15);
});
