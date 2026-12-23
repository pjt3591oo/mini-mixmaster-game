// 월드를 캔버스에 그립니다. 게임 상태는 읽기만 합니다.
import { ZONES, PREFIXES, SPECIES } from './data.js';
import { seeded } from './world.js';
import { SCENERY } from './scenery.js';
import { INK, shade, sizeOf, drawCreature, drawHero, drawCore, star } from './art.js';

const THEMES = {
  town:    { ground: '#a9d67c', patch: '#9acb6c', tuft: '#7fb556', path: '#ecd6a0', edge: '#5f9a58' },
  meadow:  { ground: '#9bd278', patch: '#8cc668', tuft: '#6fae50', path: '#e3cf97', edge: '#5a9a55' },
  forest:  { ground: '#5f9f74', patch: '#549368', tuft: '#3f7c57', path: '#b79f73', edge: '#2f6248' },
  cave:    { ground: '#6d6a9c', patch: '#625f90', tuft: '#8f8cc4', path: '#8784b4', edge: '#413e68' },
  volcano: { ground: '#8a5a4d', patch: '#7c4e43', tuft: '#5f3a34', path: '#a9745c', edge: '#4c2c2a' },
  beach:   { ground: '#f3dfa6', patch: '#ecd391', tuft: '#c9ab66', path: '#fbeec6', edge: '#4fb6d8' },
  snow:    { ground: '#e3eef7', patch: '#d3e3f0', tuft: '#a9c3d8', path: '#c5d6e6', edge: '#8fb0cc' },
  sky:     { ground: '#d9ecfb', patch: '#eef8ff', tuft: '#a8cdec', path: '#fff6dc', edge: '#79b8ea' },
  ruins:   { ground: '#7f9088', patch: '#75857e', tuft: '#5c6d64', path: '#a59c80', edge: '#3f4d4a' },
  maple:   { ground: '#dfa95f', patch: '#d69a50', tuft: '#b9713a', path: '#f0d3a0', edge: '#8d5a35' },
  desert:  { ground: '#ecc98a', patch: '#e4bc78', tuft: '#c4935a', path: '#f8e3b4', edge: '#b9854f' },
  swamp:   { ground: '#56756a', patch: '#4b695f', tuft: '#3a574f', path: '#8a8a66', edge: '#2b4440' },
  starsea: { ground: '#3d3f7d', patch: '#363772', tuft: '#6a6cb8', path: '#5f5aa6', edge: '#1f1f49' },
};
// 땅에 흩뿌리는 작은 조각의 색과, 어두운 지역의 화면 가장자리 색
const SPECK = { forest: '#d9c79a', cave: '#b9b5f0', volcano: '#ff8a4a', beach: '#fff7e6', snow: '#ffffff', sky: '#ffffff', ruins: '#c7a75a', maple: '#e2573f', desert: '#fff6d8', swamp: '#a8d8a0', starsea: '#fff3b8' };
const VIGNETTE = { cave: 'rgba(20,14,56,.55)', volcano: 'rgba(60,8,4,.5)', ruins: 'rgba(14,34,34,.5)', swamp: 'rgba(8,30,34,.55)', starsea: 'rgba(10,8,44,.5)' };
// 화면에 떠다니는 것: 개수, 색, 떨어지는 속도(음수면 떠오름), 크기, 깜빡임
const WEATHER = {
  snow: { n: 70, colors: ['rgba(255,255,255,.9)'], fall: 0.05, size: 1.4 },
  maple: { n: 26, colors: ['#e2573f', '#f0a03c', '#c9432f'], fall: 0.035, size: 3, leaf: true },
  swamp: { n: 24, colors: ['#e8ff9a'], fall: -0.012, size: 1.8, blink: true },
  starsea: { n: 60, colors: ['#ffffff', '#ffe9a8', '#bcd4ff'], fall: 0.006, size: 1, blink: true },
};
const TALL = new Set(['icedragon', 'snowbot', 'frostimp', 'serpent', 'scarab', 'mask', 'nell', 'ygran', 'fennec', 'cactus', 'scorpion', 'lantern', 'moth', 'comet', 'satellite', 'raon', 'hwi', 'sera']);
const TEXT = {
  hit: ['#fff', 17], crit: ['#ffd23f', 25], strong: ['#ffa64d', 20], weak: ['#c9d3dc', 15], taken: ['#ff7b6b', 17],
  heavy: ['#ffb14d', 27], heal: ['#8ff0a0', 16], miss: ['#dfe3ee', 14], gold: ['#ffe07a', 15], level: ['#fff3a0', 23], skill: ['#ffffff', 16],
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cam = { x: 0, y: 0 };
    this.cover = { right: 0, bottom: 0 }; // 열린 창이 가리는 폭과 높이
    this.shake = 0;
    this.kick = { x: 0, y: 0 }; // 때린 방향으로 화면이 밀리는 정도
    this.pain = 0; // 맞았을 때 가장자리가 붉어지는 정도
    this.lag = new WeakMap(); // 체력바에서 방금 깎인 부분
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.zoom = Math.min(1.9, Math.max(0.8, Math.sqrt((this.w * this.h) / (1000 * 640))));
    this.scale = this.zoom * dpr;
  }

  toWorld(px, py) { return { x: px / this.zoom + this.cam.x, y: py / this.zoom + this.cam.y }; }

  /** 그림을 따로 그린 뒤 흰색을 덮어 옮깁니다. 캔버스 filter는 도형마다 다시 계산되어 타격 순간 화면이 끊깁니다. */
  whiten(ext, amount, draw) {
    const o = (this.buffer ??= document.createElement('canvas')), q = this.scale, px = Math.ceil(ext * 2 * q);
    if (o.height < px) o.width = o.height = px;
    const g = o.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, o.width, o.height);
    g.setTransform(q, 0, 0, q, ext * q, ext * 1.6 * q);
    draw(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(255,255,255,${amount})`;
    g.fillRect(0, 0, px, px);
    g.globalCompositeOperation = 'source-over';
    // 가장자리 2픽셀을 빼고 옮겨 경계선이 비치지 않게 합니다.
    this.ctx.drawImage(o, 2, 2, px - 4, px - 4, -ext + 2 / q, -ext * 1.6 + 2 / q, (px - 4) / q, (px - 4) / q);
  }

  punch(dx, dy, power) {
    if (this.calm) return;
    this.kick.x += dx * power;
    this.kick.y += dy * power;
    this.shake = Math.max(this.shake, power * 0.5);
  }

  bakeGround(world) {
    const z = world.zone, T = THEMES[z.theme], rng = seeded(z.seed * 7);
    const c = document.createElement('canvas');
    c.width = z.w; c.height = z.h;
    const g = c.getContext('2d');
    g.fillStyle = T.ground;
    g.fillRect(0, 0, z.w, z.h);
    g.fillStyle = T.patch;
    for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(rng() * z.w, rng() * z.h, 60 + rng() * 130, 30 + rng() * 60, 0, 0, 7); g.fill(); }
    // 포털을 잇는 길
    g.strokeStyle = T.path; g.lineCap = 'round'; g.lineWidth = 62;
    g.beginPath();
    if (z.links.west || z.links.east) {
      g.moveTo(z.links.west ? 60 : 180, z.h / 2);
      for (let x = 200; x < z.w - 80; x += 160) g.quadraticCurveTo(x, z.h / 2 + Math.sin(x * 0.01 + z.seed) * (z.safe ? 0 : 60), x + 80, z.h / 2 + (z.safe ? 0 : Math.sin(x * 0.012 + z.seed) * 36));
      g.lineTo(z.w - 60, z.h / 2);
    }
    for (const p of world.portals) if (p.dy) { // 북쪽·남쪽 문에서 한가운데로, 샛길 지역이면 반대쪽 끝까지
      const end = z.links.west || z.links.east ? z.h / 2 : p.dy > 0 ? z.h - 170 : 170;
      g.moveTo(p.x, p.y);
      for (let y = p.y + p.dy * 80; (end - y) * p.dy > 60; y += p.dy * 160) g.quadraticCurveTo(p.x + Math.sin(y * 0.011 + z.seed) * 80, y, p.x + Math.sin(y * 0.013 + z.seed) * 45, y + p.dy * 80);
      g.lineTo(p.x, end);
    }
    g.stroke();
    if (z.safe) {
      g.lineWidth = 46;
      for (const n of world.npcs) { g.beginPath(); g.moveTo(n.x, n.y + 30); g.lineTo(n.x, z.h / 2); g.stroke(); }
      g.fillStyle = T.path; g.beginPath(); g.ellipse(600, 470, 150, 92, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < (z.w * z.h) / 5200; i++) {
      const x = rng() * z.w, y = rng() * z.h, k = rng();
      if (k < 0.72) {
        g.strokeStyle = T.tuft; g.lineWidth = 2.2; g.beginPath();
        g.moveTo(x - 5, y - 6); g.lineTo(x - 2, y); g.moveTo(x, y - 9); g.lineTo(x, y); g.moveTo(x + 5, y - 6); g.lineTo(x + 2, y); g.stroke();
      } else if (z.theme === 'town' || z.theme === 'meadow') {
        g.fillStyle = ['#fff', '#ffd76a', '#ff9db0', '#c9b3ff'][Math.floor(rng() * 4)];
        for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.256) * 3.6, y + Math.sin(p * 1.256) * 3.6, 2.6, 0, 7); g.fill(); }
        g.fillStyle = '#f2a33a'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
      } else {
        g.fillStyle = SPECK[z.theme];
        g.beginPath(); g.ellipse(x, y, 3 + rng() * 5, 2 + rng() * 2.5, 0, 0, 7); g.fill();
      }
    }
    g.strokeStyle = T.edge; g.lineWidth = 34; g.strokeRect(0, 0, z.w, z.h);
    this.ground = c;
    this.groundId = world.zoneId;
  }

  draw(world, dt) {
    const { ctx } = this, z = world.zone, h = world.hero;
    if (this.groundId !== world.zoneId) { this.bakeGround(world); this.snap = true; }
    const vw = this.w / this.zoom, vh = this.h / this.zoom;
    const fit = (v, view, size) => (size < view ? (size - view) / 2 : Math.min(size - view, Math.max(0, v)));
    // 창이 열려 있으면 가려지지 않은 쪽의 가운데에 주인공을 둡니다.
    const ow = vw - this.cover.right / this.zoom, oh = vh - this.cover.bottom / this.zoom;
    const tx = fit(h.x - ow / 2, ow, z.w), top = 80 / this.zoom; // 위쪽 HUD에 가려지지 않게 여유를 둡니다.
    const ty = fit(h.y - 20 - oh / 2 + (this.cover.bottom ? top / 2 : top), oh, z.h + top) - top;
    const k = this.snap ? 1 : 1 - Math.exp(-dt * 9);
    this.snap = false;
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * k;
    this.shake = this.calm ? 0 : Math.max(0, this.shake - dt * 24);
    const decay = Math.exp(-dt * 16);
    this.kick.x *= decay; this.kick.y *= decay;
    this.pain = Math.max(0, this.pain - dt * 2.6);
    this.dt = dt;
    const sx = (Math.random() - 0.5) * this.shake - this.kick.x, sy = (Math.random() - 0.5) * this.shake - this.kick.y;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = THEMES[z.theme].edge;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, (sx - this.cam.x) * this.scale, (sy - this.cam.y) * this.scale);
    ctx.drawImage(this.ground, 0, 0);

    for (const p of world.portals) this.portal(p, world.time, world.locked(p.to));
    if (h.dest && !h.goal) this.marker(h.dest, world.time);
    for (const m of world.mobs) if (m.slam) for (const spot of m.slam.spots) this.telegraph(spot, m.slam.t / m.slam.wind);
    if (h.target) this.ring(h.target.x, h.target.y, h.target.r + 7, '#ff5a4a');

    const inView = (o, pad = 130) => o.x > this.cam.x - pad && o.x < this.cam.x + vw + pad && o.y > this.cam.y - pad && o.y < this.cam.y + vh + pad + 60;
    const items = [
      ...world.obstacles.filter((o) => inView(o)).map((o) => [o.y + (o.r ?? 0) * 0.4, () => this.obstacle(o, z.theme)]),
      ...world.npcs.map((n) => [n.y, () => this.npc(n, world)]),
      ...world.fx.filter((f) => f.type === 'corpse' || f.type === 'trail').map((f) => [f.y - 1, () => this.effect(f, world)]),
      ...world.drops.map((d) => [d.y, () => this.drop(d)]),
      ...world.mobs.filter((m) => inView(m)).map((m) => [m.y, () => this.creature(m, world)]),
      ...world.allies.map((a) => [a.y, () => this.creature(a, world)]),
      [h.y, () => this.heroUnit(h, world)],
    ].sort((a, b) => a[0] - b[0]);
    for (const [, fn] of items) fn();
    // 난전에서도 주인공을 찾을 수 있게 머리 위에 화살표를 항상 맨 위로 그립니다.
    if (world.mobs.length || world.allies.length) {
      const ay = h.y - 74 + Math.sin(world.time * 5) * 2;
      ctx.beginPath(); ctx.moveTo(h.x - 8, ay - 9); ctx.lineTo(h.x + 8, ay - 9); ctx.lineTo(h.x, ay + 2); ctx.closePath();
      ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.fill();
    }
    for (const f of world.fx) if (f.t >= 0 && f.type !== 'corpse' && f.type !== 'trail') this.effect(f, world);

    if (WEATHER[z.theme] && !this.calm) this.weather(world.time, WEATHER[z.theme]);
    if (VIGNETTE[z.theme]) this.edge('rgba(0,0,0,0)', VIGNETTE[z.theme]);
    const low = h.hp > 0 && h.hp < h.stats.maxHp * 0.25 ? 0.28 : 0, red = Math.max(low, this.pain * 0.5);
    if (red > 0.01) this.edge('rgba(225,30,40,0)', `rgba(225,30,40,${red})`);
  }

  /** 화면 가장자리를 물들입니다. */
  edge(inner, outer) {
    const { ctx } = this, cw = this.canvas.width, ch = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
  }

  weather(t, W) {
    const c = this.ctx, w = this.canvas.width, h = this.canvas.height, q = this.scale / this.zoom;
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < W.n; i++) {
      const x = (((i * 137.5 * q + Math.sin(t + i) * 18 - this.cam.x * 0.4) % w) + w) % w;
      const y = ((((i * 0.6180339 + t * W.fall * (1 + (i % 7) * 0.24)) % 1) + 1) % 1) * h;
      const r = W.size * (1 + (i % 4) * 0.5) * q;
      c.fillStyle = W.colors[i % W.colors.length];
      if (W.blink) c.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + i * 2.3));
      c.beginPath();
      if (W.leaf) c.ellipse(x, y, r * 1.5, r * (0.35 + 0.5 * Math.abs(Math.sin(t * 2 + i))), t + i, 0, 7);
      else c.arc(x, y, r, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  shadow(x, y, r) {
    this.ctx.fillStyle = 'rgba(30,20,45,.22)';
    this.ctx.beginPath(); this.ctx.ellipse(x, y, r, r * 0.42, 0, 0, 7); this.ctx.fill();
  }

  ring(x, y, r, color) {
    const c = this.ctx;
    c.strokeStyle = color; c.lineWidth = 3;
    c.beginPath(); c.ellipse(x, y, r, r * 0.45, 0, 0, 7); c.stroke();
  }

  marker(p, t) { this.ring(p.x, p.y, 9 + Math.sin(t * 8) * 3, 'rgba(255,255,255,.85)'); }

  telegraph(s, progress) {
    const c = this.ctx, k = Math.min(1, progress);
    c.fillStyle = 'rgba(255,70,40,.22)'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,70,40,.38)'; c.beginPath(); c.arc(s.x, s.y, s.r * k, 0, 7); c.fill();
    c.strokeStyle = '#ff5533'; c.lineWidth = 3; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.stroke();
  }

  label(text, x, y, color = '#fff', size = 13) {
    const c = this.ctx;
    c.font = `800 ${size}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`;
    c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = INK;
    c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y);
  }

  bar(x, y, w, ratio, color, unit) {
    const c = this.ctx;
    c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, 9, 4); c.fill();
    // 방금 깎인 체력은 잠깐 밝게 남았다가 따라 줄어듭니다.
    const late = Math.max(ratio, (this.lag.get(unit) ?? ratio) - this.dt * 0.7);
    this.lag.set(unit, late);
    if (late > ratio) { c.fillStyle = '#fff3c4'; c.beginPath(); c.roundRect(x - w / 2, y, w * Math.min(1, late), 5, 2.5); c.fill(); }
    c.fillStyle = color; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(0, w * Math.min(1, ratio)), 5, 2.5); c.fill();
  }

  creature(u, world) {
    const c = this.ctx;
    this.shadow(u.x, u.y, u.r * 1.05);
    if (u.shield > 0) this.ring(u.x, u.y, u.r + 9, '#bcd9ee');
    c.save();
    c.translate(u.x, u.y);
    const wind = u.kind === 'mob' && u.act && !u.act.swung ? Math.min(1, (1 - u.act.t / u.act.wind) * 2) : 0;
    const pose = { t: world.time + u.bob, face: u.face, moving: u.moving, swing: u.swing, wind, hurt: u.hurt * (u.boss ? 0.3 : 1) };
    if (u.hurt > 0.5) this.whiten(u.boss ? 150 : 110, 0.8, (g) => drawCreature(g, u.sp, pose));
    else drawCreature(c, u.sp, pose);
    c.restore();
    const top = u.y - (u.boss ? 162 : 50 * sizeOf(u.sp) + (TALL.has(u.sp.look ?? u.sp.id) ? 20 : 8));
    if (u.stun > 0) for (let i = 0; i < 3; i++) star(c, u.x + Math.cos(world.time * 5 + i * 2.1) * 18, top + 6 + Math.sin(world.time * 5 + i * 2.1) * 5, 5, '#ffe28a');
    // 나를 노리는 공격은 느낌표로 알려 줍니다.
    if (wind && u.act.target === world.hero) this.label('!', u.x, top - (u.boss ? 30 : 24), '#ff5a4a', 26);
    if (u.kind === 'ally') {
      this.bar(u.x, top, 34, u.hp / u.stats.maxHp, '#6fdc7f', u);
    } else {
      const gap = u.level - world.state.hero.level;
      const color = u.boss ? '#ff8a65' : u.sp.mutant ? '#ffe04d' : gap >= 5 ? '#ff7b6b' : gap >= 2 ? '#ffb24d' : gap >= -2 ? '#fff1a8' : gap >= -6 ? '#bdf09a' : '#cfd3da';
      if (u.hp < u.stats.maxHp || u.target || u.boss) this.bar(u.x, top, u.boss ? 120 : 36, u.hp / u.stats.maxHp, '#ff6f5e', u);
      // 싸우는 중인 적의 이름은 지금 노리는 하나만 보여 타격이 가려지지 않게 합니다.
      const near = u.sp.mutant || u.boss || world.hero.target === u || (!u.target && Math.hypot(u.x - world.hero.x, u.y - world.hero.y) < 230);
      if (near) this.label(u.boss ? `Lv${u.level} ${u.sp.name}` : `Lv${u.level} ${PREFIXES[u.prefix].name} ${u.sp.name}`, u.x, top - 7, color, u.boss ? 17 : 12);
    }
  }

  heroUnit(h, world) {
    const c = this.ctx;
    this.shadow(h.x, h.y, 16);
    if (world.haste > 0) this.ring(h.x, h.y, 22 + Math.sin(world.time * 10) * 2, '#ffd166');
    if (h.shield > 0) this.ring(h.x, h.y, 26, '#bcd9ee');
    c.save();
    c.translate(h.x, h.y);
    if (h.focus > 0) { // 다음 공격이 치명타라는 표시
      const glow = c.createRadialGradient(0, -28, 8, 0, -28, 46);
      glow.addColorStop(0, 'rgba(255,224,77,.95)');
      glow.addColorStop(1, 'rgba(255,224,77,0)');
      c.fillStyle = glow; c.beginPath(); c.arc(0, -28, 46, 0, 7); c.fill();
    }
    const pose = { t: world.time, face: h.face, moving: h.moving, swing: h.swing, combo: h.combo, roll: h.roll ? h.roll.t / 0.26 : -1, spin: h.spin, down: h.down > 0, weapon: world.state.hero.weapon };
    if (h.hurt > 0.5) this.whiten(90, 0.6, (g) => drawHero(g, pose));
    else drawHero(c, pose);
    c.restore();
  }

  drop(d) {
    const c = this.ctx, hop = d.t < 0.4 ? Math.sin((d.t / 0.4) * Math.PI) * 26 : 0;
    this.shadow(d.x, d.y, 8);
    c.save();
    c.translate(d.x, d.y - hop);
    if (d.core) {
      c.fillStyle = 'rgba(255,246,190,.35)';
      c.beginPath(); c.arc(0, -15, 22 + Math.sin(d.t * 5) * 3, 0, 7); c.fill();
      drawCore(c, SPECIES[d.core], d.t);
    } else {
      c.fillStyle = '#ffd23f'; c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, -6, 6 * Math.abs(Math.cos(d.t * 3)) + 1.5, 6.5, 0, 0, 7); c.fill(); c.stroke();
    }
    c.restore();
  }

  portal(p, t, locked) {
    const c = this.ctx;
    c.save(); c.translate(p.x, p.y);
    for (let i = 3; i > 0; i--) {
      c.fillStyle = (locked ? ['#6d6478', '#574f63', '#453d52'] : ['#fff', '#8fe3ff', '#57a8f2'])[i - 1];
      c.globalAlpha = 0.85;
      c.beginPath(); c.ellipse(0, -18, i * 9 + Math.sin(t * 4 + i) * 2, i * 15 + Math.sin(t * 3 + i) * 2, 0, 0, 7); c.fill();
    }
    c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, -18, 30, 48, 0, 0, 7); c.stroke();
    c.restore();
    this.label(ZONES[p.to].name + (locked ? ' (잠김)' : ''), p.x, p.y - 78, locked ? '#d8d0de' : '#fff', 14);
  }

  npc(n, world) {
    const c = this.ctx, t = world.time;
    const outline = (fill, draw, lw = 2.6) => { c.beginPath(); draw(); if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
    this.shadow(n.x, n.y + 2, n.id === 'spring' ? 50 : 20);
    c.save(); c.translate(n.x, n.y); c.lineJoin = 'round';
    if (n.id === 'spring') {
      outline('#d9d2c5', () => c.ellipse(0, -6, 52, 24, 0, 0, 7));
      outline('#7fd4ee', () => c.ellipse(0, -10, 42, 17, 0, 0, 7));
      outline('#e9e3d6', () => c.roundRect(-7, -46, 14, 36, 5));
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.8 + i / 6) % 1, a = i * 1.05;
        c.fillStyle = 'rgba(200,244,255,.95)';
        c.beginPath(); c.arc(Math.cos(a) * 34 * k, -48 - Math.sin(k * Math.PI) * 18 + k * 36, 3.4, 0, 7); c.fill();
      }
    } else {
      const mix = n.id === 'mixer';
      const bob = Math.sin(t * 3 + n.x) * 1.5;
      if (mix) { // 믹스 솥
        c.save(); c.translate(52, 0);
        outline('#5b5673', () => c.ellipse(0, -16, 25, 20, 0, 0, 7));
        outline('#b28af0', () => c.ellipse(0, -31, 20, 7, 0, 0, 7));
        for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i / 4) % 1; c.fillStyle = `rgba(214,180,255,${1 - k})`; c.beginPath(); c.arc(Math.sin(i * 2 + t) * 11, -34 - k * 34, 3 + k * 4, 0, 7); c.fill(); }
        c.restore();
      } else {
        c.save(); c.translate(52, 0);
        outline('#b98350', () => c.roundRect(-20, -26, 40, 26, 3));
        outline('#e9604f', () => c.arc(-8, -30, 6, 0, 7)); outline('#6fc7e8', () => c.arc(8, -30, 6, 0, 7));
        c.restore();
      }
      outline(mix ? '#7559b8' : '#4d9a6a', () => { c.moveTo(-13, 0); c.lineTo(-9, -26); c.lineTo(9, -26); c.lineTo(13, 0); c.closePath(); });
      outline('#ffd9b8', () => c.arc(0, -36 + bob, 14, 0, 7));
      if (mix) {
        outline('#f4f1ff', () => { c.moveTo(-11, -32 + bob); c.quadraticCurveTo(0, -6 + bob, 11, -32 + bob); c.quadraticCurveTo(0, -26 + bob, -11, -32 + bob); });
        outline('#7559b8', () => { c.moveTo(-18, -44 + bob); c.quadraticCurveTo(0, -52 + bob, 18, -44 + bob); c.lineTo(4, -72 + bob); c.closePath(); });
        star(c, 4, -70 + bob, 6, '#ffe28a');
      } else {
        outline('#a56a3a', () => { c.arc(0, -40 + bob, 15, Math.PI, 0); c.quadraticCurveTo(0, -48 + bob, -15, -40 + bob); });
        outline('#7a4a28', () => c.roundRect(-2, -62 + bob, 4, 9, 2), 2);
      }
      c.fillStyle = INK;
      for (const x of [-5, 5]) { c.beginPath(); c.ellipse(x, -37 + bob, 1.9, 2.8, 0, 0, 7); c.fill(); }
    }
    c.restore();
    this.label(n.name, n.x, n.y - (n.id === 'spring' ? 78 : 84), '#fff6cf', 14);
  }

  obstacle(o, theme) {
    const c = this.ctx, r = o.r;
    const outline = (fill, draw, lw = 2.8) => { c.beginPath(); draw(); c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
    this.shadow(o.x, o.y + (o.kind === 'house' ? 14 : 3), r * (o.kind === 'house' ? 1 : 1.25));
    c.save(); c.translate(o.x, o.y); c.lineJoin = 'round';
    if (o.kind === 'house') {
      const roof = ['#7559b8', '#4d9a6a', '#e9604f', '#4a8fc9'][o.hue];
      outline('#fff0d2', () => c.roundRect(-52, -52, 104, 70, 6));
      outline(roof, () => { c.moveTo(-66, -48); c.quadraticCurveTo(-34, -62, -24, -112); c.lineTo(24, -112); c.quadraticCurveTo(34, -62, 66, -48); c.closePath(); });
      outline('#9a6a42', () => c.roundRect(-13, -22, 26, 40, [13, 13, 0, 0]));
      for (const x of [-35, 35]) outline('#aee6f5', () => c.arc(x, -18, 9, 0, 7));
      outline(shade(roof, 0.4), () => c.arc(0, -82, 9, 0, 7));
    } else if (theme === 'forest') {
      const cap = o.v < 0.4 ? '#e2574c' : o.v < 0.7 ? '#c98a3d' : '#8b68cf';
      outline('#f7e6c8', () => { c.moveTo(-r * 0.5, 4); c.quadraticCurveTo(-r * 0.25, -r, -r * 0.45, -r * 1.7); c.lineTo(r * 0.45, -r * 1.7); c.quadraticCurveTo(r * 0.25, -r, r * 0.5, 4); c.closePath(); });
      outline(cap, () => { c.moveTo(-r * 1.6, -r * 1.5); c.quadraticCurveTo(-r * 1.3, -r * 3.5, 0, -r * 3.5); c.quadraticCurveTo(r * 1.3, -r * 3.5, r * 1.6, -r * 1.5); c.quadraticCurveTo(0, -r * 1.1, -r * 1.6, -r * 1.5); });
      c.fillStyle = 'rgba(255,250,235,.9)';
      for (const [x, y, s] of [[-0.8, -2.1, 0.26], [0.1, -2.8, 0.32], [0.9, -2, 0.22]]) { c.beginPath(); c.ellipse(x * r, y * r, s * r, s * r * 0.8, 0, 0, 7); c.fill(); }
    } else if (theme === 'cave') {
      const col = o.v < 0.5 ? '#8fd8f5' : '#d69cf2';
      for (const [x, hgt, w, lean] of [[-0.6, 1.7, 0.45, -0.3], [0.65, 1.4, 0.42, 0.35], [0, 2.7, 0.55, 0.05]]) {
        const bx = x * r, tx = bx + lean * r, ty = -hgt * r;
        outline(col, () => { c.moveTo(bx - w * r, 5); c.lineTo(tx - w * r * 0.8, ty * 0.75); c.lineTo(tx, ty); c.lineTo(tx + w * r * 0.8, ty * 0.75); c.lineTo(bx + w * r, 5); c.closePath(); });
        c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - w * r * 0.8, ty * 0.75); c.lineTo(bx - w * r * 0.4, 3); c.closePath(); c.fill();
      }
    } else if (SCENERY[theme]) {
      SCENERY[theme](c, r, o.v, outline);
    } else if (theme === 'volcano') {
      outline('#54393a', () => { c.moveTo(-r * 1.2, 5); c.lineTo(-r * 0.9, -r * 1.1); c.lineTo(-r * 0.2, -r * 1.7); c.lineTo(r * 0.7, -r * 1.2); c.lineTo(r * 1.2, 4); c.closePath(); });
      c.strokeStyle = '#ff7a3d'; c.lineWidth = 3; c.beginPath(); c.moveTo(-r * 0.5, 0); c.lineTo(-r * 0.2, -r * 0.6); c.lineTo(r * 0.2, -r * 0.5); c.lineTo(r * 0.4, -r); c.stroke();
    } else {
      const leaf = ['#5fae57', '#74bd5a', '#4f9f63'][Math.floor(o.v * 3)];
      outline('#9a6f48', () => c.roundRect(-r * 0.3, -r * 1.3, r * 0.6, r * 1.4 + 4, 4));
      c.beginPath();
      for (const [x, y, s] of [[-0.8, -1.9, 0.85], [0.8, -1.9, 0.85], [0, -2.7, 1.05], [0, -1.7, 0.9]]) { c.moveTo(x * r + s * r, y * r); c.arc(x * r, y * r, s * r, 0, 7); }
      c.strokeStyle = INK; c.lineWidth = 5.6; c.stroke(); c.fillStyle = leaf; c.fill();
      c.fillStyle = shade(leaf, 0.22);
      c.beginPath(); c.ellipse(-r * 0.35, -r * 3, r * 0.5, r * 0.3, -0.4, 0, 7); c.fill();
      if (o.v > 0.75) for (const [x, y] of [[-0.7, -1.8], [0.6, -2.1], [0.1, -2.9]]) outline('#ee5a4a', () => c.arc(x * r, y * r, 4, 0, 7), 1.6);
    }
    c.restore();
  }

  /** 초승달 모양의 칼자국. 앞쪽이 빠르게 지나가고 꼬리가 뒤따라 사라집니다. */
  slash(f, k) {
    const c = this.ctx, x = f.follow?.x ?? f.x, y = f.follow ? f.follow.y - 18 : f.y;
    const wide = f.full ? Math.PI * 1.9 : f.wide, head = 1 - (1 - Math.min(1, k * 1.9)) ** 2, tail = Math.max(0, k * 1.5 - 0.5);
    c.translate(x, y); c.scale(1, 0.82); c.rotate(f.angle); c.scale(1, f.dir);
    const from = -wide + tail * wide * 2, to = -wide + head * wide * 2, n = f.full ? 48 : 18;
    c.globalAlpha = 1 - k ** 4;
    for (const [thick, color] of [[f.full ? 0.36 : 0.44, f.color], [0.2, '#ffffff']]) {
      c.fillStyle = color; c.beginPath();
      for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; c.lineTo(Math.cos(a) * f.r, Math.sin(a) * f.r); }
      for (let i = n; i >= 0; i--) { const a = from + ((to - from) * i) / n, r = f.r * (1 - thick * Math.sin((i / n) * Math.PI * 0.86 + 0.2)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill();
    }
  }

  bit(f, k) {
    const c = this.ctx, s = f.size * (1 - k * 0.7);
    c.translate(f.x, f.y);
    c.fillStyle = f.color;
    c.globalAlpha = 1 - k ** 3;
    c.beginPath();
    if (f.shape === 'streak') {
      c.rotate(Math.atan2(f.vy, f.vx));
      c.ellipse(0, 0, s * 2.6, s * 0.5, 0, 0, 7);
    } else if (f.shape === 'leaf') {
      c.rotate(f.spin + f.t * 6);
      c.moveTo(-s * 1.4, 0); c.quadraticCurveTo(0, -s * 1.2, s * 1.4, 0); c.quadraticCurveTo(0, s * 1.2, -s * 1.4, 0);
    } else if (f.shape === 'flame') {
      c.arc(0, 0, s * 1.6, 0, 7); c.fill();
      c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(0, s * 0.4, s * 0.8, 0, 7);
    } else c.arc(0, 0, s, 0, 7);
    c.fill();
  }

  effect(f, world) {
    const c = this.ctx, k = Math.min(1, f.t / f.life);
    c.save();
    c.globalAlpha = 1 - k * k;
    if (f.type === 'text') {
      const [color, size] = TEXT[f.style];
      this.label(f.msg, f.x, f.y - 26 * (1 - (1 - k) ** 2), color, size * (k < 0.22 ? 1.55 - k * 2.5 : 1)); // 크게 튀어나왔다가 제 크기로
    } else if (f.type === 'ring') {
      c.strokeStyle = f.color; c.lineWidth = 9 * (1 - k) + 1;
      c.beginPath(); c.ellipse(f.x, f.y, f.r * (0.3 + 0.7 * k), f.r * (0.3 + 0.7 * k) * 0.75, 0, 0, 7); c.stroke();
    } else if (f.type === 'slash') {
      this.slash(f, k);
    } else if (f.type === 'spark') {
      // 맞은 자리에 터지는 뾰족한 섬광
      c.translate(f.x, f.y); c.rotate(f.rot);
      const r = f.r * (0.55 + 0.45 * Math.min(1, k * 4));
      c.globalAlpha = 1;
      for (const [size, color] of [[1, f.color], [0.55, '#fff']]) {
        c.fillStyle = color; c.beginPath();
        for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, d = (i % 2 ? r * 0.3 : r * (i % 4 ? 0.7 : 1)) * size * (1 - k * 0.8); c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
        c.closePath(); c.fill();
      }
    } else if (f.type === 'bit') {
      this.bit(f, k);
    } else if (f.type === 'orb') {
      const e = k * k, mx = (f.from.x + f.to.x) / 2 + f.bend, my = (f.from.y + f.to.y) / 2 - 40;
      const x = (1 - e) ** 2 * f.from.x + 2 * (1 - e) * e * mx + e * e * f.to.x, y = (1 - e) ** 2 * f.from.y + 2 * (1 - e) * e * my + e * e * (f.to.y - 18);
      c.globalAlpha = 1;
      c.fillStyle = f.color; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 1.5, y - 1.5, 2.2, 0, 7); c.fill();
    } else if (f.type === 'corpse') {
      // 쓰러진 적은 맞은 방향으로 날아가며 하얗게 사라집니다. 보스는 제자리에서 떨다가 무너집니다.
      c.translate(f.x + (f.boss ? Math.sin(f.t * 70) * 5 * (1 - k) : 0), f.y - (f.boss ? 0 : Math.sin(k * Math.PI) * 26));
      c.globalAlpha = 1 - k ** 3;
      if (!f.boss) { c.translate(0, -18); c.rotate(-f.face * k * 1.5); c.translate(0, 18); }
      const s = 1 - k * (f.boss ? 0.25 : 0.45);
      c.scale(s, s);
      this.whiten(f.boss ? 150 : 110, 0.35 + k * 0.5, (g) => drawCreature(g, f.sp, { t: 0, face: f.face, hurt: f.boss ? k : 0.4 }));
    } else if (f.type === 'trail') {
      c.translate(f.x, f.y);
      c.globalAlpha = 0.35 * (1 - k);
      drawHero(c, { face: f.face, roll: f.spin, weapon: world.state.hero.weapon });
    } else {
      c.fillStyle = f.color; c.beginPath(); c.arc(f.x, f.y - k * 12, 7 * (1 - k) + 1, 0, 7); c.fill();
    }
    c.restore();
  }
}
