// main.js - Emberfall Wilds game loop and input.
// Survive the nights: gather by day, build a fire before dark, eat to
// keep hunger up, and keep the wolves off until dawn.
import { buildWorld, dayPhase, isNight } from './world.js';
import { makePlayer, stepPlayer, gather, eatBerry, build, RECIPES } from './player.js';
import { makeCreatures, stepCreatures } from './creatures.js';
import { makeSfx } from './audio.js';
import { draw } from './render.js';

const canvasEl = document.getElementById('game');
const pen = canvasEl.getContext('2d');
const sfx = makeSfx();
const query = new URLSearchParams(location.search);
const sceneName = query.get('scene');

let world;
let player;
let creatures;
let builds;
let clockSec;
let toast;
let dayCount;

function resetGame() {
  world = buildWorld();
  player = makePlayer(world.spawn);
  creatures = makeCreatures();
  builds = [];
  clockSec = 26;
  toast = null;
  dayCount = 1;
}
resetGame();

const pressed = new Set();

function showToast(text) {
  if (text) {
    toast = { text: text, until: performance.now() + 1700 };
  }
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  pressed.add(key);
  if (key === 'e') showToast(gather(player, sfx));
  if (key === 'q') showToast(eatBerry(player, sfx));
  if (key === 'r' && player.dead) resetGame();
  for (const recipe of RECIPES) {
    if (recipe.key === key) showToast(build(player, recipe, builds, sfx));
  }
}
addEventListener('keydown', onKeyDown);
addEventListener('keyup', (event) => pressed.delete(event.key.toLowerCase()));

// Deterministic set pieces used only for the maker's screenshots: the
// ?scene= hook freezes the loop and poses Mara mid-story.
function poseGatherScene() {
  let firstTree = null;
  for (const node of world.nodes) {
    if (node.kind === 'tree') { firstTree = node; break; }
  }
  player.x = firstTree.x - 34;
  player.y = firstTree.y + 8;
  player.inv.wood = 6;
  player.inv.berry = 3;
  player.swing = 0.7;
  clockSec = 60;
}

function poseBuildScene() {
  player.inv.wood = 9;
  player.inv.stone = 4;
  builds.push({ kind: 'fire', x: player.x + 52, y: player.y + 14, flicker: 1 });
  builds.push({ kind: 'hut', x: player.x - 120, y: player.y - 52, flicker: 0 });
  builds.push({ kind: 'fence', x: player.x + 128, y: player.y + 60, flicker: 0 });
  clockSec = 108;
}

function poseDeathScene() {
  player.hp = 0;
  player.hunger = 12;
  player.dead = true;
  clockSec = 150;
}

function poseNightScene() {
  builds.push({ kind: 'fire', x: player.x + 48, y: player.y + 12, flicker: 2 });
  player.hp = 72;
  player.hunger = 46;
  player.inv.wood = 11;
  player.inv.stone = 5;
  player.inv.berry = 2;
  creatures.wolves.push({ x: player.x + 205, y: player.y - 64, bite: 0, hp: 3 });
  creatures.wolves.push({ x: player.x - 238, y: player.y + 88, bite: 0, hp: 3 });
  clockSec = 168;
}

function stageScene(name) {
  if (name === 'gather') poseGatherScene();
  else if (name === 'build') poseBuildScene();
  else if (name === 'night') poseNightScene();
  else if (name === 'death') poseDeathScene();
}
if (sceneName) stageScene(sceneName);

function regrowBushes(dt) {
  for (const node of world.nodes) {
    if (node.pop) node.pop = Math.max(0, node.pop - dt * 2.4);
    if (node.kind !== 'bush') continue;
    if (node.ripe) continue;
    node.regrow = node.regrow - dt;
    if (node.regrow <= 0) node.ripe = true;
  }
  for (const placed of builds) {
    if (typeof placed.age === 'number') placed.age = placed.age + dt;
  }
}

function survivalTick(dt) {
  const phase = dayPhase(clockSec);
  const hurt = stepCreatures(creatures, dt, player, builds, isNight(phase), sfx);
  if (hurt) {
    player.hp = player.hp - hurt;
    player.flash = 1;
  }
  player.hunger = Math.max(0, player.hunger - dt * 0.55);
  if (player.hunger <= 0) player.hp = player.hp - dt * 2.2;
  let sheltered = false;
  for (const b of builds) {
    const dist = Math.hypot(b.x - player.x, b.y - player.y);
    if (b.kind === 'fire' && dist < 120) sheltered = true;
    if (b.kind === 'hut' && dist < 56) sheltered = true;
  }
  if (sheltered && player.hunger > 25) {
    player.hp = Math.min(100, player.hp + dt * 1.6);
  }
  if (player.hp <= 0) {
    player.hp = 0;
    player.dead = true;
  }
}

let lastStamp = performance.now();
const firstStamp = lastStamp;
function frame(nowStamp) {
  const dt = Math.min(0.05, (nowStamp - lastStamp) / 1000);
  lastStamp = nowStamp;
  if (sceneName === null) {
    clockSec = clockSec + dt;
    const dayBefore = dayCount;
    dayCount = 1 + Math.floor(clockSec / 260);
    if (dayCount !== dayBefore) {
      showToast('Day ' + dayCount + ' — you survived the night');
    }
    stepPlayer(player, pressed, dt, world, sfx);
    regrowBushes(dt);
    survivalTick(dt);
  }
  const toastNow = toast && toast.until > nowStamp ? toast : null;
  draw(pen, canvasEl.width, canvasEl.height, {
    world: world,
    player: player,
    creatures: creatures,
    builds: builds,
    t: nowStamp / 1000,
    phase: dayPhase(clockSec),
    day: dayCount,
    toast: toastNow,
    title: sceneName === null && nowStamp - firstStamp < 3400,
    titleAge: (nowStamp - firstStamp) / 1000,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
