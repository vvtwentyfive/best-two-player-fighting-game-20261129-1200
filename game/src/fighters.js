// fighters.js — one fighter's body and state machine: position, velocity, health, and what it
// is doing right now (idle, walking, jumping, crouching, blocking, attacking, reeling, KO).
// Movement and pose live here; whether a blow connects is combat.js's job.

import { FIELD, FIGHTERS, PHYSICS } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  CROUCH: 'crouch',
  BLOCK: 'block',
  ATTACK: 'attack',
  HIT: 'hit',
  KO: 'ko',
};

export class Fighter {
  constructor(defId, startX, facing) {
    this.def = FIGHTERS[defId];
    this.reset(startX, facing);
  }

  reset(startX, facing) {
    this.x = startX;
    this.y = FIELD.groundY; // feet on the ground line
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // +1 faces right, -1 faces left
    this.health = this.def.maxHealth;
    this.state = STATE.IDLE;
    this.stateTime = 0; // seconds in the current state
    this.attack = null; // { name, move, phase } while attacking
    this.attackHasHit = false;
    this.hitstun = 0; // seconds of stun left after taking a hit
    this.blockstun = 0; // seconds of stun left after blocking
    this.blockFlash = 0; // 0..1 shield flash strength for the renderer
    this.walkCycle = 0;
    this.roundsWon = 0;
    this.wantsSpecial = false; // combat.js spawns the projectile when this flips true
  }

  get grounded() {
    return this.y >= FIELD.groundY - 0.5;
  }

  get busy() {
    return this.state === STATE.ATTACK || this.hitstun > 0 || this.blockstun > 0 || this.state === STATE.KO;
  }

  get blocking() {
    return this.state === STATE.BLOCK && this.grounded;
  }

  // The box another fighter's strike must overlap to land. Crouching lowers it.
  hurtbox() {
    const h = this.state === STATE.CROUCH ? this.def.bodyHeight * 0.62 : this.def.bodyHeight;
    return {
      x: this.x - this.def.bodyWidth / 2,
      y: this.y - h,
      w: this.def.bodyWidth,
      h,
    };
  }

  // The live strike box during an attack's active frames, or null.
  hitbox() {
    if (this.state !== STATE.ATTACK || this.attack === null || this.attack.phase !== 'active') return null;
    if (this.attack.name === 'special') return null; // the projectile carries the hit
    const m = this.attack.move;
    const reach = m.reach;
    const x = this.facing > 0 ? this.x : this.x - reach;
    const top = this.attack.name === 'kick' ? this.y - this.def.bodyHeight * 0.45 : this.y - this.def.bodyHeight * 0.72;
    return { x, y: top, w: reach, h: this.def.bodyHeight * 0.34 };
  }

  faceOpponent(opponent) {
    if (this.state === STATE.KO) return;
    this.facing = opponent.x >= this.x ? 1 : -1;
  }

  startAttack(name) {
    const m = this.def.moves[name];
    this.state = STATE.ATTACK;
    this.stateTime = 0;
    this.attack = { name, move: m, phase: 'startup' };
    this.attackHasHit = false;
    this.vx = 0;
  }

  // Advance one fixed step. `cmd` is the command object from input.js or ai.js.
  update(dt, cmd, opponent) {
    this.stateTime += dt;
    if (this.hitstun > 0) this.hitstun -= dt;
    if (this.blockstun > 0) this.blockstun -= dt;
    if (this.blockFlash > 0) this.blockFlash = Math.max(0, this.blockFlash - dt * 4);

    if (this.state === STATE.KO) {
      this.applyGravity(dt);
      return;
    }

    this.faceOpponent(opponent);

    if (this.state === STATE.ATTACK) {
      this.advanceAttack(dt);
    } else if (this.hitstun > 0) {
      this.state = STATE.HIT;
    } else if (this.blockstun > 0) {
      this.state = STATE.BLOCK;
    } else if (!this.grounded) {
      this.state = STATE.JUMP;
      if (cmd.jab) this.startAttack('jab');
      else if (cmd.kick) this.startAttack('kick');
    } else {
      // Holding away from the opponent blocks; holding down crouches (and crouch-blocks).
      const away = this.facing > 0 ? cmd.left : cmd.right;
      const toward = this.facing > 0 ? cmd.right : cmd.left;
      if (cmd.jab) this.startAttack('jab');
      else if (cmd.kick) this.startAttack('kick');
      else if (cmd.special) this.startAttack('special');
      else if (cmd.jump) {
        this.vy = -PHYSICS.jumpVelocity;
        this.state = STATE.JUMP;
        this.stateTime = 0;
      } else if (cmd.crouch) {
        this.state = away ? STATE.BLOCK : STATE.CROUCH;
        this.vx = 0;
      } else if (away) {
        this.state = STATE.BLOCK;
        this.vx = 0;
      } else if (toward) {
        this.state = STATE.WALK;
        this.vx = this.facing * this.def.walkSpeed;
        this.walkCycle += dt * 9;
      } else {
        this.state = STATE.IDLE;
        this.vx = 0;
      }
    }

    this.x += this.vx * dt;
    this.applyGravity(dt);
    // Keep both fighters inside the stage.
    const half = this.def.bodyWidth / 2;
    this.x = Math.min(FIELD.wallRight - half, Math.max(FIELD.wallLeft + half, this.x));
  }

  advanceAttack(dt) {
    const a = this.attack;
    const m = a.move;
    const t = this.stateTime;
    if (a.phase === 'startup' && t >= m.startup) {
      a.phase = 'active';
      if (a.name === 'special') this.wantsSpecial = true;
    }
    if (a.phase === 'active' && t >= m.startup + m.active) a.phase = 'recovery';
    if (t >= m.startup + m.active + m.recovery) {
      this.attack = null;
      this.state = this.grounded ? STATE.IDLE : STATE.JUMP;
      this.stateTime = 0;
    }
  }

  applyGravity(dt) {
    if (this.y < FIELD.groundY || this.vy < 0) {
      this.vy += PHYSICS.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= FIELD.groundY) {
        this.y = FIELD.groundY;
        this.vy = 0;
        if (this.state === STATE.JUMP) this.state = STATE.IDLE;
      }
    }
  }

  // Take a landed blow. Returns 'ko', 'hit' or 'blocked' so combat.js can score the moment.
  takeHit(damage, chip, pushDir, wasBlocking) {
    if (wasBlocking) {
      this.health = Math.max(1, this.health - chip); // chip damage never kills
      this.blockstun = 0.22;
      this.blockFlash = 1;
      this.vx = pushDir * PHYSICS.blockPushback;
      return 'blocked';
    }
    this.health = Math.max(0, this.health - damage);
    this.hitstun = 0.34;
    this.vx = pushDir * PHYSICS.pushback;
    this.attack = null;
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.vy = -420;
      return 'ko';
    }
    this.state = STATE.HIT;
    this.stateTime = 0;
    return 'hit';
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
