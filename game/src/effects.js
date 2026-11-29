// effects.js — particles, floating damage numbers, screen shake.
// One job: juice. The combat code calls these; render draws them.

export class Effects {
  constructor() {
    this.particles = [];
    this.numbers = [];
    this.shakeMag = 0;
    this.flash = 0;
  }

  hitSpark(x, y, color, damage) {
    const n = 10 + Math.min(14, damage);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 7;
      this.particles.push({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 14 + Math.random() * 10, maxLife: 24, color, size: 2 + Math.random() * 3,
      });
    }
    this.particles.push({ kind: 'star', x, y, vx: 0, vy: 0, life: 10, maxLife: 10, color, size: 26 + damage * 2 });
  }

  blockSpark(x, y) {
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const sp = 3 + Math.random() * 5;
      this.particles.push({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 12 + Math.random() * 6, maxLife: 18, color: '#7fb7ff', size: 3 + Math.random() * 2,
      });
    }
    this.particles.push({ kind: 'star', x, y, vx: 0, vy: 0, life: 12, maxLife: 12, color: '#bcd8ff', size: 34 });
  }

  dust(x, y) {
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 70, y: y - Math.random() * 8,
        vx: (Math.random() - 0.5) * 3, vy: -0.5 - Math.random() * 1.5,
        life: 20 + Math.random() * 12, maxLife: 32, color: '#8a7a5a', size: 4 + Math.random() * 5,
      });
    }
  }

  ring(x, y, color) {
    this.particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 18, maxLife: 18, color, size: 8 });
  }

  damageNumber(x, y, value, color) {
    this.numbers.push({ x, y, value, color, life: 30, maxLife: 30 });
  }

  shake(mag) {
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  update() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.25;
      if (p.kind === 'dust') { p.vy *= 0.96; p.vx *= 0.96; }
      if (p.kind === 'ring') p.size += 6;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const n of this.numbers) {
      n.y -= 1.6;
      n.life--;
    }
    this.numbers = this.numbers.filter((n) => n.life > 0);
    this.shakeMag *= 0.85;
    if (this.shakeMag < 0.3) this.shakeMag = 0;
    if (this.flash > 0) this.flash--;
  }

  offset() {
    if (this.shakeMag <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shakeMag * 2,
      y: (Math.random() - 0.5) * this.shakeMag * 2,
    };
  }
}
