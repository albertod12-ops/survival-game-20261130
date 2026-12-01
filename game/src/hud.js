// The HUD and the screens: thick bars with numbers, a sun/moon dial, the craft panel,
// the inventory hotbar and the title / pause / win / game-over overlays. Every label is
// bold and at least 18 px, so the game still reads on a 256 px thumbnail.

import { VIEW, PALETTE, FONT, RECIPES } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_WIN } from './ui.js';

export function createHud(ctx) {
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHeart(x, y, size, filled, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(8, 14);
    ctx.bezierCurveTo(0, 8, 0, 2, 4, 2);
    ctx.bezierCurveTo(6, 2, 8, 4, 8, 5);
    ctx.bezierCurveTo(8, 4, 10, 2, 12, 2);
    ctx.bezierCurveTo(16, 2, 16, 8, 8, 14);
    ctx.closePath();
    ctx.fillStyle = filled ? color : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function bar(x, y, w, h, frac, color, label, valueText) {
    ctx.fillStyle = '#f4ecd8';
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y + h - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundRect(x + 108, y, w, h, 10); ctx.fill();
    ctx.fillStyle = color;
    roundRect(x + 108, y, Math.max(h, w * Math.max(0, frac)), h, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + 108 + w + 62, y + h - 3);
    ctx.textAlign = 'left';
  }

  function drawHud(game, uiState) {
    const { world, player } = game;
    const night = world.isNight();
    const phase = world.phaseName();
    const { fire, dist } = world.nearestFire(player.x, player.y);
    const fireFuel = fire ? Math.ceil(fire.fuel) : 0;

    // --- Top-left: health, hunger, fire fuel, warmth ---
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(14, 12, 352, 172, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.hudBorder; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 5; i += 1) drawHeart(36 + i * 30, 44, 26, player.health > i * 20, '#ff5a6e');
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(`HEALTH  ${Math.ceil(player.health)}/100`, 196, 52);
    bar(30, 66, 168, 22, player.hunger / 100, player.hunger < 25 ? PALETTE.danger : '#e8a33e', 'HUNGER', `${Math.ceil(player.hunger)}/100`);
    bar(30, 98, 168, 22, fire ? fire.fuel / 100 : 0, fireFuel > 25 ? '#ff9d2e' : PALETTE.danger, '🔥 FUEL', fire ? `${fireFuel}/100` : 'NO FIRE');
    ctx.font = `bold 20px ${FONT}`;
    if (player.freezing) {
      ctx.fillStyle = '#8ec8ff';
      ctx.fillText('🥶 FREEZING! Get to the fire!', 30, 152);
    } else if (player.nearFire) {
      ctx.fillStyle = PALETTE.good;
      ctx.fillText('🔥 WARM by the campfire', 30, 152);
    } else if (phase === 'DUSK') {
      ctx.fillStyle = '#ffb08a';
      ctx.fillText('DUSK — feed the fire!', 30, 152);
    } else if (night) {
      ctx.fillStyle = '#c9bd9a';
      ctx.fillText('🌙 NIGHT — find firelight!', 30, 152);
    } else {
      ctx.fillStyle = PALETTE.good;
      ctx.fillText('☀️ DAY — gather while it lasts', 30, 152);
    }

    // --- Top-centre: day + sun/moon dial, ~84 px ---
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(468, 12, 344, 128, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.hudBorder; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`DAY ${world.state.day} / 5  ·  ${phase}`, 640, 46);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = night ? '#8ec8ff' : '#ffd23e';
    ctx.fillText(`${night ? '🌙' : '☀️'}  ${world.clockLabel()}`, 640, 76);
    const dialX = 640;
    const dialY = 128;
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(dialX, dialY + 4, 40, Math.PI, 0); ctx.stroke();
    const a = Math.PI - world.state.dayPhase * Math.PI;
    const ox = dialX + Math.cos(a) * 40;
    const oy = dialY + 4 - Math.sin(a) * 40;
    ctx.fillStyle = night ? '#dfe8ff' : '#ffd23e';
    ctx.beginPath(); ctx.arc(ox, oy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left';

    // --- Top-right: weather + threat ---
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(914, 12, 352, 128, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.hudBorder; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillText(world.state.rain > 0 ? '🌧️ RAIN — fuel burns fast' : '🌤️ CLEAR SKIES', 932, 44);
    ctx.font = `bold 20px ${FONT}`;
    const wolves = game.enemies.wolves.length;
    const boars = game.enemies.boars.length;
    if (night) {
      ctx.fillStyle = '#ff8a7a';
      ctx.fillText(`🐺 WOLVES OUT: ${wolves}`, 932, 76);
    } else {
      ctx.fillStyle = '#ffb08a';
      ctx.fillText(`🐗 BOARS NEAR: ${boars}`, 932, 76);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(`Survive ${5 - world.state.day + 1} more night${5 - world.state.day + 1 === 1 ? '' : 's'} to win`, 932, 108);

    // --- Right: craft / build panel ---
    const px = 1010;
    const py = 156;
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(px, py, 256, 252, 12); ctx.fill();
    ctx.strokeStyle = uiState.craftOpen ? '#ffd23e' : PALETTE.hudBorder; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('🛠️ CRAFT & BUILD', px + 12, py + 30);
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press Q to build selected', px + 12, py + 56);
    RECIPES.forEach((r, i) => {
      const ry = py + 70 + i * 44;
      const selected = player.selected === i;
      if (selected) {
        ctx.fillStyle = 'rgba(232,201,106,0.25)';
        roundRect(px + 8, ry - 18, 240, 38, 7); ctx.fill();
      }
      const afford = player.inv.wood >= r.wood && player.inv.stone >= r.stone && player.inv.fiber >= r.fiber;
      ctx.fillStyle = selected ? '#ffd23e' : PALETTE.text;
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`[${r.key}] ${r.name}`, px + 14, ry + 6);
      ctx.fillStyle = afford ? PALETTE.good : PALETTE.danger;
      ctx.font = `bold 17px ${FONT}`;
      const cost = `${r.wood}🪵${r.stone ? ` ${r.stone}🪨` : ''}${r.fiber ? ` ${r.fiber}🌿` : ''}`;
      ctx.textAlign = 'right';
      ctx.fillText(cost, px + 242, ry + 6);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('Wood feeds fire & traps', px + 12, py + 240);

    // --- Bottom: inventory hotbar, 5 slots of 76x68 ---
    const slots = [
      { icon: '🪵', count: player.inv.wood },
      { icon: '🪨', count: player.inv.stone },
      { icon: '🌿', count: player.inv.fiber },
      { icon: '🫐', count: player.inv.berry },
      { icon: '🍖', count: player.inv.meat },
    ];
    const bw = 76;
    const bx0 = 640 - (slots.length * bw + (slots.length - 1) * 10) / 2;
    const by = 700;
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(bx0 - 14, by - 14, slots.length * bw + (slots.length - 1) * 10 + 28, 96, 12); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('🪵 Wood   🪨 Stone   🌿 Fiber   🫐 Berry   🍖 Meat', 640, by - 20);
    slots.forEach((s, i) => {
      const sx = bx0 + i * (bw + 10);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      roundRect(sx, by, bw, 68, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.icon, sx + bw / 2, by + 32);
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText(`${s.count}`, sx + bw / 2, by + 58);
    });
    ctx.textAlign = 'left';
    // Selected row: cream text on a dark pill with an ember-orange left edge.
    const selText = `Selected: ${RECIPES[player.selected].name}  —  [E] berry  [G] meat  [F] stoke  [Q] build`;
    ctx.font = `bold 18px ${FONT}`;
    const selW = ctx.measureText(selText).width + 40;
    ctx.fillStyle = 'rgba(12,20,14,0.88)';
    roundRect(640 - selW / 2, by - 76, selW, 30, 8); ctx.fill();
    ctx.fillStyle = '#f28c28';
    ctx.fillRect(640 - selW / 2, by - 76, 6, 30);
    ctx.fillStyle = '#fff3d6';
    ctx.textAlign = 'center';
    ctx.fillText(selText, 640, by - 54);
    ctx.textAlign = 'left';

    // --- Message banner ---
    if (world.state.messageTimer > 0 && world.state.message) {
      ctx.font = `bold 20px ${FONT}`;
      const w = ctx.measureText(world.state.message).width + 36;
      ctx.fillStyle = 'rgba(12,20,14,0.88)';
      roundRect(640 - w / 2, 152, w, 40, 9); ctx.fill();
      ctx.strokeStyle = PALETTE.hudBorder; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.fillText(world.state.message, 640, 179);
      ctx.textAlign = 'left';
    }

    // --- Controls hint: short enough to end before the hotbar starts (x=416) ---
    ctx.font = `bold 18px ${FONT}`;
    const hint = 'WASD move · Click chop/fight · Q build';
    const hw = Math.ceil(ctx.measureText(hint).width) + 20;
    ctx.fillStyle = 'rgba(12,20,14,0.82)';
    roundRect(14, 756, hw, 30, 8); ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(hint, 24, 777);
    void dist;
  }

  function drawOverlay(game, uiState) {
    const { world } = game;
    ctx.fillStyle = 'rgba(6,12,8,0.80)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    if (uiState.screen === SCREEN_TITLE) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = `bold 76px ${FONT}`;
      ctx.fillText('EMBERWILD', 640, 210);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 28px ${FONT}`;
      ctx.fillText('Survive 5 nights in the autumn taiga', 640, 264);
      ctx.font = `bold 21px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Chop wood. Mine stone. Pick berries. Feed the campfire before dark.', 640, 316);
      ctx.fillText('Boars guard the groves by day. Wolves hunt at night — and the cold bites far from the flame.', 640, 348);
      ctx.fillStyle = '#7ddc6a';
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('WASD move  •  Click chop / fight  •  1-4 build  •  Q build  •  E berry  •  F stoke fire', 640, 420);
      ctx.fillStyle = '#ffd23e';
      ctx.font = `bold 28px ${FONT}`;
      ctx.fillText('Click or press SPACE to start', 640, 492);
    } else if (uiState.screen === SCREEN_PAUSED) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 58px ${FONT}`;
      ctx.fillText('PAUSED', 640, 360);
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('Press P or click to keep surviving.', 640, 412);
    } else if (uiState.screen === SCREEN_WIN) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = `bold 64px ${FONT}`;
      ctx.fillText('🏆 YOU SURVIVED!', 640, 290);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText('Five nights in EMBERWILD — the forest is yours.', 640, 350);
      ctx.font = `bold 21px ${FONT}`;
      ctx.fillText(`Wood ${world.state.stats.wood}  •  Stone ${world.state.stats.stone}  •  Wolves slain ${world.state.stats.wolvesSlain}  •  Built ${world.state.stats.built}`, 640, 404);
      ctx.fillText('Endless mode continues — press SPACE to keep playing.', 640, 454);
    } else if (uiState.screen === SCREEN_OVER) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 64px ${FONT}`;
      ctx.fillText('THE WILD CLAIMS YOU', 640, 290);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillText(`You survived ${world.state.day - 1} night${world.state.day - 1 === 1 ? '' : 's'} in EMBERWILD.`, 640, 350);
      ctx.font = `bold 21px ${FONT}`;
      ctx.fillText(`Wood ${world.state.stats.wood}  •  Stone ${world.state.stats.stone}  •  Wolves slain ${world.state.stats.wolvesSlain}  •  Built ${world.state.stats.built}`, 640, 404);
      ctx.fillText('Click or press SPACE to try again.', 640, 454);
    }
    ctx.textAlign = 'left';
  }

  return { drawHud, drawOverlay };
}
