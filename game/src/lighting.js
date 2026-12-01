// Light and weather: the night darkness with holes punched for firelight, the amber
// glow, slanted rain, the moon, and the frost that creeps in at the screen edges when
// the survivor freezes.

import { VIEW } from './config.js';
import { hash } from './terrain.js';

export function createLightingPainter(ctx) {
  const dark = document.createElement('canvas');
  dark.width = VIEW.width;
  dark.height = VIEW.height;
  const dctx = dark.getContext('2d');

  function drawGlow(game, time) {
    const { world, player } = game;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of world.state.structures) {
      if (s.kind !== 'campfire' || !s.lit) continue;
      const x = s.x - game.camera.x;
      const y = s.y - game.camera.y;
      const r = 210 + Math.sin(time * 7) * 16;
      const grad = ctx.createRadialGradient(x, y, 10, x, y, r);
      grad.addColorStop(0, 'rgba(255,150,40,0.32)');
      grad.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    if (player.torchLit) {
      const x = player.x - game.camera.x;
      const y = player.y - game.camera.y;
      const grad = ctx.createRadialGradient(x, y, 8, x, y, 150);
      grad.addColorStop(0, 'rgba(255,170,60,0.28)');
      grad.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, 150, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Leaning smoke above each lit campfire + a warm rim light on the survivor,
    // on the side facing the nearest fire (firelight vs. cold dusk/night).
    for (const s of world.state.structures) {
      if (s.kind !== 'campfire' || !s.lit) continue;
      const sx = s.x - game.camera.x;
      const sy = s.y - game.camera.y;
      for (let i = 0; i < 4; i += 1) {
        const ph = (time * 0.12 + i * 0.25) % 1;
        const px = sx + 14 + ph * 26 + Math.sin(ph * 9 + i) * 5;
        const py = sy - 26 - ph * 70;
        ctx.fillStyle = `rgba(205,205,205,${0.16 * (1 - ph)})`;
        ctx.beginPath(); ctx.arc(px, py, 7 + ph * 9, 0, Math.PI * 2); ctx.fill();
      }
    }
    const { fire } = world.nearestFire(player.x, player.y);
    if (fire && fire.lit) {
      const px = player.x - game.camera.x;
      const py = player.y - game.camera.y;
      const ang = Math.atan2(fire.y - player.y, fire.x - player.x);
      ctx.strokeStyle = 'rgba(255,157,59,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(px, py, 24, ang - 1.1, ang + 1.1); ctx.stroke();
    }
  }

  function drawNight(game, daylight) {
    const { world, player } = game;
    const darkAlpha = Math.max(0, 0.82 - daylight) * 0.9;
    if (darkAlpha <= 0.02) return;
    dctx.clearRect(0, 0, VIEW.width, VIEW.height);
    dctx.fillStyle = `rgba(5,10,28,${darkAlpha})`;
    dctx.fillRect(0, 0, VIEW.width, VIEW.height);
    dctx.globalCompositeOperation = 'destination-out';
    const holes = [];
    for (const s of world.state.structures) {
      if (s.kind === 'campfire' && s.lit) holes.push({ x: s.x - game.camera.x, y: s.y - game.camera.y, r: 270 });
    }
    if (player.torchLit) holes.push({ x: player.x - game.camera.x, y: player.y - game.camera.y, r: 180 });
    holes.push({ x: player.x - game.camera.x, y: player.y - game.camera.y, r: 95 });
    for (const h of holes) {
      const grad = dctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = grad;
      dctx.beginPath(); dctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); dctx.fill();
    }
    dctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(dark, 0, 0);
    // Moon high in the corner at night.
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath(); ctx.arc(1196, 168, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(5,10,28,0.35)';
    ctx.beginPath(); ctx.arc(1188, 162, 22, 0, Math.PI * 2); ctx.fill();
  }

  function drawRain(world, time) {
    if (world.state.rain <= 0) return;
    ctx.strokeStyle = 'rgba(180,200,255,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 110; i += 1) {
      const rx = (hash(i, 7) * VIEW.width + time * 300) % VIEW.width;
      const ry = (hash(i, 13) * VIEW.height + time * 700) % VIEW.height;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 20); ctx.stroke();
    }
  }

  /** Frost creeping in from the edges while the survivor freezes. */
  function drawFrostEdges(game) {
    const { player, world } = game;
    if (!player.freezing && player.health >= 30) return;
    const pulse = 0.3 + 0.14 * Math.sin(world.state.time * 5);
    const grad = ctx.createRadialGradient(640, 400, 260, 640, 400, 620);
    grad.addColorStop(0, 'rgba(140,200,255,0)');
    grad.addColorStop(1, `rgba(140,200,255,${pulse})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (player.health < 30) {
      const red = ctx.createRadialGradient(640, 400, 260, 640, 400, 620);
      red.addColorStop(0, 'rgba(255,40,30,0)');
      red.addColorStop(1, 'rgba(255,40,30,0.28)');
      ctx.fillStyle = red;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  return { drawGlow, drawNight, drawRain, drawFrostEdges };
}
