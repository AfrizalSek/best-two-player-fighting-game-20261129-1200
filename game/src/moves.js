// moves.js — the frame data. Every move is data: startup / active / recovery
// in frames (60 fps), reach in pixels, damage, hitstop, knockback, type.
// Frame data is shown in-game on the move-list screen and in the README.
// Types: mid (blocked standing or crouching), low (beats standing block,
// loses to crouch block), overhead (beats crouch block), throw (unblockable).

// Shared shape of one move:
// { key, name, startup, active, recovery, range, damage, hitstop, knockback,
//   type, meter, launch, lunge, projectile, hits, desc }

export const MOVE_LIST = {
  aruna: [
    { key: 'jab', name: 'Tepis', startup: 4, active: 3, recovery: 8, range: 78, damage: 5, hitstop: 3, knockback: 2, type: 'mid', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Quick palm strike. Your fastest button.' },
    { key: 'heavy', name: 'Sabet', startup: 11, active: 4, recovery: 16, range: 96, damage: 10, hitstop: 5, knockback: 5, type: 'mid', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Wide elbow slash. Big damage, big recovery.' },
    { key: 'uppercut', name: 'Tanduk Langit', startup: 9, active: 5, recovery: 18, range: 70, damage: 11, hitstop: 6, knockback: 4, type: 'mid', meter: 0, launch: -11, lunge: 0, projectile: false, hits: 1, desc: 'Rising horn strike. Launches. Anti-air.' },
    { key: 'sweep', name: 'Sapuan', startup: 10, active: 4, recovery: 18, range: 105, damage: 8, hitstop: 5, knockback: 4, type: 'low', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Low leg sweep. Beats standing block, knocks down.' },
    { key: 'dashAttack', name: 'Tubruk', startup: 8, active: 4, recovery: 14, range: 110, damage: 9, hitstop: 5, knockback: 6, type: 'mid', meter: 0, launch: 0, lunge: 7, projectile: false, hits: 1, desc: 'Shoulder charge. Dash + jab. Closes distance.' },
    { key: 'throw', name: 'Rangkul', startup: 5, active: 2, recovery: 20, range: 72, damage: 12, hitstop: 6, knockback: 3, type: 'throw', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Close grab. Unblockable. Whiffs at range.' },
    { key: 'special', name: 'Sinar Aruna', startup: 14, active: 1, recovery: 22, range: 0, damage: 14, hitstop: 7, knockback: 6, type: 'projectile', meter: 50, launch: 0, lunge: 0, projectile: true, hits: 1, desc: 'Golden sun orb. Travels full screen. Costs 50 meter.' },
  ],
  bayu: [
    { key: 'jab', name: 'Tusuk', startup: 3, active: 3, recovery: 7, range: 72, damage: 4, hitstop: 3, knockback: 2, type: 'mid', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Fastest jab in the game. Poke and pressure.' },
    { key: 'heavy', name: 'Hantam', startup: 13, active: 5, recovery: 19, range: 100, damage: 13, hitstop: 6, knockback: 7, type: 'mid', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Heavy overhead fist. Slow, huge damage.' },
    { key: 'uppercut', name: 'Badai Naik', startup: 8, active: 6, recovery: 20, range: 74, damage: 12, hitstop: 6, knockback: 4, type: 'mid', meter: 0, launch: -12, lunge: 0, projectile: false, hits: 1, desc: 'Rising storm uppercut. Launches. Anti-air.' },
    { key: 'sweep', name: 'Guling', startup: 9, active: 4, recovery: 17, range: 100, damage: 7, hitstop: 5, knockback: 4, type: 'low', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Rolling low kick. Beats standing block, knocks down.' },
    { key: 'dashAttack', name: 'Terjang', startup: 7, active: 5, recovery: 13, range: 120, damage: 10, hitstop: 5, knockback: 7, type: 'mid', meter: 0, launch: 0, lunge: 9, projectile: false, hits: 1, desc: 'Lunging shoulder rush. Longest reach in the game.' },
    { key: 'throw', name: 'Banting', startup: 5, active: 2, recovery: 20, range: 72, damage: 14, hitstop: 6, knockback: 3, type: 'throw', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 1, desc: 'Slam throw. Unblockable. Whiffs at range.' },
    { key: 'special', name: 'Serbuan Bayu', startup: 10, active: 12, recovery: 26, range: 0, damage: 6, hitstop: 6, knockback: 5, type: 'lunge', meter: 50, launch: 0, lunge: 11, projectile: false, hits: 3, desc: 'Three-hit storm rush. Costs 50 meter.' },
  ],
};

// The feint: a fake jab. No hitbox, 10 frames, cancellable into any real move.
// The cheapest depth signal in the game — bait a block, then throw.
export const FEINT = { name: 'Tipu', startup: 4, active: 0, recovery: 6, range: 0, damage: 0, hitstop: 0, knockback: 0, type: 'feint', meter: 0, launch: 0, lunge: 0, projectile: false, hits: 0, desc: 'Fake jab. No hitbox. Bait a block, then throw.' };

export function moveByKey(fighterId, key) {
  return MOVE_LIST[fighterId].find((m) => m.key === key) ?? null;
}

export function frameDataLine(move) {
  return `${move.name} — ${move.startup}/${move.active}/${move.recovery} · range ${move.range} · dmg ${move.damage} · ${move.type}`;
}
