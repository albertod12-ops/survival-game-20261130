// The screenshot storyboard behind ?shot=cover|night|craft|action. Each panel plays the
// real rules forward from a fresh world with a scripted survivor, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
// (1) Dusk at the base, (2) a rainy night siege, (3) day gather-to-craft,
// (4) day combat against a Mire-Boar.

import { STEP } from './config.js';
import { SCREEN_PLAY } from './ui.js';

function stockInv(player, wood, stone, fiber, berry, meat) {
  player.inv.wood = wood;
  player.inv.stone = stone;
  player.inv.fiber = fiber;
  player.inv.berry = berry;
  player.inv.meat = meat;
}

function raiseCamp(game, dx, dy, fuel) {
  const { world, player } = game;
  world.state.structures.push({ kind: 'campfire', x: player.x + dx, y: player.y + dy, hp: 999, lit: true, fuel: fuel ?? 100, born: 0 });
}

function raiseWall(game, dx, dy) {
  const { world, player } = game;
  world.state.structures.push({ kind: 'wall', x: player.x + dx, y: player.y + dy, hp: 40, lit: false, fuel: 0, born: 0 });
}

function raiseSpike(game, dx, dy) {
  const { world, player } = game;
  world.state.structures.push({ kind: 'spike', x: player.x + dx, y: player.y + dy, hp: 30, lit: false, fuel: 0, born: 0 });
}

/** Advance the simulation `seconds` with a simple autopilot: walk to the nearest tree
 * and chop it when in reach; wolves spawn and hunt by the real rules. */
function simulate(game, seconds, chop) {
  const { world, playerApi, player, enemies, audio } = game;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    let move = { x: 0, y: 0 };
    if (chop) {
      let tree = null;
      let best = Infinity;
      for (const n of world.state.nodes) {
        if (n.kind !== 'tree') continue;
        const d = Math.hypot(n.x - player.x, n.y - player.y);
        if (d < best) { best = d; tree = n; }
      }
      if (tree) {
        const d = Math.hypot(tree.x - player.x, tree.y - player.y);
        if (d > 84) {
          move = { x: (tree.x - player.x) / d, y: (tree.y - player.y) / d };
        } else {
          playerApi.swingAt(tree.x, tree.y, enemies.wolves, enemies.boars, audio);
        }
      }
    }
    const res = world.step(STEP, player);
    if (res.spawnWolf) enemies.spawnNear(player);
    playerApi.step(STEP, move, world);
    enemies.step(STEP, player, audio);
  }
}

export function stageShot(name, game) {
  const { world, playerApi, player, enemies, uiState } = game;
  world.reset();
  playerApi.reset();
  enemies.reset();
  uiState.screen = SCREEN_PLAY;
  uiState.craftOpen = false;
  uiState.ghost = null;
  uiState.won = false;

  if (name === 'night') {
    // Panel 2: rainy night siege — fuel low, a wolf bleeding on the spikes, frost at the edges.
    world.state.day = 2;
    world.state.dayPhase = 0.74;
    world.state.rain = 0.85;
    world.state.rainTimer = 30;
    player.health = 24;
    player.hunger = 41;
    player.hasTorch = true;
    player.torchLit = true;
    stockInv(player, 6, 4, 2, 2, 1);
    raiseCamp(game, 70, 40, 18);
    raiseWall(game, -110, 100);
    raiseSpike(game, 210, -60);
    raiseSpike(game, -190, -90);
    const spike = world.state.structures.find((s) => s.kind === 'spike');
    const wolf = enemies.spawnAt(spike.x + 6, spike.y + 4);
    wolf.health = 14;
    enemies.spawnAt(player.x - 460, player.y + 40);
    enemies.spawnAt(player.x - 390, player.y + 190);
    enemies.spawnAt(player.x + 440, player.y + 230);
    world.say('Night siege! Fuel 18 — stoke the fire [F] or freeze!');
    simulate(game, 1.2, false);
    // Frozen-motion juice must be fresh at capture time, not expired by the sim.
    world.floatText(wolf.x, wolf.y - 30, '-22', '#ffffff', true);
    world.burst(wolf.x, wolf.y, '#ff5a4e', 10, 140);
    return;
  }

  if (name === 'craft') {
    // Panel 3: day gather-to-craft — menu open, green spike ghost, fresh +2 Wood.
    world.state.day = 2;
    world.state.dayPhase = 0.3;
    uiState.craftOpen = true;
    player.health = 94;
    player.hunger = 82;
    player.selected = 2;
    stockInv(player, 16, 10, 8, 4, 2);
    raiseCamp(game, -140, 70, 88);
    raiseWall(game, 130, -70);
    raiseSpike(game, 200, 40);
    uiState.ghost = { x: player.x + 110, y: player.y + 120, ok: true };
    const boar = enemies.spawnBoar(player.x + 330, player.y + 200);
    boar.angle = Math.PI;
    world.say('Spike trap ready — press Q to build it!');
    simulate(game, 0.8, false);
    world.floatText(player.x - 80, player.y - 90, '+2 WOOD', '#e8c96a', true);
    world.burst(player.x - 80, player.y - 70, '#8a6a3a', 8, 120);
    return;
  }

  if (name === 'action') {
    // Panel 4: day combat vs the Mire-Boar — mid-swing, hit-flash, -18, edge arrow.
    world.state.day = 2;
    world.state.dayPhase = 0.32;
    player.health = 86;
    player.hunger = 69;
    stockInv(player, 11, 6, 4, 3, 2);
    raiseCamp(game, -180, 100, 92);
    const boar = enemies.spawnBoar(player.x + 90, player.y - 30);
    boar.health = 27;
    boar.flash = 0.22;
    boar.state = 'telegraph';
    boar.stateT = 0.7;
    boar.tx = player.x;
    boar.ty = player.y;
    boar.angle = Math.atan2(player.y - boar.y, player.x - boar.x);
    player.angle = Math.atan2(boar.y - player.y, boar.x - player.x);
    player.swing = 0.2;
    // An off-screen wolf, so the edge warning arrow shows.
    enemies.spawnAt(player.x + 980, player.y + 260);
    world.say('The boar charges! Strike now!');
    simulate(game, 0.3, false);
    // Re-freeze the action at capture time: mid-swing, flash on, telegraph live.
    player.swing = 0.2;
    boar.flash = 0.14;
    boar.state = 'telegraph';
    boar.stateT = 0.7;
    boar.tx = player.x - 140;
    boar.ty = player.y + 50;
    world.floatText(boar.x + 70, boar.y - 10, '-18', '#ffffff', true);
    world.burst(boar.x, boar.y, '#ffffff', 10, 150);
    return;
  }

  // Panel 1 (cover): dusk at the base — fire lit, palisade up, a trap set, the survivor
  // chopping, wolves with glowing eyes at the edge of the light.
  world.state.dayPhase = 0.3;
  player.health = 88;
  player.hunger = 76;
  stockInv(player, 14, 9, 7, 5, 2);
  raiseCamp(game, 90, 50, 82);
  raiseWall(game, -40, 140);
  raiseWall(game, 200, -40);
  raiseSpike(game, 220, 100);
  simulate(game, 8, true);
  // Dusk now: Day 2, the sun low, the fire the brightest thing in the frame.
  world.state.day = 2;
  world.state.dayPhase = 0.505;
  world.state.rain = 0;
  player.x = world.state.structures[0].x - 120;
  player.y = world.state.structures[0].y + 40;
  player.angle = -Math.PI / 2;
  player.health = 88;
  player.hunger = 76;
  stockInv(player, 14, 9, 7, 5, 2);
  // A fresh-looking forest: no half-chopped tree label peeking out at the edges.
  for (const n of world.state.nodes) n.hits = n.maxHits;
  enemies.reset();
  enemies.spawnAt(player.x - 500, player.y - 60);
  enemies.spawnAt(player.x - 450, player.y + 170);
  enemies.spawnAt(player.x + 440, player.y + 210);
  world.say('Day 2 — dusk falls. Feed the fire before night!');
}
