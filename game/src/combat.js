// combat.js — the match itself: rounds, the timer, projectiles, hit resolution, hitstop and
// the winner. main.js feeds it one command per fighter per step; render.js only reads it.

import { FIELD, PHYSICS, PROJECTILE } from './config.js';
import { Fighter, STATE, boxesOverlap } from './fighters.js';

export const PHASE = {
  INTRO: 'intro', // "ROUND n" then "FIGHT!"
  FIGHT: 'fight',
  ROUND_END: 'roundEnd', // K.O. banner, loser down
  MATCH_END: 'matchEnd', // winner declared
};

export class Match {
  constructor() {
    this.p1 = new Fighter('arum', 420, 1);
    this.p2 = new Fighter('bimo', 860, -1);
    this.projectiles = [];
    this.sparks = []; // { x, y, vx, vy, life, color } impact particles for the renderer
    this.round = 1;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.timer = PHYSICS.roundSeconds;
    this.hitstop = 0;
    this.winner = null; // the Fighter who took the round or match
    this.lastHitAt = null; // { x, y } where the last blow landed, for sparks and sound
    this.events = []; // drained by main.js for sound: 'hit', 'block', 'ko', 'wave'
  }

  startRound() {
    const p1Wins = this.p1.roundsWon;
    const p2Wins = this.p2.roundsWon;
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.p1.roundsWon = p1Wins;
    this.p2.roundsWon = p2Wins;
    this.projectiles = [];
    this.sparks = [];
    this.timer = PHYSICS.roundSeconds;
    this.hitstop = 0;
    this.winner = null;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
  }

  restartMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  get matchOver() {
    return this.phase === PHASE.MATCH_END;
  }

  step(dt, cmd1, cmd2) {
    this.phaseTime += dt;

    if (this.phase === PHASE.INTRO) {
      if (this.phaseTime >= 1.6) {
        this.phase = PHASE.FIGHT;
        this.phaseTime = 0;
      }
      return;
    }

    if (this.phase === PHASE.ROUND_END) {
      this.p1.update(dt, idleCmd(), this.p2);
      this.p2.update(dt, idleCmd(), this.p1);
      this.updateSparks(dt);
      if (this.phaseTime >= 2.2) {
        if (this.winner.roundsWon >= PHYSICS.roundsToWin) {
          this.phase = PHASE.MATCH_END;
          this.phaseTime = 0;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === PHASE.MATCH_END) {
      this.updateSparks(dt);
      return;
    }

    // FIGHT phase. Hitstop freezes both fighters for a beat when a blow lands.
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.updateSparks(dt);
      return;
    }

    this.timer = Math.max(0, this.timer - dt);
    this.p1.update(dt, cmd1, this.p2);
    this.p2.update(dt, cmd2, this.p1);
    this.separateBodies();
    this.spawnProjectiles();
    this.updateProjectiles(dt);
    this.resolveStrikes();
    this.updateSparks(dt);

    if (this.p1.state === STATE.KO || this.p2.state === STATE.KO) {
      this.endRound(this.p1.state === STATE.KO ? this.p2 : this.p1);
    } else if (this.timer <= 0) {
      // Time up: the healthier fighter takes the round; a tie goes to player 1's corner judge.
      const frac1 = this.p1.health / this.p1.def.maxHealth;
      const frac2 = this.p2.health / this.p2.def.maxHealth;
      this.endRound(frac1 >= frac2 ? this.p1 : this.p2);
    }
  }

  endRound(winner) {
    this.winner = winner;
    winner.roundsWon += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    this.events.push('ko');
  }

  // Fighters cannot stand inside each other; push them apart gently.
  separateBodies() {
    const minGap = (this.p1.def.bodyWidth + this.p2.def.bodyWidth) / 2;
    const gap = this.p2.x - this.p1.x;
    if (Math.abs(gap) < minGap && Math.abs(this.p1.y - this.p2.y) < 120) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.p1.x -= dir * push;
      this.p2.x += dir * push;
      const half1 = this.p1.def.bodyWidth / 2;
      const half2 = this.p2.def.bodyWidth / 2;
      this.p1.x = Math.min(FIELD.wallRight - half1, Math.max(FIELD.wallLeft + half1, this.p1.x));
      this.p2.x = Math.min(FIELD.wallRight - half2, Math.max(FIELD.wallLeft + half2, this.p2.x));
    }
  }

  spawnProjectiles() {
    for (const f of [this.p1, this.p2]) {
      if (!f.wantsSpecial) continue;
      f.wantsSpecial = false;
      this.projectiles.push({
        x: f.x + f.facing * (f.def.bodyWidth / 2 + 24),
        y: f.y - f.def.bodyHeight * 0.62,
        vx: f.facing * PROJECTILE.speed,
        life: PROJECTILE.life,
        owner: f,
        color: f.def.colors.accent,
      });
      this.events.push('wave');
    }
  }

  updateProjectiles(dt) {
    const alive = [];
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < FIELD.wallLeft - 40 || p.x > FIELD.wallRight + 40) continue;
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      const box = { x: p.x - PROJECTILE.radius, y: p.y - PROJECTILE.radius, w: PROJECTILE.radius * 2, h: PROJECTILE.radius * 2 };
      if (boxesOverlap(box, target.hurtbox()) && target.state !== STATE.KO) {
        this.landHit(p.owner, target, p.owner.def.moves.special, p.x, p.y);
        continue; // the wave is spent
      }
      alive.push(p);
    }
    this.projectiles = alive;
  }

  resolveStrikes() {
    this.tryStrike(this.p1, this.p2);
    this.tryStrike(this.p2, this.p1);
  }

  tryStrike(attacker, defender) {
    if (attacker.attackHasHit) return;
    const box = attacker.hitbox();
    if (box === null) return;
    if (!boxesOverlap(box, defender.hurtbox())) return;
    attacker.attackHasHit = true;
    const m = attacker.attack.move;
    const hitX = defender.x - attacker.facing * defender.def.bodyWidth * 0.3;
    const hitY = box.y + box.h / 2;
    this.landHit(attacker, defender, m, hitX, hitY);
  }

  landHit(attacker, defender, moveData, hitX, hitY) {
    const wasBlocking = defender.blocking || defender.blockstun > 0;
    const result = defender.takeHit(moveData.damage, moveData.chip, attacker.facing, wasBlocking);
    this.lastHitAt = { x: hitX, y: hitY };
    this.hitstop = PHYSICS.hitstopSeconds;
    this.burst(hitX, hitY, result === 'blocked' ? '#9fd8ff' : '#ffd94d', result === 'blocked' ? 8 : 16);
    this.events.push(result === 'blocked' ? 'block' : 'hit');
    if (result === 'ko') this.burst(hitX, hitY, '#ffffff', 26);
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
      const speed = 120 + (i % 5) * 60;
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.32,
        color,
      });
    }
  }

  updateSparks(dt) {
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 900 * dt;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}

function idleCmd() {
  return { left: false, right: false, jump: false, crouch: false, jab: false, kick: false, special: false };
}
