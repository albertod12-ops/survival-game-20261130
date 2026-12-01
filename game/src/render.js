// The render orchestrator: owns the camera, then paints the frame in order — terrain,
// structures and actors sorted by depth, fire glow, night darkness, weather, the HUD
// and the screens. The canvas is always 1280x800 logical pixels.

import { VIEW, WORLD } from './config.js';
import { SCREEN_PLAY } from './ui.js';
import { createTerrainPainter } from './terrain.js';
import { createActorPainter } from './actors.js';
import { createLightingPainter } from './lighting.js';
import { createHud } from './hud.js';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const camera = { x: 0, y: 0 };
  const terrain = createTerrainPainter(ctx, camera);
  const actors = createActorPainter(ctx, camera);
  const lighting = createLightingPainter(ctx);
  const hud = createHud(ctx);

  function updateCamera(player) {
    camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2));
    camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2));
  }

  function screenToWorld(mx, my) {
    const rect = canvas.getBoundingClientRect();
    const sx = (mx / rect.width) * VIEW.width;
    const sy = (my / rect.height) * VIEW.height;
    return { x: sx + camera.x, y: sy + camera.y, sx, sy };
  }

  function draw(game, uiState) {
    const { world, player, enemies } = game;
    const time = world.state.time;
    const daylight = world.daylight();
    const night = world.isNight();
    updateCamera(player);
    game.camera = camera;

    terrain.drawGround(world, daylight);
    terrain.drawRiver(world, time);

    const drawables = [];
    for (const n of world.state.nodes) {
      if (n.kind === 'bush') drawables.push({ y: n.y, draw: () => terrain.drawBush(n, time) });
      else if (n.kind === 'rock') drawables.push({ y: n.y, draw: () => terrain.drawRock(n) });
    }
    for (const s of world.state.structures) {
      if (s.kind === 'campfire') drawables.push({ y: s.y, draw: () => terrain.drawFire(s, time, world.state.rain > 0) });
      else if (s.kind === 'wall') drawables.push({ y: s.y, draw: () => terrain.drawWall(s) });
      else if (s.kind === 'spike') drawables.push({ y: s.y, draw: () => terrain.drawSpike(s) });
    }
    for (const n of world.state.nodes) {
      if (n.kind === 'tree') drawables.push({ y: n.y, draw: () => terrain.drawTree(n, time, daylight) });
    }
    for (const w of enemies.wolves) drawables.push({ y: w.y, draw: () => actors.drawWolf(w, night) });
    for (const b of enemies.boars) drawables.push({ y: b.y, draw: () => actors.drawBoar(b) });
    drawables.push({ y: player.y, draw: () => actors.drawPlayer(player, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    if (uiState.screen === SCREEN_PLAY && uiState.ghost) {
      actors.drawGhost(uiState.ghost, uiState.ghost.ok, true, player);
    }

    actors.drawParticles(world);
    actors.drawFloats(world);
    actors.drawThreatArrows([...enemies.wolves, ...enemies.boars]);

    lighting.drawGlow(game, time);
    lighting.drawNight(game, daylight);
    lighting.drawRain(world, time);
    lighting.drawFrostEdges(game);

    hud.drawHud(game, uiState);
    if (uiState.screen !== SCREEN_PLAY) hud.drawOverlay(game, uiState);
  }

  return { draw, screenToWorld, camera };
}
