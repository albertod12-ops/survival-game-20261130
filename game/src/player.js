// The survivor: movement, the axe swing, hunger, cold, warmth and eating.
// Knows nothing about drawing or input; main.js feeds it vectors and clicks.

import { WORLD, PLAYER, NODE, RECIPES } from './config.js';

export function createPlayer(world) {
  const player = {
    x: WORLD.width / 2,
    y: WORLD.height / 2 + 60,
    angle: -Math.PI / 2,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, meat: 0 },
    selected: 0,
    swing: 0,
    swingTarget: null,
    hasTorch: false,
    torchLit: false,
    walkPhase: 0,
    moving: false,
    freezing: false,
    nearFire: false,
  };

  function reset() {
    player.x = WORLD.width / 2;
    player.y = WORLD.height / 2 + 60;
    player.angle = -Math.PI / 2;
    player.health = PLAYER.maxHealth;
    player.hunger = PLAYER.maxHunger;
    player.inv = { wood: 0, stone: 0, fiber: 0, berry: 0, meat: 0 };
    player.selected = 0;
    player.swing = 0;
    player.swingTarget = null;
    player.hasTorch = false;
    player.torchLit = false;
    player.walkPhase = 0;
    player.moving = false;
    player.freezing = false;
    player.nearFire = false;
  }

  function canAfford(recipe) {
    return player.inv.wood >= recipe.wood && player.inv.stone >= recipe.stone && player.inv.fiber >= recipe.fiber;
  }

  function pay(recipe) {
    player.inv.wood -= recipe.wood;
    player.inv.stone -= recipe.stone;
    player.inv.fiber -= recipe.fiber;
  }

  function eatBerry() {
    if (player.inv.berry <= 0) return false;
    player.inv.berry -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 22);
    player.health = Math.min(PLAYER.maxHealth, player.health + 4);
    return true;
  }

  function eatMeat() {
    if (player.inv.meat <= 0) return false;
    player.inv.meat -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 34);
    player.health = Math.min(PLAYER.maxHealth, player.health + 6);
    return true;
  }

  /** Hunger, cold and warmth, one tick at a time. Called by step(). */
  function updateVitalStats(dt, world) {
    player.hunger = Math.max(0, player.hunger - PLAYER.hungerPerSecond * dt);
    if (player.hunger <= 0) player.health -= 1.4 * dt;
    // Warmth: a lit campfire or a lit torch keeps the night cold away.
    const { dist } = world.nearestFire(player.x, player.y);
    player.nearFire = dist < PLAYER.warmRadius;
    const warm = player.nearFire || player.torchLit;
    player.freezing = world.isNight() && !warm;
    if (player.freezing) {
      player.health -= PLAYER.coldPerSecond * dt;
    } else if (player.nearFire && player.hunger > 25 && player.health < PLAYER.maxHealth) {
      player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.regenPerSecond * dt);
    }
    if (player.health < 0) player.health = 0;
  }

  /** Nearest harvestable node, wolf or boar inside axe reach of the aim point. */
  function findTarget(worldX, worldY, wolves, boars) {
    let best = null;
    let bestDist = Infinity;
    for (const wolf of wolves) {
      if (wolf.health <= 0) continue;
      const d = Math.hypot(wolf.x - worldX, wolf.y - worldY);
      if (d < 52 && d < bestDist) { bestDist = d; best = { type: 'wolf', ref: wolf }; }
    }
    for (const boar of boars || []) {
      if (boar.health <= 0) continue;
      const d = Math.hypot(boar.x - worldX, boar.y - worldY);
      if (d < 56 && d < bestDist) { bestDist = d; best = { type: 'boar', ref: boar }; }
    }
    for (const node of world.state.nodes) {
      const d = Math.hypot(node.x - worldX, node.y - worldY);
      const radius = node.kind === 'tree' ? 44 : node.kind === 'rock' ? 42 : 38;
      if (d < radius && d < bestDist) { bestDist = d; best = { type: 'node', ref: node }; }
    }
    return best;
  }

  /** One axe swing at the aim point; returns what it hit, if anything. */
  function swingAt(worldX, worldY, wolves, boars, audio) {
    if (player.swing > 0) return null;
    player.swing = PLAYER.swingSeconds;
    player.angle = Math.atan2(worldY - player.y, worldX - player.x);
    const target = findTarget(worldX, worldY, wolves, boars);
    if (!target) return { type: 'miss' };
    if (target.type === 'wolf' || target.type === 'boar') {
      const foe = target.ref;
      const dmg = target.type === 'boar' ? 18 : 12;
      foe.health -= dmg;
      foe.flash = 0.22;
      audio.wolfHit();
      world.burst(foe.x, foe.y, '#ffffff', 10, 150);
      world.burst(foe.x, foe.y, '#ff5a4e', 8, 130);
      world.floatText(foe.x, foe.y - 26, `-${dmg}`, '#ffffff', true);
      if (foe.health <= 0) {
        if (target.type === 'wolf') {
          world.state.stats.wolvesSlain += 1;
          player.inv.meat += 2;
          world.state.stats.meat += 2;
          world.floatText(foe.x, foe.y - 48, '+2 MEAT', '#ffb08a', true);
          world.say('Wolf slain! +2 meat. Press G to eat.');
        } else {
          world.state.stats.wolvesSlain += 1;
          player.inv.meat += 3;
          player.inv.fiber += 2;
          world.state.stats.meat += 3;
          world.floatText(foe.x, foe.y - 48, '+3 MEAT  +2 FIBER', '#ffb08a', true);
          world.say('Boar slain! +3 meat, +2 fiber. The grove is yours.');
        }
      }
      return { type: target.type, ref: foe };
    }
    const node = target.ref;
    node.hits -= 1;
    if (node.kind === 'tree') {
      audio.chop();
      world.burst(node.x, node.y - 10, '#8a6a3a', 7, 110);
      if (node.hits <= 0) {
        player.inv.wood += NODE.treeWood;
        world.state.stats.wood += NODE.treeWood;
        world.floatText(node.x, node.y - 40, `+${NODE.treeWood} WOOD`, '#e8c96a');
        world.state.nodes.splice(world.state.nodes.indexOf(node), 1);
        return { type: 'felled', node };
      }
      return { type: 'chop', node };
    }
    if (node.kind === 'rock') {
      audio.mine();
      world.burst(node.x, node.y - 8, '#b9b9c0', 7, 110);
      if (node.hits <= 0) {
        player.inv.stone += NODE.rockStone;
        world.state.stats.stone += NODE.rockStone;
        world.floatText(node.x, node.y - 40, `+${NODE.rockStone} STONE`, '#cfd2d8');
        world.state.nodes.splice(world.state.nodes.indexOf(node), 1);
        return { type: 'mined', node };
      }
      return { type: 'mine', node };
    }
    // Bush: one swing picks it clean.
    player.inv.fiber += NODE.bushFiber;
    player.inv.berry += NODE.bushBerry;
    world.state.stats.fiber += NODE.bushFiber;
    world.state.stats.berry += NODE.bushBerry;
    world.floatText(node.x, node.y - 30, `+${NODE.bushFiber} FIBER  +${NODE.bushBerry} BERRY`, '#ff7d92');
    audio.pickup();
    world.state.nodes.splice(world.state.nodes.indexOf(node), 1);
    return { type: 'picked', node };
  }

  function step(dt, move, world) {
    player.moving = move.x !== 0 || move.y !== 0;
    if (player.moving) {
      player.x += move.x * PLAYER.speed * dt;
      player.y += move.y * PLAYER.speed * dt;
      player.x = Math.max(24, Math.min(WORLD.width - 24, player.x));
      player.y = Math.max(24, Math.min(WORLD.height - 24, player.y));
      player.walkPhase += dt * 11;
      player.angle = Math.atan2(move.y, move.x);
    }
    if (player.swing > 0) player.swing -= dt;
    updateVitalStats(dt, world);
  }

  // The state object also carries its own wallet methods, so crafting can call
  // player.canAfford() / player.pay() on the same object the world moves.
  player.canAfford = canAfford;
  player.pay = pay;

  return { player, reset, canAfford, pay, eatBerry, eatMeat, swingAt, step, updateVitalStats, selectedRecipe: () => RECIPES[player.selected] };
}
