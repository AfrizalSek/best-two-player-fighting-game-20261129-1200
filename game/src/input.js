// input.js — keyboard state, edge detection, dash (double-tap), input buffer.
// One job: turn raw key events into per-player intents each frame.

import { CONTROLS } from './config.js';

const BUFFER_FRAMES = 6;

export class Input {
  constructor() {
    this.down = new Set(); // currently held codes
    this.pressed = new Set(); // pressed this frame (cleared after each tick)
    this.dash = { p1: 0, p2: 0 }; // frames left in a dash window
    this.dashDir = { p1: 0, p2: 0 };
    this.lastTap = { p1: { code: '', frame: -999 }, p2: { code: '', frame: -999 } };
    this.frame = 0;
    this.buffer = { p1: [], p2: [] }; // recent attack presses, newest last
  }

  attach() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
        this.noteTap(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  noteTap(code) {
    for (const who of ['p1', 'p2']) {
      const map = CONTROLS[who];
      if (code !== map.left && code !== map.right) continue;
      const last = this.lastTap[who];
      if (last.code === code && this.frame - last.frame <= 14) {
        this.dash[who] = 16;
        this.dashDir[who] = code === map.right ? 1 : -1;
      }
      this.lastTap[who] = { code, frame: this.frame };
    }
  }

  // Per-player intent for this frame. `pressed` is edge-triggered.
  read(who) {
    const map = CONTROLS[who];
    const held = (code) => this.down.has(code);
    const hit = (code) => this.pressed.has(code);
    const intent = {
      left: held(map.left),
      right: held(map.right),
      jump: held(map.jump),
      down: held(map.down),
      jab: hit(map.jab),
      heavy: hit(map.heavy),
      special: hit(map.special),
      throw: hit(map.throw),
      feint: hit(map.feint),
      pressed: {
        jump: hit(map.jump),
        jab: hit(map.jab),
        heavy: hit(map.heavy),
        special: hit(map.special),
        throw: hit(map.throw),
        feint: hit(map.feint),
      },
      dashing: this.dash[who] > 0,
      dashDir: this.dashDir[who],
    };
    // Dash attack: a jab pressed inside the dash window becomes a dash attack.
    if (intent.dashing && intent.pressed.jab) {
      intent.pressed.jab = false;
      intent.jab = false;
      intent.dashAttack = true;
    } else {
      intent.dashAttack = false;
    }
    // Buffer attack presses so a button hit a few frames early still comes out.
    if (intent.pressed.jab || intent.pressed.heavy || intent.pressed.special || intent.pressed.throw) {
      this.buffer[who].push({ ...intent.pressed, frame: this.frame });
    }
    return intent;
  }

  // Re-read a buffered attack for a fighter that just became free.
  bufferedAttack(who) {
    const buf = this.buffer[who];
    while (buf.length > 0 && this.frame - buf[0].frame > BUFFER_FRAMES) buf.shift();
    return buf.shift() ?? null;
  }

  endFrame() {
    this.frame++;
    for (const who of ['p1', 'p2']) {
      if (this.dash[who] > 0) this.dash[who]--;
    }
    this.pressed.clear();
  }
}
