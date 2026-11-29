// config.js — constants for the whole game: stage, physics, fighters, controls.
// One job: numbers and names. No logic lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;
export const GRAVITY = 0.85;
export const WALK_SPEED = 4.2;
export const DASH_SPEED = 9.5;
export const JUMP_VEL = -15.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const CHIP_DAMAGE = 1;

// Fighter identity: wayang shadow-puppet duel. Silhouettes in black with a
// rim-light accent colour each, on a dark kelir (screen) stage.
export const FIGHTERS = {
  aruna: {
    id: 'aruna',
    name: 'ARUNA',
    title: 'Penjaga Sinar',
    style: 'Zoner — projectile',
    body: '#14100a',
    rim: '#f2b705',
    glow: '#ffd94d',
    cloth: '#8a5a00',
    accent: '#f2b705',
  },
  bayu: {
    id: 'bayu',
    name: 'BAYU',
    title: 'Penyerbu Badai',
    style: 'Rusher — lunging multi-hit',
    body: '#160a0a',
    rim: '#e63b2e',
    glow: '#ff7a5c',
    cloth: '#7a130c',
    accent: '#e63b2e',
  },
};

// Keyboard controls. Two players on one keyboard, plus a CPU mode.
export const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS',
    jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
    throw: 'KeyV', feint: 'KeyB',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown',
    jab: 'Comma', heavy: 'Period', special: 'Slash',
    throw: 'KeyM', feint: 'KeyN',
  },
};

export const MENU_KEYS = {
  start: 'Enter',
  rematch: 'KeyR',
  back: 'Escape',
  pause: 'KeyP',
  cpuEasy: 'Digit1',
  cpuNormal: 'Digit2',
  cpuHard: 'Digit3',
  twoPlayer: 'Digit4',
};
