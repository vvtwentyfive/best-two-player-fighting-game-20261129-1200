// main.js — Silat Showdown's front door: canvas setup, the title screen with mouse buttons
// (1 Player vs CPU or 2 Players on one keyboard), the versus beat, pause, the fixed-step
// game loop, and the ?shot= staging mode the screenshots are captured from.

import { FIELD } from './config.js';
import { Match } from './combat.js';
import { Input, neutralCommand } from './input.js';
import { CpuOpponent } from './ai.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? '1') || 1;

const input = new Input();
const sounds = new SoundBank();
const cpu = new CpuOpponent();

let screen = 'title'; // 'title' | 'versus' | 'fight'
let mode = 'cpu'; // 'cpu' (single player) | 'versus' (two players, one keyboard)
let match = new Match();
let paused = false;
let versusTime = 0;
let elapsed = 0;
let accumulator = 0;
let lastFrame = performance.now();

const buttons = [
  { label: '1 PLAYER  vs  CPU', mode: 'cpu', x: FIELD.width / 2 - 260, y: 470, w: 520, h: 64 },
  { label: '2 PLAYERS  (one keyboard)', mode: 'versus', x: FIELD.width / 2 - 260, y: 550, w: 520, h: 64 },
];
let hoverButton = null;

function startMatch(chosenMode) {
  mode = chosenMode;
  match = new Match();
  cpu.seed = 987654;
  paused = false;
  screen = 'versus';
  versusTime = 0;
  sounds.play('select');
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  hoverButton = buttons.find((b) => inside(p, b)) ?? null;
});

canvas.addEventListener('pointerdown', (event) => {
  sounds.ensureStarted();
  const p = canvasPoint(event);
  if (screen === 'title') {
    const hit = buttons.find((b) => inside(p, b));
    if (hit) startMatch(hit.mode);
  } else if (screen === 'fight' && match.matchOver) {
    screen = 'title';
  }
});

window.addEventListener('keydown', (event) => {
  sounds.ensureStarted();
  if (screen === 'title') {
    if (event.code === 'Digit1') startMatch('cpu');
    if (event.code === 'Digit2') startMatch('versus');
  } else if (screen === 'fight' && match.matchOver && event.code === 'Enter') {
    screen = 'title';
  }
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function inside(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

function stepGame(dt) {
  elapsed += dt;
  if (screen === 'versus') {
    versusTime += dt;
    if (versusTime >= 1.8) screen = 'fight';
    return;
  }
  if (screen !== 'fight') return;
  if (input.takePause()) paused = !paused;
  if (paused) return;
  const cmd1 = input.commandFor(0);
  const cmd2 = mode === 'cpu' ? cpu.decide(dt, match.p2, match.p1) : input.commandFor(1);
  match.step(dt, cmd1, cmd2);
  for (const event of match.drainEvents()) sounds.play(event);
}

function drawTitle() {
  const staged = new Match();
  staged.p1.x = 330;
  staged.p2.x = 950;
  drawScene(ctx, staged, elapsed);
  ctx.fillStyle = 'rgba(10, 8, 20, 0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  ctx.textAlign = 'center';
  ctx.font = 'bold 108px system-ui, sans-serif';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText('SILAT SHOWDOWN', FIELD.width / 2, 170);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('SILAT SHOWDOWN', FIELD.width / 2, 170);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('ARUM the Swift  vs  BIMO the Mountain — best of 3 rounds', FIELD.width / 2, 222);

  for (const b of buttons) {
    ctx.fillStyle = hoverButton === b ? '#ffd94d' : 'rgba(16, 16, 28, 0.9)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = hoverButton === b ? '#14141a' : '#ffffff';
    ctx.fillText(b.label, FIELD.width / 2, b.y + 42);
  }

  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6e4';
  ctx.fillText('P1: A/D move · W jump · S crouch · F jab · G kick · H Kiai Wave · hold away to block', FIELD.width / 2, 660);
  ctx.fillText('P2: Arrows move/jump/crouch · K jab · L kick · ; Kiai Wave · Esc pause', FIELD.width / 2, 692);
}

function drawVersus() {
  drawScene(ctx, match, elapsed);
  ctx.textAlign = 'center';
  ctx.font = 'bold 120px system-ui, sans-serif';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText('VS', FIELD.width / 2, 330);
  ctx.fillStyle = '#ff5a3c';
  ctx.fillText('VS', FIELD.width / 2, 330);
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('ARUM', 330, 250);
  ctx.fillText('BIMO', 950, 250);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6e4';
  ctx.fillText('fast hands, short reach', 330, 284);
  ctx.fillText('heavy blows, long reach', 950, 284);
}

function drawPause() {
  ctx.fillStyle = 'rgba(8, 8, 16, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', FIELD.width / 2, 340);
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6e4';
  ctx.fillText('Esc or P to resume', FIELD.width / 2, 392);
}

function drawFrame() {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (screen === 'title') {
    drawTitle();
  } else if (screen === 'versus') {
    drawVersus();
  } else {
    drawScene(ctx, match, elapsed);
    drawHud(ctx, match);
    if (paused) drawPause();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const delta = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  accumulator += delta;
  while (accumulator >= STEP) {
    stepGame(STEP);
    accumulator -= STEP;
  }
  drawFrame();
}

if (shotName) {
  // Screenshot mode: stage one fixed scene and hold it still — same seed, same frame.
  const staged = stageShot(shotName, shotSeed);
  match = staged.match;
  screen = staged.screen;
  elapsed = 1.25;
  drawFrame();
  window.setInterval(drawFrame, 250);
} else {
  requestAnimationFrame(frame);
}
