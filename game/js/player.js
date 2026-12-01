// player.js - Mara the forager: keyboard movement, gathering from the
// nearest node, eating berries, and spending resources on buildings.
import { WORLD_W, WORLD_H } from './world.js';

export const RECIPES = [
  { id: 'fire', name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, desc: 'Light and safety at night' },
  { id: 'hut', name: 'Lean-to Hut', key: '2', cost: { wood: 12, stone: 6 }, desc: 'Rest here to heal' },
  { id: 'fence', name: 'Palisade', key: '3', cost: { wood: 4 }, desc: 'Wolves cannot cross' },
];

const WALK_SPEED = 175;
const REACH = 64;
const WORLD_MARGIN = 30;

export function makePlayer(spawn) {
  const fresh = {
    x: spawn.x,
    y: spawn.y,
    r: 15,
    dir: 1,
    moving: false,
    swing: 0,
    flash: 0,
    hp: 100,
    hunger: 100,
    inv: { wood: 0, stone: 0, berry: 0 },
    near: null,
    dead: false,
  };
  return fresh;
}

export function canAfford(p, recipe) {
  const entries = Object.entries(recipe.cost);
  for (const [resource, amount] of entries) {
    if (p.inv[resource] < amount) return false;
  }
  return true;
}

function readDirection(keys) {
  let dx = 0;
  let dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx = dx - 1;
  if (keys.has('d') || keys.has('arrowright')) dx = dx + 1;
  if (keys.has('w') || keys.has('arrowup')) dy = dy - 1;
  if (keys.has('s') || keys.has('arrowdown')) dy = dy + 1;
  return { dx: dx, dy: dy };
}

function findNearestNode(p, world) {
  let nearest = null;
  let nearestDist = REACH;
  for (const node of world.nodes) {
    if (node.hp <= 0) continue;
    if (node.kind === 'bush' && node.ripe === false) continue;
    const dist = Math.hypot(node.x - p.x, node.y - p.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = node;
    }
  }
  return nearest;
}

export function stepPlayer(p, keys, dt, world, sfx) {
  if (p.dead) return;
  const dir = readDirection(keys);
  p.moving = dir.dx !== 0 || dir.dy !== 0;
  if (p.moving) {
    const len = Math.hypot(dir.dx, dir.dy);
    const stepX = (dir.dx / len) * WALK_SPEED * dt;
    const stepY = (dir.dy / len) * WALK_SPEED * dt;
    p.x = p.x + stepX;
    p.y = p.y + stepY;
    if (dir.dx !== 0) p.dir = Math.sign(dir.dx);
  }
  p.x = Math.max(WORLD_MARGIN, Math.min(WORLD_W - WORLD_MARGIN, p.x));
  p.y = Math.max(WORLD_MARGIN, Math.min(WORLD_H - WORLD_MARGIN, p.y));
  p.swing = Math.max(0, p.swing - dt * 3.2);
  p.flash = Math.max(0, p.flash - dt * 2.6);
  p.near = findNearestNode(p, world);
}

export function gather(p, sfx) {
  const node = p.near;
  if (node === null || p.dead) return null;
  p.swing = 1;
  node.pop = 1;
  if (node.kind === 'bush') {
    node.ripe = false;
    node.regrow = 45;
    p.inv.berry = p.inv.berry + 2;
    sfx.pickup();
    return 'Picked 2 berries';
  }
  node.hp = node.hp - 1;
  sfx.chop();
  if (node.hp > 0) {
    return node.kind === 'tree' ? 'Chop…' : 'Crack…';
  }
  if (node.kind === 'tree') {
    p.inv.wood = p.inv.wood + 3;
    return '+3 wood';
  }
  p.inv.stone = p.inv.stone + 2;
  return '+2 stone';
}

export function eatBerry(p, sfx) {
  if (p.inv.berry <= 0 || p.dead) return null;
  p.inv.berry = p.inv.berry - 1;
  p.hunger = Math.min(100, p.hunger + 22);
  sfx.pickup();
  return 'Ate a berry (+hunger)';
}

function costDescription(recipe) {
  const parts = [];
  for (const [resource, amount] of Object.entries(recipe.cost)) {
    parts.push(amount + ' ' + resource);
  }
  return parts.join(', ');
}

export function build(p, recipe, builds, sfx) {
  if (p.dead) return null;
  if (canAfford(p, recipe) === false) {
    return 'Not enough: ' + costDescription(recipe);
  }
  for (const [resource, amount] of Object.entries(recipe.cost)) {
    p.inv[resource] = p.inv[resource] - amount;
  }
  const placed = {
    kind: recipe.id,
    x: p.x + p.dir * 46,
    y: p.y + 10,
    flicker: Math.random() * 6,
    age: 0,
  };
  builds.push(placed);
  sfx.build();
  return 'Built ' + recipe.name;
}
