// hud.js — everything that floats over the fight: the two health bars with names, the round
// timer, the round-win pips, and the big centre banners ("ROUND 1", "FIGHT!", "K.O.",
// "ARUM WINS"). Pure drawing; it reads the match and never changes it.

import { FIELD, PHYSICS } from './config.js';
import { PHASE } from './combat.js';

export function drawHud(ctx, match) {
  drawHealthBar(ctx, match.p1, 40, false);
  drawHealthBar(ctx, match.p2, FIELD.width - 40, true);
  drawTimer(ctx, match);
  drawBanner(ctx, match);
}

function drawHealthBar(ctx, fighter, edgeX, flip) {
  const barW = 470;
  const barH = 30;
  const y = 34;
  const x = flip ? edgeX - barW : edgeX;
  const frac = Math.max(0, fighter.health / fighter.def.maxHealth);

  // Name plate above the bar.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 5;
  const nameX = flip ? edgeX : edgeX;
  ctx.strokeText(fighter.def.name, nameX, y - 8);
  ctx.fillText(fighter.def.name, nameX, y - 8);

  // Frame, then the bar draining toward the centre of the screen.
  ctx.fillStyle = '#101018';
  ctx.fillRect(x - 3, y - 3, barW + 6, barH + 6);
  ctx.fillStyle = '#5a1f1f';
  ctx.fillRect(x, y, barW, barH);
  const fillW = barW * frac;
  ctx.fillStyle = frac > 0.3 ? '#ffd94d' : '#ff5a3c';
  ctx.fillRect(flip ? x + barW - fillW : x, y, fillW, barH);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, barW, 8);

  // Round-win pips under the bar.
  for (let i = 0; i < PHYSICS.roundsToWin; i += 1) {
    const pipX = flip ? edgeX - 14 - i * 30 : edgeX + 14 + i * 30;
    ctx.beginPath();
    ctx.arc(pipX, y + barH + 20, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.roundsWon ? fighter.def.colors.accent : 'rgba(255,255,255,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawTimer(ctx, match) {
  const cx = FIELD.width / 2;
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.arc(cx, 52, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = match.timer <= 10 && match.phase === PHASE.FIGHT ? '#ff5a3c' : '#ffffff';
  ctx.fillText(String(Math.ceil(match.timer)), cx, 66);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6e4';
  ctx.fillText(`ROUND ${match.round}`, cx, 112);
}

function drawBanner(ctx, match) {
  let text = null;
  let color = '#ffffff';
  if (match.phase === PHASE.INTRO) {
    text = match.phaseTime < 0.9 ? `ROUND ${match.round}` : 'FIGHT!';
    color = match.phaseTime < 0.9 ? '#ffffff' : '#ffd94d';
  } else if (match.phase === PHASE.ROUND_END) {
    const loser = match.winner === match.p1 ? match.p2 : match.p1;
    text = loser.health <= 0 ? 'K.O.!' : 'TIME UP';
    color = '#ff5a3c';
  } else if (match.phase === PHASE.MATCH_END && match.winner) {
    text = `${match.winner.def.name} WINS`;
    color = '#ffd94d';
  }
  if (text === null) return;
  const cy = FIELD.height * 0.36;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(text, FIELD.width / 2, cy);
  ctx.fillStyle = color;
  ctx.fillText(text, FIELD.width / 2, cy);
  if (match.phase === PHASE.MATCH_END) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeText('Press Enter or click to play again', FIELD.width / 2, cy + 56);
    ctx.fillText('Press Enter or click to play again', FIELD.width / 2, cy + 56);
  }
}
