// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between five screens:
// title, play, paused, game over and win (endless after the win).
//
// ?seed=N fixes the forest. ?shot=cover|night|craft|action (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.

import { STEP, DAY_LENGTH, NIGHTS_TO_WIN, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createEnemies } from './enemies.js';
import { createCrafting } from './crafting.js';
import { createAudio } from './audio.js';
import { ACTION_BUILD, ACTION_CONFIRM, ACTION_CRAFT, ACTION_EAT, ACTION_EAT_MEAT, ACTION_PAUSE, ACTION_STOKE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './ui.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const playerApi = createPlayer(world);
const player = playerApi.player;
const enemies = createEnemies(world, random);
const crafting = createCrafting(world);
const audio = createAudio();
const renderer = createRenderer(canvas);

const uiState = { screen: SCREEN_TITLE, craftOpen: false, ghost: null, won: false };
const game = { world, player, playerApi, enemies, crafting, audio, uiState, renderer };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function runShot(name) {
  const silent = {
    chop() {}, mine() {}, pickup() {}, eat() {}, build() {}, fire() {},
    hurt() {}, wolfHit() {}, howl() {}, win() {}, lose() {}, unlock() {}, toggleMute() { return false; },
  };
  game.audio = silent;
  stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, uiState);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let nightAnnounced = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    playerApi.reset();
    enemies.reset();
    uiState.screen = SCREEN_PLAY;
    uiState.craftOpen = false;
    uiState.won = false;
    nightAnnounced = false;
    accumulator = 0;
    input.takeClick();
    audio.unlock();
    world.say('Day 1 — gather wood and stone before night falls!');
    announce('Playing EMBERWILD. Survive five nights.');
  }

  function endGame() {
    uiState.screen = SCREEN_OVER;
    audio.lose();
    const nights = world.state.day - 1;
    if (nights > best) {
      best = nights;
      saveBest(best);
    }
    announce(`Game over. You survived ${nights} nights. Best ${best}.`);
  }

  function winGame() {
    uiState.screen = SCREEN_WIN;
    uiState.won = true;
    audio.win();
    announce('You survived five nights. EMBERWILD is yours.');
  }

  function handleActions() {
    const actions = input.takeActions();
    const hotbar = input.takeHotbar();
    if (hotbar >= 0 && uiState.screen === SCREEN_PLAY) {
      player.selected = hotbar;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (uiState.screen === SCREEN_TITLE || uiState.screen === SCREEN_OVER) startGame();
      else if (uiState.screen === SCREEN_WIN) {
        uiState.screen = SCREEN_PLAY;
        announce('Endless mode. Keep surviving.');
      } else if (uiState.screen === SCREEN_PAUSED) {
        uiState.screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_PAUSE && uiState.screen === SCREEN_PLAY) {
      uiState.screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && uiState.screen === SCREEN_PAUSED) {
      uiState.screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (uiState.screen !== SCREEN_PLAY) return;
    if (actions & ACTION_CRAFT) {
      uiState.craftOpen = !uiState.craftOpen;
      announce(uiState.craftOpen ? 'Craft panel open.' : 'Craft panel closed.');
    }
    if (actions & ACTION_EAT) {
      if (playerApi.eatBerry()) {
        audio.eat();
        world.say('Ate a berry. +22 hunger.');
      } else {
        world.say('No berries! Pick a berry bush (click it).');
      }
    }
    if (actions & ACTION_EAT_MEAT) {
      if (playerApi.eatMeat()) {
        audio.eat();
        world.say('Ate wolf meat. +34 hunger.');
      } else {
        world.say('No meat! Slay a wolf at night or a boar by day.');
      }
    }
    if (actions & ACTION_STOKE) {
      const result = crafting.stokeFire(player, audio);
      if (!result.ok) world.say(result.why);
      else world.say('Stoked the fire! +40 fuel. Wood well spent.');
    }
    if (actions & ACTION_BUILD) {
      const mouse = input.mouse();
      const target = renderer.screenToWorld(mouse.x, mouse.y);
      const recipe = playerApi.selectedRecipe();
      const result = crafting.build(player, recipe, target.x, target.y, audio);
      if (!result.ok) world.say(result.why);
    }
  }

  function step() {
    if (uiState.screen === SCREEN_TITLE) {
      world.step(STEP, null);
      return;
    }
    const move = input.moveVector();
    const res = world.step(STEP, player);
    if (res.spawnWolf) {
      enemies.spawnNear(player);
      world.say('🐺 A wolf howls in the dark!');
    }
    // By day, boars guard the rich groves — at most two at a time.
    if (!world.isNight() && enemies.boars.length < 2 && Math.random() < STEP * 0.06) {
      const bushes = world.state.nodes.filter((n) => n.kind === 'bush');
      if (bushes.length > 0) {
        const b = bushes[Math.floor(Math.random() * bushes.length)];
        enemies.spawnBoar(b.x + 120, b.y + 60);
        world.say('🐗 A Mire-Boar guards this grove!');
      }
    }
    playerApi.step(STEP, move, world);
    enemies.step(STEP, player, audio);
    // Ghost preview follows the mouse; green only when the spot and wallet allow it.
    const mouse = input.mouse();
    const target = renderer.screenToWorld(mouse.x, mouse.y);
    const recipe = playerApi.selectedRecipe();
    const spot = crafting.canPlace(recipe.id, target.x, target.y);
    uiState.ghost = { x: target.x, y: target.y, ok: (recipe.id === 'torch' ? !player.hasTorch : spot.ok) && playerApi.canAfford(recipe) };
    // Click = chop / mine / fight at the mouse.
    if (input.takeClick()) {
      audio.unlock();
      playerApi.swingAt(target.x, target.y, enemies.wolves, enemies.boars, audio);
    }
    // Nightfall warning, once per night.
    if (world.isNight() && !nightAnnounced) {
      nightAnnounced = true;
      world.say('🌙 NIGHT — wolves are out. Stay in the firelight!');
    }
    if (!world.isNight()) nightAnnounced = false;
    // Win: dawn of day 6 means five nights survived.
    if (!uiState.won && world.state.day > NIGHTS_TO_WIN) {
      winGame();
      return;
    }
    if (player.health <= 0) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (uiState.screen === SCREEN_TITLE || uiState.screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (uiState.screen === SCREEN_TITLE || uiState.screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game, uiState);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && uiState.screen === SCREEN_PLAY) {
      uiState.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('EMBERWILD. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
void DAY_LENGTH;
