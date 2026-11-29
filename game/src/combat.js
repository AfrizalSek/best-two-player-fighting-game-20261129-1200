// combat.js — hit resolution, projectiles, rounds, timer, hitstop, KO slow-mo.
// The referee: it reads both fighters and the effects bus, and decides.

import { GROUND_Y, MAX_HP, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';

export class Projectile {
  constructor(x, y, dir, damage, owner, color) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.damage = damage;
    this.owner = owner;
    this.color = color;
    this.speed = 9;
    this.r = 16;
    this.dead = false;
    this.hitDone = false;
  }

  update() {
    this.x += this.dir * this.speed;
    if (this.x < -40 || this.x > 1320) this.dead = true;
  }

  box() {
    return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 };
  }
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Combat {
  constructor(p1, p2, effects, audio) {
    this.p1 = p1;
    this.p2 = p2;
    this.effects = effects;
    this.audio = audio;
    this.projectiles = [];
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.winner = null;
    this.hitstop = 0;
    this.slowmo = 0;
    this.roundWinner = null;
  }

  resetRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.projectiles = [];
    this.timer = ROUND_TIME * 60;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.hitstop = 0;
    this.slowmo = 0;
    this.roundWinner = null;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.resetRound();
  }

  // Block rules: holding away blocks mid always; low beats standing block;
  // overhead beats crouch block; throw beats every block.
  isBlocked(defender, move) {
    if (!defender.blocking || defender.airborne) return false;
    if (move.type === 'throw') return false;
    if (move.type === 'low') return defender.crouching;
    return true; // mid blocked standing or crouching
  }

  resolveHit(attacker, defender, move) {
    if (defender.invuln > 0) return;
    const blocked = this.isBlocked(defender, move);
    const result = defender.takeHit(move, attacker, blocked);
    if (result === 'miss') return;
    const hb = defender.hurtbox();
    const hx = hb.x + hb.w / 2;
    const hy = hb.y + hb.h * 0.35;
    if (blocked) {
      this.effects.blockSpark(hx, hy, attacker.facing);
      this.effects.damageNumber(hx, hy - 30, 1, '#7fb7ff');
      this.audio.play('block');
      this.hitstop = Math.max(this.hitstop, 2);
    } else {
      this.effects.hitSpark(hx, hy, attacker.def.glow, move.damage);
      this.effects.damageNumber(hx, hy - 30, move.damage, '#ffd94d');
      this.effects.shake(Math.min(9, 3 + move.damage * 0.4));
      this.audio.play(move.damage >= 12 ? 'heavy' : 'hit');
      this.hitstop = Math.max(this.hitstop, move.hitstop);
      attacker.gainMeter(8);
      if (move.launch !== 0 || move.type === 'low') {
        this.effects.dust(defender.x, GROUND_Y);
      }
    }
    if (defender.hp <= 0) this.endRound(attacker, defender);
  }

  // One tick of combat. Returns nothing; mutates fighters/effects.
  update() {
    this.phaseFrame++;
    if (this.hitstop > 0) {
      this.hitstop--;
      return; // frozen: nobody moves during hitstop
    }
    if (this.phase === 'intro') {
      if (this.phaseFrame > 90) { this.phase = 'fight'; this.phaseFrame = 0; }
      return;
    }
    if (this.phase === 'roundEnd') {
      if (this.phaseFrame > 150) {
        if (this.winner) { this.phase = 'matchEnd'; this.phaseFrame = 0; }
        else { this.round++; this.resetRound(); }
      }
      return;
    }
    if (this.phase === 'matchEnd') return;

    // Timer.
    this.timer--;
    if (this.timer <= 0) {
      const a = this.p1.hp >= this.p2.hp ? this.p1 : this.p2;
      const b = a === this.p1 ? this.p2 : this.p1;
      this.endRound(a, b, true);
      return;
    }

    // Melee hitboxes.
    for (const [atk, def] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (atk.state !== 'attack' || !atk.attack) continue;
      const move = atk.attack;
      // Throw: connects on its active frames if the victim is close and grounded.
      if (move.type === 'throw') {
        const f = atk.stateFrame;
        if (f >= move.startup && f < move.startup + move.active && !atk.hitLanded) {
          const dist = Math.abs(atk.x - def.x);
          if (dist <= move.range + 20 && !def.airborne && def.invuln <= 0) {
            atk.hitLanded = true;
            def.state = 'down';
            def.stateFrame = 0;
            def.hp = Math.max(0, def.hp - move.damage);
            def.meter = Math.min(100, def.meter + 6);
            this.effects.hitSpark(def.x, def.y - 150, atk.def.glow, move.damage);
            this.effects.damageNumber(def.x, def.y - 200, move.damage, '#ffd94d');
            this.effects.shake(7);
            this.audio.play('throw');
            this.hitstop = Math.max(this.hitstop, move.hitstop);
            atk.gainMeter(8);
            if (def.hp <= 0) this.endRound(atk, def);
          }
        }
        continue;
      }
      // Projectile special: spawn once at the end of startup.
      if (move.projectile) {
        if (atk.stateFrame === move.startup && !atk.hitLanded) {
          atk.hitLanded = true;
          this.projectiles.push(new Projectile(atk.x + atk.facing * 60, atk.y - 190, atk.facing, move.damage, atk, atk.def.glow));
          this.audio.play('special');
          this.effects.ring(atk.x + atk.facing * 60, atk.y - 190, atk.def.glow);
        }
        continue;
      }
      const box = atk.hitbox();
      if (!box) continue;
      if (atk.hitLanded && atk.hitsDone >= move.hits) continue;
      if (overlap(box, def.hurtbox())) {
        atk.hitLanded = true;
        atk.hitsDone++;
        this.resolveHit(atk, def, move);
        // Multi-hit special: allow the next hit a few frames later.
        if (move.hits > 1 && atk.hitsDone < move.hits) {
          atk.hitLanded = false;
        }
      }
    }

    // Projectiles move and hit.
    for (const pr of this.projectiles) {
      pr.update();
      if (pr.dead || pr.hitDone) continue;
      for (const def of [this.p1, this.p2]) {
        if (def === pr.owner) continue;
        if (overlap(pr.box(), def.hurtbox())) {
          pr.hitDone = true;
          pr.dead = true;
          const fake = { damage: pr.damage, hitstop: 7, knockback: 6, launch: 0, type: 'mid' };
          this.resolveHit(pr.owner, def, fake);
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);

    // Body push-apart so fighters never overlap.
    const a = this.p1;
    const b = this.p2;
    const dist = b.x - a.x;
    const minDist = 64;
    if (Math.abs(dist) < minDist && a.state !== 'down' && b.state !== 'down') {
      const push = (minDist - Math.abs(dist)) / 2;
      const dir = dist >= 0 ? 1 : -1;
      if (a.x - push >= 90) a.x -= push * dir;
      if (b.x + push <= 1190) b.x += push * dir;
    }
  }

  endRound(winner, loser, timeout = false) {
    if (this.phase !== 'fight') return;
    this.roundWinner = winner;
    winner.roundsWon++;
    loser.state = 'ko';
    loser.stateFrame = 0;
    loser.vx = 0;
    winner.state = 'win';
    winner.stateFrame = 0;
    winner.vx = 0;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.slowmo = 50;
    this.effects.shake(10);
    this.effects.dust(loser.x, GROUND_Y);
    this.audio.play('ko');
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winner;
    }
  }
}
