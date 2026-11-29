// fighter.js — one fighter: state machine, physics, and attack execution.
// The fighter knows its own body. Combat (combat.js) decides what hits land.

import { DASH_SPEED, GRAVITY, GROUND_Y, JUMP_VEL, MAX_HP, MAX_METER, SPECIAL_COST, WALK_SPEED } from './config.js';
import { FEINT, moveByKey } from './moves.js';

const BODY_W = 74;
const BODY_H = 360;
const CROUCH_H = 230;

export class Fighter {
  constructor(fighterId, def, x, facing) {
    this.id = fighterId;
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = MAX_HP;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null; // active move object
    this.hitLanded = false; // one hit per swing (multi-hit moves reset per hit)
    this.hitsDone = 0;
    this.blocking = false;
    this.crouching = false;
    this.airborne = false;
    this.invuln = 0; // frames of throw/hit invulnerability (wake-up)
    this.walkPhase = 0; // puppet walk cycle
    this.koPose = 0;
    this.animTime = 0; // ever-advancing clock for idle breathing
    this.landSquash = 0; // frames of landing squash left
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = MAX_HP;
    this.meter = MAX_METER * 0; // meter resets each round
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.hitLanded = false;
    this.hitsDone = 0;
    this.blocking = false;
    this.crouching = false;
    this.airborne = false;
    this.invuln = 0;
    this.animTime = 0;
    this.landSquash = 0;
  }

  get busy() {
    return ['attack', 'feint', 'hitstun', 'blockstun', 'launched', 'down', 'ko', 'win', 'throw'].includes(this.state);
  }

  get canAct() {
    return ['idle', 'walk', 'crouch', 'block', 'jump'].includes(this.state);
  }

  hurtbox() {
    const h = this.crouching || this.state === 'down' ? CROUCH_H : BODY_H;
    const yTop = this.state === 'down' ? GROUND_Y - 60 : this.y - h;
    return { x: this.x - BODY_W / 2, y: yTop, w: BODY_W, h: this.state === 'down' ? 60 : h };
  }

  // The active hitbox of the current attack, or null outside active frames.
  hitbox() {
    if (this.state !== 'attack' || !this.attack) return null;
    const m = this.attack;
    const f = this.stateFrame;
    if (f < m.startup || f >= m.startup + m.active) return null;
    if (m.projectile) return null;
    const reach = m.range;
    const x0 = this.facing === 1 ? this.x + 10 : this.x - 10 - reach;
    const h = m.type === 'low' ? 90 : 200;
    const yTop = m.type === 'low' ? this.y - 110 : this.y - 330;
    return { x: x0, y: yTop, w: reach, h, move: m };
  }

  startAttack(key) {
    const move = moveByKey(this.id, key);
    if (!move) return false;
    if (move.meter > 0 && this.meter < move.meter) return false;
    if (move.meter > 0) this.meter -= move.meter;
    this.attack = move;
    this.state = 'attack';
    this.stateFrame = 0;
    this.hitLanded = false;
    this.hitsDone = 0;
    this.vx = 0;
    return true;
  }

  startFeint() {
    this.attack = FEINT;
    this.state = 'feint';
    this.stateFrame = 0;
    this.vx = 0;
    return true;
  }

  startThrow() {
    return this.startAttack('throw');
  }

  // Called by combat when this fighter is hit. Returns 'hit' | 'blocked' | 'thrown'.
  takeHit(move, attacker, blocked) {
    if (this.invuln > 0) return 'miss';
    if (blocked) {
      this.hp = Math.max(0, this.hp - 1); // chip damage, always 1 HP
      this.meter = Math.min(MAX_METER, this.meter + 4);
      this.state = 'blockstun';
      this.stateFrame = 0;
      this.vx = attacker.facing * 2.5;
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.meter = Math.min(MAX_METER, this.meter + 6);
    this.attack = null;
    if (move.launch !== 0) {
      this.state = 'launched';
      this.stateFrame = 0;
      this.vy = move.launch;
      this.airborne = true;
      this.vx = attacker.facing * 4;
    } else if (move.type === 'low') {
      this.state = 'down';
      this.stateFrame = 0;
      this.vx = attacker.facing * 5;
    } else {
      this.state = 'hitstun';
      this.stateFrame = 0;
      this.vx = attacker.facing * move.knockback;
    }
    return 'hit';
  }

  gainMeter(n) {
    this.meter = Math.min(MAX_METER, this.meter + n);
  }

  // One fixed-timestep tick. Input is {left,right,jump,down,jab,heavy,special,throw,feint,pressed:{...}}.
  update(input, opponent) {
    this.stateFrame++;
    this.animTime++;
    if (this.landSquash > 0) this.landSquash--;
    if (this.invuln > 0) this.invuln--;
    this.facing = opponent.x >= this.x ? 1 : -1;

    switch (this.state) {
      case 'idle':
      case 'walk':
      case 'crouch':
      case 'block': {
        this.crouching = !!input.down;
        // Holding away from the opponent = block.
        const away = this.facing === 1 ? input.left : input.right;
        this.blocking = !!away && !this.airborne;
        this.state = this.crouching ? 'crouch' : this.blocking ? 'block' : (input.left || input.right ? 'walk' : 'idle');
        if (this.state === 'walk') {
          this.walkPhase += 0.25;
          const dir = input.left ? -1 : 1;
          // Double-tap dash: faster run in the tapped direction.
          const dashing = input.dashing && input.dashDir === dir;
          this.vx = dir * (dashing ? DASH_SPEED : WALK_SPEED);
        } else {
          this.vx = 0;
        }
        if (input.pressed.jump && !this.airborne) {
          this.vy = JUMP_VEL;
          this.airborne = true;
          this.state = 'jump';
          this.vx = (input.left ? -1 : input.right ? 1 : 0) * WALK_SPEED * 0.9;
        }
        if (input.pressed.feint) this.startFeint();
        else if (input.pressed.throw) this.startThrow();
        else if (input.pressed.special) this.startAttack('special');
        else if (input.dashAttack) this.startAttack('dashAttack');
        else if (input.pressed.heavy) this.startAttack(this.crouching ? 'sweep' : this.airborne ? 'heavy' : 'heavy');
        else if (input.pressed.jab) this.startAttack('jab');
        // Uppercut: heavy while holding up (rising). Dash attack: jab right after a dash.
        if (this.state === 'attack' && this.attack && this.attack.key === 'heavy' && input.jump) {
          this.attack = moveByKey(this.id, 'uppercut');
        }
        break;
      }
      case 'jump': {
        this.vx = (input.left ? -1 : input.right ? 1 : 0) * WALK_SPEED * 0.9;
        if (input.pressed.heavy && !this.attack) this.startAttack('heavy');
        break;
      }
      case 'attack': {
        const m = this.attack;
        // Lunge moves carry the fighter forward during startup+active.
        if (m.lunge > 0 && this.stateFrame <= m.startup + m.active) {
          this.vx = this.facing * m.lunge;
        } else if (this.stateFrame >= m.startup + m.active) {
          this.vx = 0;
        }
        if (this.stateFrame >= m.startup + m.active + m.recovery) {
          this.attack = null;
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      case 'feint': {
        if (this.stateFrame >= FEINT.startup + FEINT.recovery) {
          this.attack = null;
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      case 'hitstun': {
        this.vx *= 0.82;
        if (this.stateFrame >= 12) { this.state = 'idle'; this.stateFrame = 0; }
        break;
      }
      case 'blockstun': {
        this.vx *= 0.8;
        if (this.stateFrame >= 8) { this.state = 'idle'; this.stateFrame = 0; }
        break;
      }
      case 'launched': {
        if (this.y >= GROUND_Y && this.vy >= 0) {
          this.y = GROUND_Y;
          this.vy = 0;
          this.airborne = false;
          this.landSquash = 4;
          this.state = 'down';
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;
      }
      case 'down': {
        this.vx *= 0.85;
        if (this.stateFrame >= 30) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.invuln = 20;
        }
        break;
      }
      case 'ko':
      case 'win':
      case 'throw':
        break;
      default:
        break;
    }

    // Physics.
    if (this.airborne) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        if (this.vy > 6) this.landSquash = 4; // hard landing -> squash
        this.y = GROUND_Y;
        this.vy = 0;
        this.airborne = false;
        if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; }
      }
    }
    this.x += this.vx;
    if (this.x < 90) this.x = 90;
    if (this.x > 1190) this.x = 1190;
  }
}
