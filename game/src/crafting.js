// Crafting and building: recipes, costs, placement rules and the campfire's light.
// One module owns every structure the player can raise.

import { RECIPES, FIRE } from './config.js';

export const STRUCTURE = {
  campfire: { radius: 26, hp: 999 },
  wall: { radius: 26, hp: 40 },
  spike: { radius: 24, hp: 30 },
};

export function createCrafting(world) {
  function canPlace(kind, x, y) {
    if (world.inRiver(x, y)) return { ok: false, why: 'Too wet — not in the river.' };
    for (const s of world.state.structures) {
      if (Math.hypot(s.x - x, s.y - y) < 52) return { ok: false, why: 'Too close to another structure.' };
    }
    for (const n of world.state.nodes) {
      if (Math.hypot(n.x - x, n.y - y) < 46) return { ok: false, why: 'Something grows there — clear it first.' };
    }
    return { ok: true };
  }

  /** Build the player's selected recipe at (x, y). Returns a result object. */
  function build(player, recipe, x, y, audio) {
    if (recipe.id === 'torch') {
      if (!player.canAfford(recipe)) return { ok: false, why: 'Not enough wood + fiber for a torch.' };
      if (player.hasTorch) return { ok: false, why: 'You already carry a torch.' };
      player.pay(recipe);
      player.hasTorch = true;
      player.torchLit = true;
      world.state.stats.built += 1;
      audio.build();
      world.say('Torch lit! Its flame keeps the night cold away.');
      return { ok: true, kind: 'torch' };
    }
    const spot = canPlace(recipe.id, x, y);
    if (!spot.ok) return spot;
    if (!player.canAfford(recipe)) {
      return { ok: false, why: `Need ${recipe.wood} wood${recipe.stone ? ` + ${recipe.stone} stone` : ''}${recipe.fiber ? ` + ${recipe.fiber} fiber` : ''}.` };
    }
    player.pay(recipe);
    world.state.structures.push({
      kind: recipe.id,
      x,
      y,
      hp: STRUCTURE[recipe.id].hp,
      lit: recipe.id === 'campfire',
      fuel: recipe.id === 'campfire' ? FIRE.maxFuel : 0,
      born: world.state.time,
    });
    world.state.stats.built += 1;
    audio.build();
    if (recipe.id === 'campfire') {
      audio.fire();
      world.say('Campfire lit! Stay in its glow at night — it warms you and holds wolves back.');
    } else if (recipe.id === 'wall') {
      world.say('Wood wall raised. Wolves cannot pass it.');
    } else {
      world.say('Spike trap set. Wolves that step on it bleed.');
    }
    return { ok: true, kind: recipe.id };
  }

  function recipes() {
    return RECIPES;
  }

  /** Stoke the nearest campfire within reach: wood becomes flame. */
  function stokeFire(player, audio) {
    const { fire, dist } = world.nearestFire(player.x, player.y);
    if (!fire || dist > FIRE.stokeRadius) return { ok: false, why: 'No campfire close enough to stoke.' };
    if (player.inv.wood < FIRE.stokeWood) return { ok: false, why: `Need ${FIRE.stokeWood} wood to stoke the fire.` };
    if (fire.fuel >= FIRE.maxFuel) return { ok: false, why: 'The fire already burns at full strength.' };
    player.inv.wood -= FIRE.stokeWood;
    fire.fuel = Math.min(FIRE.maxFuel, fire.fuel + FIRE.stokeFuel);
    fire.lit = true;
    audio.fire();
    world.floatText(fire.x, fire.y - 44, `+${FIRE.stokeFuel} FUEL`, '#ffd23e', true);
    return { ok: true };
  }

  return { build, canPlace, recipes, stokeFire };
}
