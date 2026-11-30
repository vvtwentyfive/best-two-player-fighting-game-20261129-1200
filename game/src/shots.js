// shots.js — the deterministic screenshot scenes behind ?shot=start|play|end|vs&seed=1.
// Each scene builds the real Match and fighters, then poses them by hand: fixed positions,
// fixed health, fixed attack phase, and a seeded spark burst — so every capture shows exactly
// the intended moment, every run, with no randomness and no clock.

import { Match, PHASE } from './combat.js';
import { STATE } from './fighters.js';

// Seeded spark burst: same seed, same sparks, byte-identical frames.
function seededSparks(match, x, y, color, count, seed) {
  let s = seed;
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const speed = 90 + rand() * 260;
    match.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 70,
      life: 0.3,
      color,
    });
  }
}

// Cover scene: mid-fight, Arum's jab has just landed on Bimo — sparks at the point of contact,
// both health bars part-drained, timer and round pips live.
function stageStart(seed) {
  const match = new Match();
  match.phase = PHASE.FIGHT;
  match.round = 2;
  match.timer = 42;
  match.p1.roundsWon = 1;
  match.p2.roundsWon = 0;
  match.p1.x = 560;
  match.p2.x = 690;
  match.p1.health = 74;
  match.p2.health = 83;
  match.p1.startAttack('jab');
  match.p1.attack.phase = 'active';
  match.p1.stateTime = 0.1;
  match.p1.attackHasHit = true;
  match.p2.state = STATE.HIT;
  match.p2.stateTime = 0.05;
  match.p2.hitstun = 0.3;
  match.hitstop = 0.05;
  seededSparks(match, 648, 470, '#ffd94d', 18, seed);
  seededSparks(match, 648, 470, '#ffffff', 8, seed + 7);
  return { match, screen: 'fight' };
}

// Second scene: Bimo blocks Arum's long kick — shield arc up, chip sparks, kick at full reach.
function stagePlay(seed) {
  const match = new Match();
  match.phase = PHASE.FIGHT;
  match.round = 1;
  match.timer = 51;
  match.p1.x = 470;
  match.p2.x = 660;
  match.p1.health = 92;
  match.p2.health = 104;
  match.p1.startAttack('kick');
  match.p1.attack.phase = 'active';
  match.p1.stateTime = 0.2;
  match.p1.attackHasHit = true;
  match.p2.state = STATE.BLOCK;
  match.p2.blockFlash = 1;
  match.p2.blockstun = 0.2;
  seededSparks(match, 618, 500, '#9fd8ff', 12, seed);
  return { match, screen: 'fight' };
}

// End scene: Bimo is down, Arum stands over the win — K.O. moment with the match banner.
function stageEnd(seed) {
  const match = new Match();
  match.round = 3;
  match.timer = 18;
  match.p1.roundsWon = 2;
  match.p2.roundsWon = 1;
  match.p1.x = 520;
  match.p2.x = 760;
  match.p1.health = 41;
  match.p2.health = 0;
  match.p2.state = STATE.KO;
  match.p1.state = STATE.IDLE;
  match.winner = match.p1;
  match.phase = PHASE.MATCH_END;
  match.phaseTime = 0.4;
  seededSparks(match, 700, 470, '#ffffff', 10, seed);
  return { match, screen: 'fight' };
}

// Versus scene: the title screen with both fighters presented.
function stageVersus(seed) {
  const match = new Match();
  match.phase = PHASE.INTRO;
  match.phaseTime = 0;
  match.p1.x = 380;
  match.p2.x = 900;
  seededSparks(match, 640, 300, '#ffd94d', 6, seed);
  return { match, screen: 'title' };
}

export function stageShot(name, seed) {
  if (name === 'play') return stagePlay(seed);
  if (name === 'end') return stageEnd(seed);
  if (name === 'vs') return stageVersus(seed);
  return stageStart(seed);
}
