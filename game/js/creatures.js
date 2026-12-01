// creatures.js - the wilds' animals. Rabbits scatter from Mara during
// the day; at night a small wolf pack spawns around her and presses in,
// unless firelight or a palisade holds them back.
import { WORLD_W, WORLD_H } from './world.js';

const TAU = Math.PI * 2;

function makeRabbit(index) {
  const rabbit = {
    x: 500 + Math.random() * 2200,
    y: 400 + Math.random() * 1600,
    hop: Math.random() * TAU,
    vx: 0,
    vy: 0,
  };
  return rabbit;
}

export function makeCreatures() {
  const rabbits = [];
  for (let i = 0; i < 7; i += 1) rabbits.push(makeRabbit(i));
  const pack = {
    rabbits: rabbits,
    wolves: [],
    nightCounted: false,
  };
  return pack;
}

// How many wolves are currently hunting - a readout helper for callers
// that want to warn the player as the pack grows.
export function wolfCount(c) {
  let total = 0;
  for (const wolf of c.wolves) total += 1;
  return total;
}

function stepRabbit(r, dt, player) {
  r.hop = r.hop - dt * 4;
  if (r.hop <= 0) {
    r.hop = 1 + Math.random() * 3;
    const angle = Math.random() * TAU;
    r.vx = Math.cos(angle) * 40;
    r.vy = Math.sin(angle) * 40;
    const dist = Math.hypot(player.x - r.x, player.y - r.y);
    if (dist < 120 && dist > 0) {
      r.vx = ((r.x - player.x) / dist) * 130;
      r.vy = ((r.y - player.y) / dist) * 130;
    }
  }
  r.x = r.x + r.vx * dt;
  r.y = r.y + r.vy * dt;
  r.vx = r.vx * 0.9;
  r.vy = r.vy * 0.9;
}

function spawnNightPack(c, player) {
  const packSize = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < packSize; i += 1) {
    const angle = Math.random() * TAU;
    const wolf = {
      x: Math.max(50, Math.min(WORLD_W - 50, player.x + Math.cos(angle) * 560)),
      y: Math.max(50, Math.min(WORLD_H - 50, player.y + Math.sin(angle) * 560)),
      bite: 0,
      hp: 3,
    };
    c.wolves.push(wolf);
  }
}

function wolfIsHeld(w, builds) {
  for (const b of builds) {
    if (b.kind === 'fence' && Math.hypot(b.x - w.x, b.y - w.y) < 44) return true;
  }
  return false;
}

function wolfNearFire(w, builds) {
  for (const b of builds) {
    if (b.kind === 'fire' && Math.hypot(b.x - w.x, b.y - w.y) < 150) return true;
  }
  return false;
}

export function stepCreatures(c, dt, player, builds, night, sfx) {
  for (const rabbit of c.rabbits) stepRabbit(rabbit, dt, player);

  if (night === true && c.nightCounted === false) {
    c.nightCounted = true;
    spawnNightPack(c, player);
  }
  if (night === false) {
    c.nightCounted = false;
    c.wolves.length = 0;
  }

  let biteDamage = 0;
  for (const wolf of c.wolves) {
    const dist = Math.hypot(player.x - wolf.x, player.y - wolf.y);
    if (wolfIsHeld(wolf, builds)) continue;
    const lit = wolfNearFire(wolf, builds);
    if (lit && dist > 130) continue;
    if (dist > 26 && dist > 0) {
      const chaseSpeed = 96;
      wolf.x = wolf.x + ((player.x - wolf.x) / dist) * chaseSpeed * dt;
      wolf.y = wolf.y + ((player.y - wolf.y) / dist) * chaseSpeed * dt;
    }
    wolf.bite = wolf.bite - dt;
    if (dist <= 34 && wolf.bite <= 0 && player.dead === false) {
      wolf.bite = 1.1;
      biteDamage = biteDamage + 7;
      sfx.hurt();
    }
  }
  return biteDamage;
}
