// config.js — every number that tunes Silat Showdown in one place: the field, the physics,
// and the two fighters with their moves. Fighters differ by design: Arum is fast and light,
// Bimo is slow and heavy, so the match-up is about reading which move is coming and punishing
// its recovery.

export const FIELD = {
  width: 1280,
  height: 720,
  groundY: 600, // y of the floor line the fighters stand on
  wallLeft: 60,
  wallRight: 1220,
};

export const PHYSICS = {
  gravity: 2600, // px/s^2
  jumpVelocity: 1050, // px/s upward at take-off
  roundSeconds: 60,
  roundsToWin: 2, // best of 3
  hitstopSeconds: 0.085, // both fighters freeze this long when a hit lands
  pushback: 260, // px/s knockback on a clean hit
  blockPushback: 140, // px/s knockback when the hit is blocked
};

// One move: startup (wind-up), active (hitbox live), recovery (vulnerable tail), reach in px
// from the fighter's centre, damage, and whether it can be blocked standing, crouching, or both.
function move(startup, active, recovery, reach, damage, height, chip) {
  return { startup, active, recovery, reach, damage, height, chip };
}

export const FIGHTERS = {
  arum: {
    id: 'arum',
    name: 'ARUM',
    title: 'The Swift',
    maxHealth: 100,
    walkSpeed: 340,
    bodyWidth: 64,
    bodyHeight: 196,
    colors: {
      main: '#0fb5a6', // teal gi
      dark: '#075e57',
      skin: '#f2c094',
      hair: '#1c1c22',
      accent: '#ffd94d', // sash
    },
    moves: {
      jab: move(0.07, 0.06, 0.16, 96, 5, 'mid', 1),
      kick: move(0.16, 0.08, 0.30, 138, 9, 'mid', 2),
      special: move(0.22, 0.10, 0.34, 0, 8, 'mid', 2), // Kiai Wave projectile
    },
  },
  bimo: {
    id: 'bimo',
    name: 'BIMO',
    title: 'The Mountain',
    maxHealth: 118,
    walkSpeed: 258,
    bodyWidth: 84,
    bodyHeight: 214,
    colors: {
      main: '#e0452f', // crimson gi
      dark: '#7e2113',
      skin: '#d99a63',
      hair: '#101014',
      accent: '#f5f0e6', // headband
    },
    moves: {
      jab: move(0.10, 0.07, 0.20, 104, 7, 'mid', 1),
      kick: move(0.22, 0.09, 0.38, 152, 13, 'mid', 3),
      special: move(0.28, 0.10, 0.42, 0, 11, 'mid', 3), // Kiai Wave projectile
    },
  },
};

export const PROJECTILE = {
  speed: 620, // px/s
  radius: 22,
  life: 1.6, // seconds before it fizzles out
};

export const INPUT_BUFFER_SECONDS = 0.12; // generous window: an attack pressed a hair early still comes out
