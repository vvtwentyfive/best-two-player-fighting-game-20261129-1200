// ai.js — the CPU opponent for single-player mode. It plays the same game a person does:
// walk in, strike when in range, block when the other fighter winds up, and punish whiffs.
// Decisions are made on a short reaction timer so it feels beatable, not psychic.

import { STATE } from './fighters.js';
import { neutralCommand } from './input.js';

export class CpuOpponent {
  constructor() {
    this.thinkTimer = 0;
    this.plan = neutralCommand();
    this.seed = 1234567;
  }

  // Small deterministic pseudo-random source, so screenshot staging stays reproducible.
  rand() {
    this.seed = (this.seed * 1103515245 + 12345) % 2147483648;
    return this.seed / 2147483648;
  }

  decide(dt, me, opponent) {
    this.thinkTimer -= dt;
    if (this.thinkTimer > 0) return this.plan;
    this.thinkTimer = 0.14 + this.rand() * 0.12;

    const cmd = neutralCommand();
    const distance = Math.abs(opponent.x - me.x);
    const towardLeft = opponent.x < me.x;
    const toward = towardLeft ? 'left' : 'right';
    const away = towardLeft ? 'right' : 'left';
    const opponentAttacking = opponent.state === STATE.ATTACK;
    const opponentRecovering = opponentAttacking && opponent.attack && opponent.attack.phase === 'recovery';

    if (me.state === STATE.KO || me.hitstun > 0 || me.blockstun > 0) {
      this.plan = cmd;
      return cmd;
    }

    // Block most incoming strikes when they are close, sometimes crouch-block.
    if (opponentAttacking && distance < 220 && this.rand() < 0.72) {
      cmd[away] = true;
      if (this.rand() < 0.3) cmd.crouch = true;
      this.plan = cmd;
      return cmd;
    }

    // Punish a whiffed move that is still recovering.
    if (opponentRecovering && distance < me.def.moves.kick.reach + 60) {
      cmd.kick = true;
      this.plan = cmd;
      return cmd;
    }

    if (distance > 300) {
      cmd[toward] = true;
      if (this.rand() < 0.18) cmd.special = true; // throw a Kiai Wave from range
      if (this.rand() < 0.08) cmd.jump = true;
    } else if (distance > me.def.moves.jab.reach + 40) {
      cmd[toward] = true;
      if (this.rand() < 0.25) cmd.kick = true;
    } else {
      const roll = this.rand();
      if (roll < 0.45) cmd.jab = true;
      else if (roll < 0.7) cmd.kick = true;
      else if (roll < 0.8) cmd.special = true;
      else if (roll < 0.9) cmd[away] = true; // back off and block
      else cmd.crouch = true;
    }

    this.plan = cmd;
    return cmd;
  }
}
