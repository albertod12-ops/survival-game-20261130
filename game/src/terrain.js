// Terrain painting: moss-ochre ground, blue-slate river, birch and pine with long
// dusk shadows, slate rock, berry bushes, and the structures the player raises.
// All coordinates are world coordinates; the camera translates them to the screen.

import { VIEW, WORLD, PALETTE, FONT } from './config.js';

export function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createTerrainPainter(ctx, camera) {
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawGround(world, daylight) {
    const night = world.isNight();
    ctx.fillStyle = night ? PALETTE.grassNight : PALETTE.grassDay;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Dusk washes the taiga amber.
    if (!night && daylight < 0.75) {
      ctx.fillStyle = `rgba(120, 70, 20, ${(0.75 - daylight) * 0.8})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    // Moss patches, dry grass tufts and dirt, deterministic per tile.
    const tile = 90;
    const x0 = Math.floor(camera.x / tile);
    const y0 = Math.floor(camera.y / tile);
    for (let ty = y0; ty <= y0 + VIEW.height / tile + 1; ty += 1) {
      for (let tx = x0; tx <= x0 + VIEW.width / tile + 1; tx += 1) {
        const h = hash(tx, ty);
        const px = tx * tile + ((h * 900) % 80) + 10 - camera.x;
        const py = ty * tile + ((h * 733) % 80) + 10 - camera.y;
        if (h < 0.3) {
          ctx.fillStyle = h < 0.15 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,120,0.06)';
          ctx.beginPath();
          ctx.arc(px, py, 14 + h * 22, 0, Math.PI * 2);
          ctx.fill();
        } else if (h > 0.92) {
          ctx.strokeStyle = 'rgba(40,30,10,0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px - 5, py); ctx.lineTo(px - 2, py - 10);
          ctx.moveTo(px + 2, py); ctx.lineTo(px + 5, py - 11);
          ctx.moveTo(px + 9, py); ctx.lineTo(px + 11, py - 8);
          ctx.stroke();
        }
      }
    }
  }

  function drawRiver(world, time) {
    const night = world.isNight();
    ctx.fillStyle = night ? PALETTE.riverNight : PALETTE.river;
    ctx.beginPath();
    for (let y = -20; y <= VIEW.height + 20; y += 20) {
      const wy = y + camera.y;
      const rx = world.riverXAt(wy) - camera.x;
      if (y === -20) ctx.moveTo(rx - 55, y);
      else ctx.lineTo(rx - 55, y);
    }
    for (let y = VIEW.height + 20; y >= -20; y -= 20) {
      const wy = y + camera.y;
      const rx = world.riverXAt(wy) - camera.x;
      ctx.lineTo(rx + 55, y);
    }
    ctx.closePath(); ctx.fill();
    // Dirt banks and drifting ripples.
    ctx.strokeStyle = 'rgba(138,106,66,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let y = -20; y <= VIEW.height + 20; y += 20) {
      const wy = y + camera.y;
      const rx = world.riverXAt(wy) - camera.x;
      if (y === -20) ctx.moveTo(rx - 57, y);
      else ctx.lineTo(rx - 57, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const wy = (time * 30 + i * 173) % WORLD.height;
      const sy = wy - camera.y;
      if (sy < -10 || sy > VIEW.height + 10) continue;
      const rx = world.riverXAt(wy) - camera.x;
      ctx.beginPath(); ctx.moveTo(rx - 30, sy); ctx.quadraticCurveTo(rx, sy - 6, rx + 30, sy); ctx.stroke();
    }
  }

  function longShadow(x, y, len) {
    ctx.fillStyle = 'rgba(20,10,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x + len, y + 8, len * 0.9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTree(node, time, daylight) {
    const x = node.x - camera.x;
    const y = node.y - camera.y;
    const sway = Math.sin(time * 1.2 + node.sway) * 3;
    const birch = hash(Math.floor(node.x), Math.floor(node.y)) > 0.5;
    const shadowLen = daylight < 0.68 ? 34 : 14;
    longShadow(x, y + 14, shadowLen);
    if (birch) {
      // Birch: pale trunk, orange autumn canopy, 110-150 px tall.
      ctx.fillStyle = PALETTE.birchTrunk;
      ctx.fillRect(x - 6, y - 52, 12, 72);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(x - 6, y - 30, 12, 3);
      ctx.fillRect(x - 6, y - 12, 12, 3);
      ctx.fillStyle = PALETTE.birchLeaf;
      ctx.beginPath(); ctx.arc(x + sway, y - 72, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.birchLeaf2;
      ctx.beginPath(); ctx.arc(x - 18 + sway, y - 52, 24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 18 + sway, y - 52, 23, 0, Math.PI * 2); ctx.fill();
    } else {
      // Pine: dark green tiers, 110-150 px tall.
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(x - 6, y - 18, 12, 38);
      ctx.fillStyle = PALETTE.pineLeaf;
      ctx.beginPath(); ctx.moveTo(x + sway, y - 118); ctx.lineTo(x - 30 + sway, y - 52); ctx.lineTo(x + 30 + sway, y - 52); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.pineLeaf2;
      ctx.beginPath(); ctx.moveTo(x + sway, y - 92); ctx.lineTo(x - 36 + sway, y - 22); ctx.lineTo(x + 36 + sway, y - 22); ctx.closePath(); ctx.fill();
    }
    if (node.hits < node.maxHits) {
      ctx.fillStyle = '#fff';
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${node.hits}/${node.maxHits}`, x, y - 128);
      ctx.textAlign = 'left';
    }
  }

  function drawRock(node) {
    const x = node.x - camera.x;
    const y = node.y - camera.y;
    longShadow(x, y + 8, 16);
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 12); ctx.lineTo(x - 18, y - 20); ctx.lineTo(x + 10, y - 24); ctx.lineTo(x + 28, y + 2); ctx.lineTo(x + 16, y + 14); ctx.lineTo(x - 16, y + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(x - 23, y + 7); ctx.lineTo(x - 14, y - 14); ctx.lineTo(x + 7, y - 18); ctx.lineTo(x + 19, y + 0); ctx.lineTo(x + 9, y + 9); ctx.lineTo(x - 11, y + 11);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 14, y - 12); ctx.lineTo(x + 2, y - 16); ctx.stroke();
    if (node.hits < node.maxHits) {
      ctx.fillStyle = '#fff';
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${node.hits}/${node.maxHits}`, x, y - 32);
      ctx.textAlign = 'left';
    }
  }

  function drawBush(node, time) {
    const x = node.x - camera.x;
    const y = node.y - camera.y;
    ctx.fillStyle = PALETTE.berryBush;
    ctx.beginPath(); ctx.arc(x - 14, y, 19, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14, y, 19, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 12, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    for (let i = 0; i < 6; i += 1) {
      const bx = x - 20 + i * 8 + Math.sin(time + i) * 1.5;
      const by = y - 14 + (i % 2) * 14;
      ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawFire(s, time, raining) {
    const x = s.x - camera.x;
    const y = s.y - camera.y;
    const flick = Math.sin(time * 9) * 4 + Math.sin(time * 13.7) * 2;
    ctx.fillStyle = '#6b6b72';
    ctx.beginPath(); ctx.arc(x - 16, y + 10, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 16, y + 10, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + 14, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(x - 26, y + 10, 52, 7);
    if (s.lit) {
      ctx.fillStyle = PALETTE.fireEdge;
      ctx.beginPath();
      ctx.moveTo(x - 17, y + 10);
      ctx.quadraticCurveTo(x - 22, y - 24 + flick, x, y - 40 + flick);
      ctx.quadraticCurveTo(x + 22, y - 24 + flick, x + 17, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.fireMid;
      ctx.beginPath();
      ctx.moveTo(x - 11, y + 10);
      ctx.quadraticCurveTo(x - 13, y - 14 + flick, x, y - 27 + flick);
      ctx.quadraticCurveTo(x + 13, y - 14 + flick, x + 11, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath(); ctx.arc(x, y - 2, 7 + flick * 0.3, 0, Math.PI * 2); ctx.fill();
    } else {
      // Dead fire: cold stones and a wisp of smoke.
      ctx.strokeStyle = 'rgba(200,200,200,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.quadraticCurveTo(x + 8, y - 22, x - 2, y - 36);
      ctx.stroke();
      ctx.fillStyle = '#f4ecd8';
      ctx.font = `bold 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('OUT — press F to stoke', x, y - 46);
      ctx.textAlign = 'left';
    }
    // Fuel bar above the fire; rain thins it faster.
    const fw = 72;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    roundRect(x - fw / 2, y - 66, fw, 13, 6); ctx.fill();
    ctx.fillStyle = s.fuel > 25 ? '#ff9d2e' : '#ff5a4e';
    roundRect(x - fw / 2 + 1.5, y - 64.5, (fw - 3) * Math.max(0, s.fuel / 100), 10, 5); ctx.fill();
    ctx.font = `bold 18px ${FONT}`;
    const fw2 = ctx.measureText(`FUEL ${Math.ceil(s.fuel)}${raining ? ' 🌧' : ''}`).width + 16;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(x - fw2 / 2, y - 98, fw2, 24, 7); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.textAlign = 'center';
    ctx.fillText(`FUEL ${Math.ceil(s.fuel)}${raining ? ' 🌧' : ''}`, x, y - 80);
    ctx.textAlign = 'left';
  }

  function drawWall(s) {
    const x = s.x - camera.x;
    const y = s.y - camera.y;
    longShadow(x, y + 16, 14);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(x - 28, y - 22, 56, 44);
    ctx.fillStyle = '#9c6b3d';
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(x + i * 11 - 4, y - 22, 8, 44);
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(x - 28, y - 22, 56, 6);
    ctx.fillStyle = '#fff';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${Math.ceil(s.hp)}`, x, y - 30);
    ctx.textAlign = 'left';
  }

  function drawSpike(s) {
    const x = s.x - camera.x;
    const y = s.y - camera.y;
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(x - 24, y - 16, 48, 32);
    ctx.fillStyle = '#d8d8de';
    for (let i = -1; i <= 1; i += 1) {
      for (let j = -1; j <= 1; j += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 14 - 6, y + j * 10 + 7);
        ctx.lineTo(x + i * 14, y + j * 10 - 10);
        ctx.lineTo(x + i * 14 + 6, y + j * 10 + 7);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = '#fff';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${Math.ceil(s.hp)}`, x, y - 24);
    ctx.textAlign = 'left';
  }

  return { drawGround, drawRiver, drawTree, drawRock, drawBush, drawFire, drawWall, drawSpike };
}
