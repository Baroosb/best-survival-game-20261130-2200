// world.js - Emberfall Wilds terrain generation.
// The wilds are built once from a fixed seed, so every visit spawns the
// same meadow: pine stands to fell, berry thickets, boulders, and a pond
// in the north-east. Nothing here touches the canvas or the player.
export const WORLD_W = 3200;
export const WORLD_H = 2400;
export const DAY_LENGTH = 260;

const TAU = Math.PI * 2;

// Small deterministic generator (linear congruential) - the seed is the
// competition day, so the layout is stable between screenshot scenes.
function seededRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  return next;
}

const NODE_HP = { tree: 3, rock: 4, bush: 1 };

const POND = { x: WORLD_W * 0.72, y: WORLD_H * 0.3, r: 210 };

function scatterNodes(rand, nodes, kind, wanted, gap) {
  let placedCount = 0;
  let attempts = 0;
  const maxAttempts = wanted * 40;
  while (placedCount < wanted && attempts < maxAttempts) {
    attempts += 1;
    const cx = 120 + rand() * (WORLD_W - 240);
    const cy = 120 + rand() * (WORLD_H - 240);
    const distFromSpawn = Math.hypot(cx - WORLD_W / 2, cy - WORLD_H / 2);
    if (distFromSpawn < 190) continue;
    const distFromPond = Math.hypot(cx - POND.x, cy - POND.y);
    if (distFromPond < POND.r + 36) continue;
    let crowded = false;
    for (const other of nodes) {
      if (Math.hypot(other.x - cx, other.y - cy) < gap) { crowded = true; break; }
    }
    if (crowded) continue;
    nodes.push({
      kind: kind,
      x: cx,
      y: cy,
      hp: NODE_HP[kind],
      ripe: true,
      sway: rand() * TAU,
    });
    placedCount += 1;
  }
}

export function buildWorld() {
  const rand = seededRandom(20261201);
  const nodes = [];
  scatterNodes(rand, nodes, 'tree', 135, 62);
  scatterNodes(rand, nodes, 'bush', 46, 84);
  scatterNodes(rand, nodes, 'rock', 30, 110);

  const tufts = [];
  for (let i = 0; i < 420; i += 1) {
    const tuft = {
      x: rand() * WORLD_W,
      y: rand() * WORLD_H,
      s: 0.7 + rand() * 0.7,
      flower: rand() < 0.16,
    };
    tufts.push(tuft);
  }

  // Ground dressing for the painter: broad tonal patches that break up
  // the flat meadow, and a scatter of tiny pebbles and leaf flecks.
  const patches = [];
  for (let i = 0; i < 110; i += 1) {
    patches.push({
      x: rand() * WORLD_W,
      y: rand() * WORLD_H,
      rx: 60 + rand() * 190,
      ry: 34 + rand() * 110,
      tone: rand(),
      rot: rand() * TAU,
    });
  }
  const flecks = [];
  for (let i = 0; i < 650; i += 1) {
    flecks.push({
      x: rand() * WORLD_W,
      y: rand() * WORLD_H,
      s: 1.4 + rand() * 2.6,
      tone: rand(),
    });
  }

  const pond = { x: POND.x, y: POND.y, r: POND.r };
  const spawn = { x: WORLD_W / 2, y: WORLD_H / 2 };
  return { nodes: nodes, tufts: tufts, pond: pond, spawn: spawn, patches: patches, flecks: flecks };
}

// Phase runs 0 at dawn through 0.5 at dusk and back to 1 at next dawn.
export function dayPhase(elapsed) {
  const wrapped = elapsed % DAY_LENGTH;
  return wrapped / DAY_LENGTH;
}

export function isNight(phase) {
  const afterDusk = phase > 0.52;
  const beforeDawn = phase < 0.98;
  return afterDusk && beforeDawn;
}

// A short human label for the current stretch of the cycle, used when
// a caller wants words rather than a phase number.
export function phaseLabel(phase) {
  if (phase < 0.42) return 'day';
  if (phase < 0.52) return 'dusk';
  if (phase < 0.9) return 'night';
  if (phase < 0.98) return 'dawn';
  return 'day';
}

// How dark the veil should be: clear all day, full through the night,
// with a short fade on each side of dusk and dawn.
export function darkness(phase) {
  if (phase < 0.42) return 0;
  if (phase < 0.52) return (phase - 0.42) / 0.1;
  if (phase < 0.9) return 1;
  if (phase < 0.98) return 1 - (phase - 0.9) / 0.08;
  return 0;
}
