// shots.js — staged screenshot poses. Each shot sets an exact, deterministic
// fight state (positions, health, poses, sparks) and freezes the game, so a
// headless screenshot always shows the same moment. ?shot=cover|special|block|ko

import { moveByKey } from './moves.js';
import { Projectile } from './combat.js';

function setFighter(f, x, state, stateFrame, hp, meter, roundsWon) {
  f.x = x;
  f.y = 620;
  f.state = state;
  f.stateFrame = stateFrame;
  f.hp = hp;
  f.meter = meter;
  f.roundsWon = roundsWon;
  f.vx = 0;
  f.vy = 0;
  f.airborne = false;
  f.crouching = false;
  f.blocking = false;
  f.attack = null;
  f.invuln = 0;
}

export function applyShot(game, name) {
  const { p1, p2, combat, effects } = game;
  combat.phase = 'fight';
  combat.phaseFrame = 0;
  combat.hitstop = 0;
  combat.slowmo = 0;
  game.shotBanner = null;

  if (name === 'cover') {
    // Aruna's golden orb lands on Bayu — big spark, damage number, full HUD.
    combat.round = 2;
    combat.timer = 41 * 60;
    setFighter(p1, 520, 'attack', 16, 72, 55, 1);
    p1.attack = moveByKey('aruna', 'special');
    p1.facing = 1;
    setFighter(p2, 720, 'hitstun', 4, 55, 80, 0);
    p2.facing = -1;
    combat.projectiles = [new Projectile(668, 430, 1, 14, p1, p1.def.glow)];
    effects.hitSpark(688, 430, '#ffd94d', 14);
    effects.damageNumber(688, 380, 14, '#ffd94d');
    effects.shake(6);
  } else if (name === 'special') {
    // Aruna casts mid-screen while Bayu lunges in — both specials visible.
    combat.round = 1;
    combat.timer = 52 * 60;
    setFighter(p1, 380, 'attack', 14, 100, 50, 0);
    p1.attack = moveByKey('aruna', 'special');
    p1.facing = 1;
    setFighter(p2, 900, 'attack', 8, 100, 60, 0);
    p2.attack = moveByKey('bayu', 'dashAttack');
    p2.facing = -1;
    combat.projectiles = [new Projectile(640, 430, 1, 14, p1, p1.def.glow)];
    effects.ring(440, 430, p1.def.glow);
  } else if (name === 'block') {
    // Bayu blocks Aruna's heavy — blue block spark, chip damage 1.
    combat.round = 2;
    combat.timer = 35 * 60;
    setFighter(p1, 520, 'attack', 12, 88, 40, 0);
    p1.attack = moveByKey('aruna', 'heavy');
    p1.facing = 1;
    setFighter(p2, 720, 'block', 3, 92, 65, 1);
    p2.facing = -1;
    p2.blocking = true;
    effects.blockSpark(700, 450);
    effects.damageNumber(700, 400, 1, '#7fb7ff');
  } else if (name === 'ko') {
    // K.O. banner, Bayu down, Aruna in the win pose.
    combat.round = 3;
    combat.timer = 12 * 60;
    setFighter(p1, 480, 'win', 10, 64, 90, 2);
    p1.facing = 1;
    setFighter(p2, 800, 'ko', 20, 0, 30, 1);
    p2.facing = -1;
    effects.dust(800, 620);
    effects.shake(4);
    game.shotBanner = { text: 'K.O.', sub: 'ARUNA WINS THE MATCH' };
  }
}
