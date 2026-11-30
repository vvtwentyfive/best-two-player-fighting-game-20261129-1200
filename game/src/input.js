// input.js — keyboard state for both players, with a small input buffer so an attack pressed
// a few frames early still comes out when the fighter is free. Player 1: A/D walk, W jump,
// S crouch, F jab, G kick, H special. Player 2: arrow keys walk/jump/crouch, K jab, L kick,
// ; special. Holding away from the opponent blocks.

import { INPUT_BUFFER_SECONDS } from './config.js';

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
  jab: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressedAt = new Map(); // code -> performance.now() of the latest fresh press
    this.pausePressed = false;
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.down.add(event.code);
      this.pressedAt.set(event.code, performance.now());
      if (event.code === 'Escape' || event.code === 'KeyP') this.pausePressed = true;
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
  }

  held(code) {
    return this.down.has(code);
  }

  // True if the key was freshly pressed within the buffer window; consumes the press.
  buffered(code) {
    const at = this.pressedAt.get(code);
    if (at === undefined) return false;
    if (performance.now() - at > INPUT_BUFFER_SECONDS * 1000) {
      this.pressedAt.delete(code);
      return false;
    }
    this.pressedAt.delete(code);
    return true;
  }

  takePause() {
    const was = this.pausePressed;
    this.pausePressed = false;
    return was;
  }

  // A neutral command object both the keyboard and the CPU can produce.
  commandFor(playerIndex) {
    const keys = playerIndex === 0 ? P1_KEYS : P2_KEYS;
    return {
      left: this.held(keys.left),
      right: this.held(keys.right),
      jump: this.buffered(keys.jump),
      crouch: this.held(keys.crouch),
      jab: this.buffered(keys.jab),
      kick: this.buffered(keys.kick),
      special: this.buffered(keys.special),
    };
  }
}

export function neutralCommand() {
  return { left: false, right: false, jump: false, crouch: false, jab: false, kick: false, special: false };
}
