// Creatures: Shadow Wolves hunt after dark and fear bright fire; Mire-Boars guard
// the rich groves by day, telegraph their charge, then gore anything in their path.
// A wall blocks them; a spike trap wounds them.

import { WORLD, WOLF, BOAR } from './config.js';

export function createEnemies(world, random) {
  const wolves = [];
  const boars = [];

  function reset() {
    wolves.length = 0;
    boars.length = 0;
  }

  function spawnNear(player) {
    const angle = random.range(0, Math.PI * 2);
    const dist = random.range(520, 700);
    const x = Math.max(40, Math.min(WORLD.width - 40, player.x + Math.cos(angle) * dist));
    const y = Math.max(40, Math.min(WORLD.height - 40, player.y + Math.sin(angle) * dist));
    wolves.push({ kind: 'wolf', x, y, health: WOLF.maxHealth, angle, speed: WOLF.nightSpeed, attackCd: 0, biteAnim: 0, howled: false, flash: 0 });
    return wolves[wolves.length - 1];
  }

  function spawnAt(x, y) {
    wolves.push({ kind: 'wolf', x, y, health: WOLF.maxHealth, angle: 0, speed: WOLF.nightSpeed, attackCd: 0, biteAnim: 0, howled: false, flash: 0 });
    return wolves[wolves.length - 1];
  }

  /** A boar that guards the grove around (x, y). */
  function spawnBoar(x, y) {
    boars.push({
      kind: 'boar', x, y, homeX: x, homeY: y, health: BOAR.maxHealth, angle: random.range(0, Math.PI * 2),
      state: 'wander', stateT: random.range(0, 2), tx: x, ty: y, flash: 0, attackCd: 0,
    });
    return boars[boars.length - 1];
  }

  function pushOutOfWalls(creature, radius) {
    for (const s of world.state.structures) {
      if (s.kind !== 'wall') continue;
      const wx = Math.max(s.x - 26, Math.min(creature.x, s.x + 26));
      const wy = Math.max(s.y - 26, Math.min(creature.y, s.y + 26));
      const wd = Math.hypot(creature.x - wx, creature.y - wy);
      if (wd < radius) {
        const push = radius - wd || 1;
        const px = wd === 0 ? 1 : (creature.x - wx) / wd;
        const py = wd === 0 ? 0 : (creature.y - wy) / wd;
        creature.x += px * push;
        creature.y += py * push;
      }
    }
  }

  function spikeDamage(creature, radius, dt) {
    for (const s of world.state.structures) {
      if (s.kind !== 'spike' || s.hp <= 0) continue;
      if (Math.hypot(creature.x - s.x, creature.y - s.y) < 36) {
        creature.health -= 22 * dt;
        creature.flash = Math.max(creature.flash, 0.12);
        s.hp -= 14 * dt;
        if (random.next() < dt * 8) world.burst(creature.x, creature.y, '#ff5a4e', 3, 90);
      }
    }
  }

  function stepWolves(dt, player, audio) {
    for (let i = wolves.length - 1; i >= 0; i -= 1) {
      const wolf = wolves[i];
      if (wolf.flash > 0) wolf.flash -= dt;
      if (wolf.health <= 0) {
        world.burst(wolf.x, wolf.y, '#8a8a96', 12, 150);
        wolves.splice(i, 1);
        continue;
      }
      if (!wolf.howled) {
        wolf.howled = true;
        audio.howl();
      }
      if (wolf.attackCd > 0) wolf.attackCd -= dt;
      if (wolf.biteAnim > 0) wolf.biteAnim -= dt;
      // Target: the player, unless a lit campfire is closer — wolves circle the flame.
      const { fire, dist: fireDist } = world.nearestFire(wolf.x, wolf.y);
      let tx = player.x;
      let ty = player.y;
      let speed = wolf.speed;
      if (fire && fireDist < 260) {
        const a = Math.atan2(wolf.y - fire.y, wolf.x - fire.x) + dt * 0.5;
        tx = fire.x + Math.cos(a) * 230;
        ty = fire.y + Math.sin(a) * 230;
        speed = wolf.speed * 0.55;
      }
      const dx = tx - wolf.x;
      const dy = ty - wolf.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        wolf.x += (dx / d) * speed * dt;
        wolf.y += (dy / d) * speed * dt;
        wolf.angle = Math.atan2(dy, dx);
      }
      pushOutOfWalls(wolf, WOLF.radius);
      spikeDamage(wolf, WOLF.radius, dt);
      const pd = Math.hypot(player.x - wolf.x, player.y - wolf.y);
      if (pd < WOLF.radius + 20 && wolf.attackCd <= 0) {
        wolf.attackCd = 0.9;
        wolf.biteAnim = 0.35;
        player.health -= WOLF.damagePerSecond * 0.9;
        audio.hurt();
        world.floatText(player.x, player.y - 34, '-8 HP', '#ff5a4e', true);
      }
    }
  }

  function stepBoars(dt, player, audio) {
    for (let i = boars.length - 1; i >= 0; i -= 1) {
      const boar = boars[i];
      if (boar.flash > 0) boar.flash -= dt;
      if (boar.health <= 0) {
        world.burst(boar.x, boar.y, '#8a6a4a', 14, 160);
        boars.splice(i, 1);
        continue;
      }
      if (boar.attackCd > 0) boar.attackCd -= dt;
      boar.stateT -= dt;
      const pd = Math.hypot(player.x - boar.x, player.y - boar.y);
      if (boar.state === 'wander') {
        if (pd < BOAR.triggerRadius && boar.attackCd <= 0) {
          boar.state = 'telegraph';
          boar.stateT = BOAR.telegraphSeconds;
          boar.tx = player.x;
          boar.ty = player.y;
          boar.angle = Math.atan2(boar.ty - boar.y, boar.tx - boar.x);
        } else if (boar.stateT <= 0) {
          // Drift back toward home, then pick a new nearby graze point.
          const hd = Math.hypot(boar.homeX - boar.x, boar.homeY - boar.y);
          if (hd > 120) { boar.tx = boar.homeX; boar.ty = boar.homeY; }
          else {
            boar.tx = boar.homeX + random.range(-90, 90);
            boar.ty = boar.homeY + random.range(-90, 90);
          }
          boar.stateT = random.range(2, 4);
        }
        const dx = boar.tx - boar.x;
        const dy = boar.ty - boar.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          boar.x += (dx / d) * BOAR.wanderSpeed * dt;
          boar.y += (dy / d) * BOAR.wanderSpeed * dt;
          boar.angle = Math.atan2(dy, dx);
        }
      } else if (boar.state === 'telegraph') {
        boar.angle = Math.atan2(boar.ty - boar.y, boar.tx - boar.x);
        if (boar.stateT <= 0) {
          boar.state = 'charge';
          boar.stateT = 0.9;
          audio.wolfHit();
        }
      } else if (boar.state === 'charge') {
        const dx = boar.tx - boar.x;
        const dy = boar.ty - boar.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          boar.x += (dx / d) * BOAR.chargeSpeed * dt;
          boar.y += (dy / d) * BOAR.chargeSpeed * dt;
        }
        if (pd < BOAR.radius + 22 && boar.attackCd <= 0) {
          boar.attackCd = 1.4;
          player.health -= BOAR.damage;
          audio.hurt();
          world.floatText(player.x, player.y - 34, `-${BOAR.damage} HP`, '#ff5a4e', true);
          world.burst(player.x, player.y, '#ff5a4e', 8, 130);
        }
        if (boar.stateT <= 0) {
          boar.state = 'recover';
          boar.stateT = 1.2;
        }
      } else if (boar.state === 'recover' && boar.stateT <= 0) {
        boar.state = 'wander';
        boar.stateT = random.range(1, 2.5);
      }
      pushOutOfWalls(boar, BOAR.radius);
      spikeDamage(boar, BOAR.radius, dt);
    }
  }

  function step(dt, player, audio) {
    stepWolves(dt, player, audio);
    stepBoars(dt, player, audio);
    // Clean up spent spike traps.
    for (let i = world.state.structures.length - 1; i >= 0; i -= 1) {
      const s = world.state.structures[i];
      if (s.kind === 'spike' && s.hp <= 0) world.state.structures.splice(i, 1);
    }
  }

  return { wolves, boars, reset, spawnNear, spawnAt, spawnBoar, step };
}
