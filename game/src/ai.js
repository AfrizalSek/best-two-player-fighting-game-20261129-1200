// ai.js — the CPU opponent. Reads distance and the enemy's state, then
// produces the same intent object the keyboard input produces.
// Easy is slow and rarely blocks; Hard blocks wind-ups, anti-airs jump-ins,
// and spends meter when the special will land.

const LEVELS = {
  easy: { react: 26, blockChance: 0.15, antiAirChance: 0.2, aggression: 0.35, feintChance: 0.0 },
  normal: { react: 15, blockChance: 0.45, antiAirChance: 0.55, aggression: 0.6, feintChance: 0.08 },
  hard: { react: 8, blockChance: 0.75, antiAirChance: 0.9, aggression: 0.8, feintChance: 0.18 },
};

function emptyIntent() {
  return {
    left: false, right: false, jump: false, down: false,
    jab: false, heavy: false, special: false, throw: false, feint: false,
    pressed: { jump: false, jab: false, heavy: false, special: false, throw: false, feint: false },
    dashing: false, dashDir: 0, dashAttack: false,
  };
}

export class CPU {
  constructor(level = 'normal') {
    this.level = LEVELS[level] ?? LEVELS.normal;
    this.plan = null; // { move: 'left'|'right'|'block'|'crouch'|'jump', until: frame }
    this.nextThink = 0;
    this.held = emptyIntent();
  }

  decide(me, foe, frame) {
    if (frame < this.nextThink && this.plan) {
      // Keep holding the current movement plan; no new button presses.
      const intent = { ...this.held, pressed: { jump: false, jab: false, heavy: false, special: false, throw: false, feint: false } };
      return intent;
    }
    this.nextThink = frame + this.level.react;
    const dist = Math.abs(me.x - foe.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    const intent = emptyIntent();
    const L = this.level;
    const roll = Math.random();

    // 1. Anti-air: the foe jumps in close — uppercut them out of the sky.
    if (foe.airborne && dist < 190 && roll < L.antiAirChance) {
      intent.pressed.heavy = true;
      intent.jump = true; // up+heavy = uppercut
      intent.heavy = true;
      this.plan = null;
      this.held = intent;
      return intent;
    }
    // 2. Block a wind-up: the foe started a slow move in range.
    if (foe.state === 'attack' && foe.attack && foe.attack.startup >= 8 && dist < foe.attack.range + 60 && roll < L.blockChance) {
      intent[away] = true;
      this.plan = { move: away, until: frame + foe.attack.startup + 6 };
      this.held = intent;
      return intent;
    }
    // 3. Spend meter: special is guaranteed value when it will connect.
    if (me.meter >= 50 && dist < 420 && roll < 0.5) {
      intent.pressed.special = true;
      intent.special = true;
      this.plan = null;
      this.held = intent;
      return intent;
    }
    // 4. Throw when chest to chest.
    if (dist < 75 && roll < 0.25) {
      intent.pressed.throw = true;
      intent.throw = true;
      this.plan = null;
      this.held = intent;
      return intent;
    }
    // 5. Feint to bait a block, then throw (Hard only, sometimes).
    if (dist < 160 && roll < L.feintChance) {
      intent.pressed.feint = true;
      intent.feint = true;
      this.plan = null;
      this.held = intent;
      return intent;
    }
    // 6. In range: attack. Mix jab pressure, sweep vs standing block, heavy punish.
    if (dist < 130) {
      const pick = Math.random();
      if (foe.blocking && !foe.crouching && pick < 0.4) {
        intent.pressed.heavy = true; intent.heavy = true; // sweep: heavy while crouched
        intent.down = true;
      } else if (pick < 0.5) {
        intent.pressed.jab = true; intent.jab = true;
      } else if (pick < 0.8) {
        intent.pressed.heavy = true; intent.heavy = true;
      } else {
        intent.pressed.jab = true; intent.jab = true;
        intent.dashAttack = true;
      }
      this.plan = null;
      this.held = intent;
      return intent;
    }
    // 7. Out of range: close the distance. Sometimes jump in (Hard).
    if (roll < L.aggression) {
      intent[toward] = true;
      if (dist > 380 && L === LEVELS.hard && roll < 0.3) {
        intent.pressed.jump = true;
        intent.jump = true;
      }
      this.plan = { move: toward, until: frame + 10 };
    } else {
      // Hang back, build meter by blocking.
      intent[away] = true;
      this.plan = { move: away, until: frame + 12 };
    }
    this.held = intent;
    return intent;
  }
}
