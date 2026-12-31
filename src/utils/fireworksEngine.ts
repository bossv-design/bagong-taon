export type ShellType = 'chrysanthemum' | 'willow' | 'peony' | 'ring' | 'crackle';

export interface TrailPoint {
  x: number;
  y: number;
}

export interface Rocket {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  hue: number;
  secondaryHue: number;
  shellType: ShellType;
  flightDurationSec: number;
  trail: TrailPoint[];
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  hue: number;
  saturation: number;
  lightness: number;
  alpha: number;
  decay: number;
  size: number;
  trail: TrailPoint[];
  maxTrail: number;
  strobe: boolean;
  strobePhase: number;
  crackleSplit: boolean;
}

export interface SkyFlash {
  x: number;
  y: number;
  radius: number;
  hue: number;
  alpha: number;
  decay: number;
}

export interface FireworksWorld {
  rockets: Rocket[];
  sparks: Spark[];
  flashes: SkyFlash[];
  nextId: number;
  totalLaunched: number;
  totalExplosions: number;
}

// Curated Filipino New Year pyromusical palette (gold, fiesta crimson, amber, sapphire, emerald, pearl)
const SHELL_PALETTES: Array<{ primary: number; secondary: number }> = [
  { primary: 42, secondary: 28 },  // Capiz gold & warm amber
  { primary: 8, secondary: 44 },   // Fiesta vermilion & gold
  { primary: 46, secondary: 52 },  // Pure weeping willow gold
  { primary: 350, secondary: 38 }, // Parol crimson & champagne
  { primary: 205, secondary: 44 }, // Manila Bay sapphire & gold
  { primary: 150, secondary: 45 }, // Festive emerald & gold
];

const SHELL_TYPES: ShellType[] = [
  'chrysanthemum',
  'willow',
  'peony',
  'ring',
  'crackle',
];

export const MAX_ACTIVE_SPARKS = 850;

export function createFireworksWorld(): FireworksWorld {
  return {
    rockets: [],
    sparks: [],
    flashes: [],
    nextId: 1,
    totalLaunched: 0,
    totalExplosions: 0,
  };
}

export function launchRocket(
  world: FireworksWorld,
  viewportWidth: number,
  viewportHeight: number,
  options?: {
    targetX?: number;
    targetY?: number;
    shellType?: ShellType;
    rng?: () => number;
  }
): Rocket {
  const rand = options?.rng ?? Math.random;
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(320, viewportHeight);

  const targetX =
    options?.targetX !== undefined
      ? Math.max(safeW * 0.08, Math.min(safeW * 0.92, options.targetX))
      : safeW * (0.14 + rand() * 0.72);

  const targetY =
    options?.targetY !== undefined
      ? Math.max(safeH * 0.1, Math.min(safeH * 0.52, options.targetY))
      : safeH * (0.14 + rand() * 0.28);

  const startX = targetX + (rand() - 0.5) * Math.min(180, safeW * 0.18);
  const startY = safeH + 8;

  const flightFrames = 34 + rand() * 14;
  const gravity = 0.14;
  const vy = (targetY - startY - 0.5 * gravity * flightFrames * flightFrames) / flightFrames;
  const vx = (targetX - startX) / flightFrames;

  const palette = SHELL_PALETTES[Math.floor(rand() * SHELL_PALETTES.length)];
  const shellType =
    options?.shellType ?? SHELL_TYPES[Math.floor(rand() * SHELL_TYPES.length)];

  const rocket: Rocket = {
    id: world.nextId++,
    x: startX,
    y: startY,
    vx,
    vy,
    targetY,
    hue: palette.primary,
    secondaryHue: palette.secondary,
    shellType,
    flightDurationSec: Number((flightFrames / 60).toFixed(3)),
    trail: [{ x: startX, y: startY }],
  };

  world.rockets.push(rocket);
  world.totalLaunched += 1;
  return rocket;
}

export function explodeRocket(
  world: FireworksWorld,
  rocket: Rocket,
  rng: () => number = Math.random
): void {
  world.totalExplosions += 1;

  // Atmospheric bloom flash at detonation point
  world.flashes.push({
    x: rocket.x,
    y: rocket.y,
    radius: rocket.shellType === 'willow' ? 145 : 120,
    hue: rocket.hue,
    alpha: 0.42,
    decay: 0.045,
  });

  const availableBudget = Math.max(0, MAX_ACTIVE_SPARKS - world.sparks.length);
  if (availableBudget < 12) return;

  const pushSpark = (spark: Spark) => {
    if (world.sparks.length < MAX_ACTIVE_SPARKS) {
      world.sparks.push(spark);
    }
  };

  if (rocket.shellType === 'willow') {
    const count = Math.min(72, availableBudget);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.14;
      const speed = 2.0 + rng() * 3.9;
      pushSpark({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.35,
        drag: 0.962,
        gravity: 0.072,
        hue: 40 + (rng() - 0.5) * 10,
        saturation: 92,
        lightness: 72 + rng() * 14,
        alpha: 1,
        decay: 0.0085 + rng() * 0.0055,
        size: 1.8 + rng() * 1.1,
        trail: [{ x: rocket.x, y: rocket.y }],
        maxTrail: 11,
        strobe: false,
        strobePhase: rng() * Math.PI * 2,
        crackleSplit: false,
      });
    }
    return;
  }

  if (rocket.shellType === 'ring') {
    const outerCount = Math.min(44, Math.floor(availableBudget * 0.65));
    const innerCount = Math.min(24, availableBudget - outerCount);
    const tilt = 0.72 + rng() * 0.28;

    for (let i = 0; i < outerCount; i++) {
      const angle = (Math.PI * 2 * i) / outerCount;
      const speed = 4.9 + (rng() - 0.5) * 0.35;
      pushSpark({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * tilt,
        drag: 0.956,
        gravity: 0.036,
        hue: rocket.hue,
        saturation: 94,
        lightness: 68,
        alpha: 1,
        decay: 0.013 + rng() * 0.005,
        size: 2.1,
        trail: [{ x: rocket.x, y: rocket.y }],
        maxTrail: 7,
        strobe: false,
        strobePhase: 0,
        crackleSplit: false,
      });
    }

    for (let i = 0; i < innerCount; i++) {
      const angle = (Math.PI * 2 * i) / innerCount;
      const speed = 2.4 + (rng() - 0.5) * 0.3;
      pushSpark({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.952,
        gravity: 0.032,
        hue: rocket.secondaryHue,
        saturation: 96,
        lightness: 76,
        alpha: 1,
        decay: 0.015 + rng() * 0.005,
        size: 1.9,
        trail: [{ x: rocket.x, y: rocket.y }],
        maxTrail: 6,
        strobe: true,
        strobePhase: rng() * Math.PI * 2,
        crackleSplit: false,
      });
    }
    return;
  }

  if (rocket.shellType === 'crackle') {
    const count = Math.min(54, availableBudget);
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const speed = 1.8 + rng() * 4.8;
      pushSpark({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.954,
        gravity: 0.044,
        hue: i % 3 === 0 ? rocket.secondaryHue : rocket.hue,
        saturation: 95,
        lightness: 70 + rng() * 14,
        alpha: 1,
        decay: 0.014 + rng() * 0.007,
        size: 2.0 + rng() * 1.0,
        trail: [{ x: rocket.x, y: rocket.y }],
        maxTrail: 7,
        strobe: true,
        strobePhase: rng() * Math.PI * 2,
        crackleSplit: i % 4 === 0,
      });
    }
    return;
  }

  // Chrysanthemum (long bright comet tails) or Peony (spherical full fiesta bloom)
  const isChrysanthemum = rocket.shellType === 'chrysanthemum';
  const count = Math.min(isChrysanthemum ? 76 : 64, availableBudget);

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.16;
    const shellLayer = isChrysanthemum ? 2.4 + rng() * 3.8 : 1.5 + rng() * 4.3;
    const hueChoice =
      i % 5 === 0 ? rocket.secondaryHue : rocket.hue + (rng() - 0.5) * 14;

    pushSpark({
      x: rocket.x,
      y: rocket.y,
      vx: Math.cos(angle) * shellLayer,
      vy: Math.sin(angle) * shellLayer,
      drag: isChrysanthemum ? 0.962 : 0.95,
      gravity: isChrysanthemum ? 0.046 : 0.04,
      hue: hueChoice,
      saturation: 94,
      lightness: 66 + rng() * 18,
      alpha: 1,
      decay: isChrysanthemum ? 0.011 + rng() * 0.005 : 0.014 + rng() * 0.006,
      size: isChrysanthemum ? 2.0 + rng() * 0.9 : 2.3 + rng() * 1.1,
      trail: [{ x: rocket.x, y: rocket.y }],
      maxTrail: isChrysanthemum ? 10 : 5,
      strobe: !isChrysanthemum && i % 3 === 0,
      strobePhase: rng() * Math.PI * 2,
      crackleSplit: false,
    });
  }
}

export interface StepEvents {
  explodedRockets: Rocket[];
}

export function stepFireworksWorld(
  world: FireworksWorld,
  dtScale: number = 1,
  rng: () => number = Math.random
): StepEvents {
  const step = Math.max(0.25, Math.min(2.2, dtScale));
  const explodedRockets: Rocket[] = [];

  // 1. Update rising rockets
  const remainingRockets: Rocket[] = [];
  for (const rocket of world.rockets) {
    rocket.trail.push({ x: rocket.x, y: rocket.y });
    if (rocket.trail.length > 9) {
      rocket.trail.shift();
    }

    rocket.x += rocket.vx * step;
    rocket.y += rocket.vy * step;
    rocket.vy += 0.14 * step;

    // Emit faint trailing embers from the rising fuse
    if (world.sparks.length < MAX_ACTIVE_SPARKS - 20 && rng() < 0.55) {
      world.sparks.push({
        x: rocket.x + (rng() - 0.5) * 2,
        y: rocket.y + 2,
        vx: (rng() - 0.5) * 0.65,
        vy: 0.4 + rng() * 0.8,
        drag: 0.92,
        gravity: 0.03,
        hue: 38,
        saturation: 95,
        lightness: 78,
        alpha: 0.72,
        decay: 0.055,
        size: 1.3,
        trail: [{ x: rocket.x, y: rocket.y }],
        maxTrail: 3,
        strobe: false,
        strobePhase: 0,
        crackleSplit: false,
      });
    }

    if (rocket.vy >= -0.9 || rocket.y <= rocket.targetY) {
      explodeRocket(world, rocket, rng);
      explodedRockets.push(rocket);
    } else {
      remainingRockets.push(rocket);
    }
  }
  world.rockets = remainingRockets;

  // 2. Update sparks and secondary crackle bursts
  const remainingSparks: Spark[] = [];
  const crackleSpawnQueue: Spark[] = [];

  for (const spark of world.sparks) {
    spark.trail.push({ x: spark.x, y: spark.y });
    if (spark.trail.length > spark.maxTrail) {
      spark.trail.shift();
    }

    const dragFactor = Math.pow(spark.drag, step);
    spark.vx *= dragFactor;
    spark.vy = spark.vy * dragFactor + spark.gravity * step;
    spark.x += spark.vx * step;
    spark.y += spark.vy * step;
    spark.alpha -= spark.decay * step;
    spark.strobePhase += 0.45 * step;

    if (spark.crackleSplit && spark.alpha < 0.34) {
      spark.crackleSplit = false;
      for (let k = 0; k < 4; k++) {
        const a = rng() * Math.PI * 2;
        const sp = 0.8 + rng() * 1.9;
        crackleSpawnQueue.push({
          x: spark.x,
          y: spark.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          drag: 0.91,
          gravity: 0.04,
          hue: 48,
          saturation: 100,
          lightness: 88,
          alpha: 0.95,
          decay: 0.055 + rng() * 0.03,
          size: 1.4,
          trail: [{ x: spark.x, y: spark.y }],
          maxTrail: 3,
          strobe: true,
          strobePhase: rng() * Math.PI * 2,
          crackleSplit: false,
        });
      }
    }

    if (spark.alpha > 0.025) {
      remainingSparks.push(spark);
    }
  }

  for (const child of crackleSpawnQueue) {
    if (remainingSparks.length < MAX_ACTIVE_SPARKS) {
      remainingSparks.push(child);
    }
  }
  world.sparks = remainingSparks;

  // 3. Update sky flashes
  const remainingFlashes: SkyFlash[] = [];
  for (const flash of world.flashes) {
    flash.alpha -= flash.decay * step;
    flash.radius += 2.2 * step;
    if (flash.alpha > 0.01) {
      remainingFlashes.push(flash);
    }
  }
  world.flashes = remainingFlashes;
  return { explodedRockets };
}
