// Sifferkong – retro tornklättring. Logisk höjd 256, bredden följer skärmen.
import { makeQuestion } from './questions.js';

export const H = 256;
const FLOORS = [244, 196, 148, 100, 52]; // golvets ovansida, nerifrån och upp
// stegar i andelar av bredden – två per våningsgap, i sicksack
const LADDER_FRACS = [[0.82, 0.18], [0.12, 0.62], [0.8, 0.36], [0.18, 0.66]];
const rnd = (a, b) => a + Math.random() * (b - a);
const clampW = (w) => Math.max(180, Math.min(620, w));

export class Engine {
  constructor(tower, cb, width = 224) {
    this.cb = cb;
    this.tower = tower;
    this.diff = Math.min(5, tower);
    this.W = clampW(width);
    this.ladders = this.makeLadders();
    this.input = { left: false, right: false, up: false, down: false };
    this.player = { x: 16, y: FLOORS[0], floor: 0, climb: null, facing: 1, walk: 0, air: 0, jv: 0 };
    this.barrels = [];
    this.spawnT = 1.2;
    this.spawnEvery = Math.max(3, 5.5 - tower * 0.35);
    this.score = 0; this.combo = 0; this.streak = 0;
    this.firstTry = 0; this.total = 0; this.elapsed = 0;
    this.current = null; this.paused = false; this.grace = 0;
    this.bossDone = false; this.winT = 0; this.wonSent = false;
    this.throwT = 0; this.t = 0;
    this.particles = []; this.floats = [];
    this.stars = this.makeStars();
  }

  makeLadders() {
    return LADDER_FRACS.map((fr) => fr.map((f) => Math.round(Math.max(18, Math.min(this.W - 18, f * this.W)))));
  }

  makeStars() {
    return Array.from({ length: 55 }, (_, i) => ({
      x: (i * 53 + 11) % this.W, y: (i * 97 + 7) % 210, s: i % 3 === 0 ? 2 : 1, p: i * 0.7,
    }));
  }

  setWidth(w) {
    const nw = clampW(w);
    if (Math.abs(nw - this.W) < 1) return;
    this.W = nw;
    this.ladders = this.makeLadders();
    this.stars = this.makeStars();
    const p = this.player;
    p.x = Math.max(8, Math.min(this.W - 8, p.x));
    if (p.climb) p.climb = null;
    for (const b of this.barrels) b.x = Math.max(10, Math.min(this.W - 10, b.x));
  }

  get walkSpeed() { return this.W * 0.33; }
  get barrelSpeed() { return this.W * (0.155 + this.diff * 0.025); }

  emitHud() { this.cb.onHud({ score: this.score, combo: this.combo, diff: this.diff }); }

  burst(x, y, color, n = 14) {
    for (let i = 0; i < n; i++) {
      this.particles.push({ x, y, vx: rnd(-70, 70), vy: rnd(-110, -20), life: rnd(0.4, 0.8), color });
    }
  }

  float(text, x, y, color = '#ffe14d') {
    this.floats.push({ text, x, y, life: 1.1, color });
  }

  ask(barrel) {
    this.paused = true;
    this.current = { barrel, boss: false, attempts: 0, q: makeQuestion(this.diff) };
    this.cb.onQuestion({ ...this.current.q, boss: false });
  }

  askLadder(lx) {
    this.paused = true;
    this.current = { barrel: null, ladder: { lx, fromFloor: this.player.floor }, boss: false, attempts: 0, q: makeQuestion(this.diff) };
    this.cb.onQuestion({ ...this.current.q, boss: false, lock: true });
  }

  askBoss() {
    this.paused = true;
    this.bossDone = true;
    this.current = { barrel: null, boss: true, attempts: 0, q: makeQuestion(Math.min(5, this.diff + 1)) };
    this.cb.onQuestion({ ...this.current.q, boss: true });
  }

  answer(val) {
    const c = this.current;
    if (!c) return null;
    c.attempts++;
    if (val === c.q.answer) {
      this.total++;
      const first = c.attempts === 1;
      if (first) { this.firstTry++; this.combo++; this.streak++; } else { this.combo = 1; this.streak = 0; }
      const points = first ? 100 * Math.min(this.combo, 5) : 50;
      this.score += points;
      if (this.streak >= 3) { this.diff = Math.min(5, this.diff + 1); this.streak = 0; }
      if (c.barrel) {
        this.barrels = this.barrels.filter((b) => b !== c.barrel);
        this.burst(c.barrel.x, c.barrel.y - 6, '#ff9f1c');
      }
      this.float(`+${points}`, this.player.x, this.player.y - 22);
      this.current = null;
      this.grace = 0.9;
      if (c.boss) { this.winT = 0.0001; this.burst(this.W - 28, 44, '#ffe14d', 24); }
      else if (c.ladder) {
        const p = this.player, f = c.ladder.fromFloor;
        p.climb = { lx: c.ladder.lx, topY: FLOORS[f + 1], botY: FLOORS[f], topFloor: f + 1, botFloor: f, auto: true };
        p.x = c.ladder.lx;
        this.paused = false;
      }
      else this.paused = false;
      this.emitHud();
      return { correct: true, points, combo: this.combo, boss: c.boss };
    }
    this.combo = 0; this.streak = 0;
    if (c.attempts >= 3) this.diff = Math.max(1, this.diff - 1);
    this.emitHud();
    return { correct: false, hint: c.q.hint };
  }

  jump() {
    const p = this.player;
    if (this.paused || this.winT || p.climb || p.air > 0) return false;
    p.jv = 132;
    p.air = 0.01;
    this.cb.onJump?.();
    return true;
  }

  tap(x, y) {
    if (this.paused || this.winT) return;
    for (const b of this.barrels) {
      if (Math.abs(x - b.x) < 13 && Math.abs(y - (b.y - 6)) < 15) { this.ask(b); return; }
    }
  }

  update(dt) {
    this.t += dt;
    this.throwT = Math.max(0, this.throwT - dt);
    // partiklar och siffror lever även medan en fråga är öppen
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floats) { f.y -= 22 * dt; f.life -= dt; }
    this.floats = this.floats.filter((f) => f.life > 0);

    if (this.winT) {
      this.winT += dt;
      if (this.winT > 1.5 && !this.wonSent) {
        this.wonSent = true;
        const ratio = this.total ? this.firstTry / this.total : 0;
        this.cb.onWin({
          score: this.score, firstTry: this.firstTry, total: this.total, elapsed: this.elapsed,
          stars: ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1,
        });
      }
      return;
    }
    if (this.paused) return;
    this.elapsed += dt;
    this.grace = Math.max(0, this.grace - dt);

    // nya tunnor från Kong
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.barrels.length < 4) {
      this.spawnT = this.spawnEvery;
      this.throwT = 0.35;
      this.barrels.push({ x: 52, y: FLOORS[4], floor: 4, dir: 1, state: 'roll', seen: {} });
    }

    this.updatePlayer(dt);
    if (this.paused) return; // bossfrågan kan ha öppnats vid toppen
    this.updateBarrels(dt);

    // kollision → frågetunna (hoppar man är man över tunnan)
    if (this.grace <= 0 && this.player.air < 5) {
      const p = this.player;
      for (const b of this.barrels) {
        if (Math.abs(b.x - p.x) < 11 && Math.abs(b.y - p.y) < 15) { this.ask(b); break; }
      }
    }
  }

  updatePlayer(dt) {
    const p = this.player, i = this.input;

    if (p.climb) {
      const c = p.climb;
      if (c.auto) { p.y -= 52 * dt; p.walk += dt * 8; }
      else {
        if (i.up) { p.y -= 52 * dt; p.walk += dt * 8; }
        if (i.down) { p.y += 52 * dt; p.walk += dt * 8; }
      }
      p.x = c.lx;
      if (p.y <= c.topY) {
        p.y = c.topY; p.floor = c.topFloor; p.climb = null;
        if (p.floor === 4 && !this.bossDone) this.askBoss();
      } else if (p.y >= c.botY) {
        p.y = c.botY; p.floor = c.botFloor; p.climb = null;
      } else if (!c.auto && (i.left || i.right) && (p.y - c.topY < 5 || c.botY - p.y < 5)) {
        // kliv av stegen nära ett golv
        if (p.y - c.topY < 5) { p.y = c.topY; p.floor = c.topFloor; }
        else { p.y = c.botY; p.floor = c.botFloor; }
        p.climb = null;
      }
      return;
    }

    const dir = (i.right ? 1 : 0) - (i.left ? 1 : 0);
    if (dir) {
      p.x = Math.max(8, Math.min(this.W - 8, p.x + dir * this.walkSpeed * dt));
      p.facing = dir; p.walk += dt * 10;
    }

    // hopp
    if (p.air > 0) {
      p.air += p.jv * dt;
      p.jv -= 430 * dt;
      if (p.air <= 0) { p.air = 0; p.jv = 0; }
    }

    if (p.air > 0) return;
    if (i.up && p.floor < 4) {
      const lx = this.ladders[p.floor].find((x) => Math.abs(p.x - x) < 9);
      if (lx !== undefined) this.askLadder(lx);
    } else if (i.down && p.floor > 0) {
      const lx = this.ladders[p.floor - 1].find((x) => Math.abs(p.x - x) < 9);
      if (lx !== undefined) {
        p.climb = { lx, topY: FLOORS[p.floor], botY: FLOORS[p.floor - 1], topFloor: p.floor, botFloor: p.floor - 1 };
        p.x = lx;
      }
    }
  }

  updateBarrels(dt) {
    const p = this.player;
    for (const b of this.barrels) {
      if (b.state === 'fall') {
        b.y += 105 * dt;
        const target = FLOORS[b.targetFloor];
        if (b.y >= target) {
          b.y = target; b.floor = b.targetFloor; b.state = 'roll';
          b.dir = Math.random() < 0.6 ? Math.sign(p.x - b.x) || 1 : (Math.random() < 0.5 ? -1 : 1);
        }
        continue;
      }
      b.x += b.dir * this.barrelSpeed * dt;
      if (b.x < 10) { b.x = 10; b.dir = 1; }
      if (b.x > this.W - 10) { b.x = this.W - 10; b.dir = -1; }
      if (b.floor > 0) {
        for (const lx of this.ladders[b.floor - 1]) {
          const key = `${b.floor}:${lx}`;
          if (Math.abs(b.x - lx) < 3 && !b.seen[key]) {
            b.seen[key] = true;
            const chance = p.floor < b.floor ? 0.7 : 0.4;
            if (Math.random() < chance) {
              b.state = 'fall'; b.x = lx; b.targetFloor = b.floor - 1;
            }
          }
        }
      }
    }
  }

  render(ctx) {
    const W = this.W;
    ctx.fillStyle = '#120826';
    ctx.fillRect(0, 0, W, H);
    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(this.t * 2 + s.p);
      ctx.fillStyle = '#8f7bff';
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    // golv
    for (const y of FLOORS) {
      ctx.fillStyle = '#ff2e88'; ctx.fillRect(0, y, W, 8);
      ctx.fillStyle = '#ff8fc0'; ctx.fillRect(0, y, W, 2);
      ctx.fillStyle = '#8a1246';
      for (let x = 8; x < W; x += 16) ctx.fillRect(x, y + 4, 3, 2);
    }
    // stegar
    for (let g = 0; g < this.ladders.length; g++) {
      for (const lx of this.ladders[g]) {
        const top = FLOORS[g + 1], bot = FLOORS[g];
        ctx.fillStyle = '#2de2e6';
        ctx.fillRect(lx - 6, top, 2, bot - top);
        ctx.fillRect(lx + 4, top, 2, bot - top);
        ctx.fillStyle = '#1ba8ac';
        for (let y = top + 4; y < bot; y += 7) ctx.fillRect(lx - 6, y, 12, 2);
      }
    }
    this.drawBanana(ctx);
    this.drawKong(ctx);
    for (const b of this.barrels) this.drawBarrel(ctx, b);
    this.drawHero(ctx);
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    for (const f of this.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  bananaX() { return this.W - 34; }

  drawBanana(ctx) {
    if (this.winT) {
      const k = Math.min(1, this.winT / 1.2);
      const bx = this.bananaX();
      const x = bx + (this.player.x - bx) * k;
      const y = 40 + (this.player.y - 56 - this.player.air - 40) * k;
      this.bananaAt(ctx, x, y);
      return;
    }
    const glow = 0.25 + 0.15 * Math.sin(this.t * 3);
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(this.W - 38, 34, 22, 18);
    ctx.globalAlpha = 1;
    this.bananaAt(ctx, this.bananaX(), 40);
  }

  bananaAt(ctx, x, y) {
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(x, y + 4, 12, 4);
    ctx.fillRect(x + 2, y + 8, 8, 2);
    ctx.fillRect(x + 10, y, 3, 5);
    ctx.fillStyle = '#8a6d1a';
    ctx.fillRect(x + 11, y - 1, 2, 2);
  }

  drawKong(ctx) {
    const x = 20, y = FLOORS[4];
    const arm = this.throwT > 0 ? -6 : 0;
    ctx.fillStyle = '#8a4b2a';
    ctx.fillRect(x, y - 22, 24, 22);
    ctx.fillRect(x + 2, y - 34, 20, 14);
    ctx.fillRect(x - 1, y - 32, 3, 5);
    ctx.fillRect(x + 22, y - 32, 3, 5);
    ctx.fillRect(x - 4, y - 18 + arm, 5, 12);
    ctx.fillRect(x + 23, y - 18 + arm, 5, 12);
    ctx.fillStyle = '#c98a5b';
    ctx.fillRect(x + 6, y - 14, 12, 12);
    ctx.fillRect(x + 5, y - 28, 14, 8);
    ctx.fillStyle = '#2de2e6'; // solglasögon – Kong 2026
    ctx.fillRect(x + 4, y - 31, 16, 4);
    ctx.fillStyle = '#3a1f10';
    ctx.fillRect(x + 8, y - 23, 8, 2);
  }

  drawBarrel(ctx, b) {
    const x = Math.round(b.x - 6), y = Math.round(b.y - 12);
    ctx.fillStyle = '#ff9f1c'; ctx.fillRect(x, y, 12, 12);
    ctx.fillStyle = '#b45f06';
    ctx.fillRect(x, y + 2, 12, 2);
    ctx.fillRect(x, y + 8, 12, 2);
    ctx.fillStyle = '#fff7e6'; // frågetecken
    ctx.fillRect(x + 4, y + 4, 4, 1);
    ctx.fillRect(x + 7, y + 5, 1, 1);
    ctx.fillRect(x + 5, y + 6, 2, 1);
    ctx.fillRect(x + 5, y + 8, 1, 1);
  }

  drawHero(ctx) {
    const p = this.player;
    const x = Math.round(p.x - 6), y = Math.round(p.y - 16 - p.air);
    const step = Math.floor(p.walk) % 2;
    ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x + 1, y, 10, 3);
    ctx.fillRect(x + (p.facing > 0 ? 8 : -1), y + 2, 5, 2);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(x + 2, y + 3, 8, 5);
    ctx.fillStyle = '#222';
    ctx.fillRect(x + (p.facing > 0 ? 7 : 3), y + 4, 2, 2);
    ctx.fillStyle = '#2de2e6';
    ctx.fillRect(x + 1, y + 8, 10, 5);
    if (p.climb) {
      ctx.fillRect(x - 1, y + 5, 2, 5);
      ctx.fillRect(x + 11, y + 5, 2, 5);
    }
    ctx.fillStyle = '#1b6b8f';
    if (p.air > 0) {
      ctx.fillRect(x + 1, y + 11, 4, 3);
      ctx.fillRect(x + 7, y + 11, 4, 3);
    } else {
      ctx.fillRect(x + 2, y + 13 + (step ? 1 : 0), 3, 3 - (step ? 1 : 0));
      ctx.fillRect(x + 7, y + 13 + (step ? 0 : 1), 3, 3 - (step ? 0 : 1));
    }
  }
}