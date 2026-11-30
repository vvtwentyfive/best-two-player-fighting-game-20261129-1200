// render.js — draws the whole frame: a calm dusk stage that never fights the sprites, the two
// fighters as articulated figures with distinct silhouettes (Arum slim with a ponytail, Bimo
// broad with a headband), Kiai Wave projectiles, impact sparks and the block shield flash.
// Poses come from the fighter state machine in fighters.js; this file only reads.

import { FIELD, PROJECTILE } from './config.js';
import { STATE } from './fighters.js';

export function drawScene(ctx, match, time) {
  drawStage(ctx, time);
  for (const p of match.projectiles) drawProjectile(ctx, p, time);
  drawFighter(ctx, match.p2, time);
  drawFighter(ctx, match.p1, time);
  drawSparks(ctx, match.sparks);
}

function drawStage(ctx, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, '#2b2a4a');
  sky.addColorStop(0.55, '#6b4a6e');
  sky.addColorStop(1, '#c97b4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

  // Low sun.
  ctx.beginPath();
  ctx.arc(FIELD.width * 0.5, FIELD.groundY - 150, 74, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 190, 110, 0.85)';
  ctx.fill();

  // Distant mountain ridge.
  ctx.fillStyle = 'rgba(38, 32, 58, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  const peaks = [90, 210, 140, 260, 170, 300, 150, 230, 110];
  const step = FIELD.width / (peaks.length - 1);
  peaks.forEach((h, i) => ctx.lineTo(i * step, FIELD.groundY - h));
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  // Bamboo silhouettes at the edges, kept dark and thin so fighters stay readable.
  ctx.strokeStyle = 'rgba(20, 26, 22, 0.9)';
  ctx.lineWidth = 7;
  for (const bx of [26, 52, FIELD.width - 52, FIELD.width - 26]) {
    ctx.beginPath();
    ctx.moveTo(bx, FIELD.groundY);
    ctx.lineTo(bx + (bx < FIELD.width / 2 ? 8 : -8), 90);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const ly = 150 + i * 95;
      ctx.beginPath();
      ctx.moveTo(bx + (bx < FIELD.width / 2 ? 6 : -6), ly);
      ctx.lineTo(bx + (bx < FIELD.width / 2 ? 44 : -44), ly - 22);
      ctx.stroke();
    }
    ctx.lineWidth = 7;
  }

  // Ground: clear floor with a bright fighting line.
  const floor = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
  floor.addColorStop(0, '#4a3b33');
  floor.addColorStop(1, '#241c18');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = '#e8c98a';
  ctx.fillRect(0, FIELD.groundY - 3, FIELD.width, 5);
  // Plank seams on the dojo floor.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 80; x < FIELD.width; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 4);
    ctx.lineTo(x - 26, FIELD.height);
    ctx.stroke();
  }
  // Lantern glow dots along the back edge.
  for (let i = 0; i < 7; i += 1) {
    const lx = 120 + i * 175;
    const flicker = 0.75 + 0.25 * Math.sin(time * 3 + i * 1.7);
    ctx.beginPath();
    ctx.arc(lx, FIELD.groundY - 16, 7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 205, 110, ${0.75 * flicker})`;
    ctx.fill();
  }
}

function drawProjectile(ctx, p, time) {
  const pulse = 1 + 0.14 * Math.sin(time * 18 + p.x * 0.05);
  const r = PROJECTILE.radius * pulse;
  const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r * 1.9);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, p.color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    ctx.stroke();
  }
}

// Pose joints for one fighter, computed from its state so every move reads at a glance.
function poseFor(f, time) {
  const h = f.def.bodyHeight;
  const bob = f.state === STATE.IDLE ? Math.sin(time * 4 + f.x * 0.01) * 4 : 0;
  // Crouching drops the whole upper body so low strikes and blocks read clearly.
  const crouchDrop = f.state === STATE.CROUCH ? h * 0.3 : 0;
  const hipY = f.y - h * 0.52 + bob + crouchDrop;
  const shoulderY = f.y - h * 0.86 + bob + crouchDrop;
  const headY = f.y - h * 0.97 + bob + crouchDrop;
  const dir = f.facing;
  let frontHand = { x: f.x + dir * 34, y: shoulderY + 30 };
  let backHand = { x: f.x - dir * 22, y: shoulderY + 44 };
  let frontFoot = { x: f.x + dir * 30, y: f.y };
  let backFoot = { x: f.x - dir * 30, y: f.y };
  let lean = 0;

  if (f.state === STATE.WALK) {
    const s = Math.sin(f.walkCycle);
    frontFoot = { x: f.x + dir * (18 + s * 26), y: f.y - Math.max(0, s) * 10 };
    backFoot = { x: f.x - dir * (18 - s * 26), y: f.y - Math.max(0, -s) * 10 };
    frontHand = { x: f.x + dir * (30 - s * 12), y: shoulderY + 34 };
    backHand = { x: f.x - dir * (24 + s * 12), y: shoulderY + 40 };
  } else if (f.state === STATE.JUMP) {
    frontFoot = { x: f.x + dir * 26, y: f.y - 26 };
    backFoot = { x: f.x - dir * 22, y: f.y - 8 };
    frontHand = { x: f.x + dir * 38, y: shoulderY - 6 };
    backHand = { x: f.x - dir * 30, y: shoulderY + 18 };
  } else if (f.state === STATE.CROUCH) {
    frontFoot = { x: f.x + dir * 36, y: f.y };
    backFoot = { x: f.x - dir * 20, y: f.y };
    frontHand = { x: f.x + dir * 30, y: shoulderY + 58 };
    backHand = { x: f.x - dir * 16, y: shoulderY + 64 };
  } else if (f.state === STATE.BLOCK) {
    frontHand = { x: f.x + dir * 30, y: shoulderY + 6 };
    backHand = { x: f.x + dir * 18, y: shoulderY + 34 };
    frontFoot = { x: f.x + dir * 22, y: f.y };
    backFoot = { x: f.x - dir * 36, y: f.y };
  } else if (f.state === STATE.ATTACK && f.attack) {
    const m = f.attack.move;
    const t = f.stateTime;
    const wind = Math.min(1, t / m.startup);
    const out = f.attack.phase === 'active' ? 1 : f.attack.phase === 'recovery' ? Math.max(0, 1 - (t - m.startup - m.active) / m.recovery) : wind * 0.25;
    if (f.attack.name === 'jab') {
      frontHand = { x: f.x + dir * (34 + out * (m.reach - 30)), y: shoulderY + 22 };
      lean = dir * out * 8;
    } else if (f.attack.name === 'kick') {
      frontFoot = { x: f.x + dir * (30 + out * (m.reach - 34)), y: f.y - h * 0.34 * out - 6 };
      frontHand = { x: f.x - dir * 10, y: shoulderY + 30 };
      lean = dir * out * 10;
    } else if (f.attack.name === 'special') {
      frontHand = { x: f.x + dir * (30 + out * 34), y: shoulderY + 26 };
      backHand = { x: f.x + dir * (22 + out * 30), y: shoulderY + 40 };
      lean = dir * out * 7;
    }
  } else if (f.state === STATE.HIT) {
    lean = -dir * 14;
    frontHand = { x: f.x + dir * 14, y: shoulderY + 52 };
    backHand = { x: f.x - dir * 34, y: shoulderY + 30 };
  } else if (f.state === STATE.KO) {
    lean = -dir * 40;
  }

  return { hipY, shoulderY, headY, frontHand, backHand, frontFoot, backFoot, lean, dir };
}

function drawFighter(ctx, f, time) {
  const c = f.def.colors;
  const pose = poseFor(f, time);
  const dir = pose.dir;
  const h = f.def.bodyHeight;
  const broad = f.def.id === 'bimo';
  const limb = broad ? 17 : 12;
  const torsoW = broad ? 58 : 42;

  // Ground shadow.
  const airH = Math.max(0, FIELD.groundY - f.y);
  ctx.beginPath();
  ctx.ellipse(f.x, FIELD.groundY + 8, Math.max(26, 56 - airH * 0.12), 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fill();

  if (f.state === STATE.KO) {
    drawKnockedOut(ctx, f, c);
    return;
  }

  const hip = { x: f.x + pose.lean * 0.4, y: pose.hipY };
  const shoulder = { x: f.x + pose.lean, y: pose.shoulderY };
  const head = { x: f.x + pose.lean * 1.2, y: pose.headY };

  // Back leg, then torso, then front leg, then arms, then head — painter's order.
  limbLine(ctx, hip, pose.backFoot, c.dark, limb);
  limbLine(ctx, hip, pose.frontFoot, c.dark, limb);

  // Torso as a tapered gi jacket.
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.moveTo(shoulder.x - torsoW / 2, shoulder.y);
  ctx.lineTo(shoulder.x + torsoW / 2, shoulder.y);
  ctx.lineTo(hip.x + torsoW * 0.38, hip.y + 14);
  ctx.lineTo(hip.x - torsoW * 0.38, hip.y + 14);
  ctx.closePath();
  ctx.fill();
  // Sash with hanging tails that trail the fighter's motion.
  ctx.fillStyle = c.accent;
  ctx.fillRect(hip.x - torsoW * 0.4, hip.y + 2, torsoW * 0.8, 9);
  ctx.beginPath();
  ctx.moveTo(hip.x - dir * torsoW * 0.3, hip.y + 10);
  ctx.lineTo(hip.x - dir * (torsoW * 0.3 + 16), hip.y + 34);
  ctx.lineTo(hip.x - dir * (torsoW * 0.3 + 2), hip.y + 38);
  ctx.closePath();
  ctx.fill();

  // Motion streak behind an active strike so the swing's arc is visible mid-blow.
  if (f.state === STATE.ATTACK && f.attack && f.attack.phase === 'active' && f.attack.name !== 'special') {
    const tip = f.attack.name === 'kick' ? pose.frontFoot : pose.frontHand;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tip.x - dir * 64, tip.y + 12);
    ctx.quadraticCurveTo(tip.x - dir * 30, tip.y - 16, tip.x, tip.y);
    ctx.stroke();
  }

  // Arms: back arm first, then the striking front arm.
  limbLine(ctx, shoulder, pose.backHand, c.main, limb - 2);
  limbLine(ctx, shoulder, pose.frontHand, c.main, limb - 2);
  handDot(ctx, pose.backHand, c.skin, broad ? 9 : 7);
  handDot(ctx, pose.frontHand, c.skin, broad ? 10 : 8);

  // Head with hair: Arum's ponytail, Bimo's headband — silhouettes you can tell apart blind.
  ctx.beginPath();
  ctx.arc(head.x, head.y, broad ? 24 : 20, 0, Math.PI * 2);
  ctx.fillStyle = c.skin;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(head.x, head.y - 5, broad ? 24 : 20, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fillStyle = c.hair;
  ctx.fill();
  if (broad) {
    ctx.fillStyle = c.accent;
    ctx.fillRect(head.x - 24, head.y - 12, 48, 9);
    ctx.fillRect(head.x - dir * 30, head.y - 8, 12, 22); // headband tail
  } else {
    ctx.strokeStyle = c.hair;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(head.x - dir * 14, head.y - 14);
    ctx.quadraticCurveTo(head.x - dir * 34, head.y + 6, head.x - dir * 30, head.y + 44);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#14141a';
  ctx.beginPath();
  ctx.arc(head.x + dir * 10, head.y + 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Block shield: a bright arc that flashes when a blow is stopped.
  if (f.state === STATE.BLOCK || f.blockFlash > 0) {
    const alpha = 0.35 + f.blockFlash * 0.65;
    ctx.strokeStyle = `rgba(140, 210, 255, ${alpha})`;
    ctx.lineWidth = 6 + f.blockFlash * 6;
    ctx.beginPath();
    const cx = f.x + dir * 44;
    const cy = f.y - h * 0.55;
    ctx.arc(cx, cy, h * 0.42, dir > 0 ? -1.2 : Math.PI - 1.2, dir > 0 ? 1.2 : Math.PI + 1.2);
    ctx.stroke();
  }

  // Reach telegraph: a faint line showing the strike's full range while it winds up.
  if (f.state === STATE.ATTACK && f.attack && f.attack.phase === 'startup' && f.attack.name !== 'special') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    const y = f.attack.name === 'kick' ? f.y - h * 0.3 : f.y - h * 0.62;
    ctx.beginPath();
    ctx.moveTo(f.x, y);
    ctx.lineTo(f.x + dir * f.attack.move.reach, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawKnockedOut(ctx, f, c) {
  const dir = f.facing;
  const y = FIELD.groundY - 16;
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.ellipse(f.x, y, 78, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(f.x - dir * 86, y - 2, 20, 0, Math.PI * 2);
  ctx.fillStyle = c.skin;
  ctx.fill();
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(f.x + dir * 40, y);
  ctx.lineTo(f.x + dir * 96, y + 6);
  ctx.stroke();
  // Stars circling the head.
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('* * *', f.x - dir * 86, y - 34);
}

function limbLine(ctx, from, to, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

function handDot(ctx, at, color, r) {
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}
