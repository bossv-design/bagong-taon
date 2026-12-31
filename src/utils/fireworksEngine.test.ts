import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFireworksWorld,
  explodeRocket,
  launchRocket,
  MAX_ACTIVE_SPARKS,
  stepFireworksWorld,
  type ShellType,
} from './fireworksEngine';

function createDeterministicRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('launchRocket creates an upward-moving shell aiming at the upper sky', () => {
  const world = createFireworksWorld();
  const rng = createDeterministicRng(7);
  const rocket = launchRocket(world, 1440, 900, { rng });

  assert.equal(world.rockets.length, 1);
  assert.equal(world.totalLaunched, 1);
  assert.ok(rocket.vy < -5, 'rocket must launch upward with negative vy');
  assert.ok(rocket.targetY < 900 * 0.5, 'rocket apex must be in the upper sky');
});

test('stepFireworksWorld flies a rocket to apex and detonates it into sparks and a flash', () => {
  const world = createFireworksWorld();
  const rng = createDeterministicRng(13);
  launchRocket(world, 1440, 900, { shellType: 'chrysanthemum', rng });

  for (let frame = 0; frame < 80; frame++) {
    stepFireworksWorld(world, 1, rng);
    if (world.totalExplosions > 0) break;
  }

  assert.equal(world.totalExplosions, 1);
  assert.equal(world.rockets.length, 0);
  assert.ok(world.sparks.length >= 40, 'explosion should generate dense glowing sparks');
  assert.ok(world.flashes.length >= 1, 'explosion should create an atmospheric sky flash');
});

test('all 5 pyrotechnic shell types explode cleanly with position trails and decay', () => {
  const types: ShellType[] = ['chrysanthemum', 'willow', 'peony', 'ring', 'crackle'];

  for (const shellType of types) {
    const world = createFireworksWorld();
    const rng = createDeterministicRng(99);
    const rocket = launchRocket(world, 1280, 800, { shellType, rng });
    world.rockets.pop();
    explodeRocket(world, rocket, rng);

    assert.ok(world.sparks.length >= 40, `${shellType} should emit realistic spark density`);

    // Step 5 frames and confirm sparks build motion trails
    for (let f = 0; f < 5; f++) {
      stepFireworksWorld(world, 1, rng);
    }
    assert.ok(
      world.sparks.some((s) => s.trail.length >= 4),
      `${shellType} sparks should record position trails`
    );

    // Step until all particles fade out
    for (let f = 0; f < 220; f++) {
      stepFireworksWorld(world, 1, rng);
    }
    assert.equal(world.sparks.length, 0, `${shellType} sparks should expire cleanly`);
    assert.equal(world.flashes.length, 0, `${shellType} flash should fade cleanly`);
  }
});

test('spark particle budget never exceeds MAX_ACTIVE_SPARKS during a grand finale salvo', () => {
  const world = createFireworksWorld();
  const rng = createDeterministicRng(123);

  for (let i = 0; i < 20; i++) {
    const rocket = launchRocket(world, 1440, 900, { rng });
    explodeRocket(world, rocket, rng);
  }

  assert.ok(world.sparks.length <= MAX_ACTIVE_SPARKS);
});
