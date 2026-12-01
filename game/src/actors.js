// Actor painting: the survivor (64-80 px), the Shadow Wolf with glowing eyes, the
// horned Mire-Boar, hit-flash, slash arcs, telegraph lines, floating damage numbers
// and the off-screen threat arrows that warn before danger arrives.

import { VIEW, PALETTE, FONT, RECIPES } from './config.js';

export function createActorPainter(ctx, camera) {
  // Dark pill behind a world label, so the name reads over trees, water or night.
  function labelPill(text, x, y) {
    ctx.font = `bold 17px ${FONT}`;
    const w = ctx.measureText(text).width + 18;
    const px = Math.max(w / 2 + 4, Math.min(VIEW.width - w / 2 - 4, x));
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(px - w / 2, y - 19, w, 25, 7);
    ctx.fill();
    ctx.fillStyle = '#ffb08a';
    ctx.textAlign = 'center';
    ctx.fillText(text, px, y);
    ctx.textAlign = 'left';
  }

  function drawWolf(wolf, night) {
    const x = wolf.x - camera.x;
    const y = wolf.y - camera.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(wolf.angle);
    // Hit-flash: a translucent white wash over the wolf, never a replacement blob.
    const flashWolf = wolf.flash > 0;
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath(); ctx.ellipse(-18, 0, 12, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(18, -10); ctx.lineTo(21, -20); ctx.lineTo(26, -9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(28, -10); ctx.lineTo(31, -20); ctx.lineTo(35, -9); ctx.closePath(); ctx.fill();
    // Glowing eyes — brighter after dark.
    const eyeR = night ? 3.6 : 2.8;
    ctx.shadowColor = PALETTE.wolfEye;
    ctx.shadowBlur = night ? 12 : 4;
    ctx.fillStyle = PALETTE.wolfEye;
    ctx.beginPath(); ctx.arc(31, -4, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(31, 5, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#101018';
    ctx.beginPath(); ctx.arc(38, 0, 3, 0, Math.PI * 2); ctx.fill();
    // Hit-flash: rim light only — a pale-gold outer ring, never a white wash,
    // so the wolf keeps its shape and glowing eyes while it is hit.
    if (flashWolf) {
      ctx.strokeStyle = '#fff4cc';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 32, 18, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,244,204,0.18)';
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (wolf.health < 30) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 22, y - 38, 44, 8);
      ctx.fillStyle = '#ff5a4e';
      ctx.fillRect(x - 21, y - 37, 42 * (wolf.health / 30), 6);
    }
    // Off-screen wolves get only the edge arrow (drawThreatArrows), never a
    // label pill clamped onto the screen edge.
    if (x > -20 && x < VIEW.width + 20 && y > -20 && y < VIEW.height + 20) {
      labelPill('🐺 WOLF', x, y - 46);
    }
  }

  function drawBoar(boar) {
    const x = boar.x - camera.x;
    const y = boar.y - camera.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(boar.angle);
    // Hit-flash is drawn as a rim light with the body below, never a white wash.
    // Telegraph: a red dashed charge line while it aims.
    ctx.restore();
    if (boar.state === 'telegraph') {
      const tx = boar.tx - camera.x;
      const ty = boar.ty - camera.y;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,60,40,0.9)';
      ctx.lineWidth = 5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#ff5a4e';
      ctx.font = `bold 26px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y + 54);
      ctx.textAlign = 'left';
    }
    // Mire-Boar, redrawn as a boar: wedge body with a high front shoulder hump,
    // bristled crest, blunt terracotta snout, oversized ivory tusks curving out
    // of the silhouette, short legs and a tufted tail. Dark umber, never grey.
    const flashBoar = boar.flash > 0;
    const bodyFill = flashBoar ? '#8a624b' : PALETTE.boar;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(boar.angle);
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.5;
    // Legs + hooves (behind the body).
    ctx.fillStyle = PALETTE.boarDark;
    for (const lx of [-18, -6, 10, 20]) {
      for (const ly of [-11, 11]) {
        ctx.beginPath(); ctx.ellipse(lx, ly, 4.5, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Tail with a tuft.
    ctx.strokeStyle = PALETTE.boarDark;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-40, -4, -38, -12); ctx.stroke();
    ctx.fillStyle = PALETTE.boarDark;
    ctx.beginPath(); ctx.arc(-38, -13, 4, 0, Math.PI * 2); ctx.fill();
    // Rear body + high shoulder hump: a wedge, wide and tall at the front.
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = bodyFill;
    ctx.beginPath(); ctx.ellipse(-12, 0, 22, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, -4, 19, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Back highlight.
    ctx.fillStyle = PALETTE.boarHi;
    ctx.beginPath(); ctx.ellipse(8, -14, 12, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    // Bristled crest: 5 spikes along the shoulder-to-rump line.
    ctx.fillStyle = PALETTE.boarDark;
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.lineTo(-20, -24); ctx.lineTo(-14, -14);
    ctx.lineTo(-8, -26); ctx.lineTo(-2, -15);
    ctx.lineTo(4, -26); ctx.lineTo(10, -15);
    ctx.lineTo(16, -24); ctx.lineTo(20, -13);
    ctx.lineTo(22, -8); ctx.lineTo(-26, -8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Hit-flash: a pale-gold rim OUTSIDE the outline, never a white wash.
    // Tusks, snout and eyes below are drawn after it, so they stay crisp.
    if (flashBoar) {
      ctx.strokeStyle = '#fff4cc';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -2, 37, 23, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Head, blunt snout, ears.
    ctx.fillStyle = bodyFill;
    ctx.beginPath(); ctx.arc(30, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.boarDark;
    ctx.beginPath(); ctx.moveTo(24, -11); ctx.lineTo(27, -21); ctx.lineTo(31, -11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, -10); ctx.lineTo(36, -20); ctx.lineTo(39, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.boarSnout;
    ctx.beginPath(); ctx.moveTo(36, -8); ctx.lineTo(51, -6); ctx.lineTo(51, 6); ctx.lineTo(36, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a100c';
    ctx.beginPath(); ctx.arc(48, -2.5, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(48, 2.5, 1.8, 0, Math.PI * 2); ctx.fill();
    // Oversized ivory tusks curving up and out of the snout silhouette.
    ctx.fillStyle = PALETTE.boarTusk;
    ctx.beginPath(); ctx.moveTo(42, -6); ctx.quadraticCurveTo(58, -18, 60, -2); ctx.quadraticCurveTo(52, -3, 44, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, 6); ctx.quadraticCurveTo(58, 18, 60, 2); ctx.quadraticCurveTo(52, 3, 44, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Red eyes under a downturned brow.
    ctx.fillStyle = '#ff4d24';
    ctx.beginPath(); ctx.arc(33, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(33, 5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (boar.health < 45) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 24, y - 42, 48, 8);
      ctx.fillStyle = '#ff5a4e';
      ctx.fillRect(x - 23, y - 41, 46 * (boar.health / 45), 6);
    }
    if (x > -20 && x < VIEW.width + 20 && y > -20 && y < VIEW.height + 20) {
      labelPill('🐗 MIRE-BOAR', x, boar.state === 'telegraph' ? y - 66 : y - 50);
    }
  }

  function drawPlayer(player, time) {
    const x = player.x - camera.x;
    const y = player.y - camera.y;
    const bob = player.moving ? Math.sin(player.walkPhase) * 2.5 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 18, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Slash arc — wide and bright so a still frame shows the swing.
    if (player.swing > 0) {
      const t = 1 - player.swing / 0.32;
      const a0 = player.angle - 1.5 + t * 3.0;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(x, y, 52, a0 - 0.55, a0 + 0.55); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,210,62,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 44, a0 - 0.4, a0 + 0.4); ctx.stroke();
    }
    // Cloak body, 64-80 px tall with the hood.
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath(); ctx.arc(x, y + bob * 0.4, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1e';
    ctx.beginPath(); ctx.moveTo(x - 16, y + 10); ctx.lineTo(x, y + 22); ctx.lineTo(x + 16, y + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath(); ctx.arc(x, y - 8 + bob * 0.4, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath(); ctx.arc(x, y - 10 + bob * 0.4, 12, Math.PI, Math.PI * 2); ctx.fill();
    // Axe in hand.
    const ax = x + Math.cos(player.angle) * 26;
    const ay = y + Math.sin(player.angle) * 26;
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.fillStyle = '#cfd2d8';
    ctx.beginPath(); ctx.arc(ax, ay, 8, 0, Math.PI * 2); ctx.fill();
    // Torch flame in the other hand.
    if (player.torchLit) {
      const tx = x - Math.cos(player.angle) * 22;
      const ty = y - Math.sin(player.angle) * 22;
      ctx.fillStyle = PALETTE.fireMid;
      ctx.beginPath(); ctx.arc(tx, ty - 5, 8 + Math.sin(time * 10) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath(); ctx.arc(tx, ty - 5, 4, 0, Math.PI * 2); ctx.fill();
    }
    labelPill('YOU', x, y - 32);
  }

  function drawParticles(world) {
    for (const p of world.state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(world) {
    for (const f of world.state.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.textAlign = 'center';
      if (f.big) {
        ctx.font = `bold 30px ${FONT}`;
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(f.text, f.x - camera.x, f.y - camera.y);
      } else {
        ctx.font = `bold 19px ${FONT}`;
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.strokeText(f.text, f.x - camera.x, f.y - camera.y);
      }
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - camera.x, f.y - camera.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  /** Build ghost: green when the spot and the wallet allow it, red when they do not. */
  function drawGhost(ghost, canBuild, afford, player) {
    const x = ghost.x - camera.x;
    const y = ghost.y - camera.y;
    const ok = canBuild && afford;
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = ok ? '#7ddc6a' : '#ff5a4e';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = ok ? '#7ddc6a' : '#ff5a4e';
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    const label = ok ? `${RECIPES[player.selected].name} — press Q` : 'Cannot build here';
    ctx.fillText(label, x, y - 42);
    ctx.textAlign = 'left';
  }

  /** Red edge arrows pointing at threats that are off-screen. */
  function drawThreatArrows(creatures) {
    for (const c of creatures) {
      if (c.health <= 0) continue;
      const sx = c.x - camera.x;
      const sy = c.y - camera.y;
      if (sx > -20 && sx < VIEW.width + 20 && sy > -20 && sy < VIEW.height + 20) continue;
      const cx = Math.max(40, Math.min(VIEW.width - 40, sx));
      const cy = Math.max(40, Math.min(VIEW.height - 40, sy));
      const ang = Math.atan2(sy - cy, sx - cx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = '#ff5a4e';
      ctx.beginPath();
      ctx.moveTo(18, 0); ctx.lineTo(-12, -14); ctx.lineTo(-6, 0); ctx.lineTo(-12, 14);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ff5a4e';
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(c.kind === 'boar' ? '🐗' : '🐺', cx, cy - 24);
      ctx.textAlign = 'left';
    }
  }

  return { drawWolf, drawBoar, drawPlayer, drawParticles, drawFloats, drawGhost, drawThreatArrows };
}
