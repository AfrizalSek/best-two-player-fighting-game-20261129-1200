// render.js — draws the stage, the shadow puppets, projectiles, particles.
// One job: everything the eye sees except the HUD (hud.js) and text banners.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

// ---- puppet poses ---------------------------------------------------------
// A pose is joint angles in radians plus lean. The renderer turns a pose
// into limbs. Each attack move maps its phase to a pose below.

function basePose(f) {
  const t = f.walkPhase;
  const br = Math.sin((f.animTime || 0) * 0.05); // idle breathing, ±1
  return {
    lean: 0.08, headTilt: br * 0.04,
    shoulderF: -0.5 + Math.sin(t) * 0.12 + br * 0.05, elbowF: -0.9,
    shoulderB: 0.4 - Math.sin(t) * 0.12 - br * 0.05, elbowB: -1.1,
    hipF: -0.25 + Math.sin(t) * 0.35, kneeF: 0.5 + Math.max(0, Math.sin(t)) * 0.4,
    hipB: 0.25 - Math.sin(t) * 0.35, kneeB: 0.4 + Math.max(0, -Math.sin(t)) * 0.4,
    crouch: 0, bob: br * 3,
  };
}

function poseFor(f) {
  const p = basePose(f);
  const m = f.attack;
  const fr = f.stateFrame;
  switch (f.state) {
    case 'walk':
      p.hipF = -0.25 + Math.sin(f.walkPhase) * 0.5;
      p.hipB = 0.25 - Math.sin(f.walkPhase) * 0.5;
      p.kneeF = 0.5 + Math.max(0, Math.sin(f.walkPhase)) * 0.6;
      p.kneeB = 0.5 + Math.max(0, -Math.sin(f.walkPhase)) * 0.6;
      p.lean = 0.16; // lean into the walk
      p.bob = Math.abs(Math.sin(f.walkPhase)) * 4; // rise as the legs pass
      p.shoulderF = -0.5 + Math.sin(f.walkPhase) * 0.4; // arms counter-swing
      p.shoulderB = 0.4 - Math.sin(f.walkPhase) * 0.4;
      break;
    case 'jump':
      p.hipF = -1.1; p.kneeF = 1.4; p.hipB = 0.5; p.kneeB = 1.2;
      p.shoulderF = -2.4; p.elbowF = -0.4; p.shoulderB = -2.0; p.elbowB = -0.5;
      break;
    case 'crouch':
      p.crouch = 1;
      p.hipF = -1.2; p.kneeF = 1.9; p.hipB = 0.9; p.kneeB = 1.8;
      p.shoulderF = -0.9; p.elbowF = -1.4; p.shoulderB = -0.6; p.elbowB = -1.5;
      p.lean = 0.25;
      break;
    case 'block':
      p.shoulderF = -1.5; p.elbowF = -2.0; p.shoulderB = -1.2; p.elbowB = -2.2;
      p.lean = -0.12; p.headTilt = -0.1;
      break;
    case 'blockstun': {
      // Was falling through to the idle pose (a visible snap). Hold the guard
      // and wobble it, decaying over the 8 stun frames.
      const wob = Math.max(0, 1 - fr / 8);
      p.shoulderF = -1.5; p.elbowF = -2.0; p.shoulderB = -1.2; p.elbowB = -2.2;
      p.lean = -0.12 - Math.sin(fr * 1.1) * 0.06 * wob;
      p.headTilt = -0.1 + Math.sin(fr * 1.4) * 0.06 * wob;
      break;
    }
    case 'hitstun': {
      const wob = Math.max(0, 1 - fr / 12);
      p.lean = -0.35 + Math.sin(fr * 1.3) * 0.07 * wob;
      p.headTilt = -0.3 + Math.sin(fr * 1.7) * 0.08 * wob;
      p.shoulderF = 0.6; p.elbowF = -0.5; p.shoulderB = 0.9; p.elbowB = -0.4;
      break;
    }
    case 'launched':
      p.lean = -0.5; p.headTilt = -0.4;
      p.shoulderF = -2.6; p.elbowF = -0.3; p.shoulderB = -2.2; p.elbowB = -0.3;
      p.hipF = -0.9; p.kneeF = 1.1; p.hipB = 0.7; p.kneeB = 1.0;
      break;
    case 'down':
    case 'ko':
      p.lean = 0; p.crouch = 0;
      break;
    case 'win':
      p.shoulderF = -2.9; p.elbowF = -0.2; p.shoulderB = 0.3; p.elbowB = -0.6;
      p.lean = -0.1; p.headTilt = -0.15;
      break;
    case 'attack':
    case 'feint': {
      if (!m) break;
      const total = m.startup + m.active + m.recovery;
      const phase = fr < m.startup ? 'wind' : fr < m.startup + m.active ? 'hit' : 'back';
      const wind = phase === 'wind';
      const hit = phase === 'hit';
      switch (m.key) {
        case 'jab':
        case 'heavy':
          p.shoulderF = hit ? -1.55 : wind ? -0.2 : -0.7;
          p.elbowF = hit ? -0.05 : wind ? -1.6 : -0.9;
          p.lean = hit ? 0.3 : wind ? -0.1 : 0.1;
          break;
        case 'uppercut':
          p.shoulderF = hit ? -2.6 : wind ? 0.4 : -0.5;
          p.elbowF = hit ? -0.2 : wind ? -1.8 : -0.9;
          p.lean = hit ? -0.15 : 0.15;
          p.hipF = hit ? -0.9 : -0.25;
          break;
        case 'sweep':
          p.crouch = 0.8;
          p.hipF = hit ? -1.7 : wind ? -0.6 : -0.4;
          p.kneeF = hit ? 0.3 : 1.2;
          p.lean = 0.35;
          p.shoulderF = hit ? 0.5 : -0.5;
          break;
        case 'dashAttack':
          p.lean = hit ? 0.5 : 0.3;
          p.shoulderF = hit ? -1.4 : -0.6;
          p.elbowF = -0.2;
          p.hipF = -0.9; p.kneeF = 0.6; p.hipB = 0.8; p.kneeB = 0.9;
          break;
        case 'throw':
          p.shoulderF = hit ? -1.5 : -0.4;
          p.shoulderB = hit ? -1.5 : -0.4;
          p.elbowF = hit ? -0.3 : -1.2;
          p.elbowB = hit ? -0.3 : -1.2;
          p.lean = 0.25;
          break;
        case 'special':
          if (f.id === 'aruna') {
            p.shoulderF = hit ? -1.9 : wind ? -0.6 : -1.0;
            p.elbowF = -0.4;
            p.shoulderB = -0.8; p.elbowB = -0.6;
            p.lean = hit ? 0.25 : 0;
          } else {
            p.lean = hit ? 0.55 : 0.3;
            p.shoulderF = hit ? -1.6 : -0.5;
            p.elbowF = -0.15;
            p.hipF = -1.0; p.kneeF = 0.5; p.hipB = 0.9; p.kneeB = 0.8;
          }
          break;
        default:
          break;
      }
      break;
    }
    default:
      break;
  }
  return p;
}

// ---- puppet drawing -------------------------------------------------------

function limb(ctx, x0, y0, ang, len, w, rim, body) {
  const x1 = x0 + Math.cos(ang) * len;
  const y1 = y0 + Math.sin(ang) * len;
  ctx.lineCap = 'round';
  ctx.strokeStyle = rim;
  ctx.lineWidth = w + 5;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = body;
  ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  return { x: x1, y: y1 };
}

// ---- pose smoothing -------------------------------------------------------
// Poses used to snap between states (idle -> attack -> idle in one frame),
// which read as stiff. The displayed pose now eases toward the target pose
// every frame: fast into a hit (punchy), slow out of recovery (follow-
// through), medium everywhere else. The first render snaps, so staged
// screenshots stay exact.
const POSE_KEYS = ['lean', 'headTilt', 'shoulderF', 'elbowF', 'shoulderB', 'elbowB', 'hipF', 'kneeF', 'hipB', 'kneeB', 'crouch', 'bob'];

function blendRate(f) {
  if (f.state === 'attack' || f.state === 'feint') {
    const m = f.attack;
    if (m) {
      if (f.stateFrame < m.startup) return 0.45; // wind-up eases in
      if (f.stateFrame < m.startup + m.active) return 0.85; // hit snaps out
      return 0.18; // recovery drifts back — follow-through
    }
    return 0.4;
  }
  if (f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'launched') return 0.7;
  if (f.state === 'walk') return 0.6;
  return 0.4;
}

function smoothPose(f, target) {
  if (!f._pose) { f._pose = { ...target }; return f._pose; }
  const rate = blendRate(f);
  const p = f._pose;
  for (const k of POSE_KEYS) {
    const tv = target[k] ?? 0;
    const cv = p[k] ?? tv;
    p[k] = cv + (tv - cv) * rate;
  }
  return p;
}

function drawPuppet(ctx, f) {
  const def = f.def;
  const p = smoothPose(f, poseFor(f));
  const bobY = p.bob || 0;
  const crouchDrop = p.crouch * 70;
  const hipY = f.y - 165 + crouchDrop - bobY;
  const shoulderY = f.y - 258 + crouchDrop * 0.9 - bobY;
  const headY = f.y - 296 + crouchDrop * 0.9 - bobY;
  ctx.save();
  ctx.translate(f.x, 0);
  ctx.scale(f.facing, 1);
  // Scale the puppet up around its feet so fighters read BIG in frame.
  ctx.translate(0, f.y);
  ctx.scale(1.22, 1.22);
  ctx.translate(0, -f.y);
  // Squash & stretch around the feet: stretch while rising, squash on landing.
  let sqY = 1, sqX = 1;
  if (f.state !== 'down' && f.state !== 'ko') {
    if (f.landSquash > 0) { sqY = 0.86; sqX = 1.14; }
    else if (f.state === 'jump' && f.vy < -2) { sqY = 1.07; sqX = 0.95; }
    else if (f.state === 'crouch') { sqY = 0.96; sqX = 1.04; }
  }
  ctx.translate(0, f.y);
  ctx.scale(sqX, sqY);
  ctx.translate(0, -f.y);

  // Shadow on the ground (drawn before any lying-down rotation).
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, f.y + 6, 95, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lying down (down / ko): rotate the whole puppet flat on the ground.
  if (f.state === 'down' || f.state === 'ko') {
    ctx.translate(0, f.y - 26);
    ctx.rotate(-Math.PI / 2 + 0.12);
    ctx.translate(0, -(f.y - 26));
  }

  const leanShift = Math.sin(p.lean) * 60;
  const hipX = leanShift * 0.4;
  const shX = leanShift;

  // Back leg (hip -> knee -> foot).
  const hipB = limb(ctx, hipX, hipY, Math.PI / 2 + p.hipB, 78, 22, def.rim, def.body);
  limb(ctx, hipB.x, hipB.y, Math.PI / 2 + p.hipB - p.kneeB + 0.5, 72, 18, def.rim, def.body);
  // Back arm (shoulder -> elbow -> hand).
  const shB = limb(ctx, shX, shoulderY, Math.PI / 2 + p.shoulderB, 66, 17, def.rim, def.body);
  limb(ctx, shB.x, shB.y, Math.PI / 2 + p.shoulderB - p.elbowB + 0.4, 60, 14, def.rim, def.body);

  // Kain (sarong): trapezoid from waist to knees, cloth colour with gold hem.
  ctx.fillStyle = def.cloth;
  ctx.beginPath();
  ctx.moveTo(hipX - 34, hipY - 8);
  ctx.lineTo(hipX + 34, hipY - 8);
  ctx.lineTo(hipX + 26, hipY + 78 - crouchDrop * 0.5);
  ctx.lineTo(hipX - 26, hipY + 78 - crouchDrop * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = def.rim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hipX - 26, hipY + 76 - crouchDrop * 0.5);
  ctx.lineTo(hipX + 26, hipY + 76 - crouchDrop * 0.5);
  ctx.stroke();

  // Torso: tapered, body colour with rim outline.
  ctx.fillStyle = def.body;
  ctx.strokeStyle = def.rim;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hipX - 30, hipY);
  ctx.quadraticCurveTo(hipX - 40, (hipY + shoulderY) / 2, shX - 26, shoulderY);
  ctx.lineTo(shX + 26, shoulderY);
  ctx.quadraticCurveTo(hipX + 40, (hipY + shoulderY) / 2, hipX + 30, hipY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Chest ornament: gold sun disc + diagonal sash.
  ctx.fillStyle = def.glow;
  ctx.beginPath();
  ctx.arc(shX, shoulderY + 34, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.rim;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(hipX - 28, hipY - 4);
  ctx.lineTo(shX + 24, shoulderY + 6);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Front leg.
  const hipF = limb(ctx, hipX, hipY, Math.PI / 2 + p.hipF, 82, 23, def.rim, def.body);
  limb(ctx, hipF.x, hipF.y, Math.PI / 2 + p.hipF - p.kneeF + 0.5, 76, 19, def.rim, def.body);
  // Front arm.
  const shF = limb(ctx, shX, shoulderY, Math.PI / 2 + p.shoulderF, 70, 18, def.rim, def.body);
  const handF = limb(ctx, shF.x, shF.y, Math.PI / 2 + p.shoulderF - p.elbowF + 0.4, 64, 15, def.rim, def.body);
  // Fist: gold knuckle.
  ctx.fillStyle = def.glow;
  ctx.beginPath();
  ctx.arc(handF.x, handF.y, 9, 0, Math.PI * 2);
  ctx.fill();

  // Head: wayang profile — tall crown (gelung) + face.
  const hx = shX + 6 + Math.sin(p.headTilt) * 10;
  const hy = headY + Math.sin(p.headTilt) * 6;
  // Crown: tall gold flame shape.
  ctx.fillStyle = def.rim;
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy + 6);
  ctx.quadraticCurveTo(hx - 26, hy - 52, hx - 2, hy - 78);
  ctx.quadraticCurveTo(hx + 8, hy - 40, hx + 18, hy + 6);
  ctx.closePath();
  ctx.fill();
  // Face: dark profile with gold eye.
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.ellipse(hx + 2, hy, 17, 24, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.rim;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = def.glow;
  ctx.beginPath();
  ctx.ellipse(hx + 9, hy - 4, 3.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Long nose line, wayang style.
  ctx.strokeStyle = def.rim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx + 14, hy - 6);
  ctx.lineTo(hx + 24, hy + 8);
  ctx.stroke();

  ctx.restore();
}

// ---- stage ----------------------------------------------------------------

export function drawStage(ctx, frame) {
  // Kelir (screen): deep indigo to dark maroon.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0d0a1e');
  sky.addColorStop(0.55, '#1a0d1c');
  sky.addColorStop(1, '#241016');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Gunungan (mountain-leaf motif) silhouette, slim arch centre back.
  ctx.fillStyle = '#150d1d';
  ctx.beginPath();
  ctx.moveTo(640, 140);
  ctx.quadraticCurveTo(730, 300, 745, 620);
  ctx.lineTo(535, 620);
  ctx.quadraticCurveTo(550, 300, 640, 140);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,183,5,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 200);
  ctx.quadraticCurveTo(700, 340, 710, 620);
  ctx.moveTo(640, 200);
  ctx.quadraticCurveTo(580, 340, 570, 620);
  ctx.stroke();

  // Gold moon behind the fight, glowing in front of the gunungan.
  // Placed high so it never sits behind the fighters' heads.
  const moon = ctx.createRadialGradient(640, 175, 30, 640, 175, 190);
  moon.addColorStop(0, 'rgba(242,183,5,0.30)');
  moon.addColorStop(0.6, 'rgba(242,183,5,0.08)');
  moon.addColorStop(1, 'rgba(242,183,5,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(380, 0, 520, 400);
  ctx.fillStyle = '#f2b705';
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(640, 175, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Side curtains (dark red) framing the screen.
  ctx.fillStyle = '#2a0a10';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(120, 0); ctx.lineTo(70, VIEW_H); ctx.lineTo(0, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(VIEW_W, 0); ctx.lineTo(VIEW_W - 120, 0); ctx.lineTo(VIEW_W - 70, VIEW_H); ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(242,183,5,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(120, 0); ctx.lineTo(70, VIEW_H); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(VIEW_W - 120, 0); ctx.lineTo(VIEW_W - 70, VIEW_H); ctx.stroke();

  // Floor: dark boards with a gold line at the ground.
  ctx.fillStyle = '#171019';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.fillStyle = 'rgba(242,183,5,0.12)';
  for (let x = 0; x < VIEW_W; x += 90) {
    ctx.fillRect(x, GROUND_Y + 4, 2, VIEW_H - GROUND_Y - 4);
  }

  // Ornamental top band: gold diamonds.
  ctx.fillStyle = '#1c1206';
  ctx.fillRect(0, 0, VIEW_W, 26);
  ctx.fillStyle = '#f2b705';
  for (let x = 20; x < VIEW_W; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 5); ctx.lineTo(x + 8, 13); ctx.lineTo(x, 21); ctx.lineTo(x - 8, 13);
    ctx.closePath(); ctx.fill();
  }

  // Drifting dust motes for atmosphere.
  ctx.fillStyle = 'rgba(255,217,77,0.25)';
  for (let i = 0; i < 14; i++) {
    const mx = (i * 173 + frame * 0.12) % VIEW_W;
    const my = 120 + ((i * 97) % 380) + Math.sin(frame * 0.01 + i) * 8;
    ctx.beginPath();
    ctx.arc(mx, my, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- projectiles, particles, numbers --------------------------------------

export function drawProjectiles(ctx, projectiles) {
  for (const pr of projectiles) {
    const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 34);
    g.addColorStop(0, '#fff6c9');
    g.addColorStop(0.4, pr.color);
    g.addColorStop(1, 'rgba(230,59,46,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawParticles(ctx, effects) {
  for (const p of effects.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
      ctx.stroke();
    } else if (p.kind === 'star') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      const r = p.size * (1.6 - a * 0.6);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + 0.4;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(ang) * r, p.y + Math.sin(ang) * r);
      }
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const n of effects.numbers) {
    const a = Math.max(0, n.life / n.maxLife);
    ctx.globalAlpha = a;
    ctx.font = 'bold 30px sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#000';
    ctx.strokeText(String(n.value), n.x, n.y);
    ctx.fillStyle = n.color;
    ctx.fillText(String(n.value), n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

export function drawFighters(ctx, p1, p2) {
  // Farther fighter first (both on the ground line, so order barely matters).
  drawPuppet(ctx, p1);
  drawPuppet(ctx, p2);
}
