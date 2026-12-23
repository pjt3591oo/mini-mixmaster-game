// 모든 캐릭터를 캔버스 도형으로 그립니다(외부 이미지 없음).
// 좌표계: 발밑이 (0,0), 위쪽이 음수. 기본 크기는 키 약 44.
import { SPECIES } from './data.js';
import { INK, shade, shape, oval, poly, curve, eyes, cheeks, mouth, feet, star } from './art-kit.js';
import { EXTRA as NATIVE } from './art-extra.js';
import { FRONTIER } from './art-frontier.js';

export { INK, shade, star };

const EXTRA = { ...NATIVE, ...FRONTIER }; // 전용 그림이 있는 몬스터

const BODY = {
  beast(ctx, c, tier, a) {
    const dark = shade(c, -0.25), light = shade(c, 0.5);
    shape(ctx, dark, oval(-19, -14 + a.sway * 2, tier > 2 ? 9 : 6, 5, -0.6));
    feet(ctx, dark, 9, a.step);
    if (tier >= 3) for (let i = 0; i < 9; i++) { const g = (i / 9) * 6.3; shape(ctx, tier === 4 ? '#5b4a8a' : shade(c, 0.35), oval(Math.cos(g) * 17, -23 + Math.sin(g) * 16, 7, 7)); }
    for (const s of [-1, 1]) {
      shape(ctx, c, tier === 1 ? oval(s * 9, -43, 4.5, 11, s * 0.35) : tier === 2 ? oval(s * 14, -38, 6.5, 6.5) : poly(s * 6, -36, s * 19, -47, s * 18, -28));
    }
    shape(ctx, c, oval(0, -20, 18, 17));
    shape(ctx, light, oval(2, -12, 10, 7), 0);
    eyes(ctx, 3, -23, 7, 4.2, tier - 1);
    shape(ctx, INK, oval(4, -16.5, 2.4, 1.7), 0);
    cheeks(ctx, 3, -15, 11);
  },
  bird(ctx, c, tier, a) {
    const dark = shade(c, -0.22), light = shade(c, 0.6), beak = '#f7b733';
    const y = tier > 1 ? -6 + a.sway * 2 : 0;
    ctx.translate(0, y);
    shape(ctx, dark, poly(-14, -14, -30, -22 - tier, -27, -12, -32, -6, -12, -8));
    for (const s of [-1, 1]) shape(ctx, null, (g) => { g.moveTo(s * 5 + 1, -5); g.lineTo(s * 5 + 2, 0); g.lineTo(s * 5 + 6, 0); }, 2.4);
    shape(ctx, c, oval(0, -20, 16, 16));
    shape(ctx, light, oval(5, -13, 9, 8), 0);
    for (let i = 0; i < tier; i++) shape(ctx, dark, oval(-4 - i * 5, -38 + i * 3, 2.8, 7 + tier, -0.3 - i * 0.3));
    const flap = a.sway * (a.step ? 0.6 : 0.25);
    ctx.save(); ctx.translate(-6, -22); ctx.rotate(0.3 + flap);
    shape(ctx, dark, curve(0, -4, -14 - tier * 4, -8, -18 - tier * 5, 6, -8, 12, 2, 6)); ctx.restore();
    eyes(ctx, 6, -24, 6, 4, tier - 1);
    shape(ctx, beak, poly(9, -20, 23, -16, 9, -12));
    ctx.translate(0, -y);
  },
  bug(ctx, c, tier, a) {
    const dark = shade(c, -0.35), light = shade(c, 0.45);
    for (const s of [-9, 0, 9]) shape(ctx, null, (g) => { g.moveTo(s, -8); g.lineTo(s + 2 + a.step * Math.sign(s || 1) * 3, 0); }, 3);
    for (const s of [-1, 1]) {
      shape(ctx, null, curve(10 + s * 4, -30, 12 + s * 8, -44, 16 + s * 9, -45 + a.sway * 2), 2.2);
      shape(ctx, light, oval(16 + s * 9, -45 + a.sway * 2, 3, 3), 1.8);
    }
    if (tier === 3) for (const s of [-1, 1]) shape(ctx, light, curve(18, -20 + s * 3, 34, -20 + s * 20, 36, -18 + s * 3, 28, -18 + s * 8, 18, -20 + s * 3));
    if (tier === 4) shape(ctx, light, curve(12, -34, 20, -56, 34, -52, 25, -46, 22, -30));
    shape(ctx, light, oval(12, -21, 12, 12));
    shape(ctx, c, (g) => { g.ellipse(-5, -18, 18, 17, 0, 0, 7); });
    ctx.save(); ctx.beginPath(); ctx.ellipse(-5, -18, 17, 16, 0, 0, 7); ctx.clip();
    for (let i = 0; i < 3; i++) shape(ctx, dark, tier === 1 ? oval(-13 + i * 9, -24 + (i % 2) * 11, 3.4, 3.4) : poly(-20 + i * 11, -40, -15 + i * 11, -40, -15 + i * 11, 0, -20 + i * 11, 0), 0);
    ctx.restore();
    eyes(ctx, 15, -23, 5, 3.7, tier - 1);
    mouth(ctx, 16, -15, 2.5);
  },
  plant(ctx, c, tier, a) {
    const leaf = '#5fae57', wood = '#9a7650';
    feet(ctx, tier === 4 ? wood : leaf, 7, a.step);
    const top = tier === 4 ? 9 : tier === 2 ? 8 : 0;
    if (tier === 2) for (let i = 0; i < 8; i++) { const g = (i / 8) * 6.3 + a.sway * 0.05; shape(ctx, c, oval(Math.cos(g) * 16, -25 + Math.sin(g) * 15, 8, 8)); }
    if (tier === 3) for (const s of [-1, 1]) { shape(ctx, c, curve(s * 12, -14, s * 30, -8, s * 27, -30 + a.sway * 3, s * 22, -20, s * 10, -20)); shape(ctx, '#e7627e', oval(s * 27, -32 + a.sway * 3, 5, 5)); }
    if (tier === 4) for (const [x, y, r] of [[-15, -40, 12], [15, -40, 12], [0, -50, 15]]) shape(ctx, leaf, oval(x + a.sway, y, r, r * 0.85));
    shape(ctx, tier === 2 ? '#fbe3a2' : c, tier === 4 ? curve(-13, -4, -18, -20, -14, -38, 0, -44, 14, -38, 18, -20, 13, -4, 0, 0, -13, -4) : oval(0, -19, 16, 16));
    if (tier === 1 || tier === 3) for (const s of [-1, 1]) shape(ctx, leaf, curve(0, -34, s * 8, -50, s * 17, -44 + a.sway * s, s * 10, -34, 0, -34));
    eyes(ctx, 2, -22 - top * 0.3, 6.5, 4, tier - 1);
    cheeks(ctx, 2, -14, 10);
    mouth(ctx, 3, -14 - top * 0.2, 3);
  },
  mystic(ctx, c, tier, a) {
    const light = shade(c, 0.6);
    const y = -7 + a.sway * 3;
    ctx.translate(0, y);
    if (tier >= 2) { ctx.save(); ctx.translate(0, -20); ctx.rotate(-0.3); shape(ctx, null, (g) => g.ellipse(0, 0, 25, 8, 0, Math.PI, 0), 3); ctx.restore(); }
    shape(ctx, c, tier === 1
      ? curve(0, -44, 4, -34, 14, -26, 22, -8, 0, -4, -22, -8, -14, -26, -4, -34, 0, -44)
      : curve(-16, -22, -16, -42, 0, -42, 16, -42, 16, -22, 17, -8, 13, 0, 8, -8, 4, 1, 0, -8, -4, 1, -8, -8, -13, 0, -17, -8, -16, -22));
    shape(ctx, 'rgba(255,255,255,.55)', oval(-7, -31, 3, 5, 0.5), 0);
    if (tier >= 2) { ctx.save(); ctx.translate(0, -20); ctx.rotate(-0.3); shape(ctx, null, (g) => g.ellipse(0, 0, 25, 8, 0, 0, Math.PI), 5.5); ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < (tier - 2) * 3; i++) { const g = a.t * 1.3 + (i * 6.28) / ((tier - 2) * 3); star(ctx, Math.cos(g) * 28, -24 + Math.sin(g) * 18, 5, '#ffe28a'); }
    if (tier === 4) { shape(ctx, '#3b3480', poly(-16, -36, 16, -36, 3, -64)); star(ctx, 3, -64, 6, '#ffe28a'); }
    eyes(ctx, 3, -25, 6.5, 4.2, tier > 2 ? 1 : 0);
    shape(ctx, light, oval(4, -16, 2.6, 2), 1.5);
    ctx.translate(0, -y);
  },
  demon(ctx, c, tier, a) {
    const dark = shade(c, -0.4), light = shade(c, 0.4);
    shape(ctx, null, curve(-12, -10, -28, -4, -26, -20 + a.sway * 3), 3);
    shape(ctx, dark, poly(-26, -28 + a.sway * 3, -32, -19 + a.sway * 3, -20, -19 + a.sway * 3));
    if (tier >= 2) for (const s of [-1, 1]) shape(ctx, dark, curve(s * 10, -26, s * 24, -48 - tier * 2 - a.sway * 2, s * (26 + tier * 3), -34, s * 30, -24, s * 24, -20, s * 18, -24, s * 10, -14));
    if (tier >= 4) shape(ctx, '#3a2338', poly(-14, -24, 14, -24, 21, 0, -21, 0));
    feet(ctx, dark, 7, a.step);
    for (const s of [-1, 1]) shape(ctx, '#fbe7c6', curve(s * 6, -33, s * 8, -42 - tier, s * (10 + tier * 2), -46 - tier * 2, s * 18, -38, s * 14, -28));
    shape(ctx, c, oval(0, -20, 16, 16));
    eyes(ctx, 3, -23, 6.5, 4, Math.max(1, tier - 1));
    shape(ctx, INK, curve(-4, -13, 3, -5, 10, -13, 3, -11, -4, -13), 1.4);
    shape(ctx, '#fff', poly(0, -12, 3, -12, 1.5, -8), 0);
    shape(ctx, light, oval(-7, -30, 3, 2, -0.6), 0);
  },
  dragon(ctx, c, tier, a) {
    const dark = shade(c, -0.25), belly = '#fdf0c8';
    shape(ctx, c, curve(-8, -14, -26, -16, -31, -4 + a.sway * 2, -20, 2, -6, -3));
    if (tier >= 2) for (const s of [-1, 1]) shape(ctx, shade(c, 0.35), curve(s * 9 - 4, -24, s * 20 - 6, -50 - tier * 2 + a.sway * 2, s * (28 + tier * 2) - 4, -40, s * 24 - 4, -26, s * 10 - 4, -16));
    feet(ctx, dark, 8, a.step);
    shape(ctx, c, oval(0, -14, 13, 13));
    shape(ctx, belly, oval(3, -11, 8, 9), 1.6);
    for (let i = 0; i < 3; i++) shape(ctx, dark, poly(-14 + i * 5, -36 - i * 4, -18 + i * 4, -46 - i * 4 - tier, -7 + i * 5, -41 - i * 3));
    shape(ctx, c, oval(2, -31, 15, 13));
    shape(ctx, shade(c, 0.25), oval(12, -27, 9, 7));
    shape(ctx, INK, oval(16, -29, 1.2, 1.4), 0);
    if (tier >= 3) for (const s of [-1, 1]) shape(ctx, '#fbe7c6', curve(s * 5, -42, s * 6 - 8, -54, s * 8 - 14, -58, s * 4 - 4, -52, s * 9, -40));
    eyes(ctx, 4, -34, 5.5, 4, tier - 1);
    if (tier === 1) shape(ctx, '#fff8e8', (g) => { g.moveTo(-15, -36); g.quadraticCurveTo(0, -60, 17, -38); g.lineTo(10, -42); g.lineTo(4, -37); g.lineTo(-3, -43); g.lineTo(-9, -36); g.closePath(); });
  },
  metal(ctx, c, tier, a) {
    const dark = shade(c, -0.35), light = shade(c, 0.5);
    const box = (x, y, w, h, r) => (g) => g.roundRect(x, y, w, h, r);
    if (tier === 3) for (const s of [-12, 12]) { shape(ctx, dark, oval(s, -6, 8, 8)); shape(ctx, light, oval(s, -6, 3, 3), 1.6); }
    else for (const s of [-1, 1]) shape(ctx, dark, box(s * 8 - 5, -8 - Math.max(0, s * a.step) * 4, 10, 8, 2));
    for (const s of [-1, 1]) shape(ctx, dark, tier >= 4 ? box(s * 22 - 8, -34, 16, 22, 5) : oval(s * 19, -18 + a.sway * s, 5, 6));
    if (tier === 2) { shape(ctx, null, (g) => { g.moveTo(-16, -22); g.lineTo(-25, -22); }, 4); shape(ctx, '#ffd97a', oval(-28, -22, 4, 8 * Math.abs(Math.cos(a.t * 2)) + 1.5)); }
    shape(ctx, c, box(-17, -38, 34, 31, tier === 1 ? 12 : 6));
    shape(ctx, light, box(-13, -34, 9, 4, 2), 0);
    shape(ctx, '#2c3a47', box(-10, -31, 25, 12, 5), 1.8);
    const glow = ['#9df5c5', '#ffd97a', '#7fd9ff', '#ff8a65'][tier - 1];
    for (const s of [-1, 1]) shape(ctx, glow, oval(3 + s * 6, -25, 2.8, 3.6), 0);
    shape(ctx, null, (g) => { g.moveTo(0, -38); g.lineTo(0, -46); }, 2.6);
    shape(ctx, glow, oval(0, -48, 3.6, 3.6));
    for (const x of [-6, 0, 6]) shape(ctx, null, (g) => { g.moveTo(x + 1, -15); g.lineTo(x + 1, -11); }, 2);
    if (tier === 4) shape(ctx, '#ffd166', poly(-12, -38, -14, -50, -6, -44, 0, -54, 6, -44, 14, -50, 12, -38));
  },
};

/** 단계가 높을수록 커집니다. */
export const sizeOf = (sp) => (0.86 + Math.min(5, sp.tier) * 0.12) * (sp.boss ? 1.9 : 1);
const HALO = { dragon: 'rgba(255,214,102,.75)', demon: 'rgba(190,60,90,.6)', plant: 'rgba(130,200,110,.7)', bug: 'rgba(255,190,80,.7)', metal: 'rgba(120,210,200,.65)', beast: 'rgba(255,205,120,.7)', bird: 'rgba(255,160,110,.65)', mystic: 'rgba(190,170,255,.7)' };

/** 몬스터 한 마리. opts: t(시간), face(±1), step(걷기 -1~1), swing(공격 0~1), scale */
export function drawCreature(ctx, sp, { t = 0, face = 1, moving = false, swing = 0, scale = 1, wind = 0, hurt = 0 } = {}) {
  const tier = Math.min(4, sp.tier);
  const a = { t, sway: Math.sin(t * 3), step: moving ? Math.sin(t * 14) : 0 };
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  const k = scale * sizeOf(sp);
  ctx.scale(face * k, k);
  const squash = moving ? Math.abs(a.step) * 0.05 : a.sway * 0.02;
  // 공격 전에는 몸을 뒤로 당겨 웅크리고, 맞으면 납작하게 찌그러집니다.
  ctx.translate(Math.sin(swing * Math.PI) * 15 - wind * 11, -Math.abs(a.step) * 3);
  ctx.rotate(-wind * 0.14);
  ctx.scale(1 + squash + wind * 0.1 + hurt * 0.16, 1 - squash - wind * 0.12 - hurt * 0.16);
  const look = SPECIES[sp.look] ?? sp; // 돌연변이는 원종의 모습을 빌려 씁니다.
  if (sp.tier >= 5) {
    // 5단계 이상: 등 뒤의 회전하는 후광
    ctx.save(); ctx.translate(0, -26); ctx.rotate(t * 0.5);
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); shape(ctx, HALO[sp.family], poly(-5, -26, 5, -26, 0, -42), 0); }
    ctx.restore();
  }
  if (EXTRA[look.id]) EXTRA[look.id](ctx, sp.color, a, BODY);
  else BODY[sp.family](ctx, sp.color, tier, a);
  if (sp.mutant) for (let i = 0; i < 3; i++) { const g = t * 1.8 + i * 2.1; star(ctx, Math.cos(g) * 27, -24 + Math.sin(g) * 20, 5, '#fff2a0'); }
  if (sp.tier === 6 && !sp.boss) for (const x of [-11, 0, 11]) star(ctx, x, -76 + Math.abs(x) * 0.35 + a.sway * 2, 6, '#ffe28a');
  else if (sp.tier === 5 && !sp.mutant) star(ctx, 0, -70 + a.sway * 2, 7, sp.boss ? '#ff7a45' : '#fff2b0');
  ctx.restore();
}

// 내려베기, 올려베기, 크게 내려찍기
const SWINGS = [[-1.6, 1.5], [1.8, -1.1], [-2.5, 1.9]];
function swingAngle(p, combo) {
  const [from, to] = SWINGS[combo], out = 1 - (1 - Math.min(1, p / 0.5)) ** 3, back = Math.max(0, (p - 0.7) / 0.3);
  return (from + (to - from) * out) * (1 - back) + 0.35 * back;
}

/** 주인공: 초록 머리, 노란 목도리의 믹스 견습생 */
export function drawHero(ctx, { t = 0, face = 1, moving = false, swing = 0, down = false, weapon = 0, combo = 0, roll = -1, spin = 0 } = {}) {
  const step = moving ? Math.sin(t * 13) : 0, breath = Math.sin(t * 3);
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.scale(face * (spin > 0 ? Math.cos(spin * 37) || 0.1 : 1), 1);
  if (roll >= 0) { ctx.translate(0, -20); ctx.rotate(roll * Math.PI * 2); ctx.scale(0.88, 0.88); ctx.translate(0, 26); }
  // 베기마다 앞으로 내딛고, 마무리 일격은 더 깊이 들어갑니다.
  if (swing > 0) { const push = Math.sin((1 - swing) * Math.PI); ctx.translate(push * (combo === 2 ? 11 : 5), 0); ctx.rotate(push * (combo === 1 ? -0.08 : combo === 2 ? 0.2 : 0.12)); }
  if (down) { ctx.translate(0, -8); ctx.rotate(-Math.PI / 2); ctx.translate(0, 20); }
  ctx.translate(0, -Math.abs(step) * 3);
  for (const s of [-1, 1]) shape(ctx, '#6b4a3a', oval(s * 5 + step * s * 4, -3, 5.5, 4));
  // 목도리 꼬리
  shape(ctx, '#ffcf4a', curve(-5, -23, -18, -24 + breath * 2, -24 - Math.abs(step) * 4, -16 + breath * 3, -16, -14, -5, -18));
  shape(ctx, '#e9604f', (g) => g.roundRect(-9, -23, 18, 19, 6));
  shape(ctx, '#fff4dc', (g) => g.roundRect(-3, -21, 8, 16, 3), 1.4);
  // 무기: 강화할수록 길어지는 믹스 국자검
  ctx.save();
  ctx.translate(8, -14);
  ctx.rotate(spin > 0 ? 1.5 : swing > 0 ? swingAngle(1 - swing, combo) : 0.35 + breath * 0.05);
  const len = 22 + Math.min(8, weapon) * 1.5;
  shape(ctx, weapon >= 10 ? '#c9a4ff' : weapon >= 6 ? '#ffd166' : weapon >= 3 ? '#a8e0f2' : '#dfe6ea', poly(-3, -6, -3.5, -len, 0, -len - 6, 3.5, -len, 3, -6));
  shape(ctx, '#7a5236', (g) => g.roundRect(-6, -7, 12, 4, 2));
  shape(ctx, '#ffd9b8', oval(0, -1, 4, 4), 1.8);
  ctx.restore();
  shape(ctx, '#ffcf4a', (g) => g.roundRect(-10, -26, 20, 7, 3.5));
  // 머리
  shape(ctx, '#2f8f7b', oval(-2, -41, 17.5, 16.5));
  shape(ctx, '#ffd9b8', oval(3, -37, 13.5, 12.5));
  shape(ctx, '#3aa88f', curve(-14, -38, -10, -56, 6, -56, 20, -54, 18, -39, 13, -46, 9, -46, 7, -40, 3, -45, -3, -39, -5, -44, -10, -37, -14, -38));
  shape(ctx, '#3aa88f', curve(-2, -54, -6, -64, 4, -65, 1, -60, 6, -55), 2);
  // 고글
  shape(ctx, '#5b4636', (g) => g.roundRect(-13, -53, 30, 5, 2), 1.8);
  for (const x of [1, 11]) shape(ctx, '#aee6f5', oval(x, -51, 5, 4.4), 2);
  if (down) for (const x of [2, 10]) shape(ctx, null, (g) => { g.moveTo(x - 2, -38); g.lineTo(x + 2, -34); g.moveTo(x + 2, -38); g.lineTo(x - 2, -34); }, 2);
  else for (const x of [2, 10.5]) { shape(ctx, INK, oval(x, -36, 2.1, 3.3), 0); shape(ctx, '#fff', oval(x + 0.7, -37.3, 0.8, 1), 0); }
  cheeks(ctx, 6, -31, 7);
  mouth(ctx, 7, -31, 2);
  ctx.restore();
}

export function drawCore(ctx, sp, t = 0, r = 11) {
  ctx.save();
  ctx.lineJoin = 'round';
  const y = -r - 5 + Math.sin(t * 4) * 3;
  const g = ctx.createRadialGradient(-r * 0.35, y - r * 0.4, 1, 0, y, r);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.45, sp.color);
  g.addColorStop(1, shade(sp.color, -0.3));
  shape(ctx, g, oval(0, y, r, r));
  shape(ctx, null, (c) => c.ellipse(0, y, r * 1.35, r * 0.4, -0.35, 0, 7), 2);
  star(ctx, r * 0.9, y - r * 0.9, 4, '#fff6c9');
  ctx.restore();
}

// ---------- UI용 초상화 ----------
const cache = new Map();
export function portrait(speciesId, { silhouette = false } = {}) {
  const key = speciesId + (silhouette ? ':s' : '');
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const ctx = c.getContext('2d');
  const sp = SPECIES[speciesId];
  ctx.translate(speciesId === 'hero' ? 74 : 80, 142);
  ctx.scale(2, 2);
  if (speciesId === 'hero') drawHero(ctx, { t: 0.5 });
  else drawCreature(ctx, sp, { t: 0.5, scale: (sp.tier >= 5 ? 0.78 : EXTRA[sp.look ?? sp.id] ? 0.85 : 0.95) / sizeOf(sp) });
  if (silhouette) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#b9ab93';
    ctx.fillRect(0, 0, 160, 160);
  }
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}
