// main.js — game loop and screen flow: title → fighter select → fight.
// Fixed 60 fps timestep, KO slow-mo, hitstop freeze, pause on tab hide.

import { CONTROLS, FIGHTERS, GROUND_Y, MENU_KEYS, VIEW_H, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { Combat } from './combat.js';
import { Input } from './input.js';
import { CPU } from './ai.js';
import { Effects } from './effects.js';
import { AudioEngine } from './audio.js';
import { drawBanner, drawHUD, drawSelect, drawTitle } from './hud.js';
import { drawFighters, drawParticles, drawProjectiles, drawStage } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const input = new Input();
input.attach();
const audio = new AudioEngine();
const effects = new Effects();

let p1 = new Fighter('aruna', FIGHTERS.aruna, 420, 1);
let p2 = new Fighter('bayu', FIGHTERS.bayu, 860, -1);
let combat = new Combat(p1, p2, effects, audio);
let cpu = new CPU('normal');
let mode = 'cpu-normal'; // cpu-easy | cpu-normal | cpu-hard | 2p
let screen = 'title'; // title | select | fight
let selectTurn = 0; // 0 = P1 picks, 1 = P2 picks
let p1Choice = 0;
let p2Choice = 1;
let paused = false;
let frame = 0;
let shotMode = null;
let shotBanner = null;
const demo1 = new Fighter('aruna', FIGHTERS.aruna, 180, 1);
const demo2 = new Fighter('bayu', FIGHTERS.bayu, 1100, -1);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  shotMode = shot;
  mode = '2p';
  screen = 'fight';
  combat.startMatch();
  const shotGame = { p1, p2, combat, effects, shotBanner: null };
  applyShot(shotGame, shot);
  shotBanner = shotGame.shotBanner;
}

function emptyIntent() {
  return {
    left: false, right: false, jump: false, down: false,
    jab: false, heavy: false, special: false, throw: false, feint: false,
    pressed: { jump: false, jab: false, heavy: false, special: false, throw: false, feint: false },
    dashing: false, dashDir: 0, dashAttack: false,
  };
}

function startFight() {
  p1 = new Fighter(['aruna', 'bayu'][p1Choice], FIGHTERS[['aruna', 'bayu'][p1Choice]], 420, 1);
  p2 = new Fighter(['aruna', 'bayu'][p2Choice], FIGHTERS[['aruna', 'bayu'][p2Choice]], 860, -1);
  combat = new Combat(p1, p2, effects, audio);
  cpu = new CPU(mode === 'cpu-easy' ? 'easy' : mode === 'cpu-hard' ? 'hard' : 'normal');
  combat.startMatch();
  screen = 'fight';
  audio.play('bell');
}

function beginSelect(nextMode) {
  mode = nextMode;
  screen = 'select';
  selectTurn = 0;
  p1Choice = 0;
  p2Choice = 1;
  audio.play('select');
}

function handleTitleKeys() {
  const pressed = input.pressed;
  if (pressed.has(MENU_KEYS.cpuEasy)) beginSelect('cpu-easy');
  else if (pressed.has(MENU_KEYS.cpuNormal)) beginSelect('cpu-normal');
  else if (pressed.has(MENU_KEYS.cpuHard)) beginSelect('cpu-hard');
  else if (pressed.has(MENU_KEYS.twoPlayer)) beginSelect('2p');
}

function handleSelectKeys() {
  const pressed = input.pressed;
  const left1 = pressed.has(CONTROLS.p1.left);
  const right1 = pressed.has(CONTROLS.p1.right);
  const left2 = pressed.has(CONTROLS.p2.left);
  const right2 = pressed.has(CONTROLS.p2.right);
  if (selectTurn === 0) {
    if (left1) p1Choice = (p1Choice + 1) % 2;
    if (right1) p1Choice = (p1Choice + 1) % 2;
    if (pressed.has(CONTROLS.p1.jab)) {
      audio.play('select');
      if (mode === '2p') selectTurn = 1;
      else {
        p2Choice = 1 - p1Choice; // CPU takes the other puppet
        startFight();
      }
    }
  } else {
    if (left2) p2Choice = (p2Choice + 1) % 2;
    if (right2) p2Choice = (p2Choice + 1) % 2;
    if (pressed.has(CONTROLS.p2.jab)) {
      audio.play('select');
      startFight();
    }
  }
  if (pressed.has(MENU_KEYS.back)) screen = 'title';
}

function updateFight() {
  if (combat.hitstop > 0) {
    combat.update(); // decrements hitstop, everything else frozen
    return;
  }
  const slowmo = combat.slowmo > 0;
  if (slowmo) {
    combat.slowmo--;
    if (frame % 2 === 1) return; // half speed during KO slow-mo
  }
  const inFight = combat.phase === 'fight';
  const i1 = inFight ? input.read('p1') : emptyIntent();
  let i2;
  if (mode === '2p') {
    i2 = inFight ? input.read('p2') : emptyIntent();
  } else {
    i2 = inFight ? cpu.decide(p2, p1, frame) : emptyIntent();
  }
  // Buffered attacks: a button pressed a few frames before the fighter
  // became free still comes out.
  if (inFight && !p1.busy) {
    const b = input.bufferedAttack('p1');
    if (b) {
      if (b.throw) p1.startThrow();
      else if (b.special) p1.startAttack('special');
      else if (b.heavy) p1.startAttack(p1.crouching ? 'sweep' : 'heavy');
      else if (b.jab) p1.startAttack('jab');
    }
  }
  p1.update(i1, p2);
  p2.update(i2, p1);
  combat.update();
  effects.update();
  if (combat.phase === 'fight' && combat.phaseFrame === 1) audio.play('bell');
  if (input.pressed.has(MENU_KEYS.rematch) && combat.phase === 'matchEnd') {
    screen = 'select';
    selectTurn = 0;
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const off = effects.offset();
  ctx.save();
  ctx.translate(off.x, off.y);
  if (screen === 'title') {
    drawStage(ctx, frame);
    // Two idle puppets flank the title.
    demo1.walkPhase = frame * 0.03;
    demo2.walkPhase = frame * 0.03 + 2;
    drawFighters(ctx, demo1, demo2);
    drawTitle(ctx, 'title');
  } else if (screen === 'select') {
    drawStage(ctx, frame);
    drawSelect(ctx, p1Choice, p2Choice, selectTurn, FIGHTERS);
  } else {
    drawStage(ctx, frame);
    drawProjectiles(ctx, combat.projectiles);
    drawFighters(ctx, p1, p2);
    drawParticles(ctx, effects);
    ctx.restore();
    drawHUD(ctx, p1, p2, Math.ceil(combat.timer / 60), combat.round);
    if (shotBanner) {
      drawBanner(ctx, shotBanner.text, shotBanner.sub, '#ff5c4d');
    } else if (combat.phase === 'intro') {
      if (combat.phaseFrame < 60) drawBanner(ctx, `ROUND ${combat.round}`, '');
      else drawBanner(ctx, 'FIGHT!', '');
    } else if (combat.phase === 'roundEnd') {
      const w = combat.roundWinner;
      drawBanner(ctx, 'K.O.', w ? `${w.def.name} TAKES THE ROUND` : '', '#ff5c4d');
    } else if (combat.phase === 'matchEnd') {
      drawBanner(ctx, `${combat.winner.def.name} WINS`, 'press R to rematch · ESC for title', '#f2b705');
    }
    if (paused) drawBanner(ctx, 'PAUSED', 'press P to resume', '#fff2b0');
    return;
  }
  ctx.restore();
}

let last = 0;
let acc = 0;

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(100, ts - last);
  last = ts;
  acc += dt;
  const step = 1000 / 60;
  while (acc >= step) {
    acc -= step;
    frame++;
    if (shotMode) {
      // Frozen staged pose: render only, never advance.
      render();
      input.endFrame();
      continue;
    }
    if (input.pressed.has('KeyM')) audio.muted = !audio.muted;
    if (input.pressed.has(MENU_KEYS.pause) && screen === 'fight') paused = !paused;
    if (input.pressed.has(MENU_KEYS.back) && screen === 'fight' && combat.phase === 'matchEnd') {
      screen = 'title';
    }
    audio.unlock();
    if (!paused) {
      if (screen === 'title') handleTitleKeys();
      else if (screen === 'select') handleSelectKeys();
      else updateFight();
    }
    input.endFrame();
  }
  if (!shotMode) render();
  else if (frame === 1) { render(); window.__shotReady = true; }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'fight') paused = true;
});

// Debug hook for headless play-testing (read-only state, never used by the game).
window.__wayang = {
  get p1() { return p1; },
  get p2() { return p2; },
  get combat() { return combat; },
  get screen() { return screen; },
};

requestAnimationFrame(loop);
