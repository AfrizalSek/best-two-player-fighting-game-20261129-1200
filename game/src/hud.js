// hud.js — health bars, meter, timer, round pips, banners, and the
// title / fighter-select screens. One job: everything that frames the fight.

import { MAX_HP, MAX_METER, VIEW_W } from './config.js';
import { MOVE_LIST } from './moves.js';

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = '#0a0605';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2a12';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#fff2b0');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

export function drawHUD(ctx, p1, p2, timerSeconds, round) {
  const bw = 480;
  const by = 44;
  // P1 health (drains right to left), P2 health (drains left to right).
  bar(ctx, 40, by, bw, 26, p1.hp / MAX_HP, '#e63b2e', true);
  bar(ctx, VIEW_W - 40 - bw, by, bw, 26, p2.hp / MAX_HP, '#e63b2e', false);
  // Names + round pips.
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = p1.def.glow;
  ctx.fillText(p1.def.name, 44, by + 52);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.def.glow;
  ctx.fillText(p2.def.name, VIEW_W - 44, by + 52);
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#f2b705' : '#3a2a12';
    ctx.beginPath();
    ctx.arc(52 + i * 22, by + 66, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#f2b705' : '#3a2a12';
    ctx.beginPath();
    ctx.arc(VIEW_W - 52 - i * 22, by + 66, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Meter bars.
  bar(ctx, 40, by + 84, bw, 12, p1.meter / MAX_METER, '#f2b705', true);
  bar(ctx, VIEW_W - 40 - bw, by + 84, bw, 12, p2.meter / MAX_METER, '#f2b705', false);
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('METER — special costs 50', 44, by + 112);
  ctx.textAlign = 'right';
  ctx.fillText('METER — special costs 50', VIEW_W - 44, by + 112);
  // Timer + round, centre.
  ctx.fillStyle = '#1c1206';
  ctx.fillRect(VIEW_W / 2 - 46, by - 8, 92, 66);
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW_W / 2 - 46, by - 8, 92, 66);
  ctx.textAlign = 'center';
  ctx.fillStyle = timerSeconds <= 10 ? '#ff5c4d' : '#fff2b0';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(String(Math.max(0, timerSeconds)), VIEW_W / 2, by + 30);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`ROUND ${round}`, VIEW_W / 2, by + 50);
}

export function drawBanner(ctx, text, sub, color = '#f2b705') {
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#000';
  ctx.strokeText(text, VIEW_W / 2, 340);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, 340);
  if (sub) {
    ctx.font = 'bold 26px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#000';
    ctx.strokeText(sub, VIEW_W / 2, 388);
    ctx.fillStyle = '#fff2b0';
    ctx.fillText(sub, VIEW_W / 2, 388);
  }
}

function fighterCard(ctx, x, y, w, def, selected, cursor) {
  ctx.fillStyle = selected ? '#241708' : '#120c08';
  ctx.fillRect(x, y, w, 300);
  ctx.strokeStyle = cursor ? def.rim : '#5a451a';
  ctx.lineWidth = cursor ? 5 : 2;
  ctx.strokeRect(x, y, w, 300);
  // Big silhouette head + crown as the portrait.
  ctx.fillStyle = def.body;
  ctx.strokeStyle = def.rim;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 130, 52, 66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = def.rim;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 44, y + 96);
  ctx.quadraticCurveTo(x + w / 2 - 60, y - 6, x + w / 2, y - 58);
  ctx.quadraticCurveTo(x + w / 2 + 60, y - 6, x + w / 2 + 44, y + 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = def.glow;
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 22, y + 118, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = def.glow;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(def.name, x + w / 2, y + 220);
  ctx.fillStyle = '#fff2b0';
  ctx.font = '18px sans-serif';
  ctx.fillText(def.title, x + w / 2, y + 248);
  ctx.fillStyle = def.accent;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(def.style, x + w / 2, y + 274);
}

export function drawTitle(ctx, mode) {
  ctx.textAlign = 'center';
  // Dark panel behind the text so it reads over the puppets.
  ctx.fillStyle = 'rgba(6,4,9,0.72)';
  ctx.fillRect(150, 280, 980, 290);
  ctx.strokeStyle = 'rgba(242,183,5,0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(150, 280, 980, 290);
  ctx.fillStyle = '#f2b705';
  ctx.font = 'bold 96px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#000';
  ctx.strokeText('WAYANG CLASH', VIEW_W / 2, 190);
  ctx.fillText('WAYANG CLASH', VIEW_W / 2, 190);
  ctx.fillStyle = '#fff2b0';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('DUEL OF SHADOWS — a two-player fighting game', VIEW_W / 2, 240);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffd94d';
  const lines = [
    '1 / 2 / 3 — VS CPU (Easy / Normal / Hard)      4 — 2 PLAYERS',
    'P1: A D move · W jump · S block · F jab · G heavy · H special · V throw · B feint',
    'P2: ← → move · ↑ jump · ↓ block · , jab · . heavy · / special · M throw · N feint',
    'Up + Heavy = uppercut (anti-air) · Down + Heavy = sweep (beats standing block)',
    'Double-tap ← → to dash, then jab = dash attack · R = rematch · P = pause',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 320 + i * 34));
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '18px sans-serif';
  ctx.fillText('7 moves per fighter · frame data on the select screen · best of 3 · 60 second rounds', VIEW_W / 2, 540);
  ctx.fillStyle = '#f2b705';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(mode === 'title' ? 'PRESS 1–4 TO BEGIN' : 'PRESS ENTER', VIEW_W / 2, 600);
}

export function drawSelect(ctx, p1Choice, p2Choice, turn, fighters) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2b705';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(turn === 0 ? 'PLAYER 1 — CHOOSE YOUR PUPPET' : 'PLAYER 2 — CHOOSE YOUR PUPPET', VIEW_W / 2, 110);
  const ids = ['aruna', 'bayu'];
  ids.forEach((id, i) => {
    const x = 340 + i * 300;
    const cursor = (turn === 0 ? p1Choice : p2Choice) === i;
    fighterCard(ctx, x, 150, 260, fighters[id], false, cursor);
  });
  // Frame data of the highlighted fighter.
  const selId = ids[turn === 0 ? p1Choice : p2Choice];
  const moves = MOVE_LIST[selId];
  ctx.fillStyle = '#fff2b0';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${fighters[selId].name} — FRAME DATA (startup / active / recovery · range · damage)`, VIEW_W / 2, 486);
  ctx.font = '17px monospace';
  moves.forEach((m, i) => {
    ctx.fillText(`${m.name.padEnd(14, ' ')} ${m.startup}/${m.active}/${m.recovery} · ${String(m.range).padStart(3, ' ')} · ${m.damage} · ${m.type}`, VIEW_W / 2, 512 + i * 22);
  });
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '18px sans-serif';
  ctx.fillText('A / D or ← / → to choose · F or , to confirm', VIEW_W / 2, 678);
}
