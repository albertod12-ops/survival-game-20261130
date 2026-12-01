// The world: a seeded forest clearing with a river, trees to chop, rocks to mine,
// berry bushes to pick, campfires, walls and spike traps the player builds, and the
// day/night clock that drives danger. Pure state + rules; drawing lives in render.js.

import { WORLD, DAY_LENGTH, NIGHT_START, NODE, WOLF, BOAR, PLAYER, FIRE } from './config.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';

function riverXAt(y) {
  return 1560 + Math.sin(y / 260) * 70;
}

export function createWorld(random) {
  const state = {
    time: 0,
    day: 1,
    dayPhase: 0.12,
    rain: 0,
    rainTimer: 26,
    nodes: [],
    structures: [],
    drops: [],
    particles: [],
    floats: [],
    wolvesSpawnedTonight: 0,
    stats: { wood: 0, stone: 0, fiber: 0, berry: 0, meat: 0, wolvesSlain: 0, built: 0 },
    message: '',
    messageTimer: 0,
  };

  function inRiver(x, y) {
    return Math.abs(x - riverXAt(y)) < 55;
  }

  function scatter(kind, count, minGap) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 60) {
      guard += 1;
      const x = random.range(80, WORLD.width - 80);
      const y = random.range(90, WORLD.height - 80);
      if (inRiver(x, y)) continue;
      if (Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) < 190) continue;
      let ok = true;
      for (const p of placed) {
        if (Math.hypot(p.x - x, p.y - y) < minGap) { ok = false; break; }
      }
      if (ok) placed.push({ x, y });
    }
    return placed;
  }

  function reset() {
    state.time = 0;
    state.day = 1;
    state.dayPhase = 0.12;
    state.rain = 0;
    state.rainTimer = 26;
    state.nodes = [];
    state.structures = [];
    state.drops = [];
    state.particles = [];
    state.floats = [];
    state.wolvesSpawnedTonight = 0;
    state.stats = { wood: 0, stone: 0, fiber: 0, berry: 0, meat: 0, wolvesSlain: 0, built: 0 };
    state.message = '';
    state.messageTimer = 0;
    for (const p of scatter(KIND_TREE, 46, 95)) {
      state.nodes.push({ kind: KIND_TREE, x: p.x, y: p.y, hits: NODE.treeHits, maxHits: NODE.treeHits, sway: random.range(0, 6.28) });
    }
    for (const p of scatter(KIND_ROCK, 20, 120)) {
      state.nodes.push({ kind: KIND_ROCK, x: p.x, y: p.y, hits: NODE.rockHits, maxHits: NODE.rockHits, sway: 0 });
    }
    for (const p of scatter(KIND_BUSH, 24, 110)) {
      state.nodes.push({ kind: KIND_BUSH, x: p.x, y: p.y, hits: 1, maxHits: 1, sway: random.range(0, 6.28) });
    }
  }

  function isNight() {
    return state.dayPhase >= NIGHT_START;
  }

  /** 0 = pitch dark midnight, 1 = bright noon. Dusk (just before night) is dim amber. */
  function daylight() {
    if (!isNight()) {
      const t = state.dayPhase / NIGHT_START;
      return 0.5 + 0.5 * Math.sin(t * Math.PI);
    }
    const t = (state.dayPhase - NIGHT_START) / (1 - NIGHT_START);
    return 0.22 + 0.18 * Math.sin(t * Math.PI);
  }

  /** DAY / DUSK / NIGHT / DAWN label for the HUD dial. */
  function phaseName() {
    if (state.dayPhase >= NIGHT_START) return 'NIGHT';
    if (state.dayPhase >= 0.44) return 'DUSK';
    if (state.dayPhase < 0.06) return 'DAWN';
    return 'DAY';
  }

  function clockLabel() {
    const hour = Math.floor(state.dayPhase * 24);
    const minute = Math.floor((state.dayPhase * 24 - hour) * 60);
    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function nearestFire(x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const s of state.structures) {
      if (s.kind !== 'campfire' || !s.lit) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestDist) { bestDist = d; best = s; }
    }
    return { fire: best, dist: bestDist };
  }

  function say(text) {
    state.message = text;
    state.messageTimer = 4;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: random.range(0.35, 0.8), maxLife: 0.8, color, size: random.range(2, 5) });
    }
  }

  function floatText(x, y, text, color, big) {
    state.floats.push({ x, y, text, color: color || '#f4ecd8', life: 1.1, big: !!big });
  }

  function step(dt, player) {
    state.time += dt;
    state.dayPhase += dt / DAY_LENGTH;
    if (state.dayPhase >= 1) {
      state.dayPhase -= 1;
      state.day += 1;
      state.wolvesSpawnedTonight = 0;
      say(`DAY ${state.day} — dawn breaks. ${Math.max(0, 5 - state.day + 1)} night${state.day === 5 ? '' : 's'} to survive.`);
    }
    // Rain comes and goes in slow waves.
    state.rainTimer -= dt;
    if (state.rainTimer <= 0) {
      state.rain = state.rain > 0 ? 0 : random.range(0.4, 1);
      state.rainTimer = random.range(18, 40);
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;
    // Campfire embers drift up while lit; fuel burns down — faster at night and in rain.
    for (const s of state.structures) {
      if (s.kind === 'campfire') {
        if (s.lit) {
          let drain = isNight() ? FIRE.nightDrainPerSecond : FIRE.drainPerSecond;
          if (state.rain > 0) drain *= FIRE.rainMultiplier;
          s.fuel -= drain * dt;
          if (s.fuel <= 0) {
            s.fuel = 0;
            s.lit = false;
            say('Your campfire went out! Stoke it with wood [F].');
          }
        }
        if (s.lit && random.next() < dt * 6) {
          state.particles.push({ x: s.x + random.range(-8, 8), y: s.y - 6, vx: random.range(-6, 6), vy: random.range(-55, -30), life: random.range(0.5, 1), maxLife: 1, color: random.pick(['#ffd23e', '#ff7b1c', '#ff9d4d']), size: random.range(1.5, 3.5) });
        }
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.y -= 55 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    // Wolf spawn budget for the night: more wolves on later nights.
    if (isNight() && player) {
      const budget = Math.min(2 + state.day, WOLF.spawnPerNight + state.day);
      if (state.wolvesSpawnedTonight < budget && random.next() < dt * 0.25) {
        state.wolvesSpawnedTonight += 1;
        return { spawnWolf: true };
      }
    }
    return { spawnWolf: false };
  }

  reset();
  return { state, reset, isNight, daylight, clockLabel, phaseName, nearestFire, say, burst, floatText, step, riverXAt, inRiver };
}
