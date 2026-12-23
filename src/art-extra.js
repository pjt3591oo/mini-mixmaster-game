// 특산종·전설종·최종 보스의 전용 그림. 좌표계는 art.js와 같습니다(발밑이 원점, 오른쪽을 봄).
import { INK, shade, shape, oval, poly, curve, eyes, cheeks, mouth, feet, star } from './art-kit.js';

// 외곽선이 있는 굵은 선
const line = (ctx, color, width, draw) => {
  ctx.beginPath(); draw(ctx); ctx.strokeStyle = INK; ctx.lineWidth = width + 4.5; ctx.stroke();
  ctx.beginPath(); draw(ctx); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
};
const gear = (ctx, x, y, r, teeth, rot, color) => {
  shape(ctx, color, (g) => {
    for (let i = 0; i < teeth * 4; i++) {
      const a = rot + (i / (teeth * 4)) * Math.PI * 2, k = i % 4 < 2 ? r : r * 0.8;
      g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    g.closePath();
  });
  shape(ctx, shade(color, -0.35), oval(x, y, r * 0.38, r * 0.38));
};

export const EXTRA = {
  // ---------- 조개해변 ----------
  crab(ctx, c, a) {
    const dark = shade(c, -0.25);
    for (const s of [-1, 1]) for (const i of [0, 1]) shape(ctx, null, (g) => { g.moveTo(s * (10 + i * 5), -8); g.lineTo(s * (17 + i * 5), -7 + i * 2); g.lineTo(s * (18 + i * 5) + a.step * 2, 0); }, 3);
    for (const s of [-1, 1]) {
      const y = -29 + a.sway * s * 2;
      line(ctx, c, 4, (g) => { g.moveTo(s * 15, -15); g.lineTo(s * 23, y + 8); });
      shape(ctx, c, oval(s * 25, y, 9, 8));
      shape(ctx, '#fff9ea', poly(s * 25, y - 1, s * 21, y - 11, s * 30, y - 10), 2);
    }
    for (const s of [-1, 1]) shape(ctx, null, (g) => { g.moveTo(s * 5 + 2, -20); g.lineTo(s * 6 + 2, -28); }, 3);
    shape(ctx, c, oval(0, -13, 19, 11));
    shape(ctx, dark, oval(-9, -18, 3, 1.8), 0);
    shape(ctx, dark, oval(-3, -20, 2, 1.3), 0);
    eyes(ctx, 2, -30, 6, 4.4, 1);
    cheeks(ctx, 2, -11, 10);
    mouth(ctx, 2, -12, 3.5);
  },
  seal(ctx, c, a) {
    const light = shade(c, 0.55), dark = shade(c, -0.22);
    for (const s of [-1, 1]) shape(ctx, dark, oval(-26, -8 + s * 4 + a.sway, 8, 3.6, s * 0.5));
    shape(ctx, c, curve(-26, -7, -16, -26, 2, -26, 18, -20, 18, -4, 0, 3, -26, -3));
    shape(ctx, light, oval(4, -7, 12, 6), 0);
    shape(ctx, dark, oval(-3, -2 - Math.abs(a.step) * 3, 8, 3.6, 0.3));
    shape(ctx, c, oval(8, -26, 14, 13));
    shape(ctx, light, oval(14, -21, 7, 5), 1.6);
    shape(ctx, INK, oval(15, -24, 2.5, 1.8), 0);
    for (const y of [-21, -18.5]) shape(ctx, null, (g) => { g.moveTo(19, y); g.lineTo(26, y - 1); }, 1.3);
    eyes(ctx, 9, -29, 6, 4, 0);
    cheeks(ctx, 9, -21, 8);
  },
  penguin(ctx, c, a) {
    for (const s of [-1, 1]) shape(ctx, '#f7a733', oval(s * 6 + 1, -2 - Math.max(0, s * a.step) * 4, 6, 3));
    shape(ctx, shade(c, -0.2), oval(-14, -17, 4.5, 11, 0.35 + a.sway * 0.12));
    shape(ctx, c, oval(0, -21, 15, 19));
    shape(ctx, '#fff', oval(4, -15, 10, 12), 0);
    shape(ctx, '#fff', oval(4, -28, 11, 8), 0);
    shape(ctx, '#ef6a5b', (g) => g.roundRect(-13, -21, 27, 6, 3));
    shape(ctx, '#ef6a5b', poly(-9, -16, -15, -5, -7, -6));
    shape(ctx, shade(c, -0.2), oval(13, -13, 3.6, 8, -0.3 - a.sway * 0.12));
    eyes(ctx, 4, -30, 5.5, 3.7, 1);
    shape(ctx, '#f7a733', poly(3, -27, 14, -24.5, 3, -22));
  },
  jelly(ctx, c, a) {
    const y = -9 + a.sway * 3;
    ctx.translate(0, y);
    for (let i = -2; i <= 2; i++) line(ctx, shade(c, 0.35), 3, (g) => { g.moveTo(i * 6, -15); g.quadraticCurveTo(i * 6 + 5 * Math.sin(a.t * 4 + i), -6, i * 6 - 3 * Math.sin(a.t * 4 + i), 4 - Math.abs(i) * 3); });
    shape(ctx, c, curve(-19, -14, -21, -42, 0, -42, 21, -42, 19, -14, 13, -20, 9, -13, 4, -19, 0, -13, -5, -19, -9, -13, -13, -20, -19, -14));
    shape(ctx, 'rgba(255,255,255,.6)', oval(-8, -32, 3, 6, 0.6), 0);
    for (const [x, yy] of [[6, -37], [13, -30]]) shape(ctx, 'rgba(255,255,255,.55)', oval(x, yy, 2, 2), 0);
    eyes(ctx, 3, -25, 6.5, 4, 0);
    cheeks(ctx, 3, -18, 10);
    ctx.translate(0, -y);
  },
  // ---------- 눈꽃설원 ----------
  snowflower(ctx, c, a) {
    feet(ctx, '#5c9fb5', 7, a.step);
    shape(ctx, '#7fc4cf', curve(-6, -4, -9, -12, -7, -18, 7, -18, 7, -18, 9, -12, 6, -4));
    for (const s of [-1, 1]) shape(ctx, '#7fc4cf', oval(s * 14, -9 + a.sway * s, 7, 3.4, -s * 0.5));
    for (let i = 0; i < 6; i++) {
      const g = (i / 6) * Math.PI * 2 + Math.PI / 6 + a.sway * 0.04, cx = Math.cos(g), sy = Math.sin(g);
      shape(ctx, i % 2 ? c : '#ffffff', poly(cx * 8 - sy * 6, -28 + sy * 8 + cx * 6, cx * 26, -28 + sy * 23, cx * 8 + sy * 6, -28 + sy * 8 - cx * 6));
    }
    shape(ctx, '#f7fcff', oval(0, -28, 13, 12.5));
    eyes(ctx, 2, -30, 5.8, 3.9, 1);
    cheeks(ctx, 2, -23, 8);
    mouth(ctx, 3, -24, 2.5);
  },
  icedragon(ctx, c, a) {
    const ice = shade(c, 0.65);
    shape(ctx, c, curve(-6, -14, -28, -14, -34, -25 + a.sway * 2, -28, -2, -6, -2));
    feet(ctx, shade(c, -0.25), 9, a.step);
    for (let i = 0; i < 4; i++) shape(ctx, ice, poly(-22 + i * 6, -10 - i * 5, -25 + i * 5, -25 - i * 7, -14 + i * 6, -15 - i * 5));
    shape(ctx, c, oval(-1, -13, 15, 12));
    line(ctx, c, 11, (g) => { g.moveTo(6, -18); g.quadraticCurveTo(14, -28, 9, -38); });
    shape(ctx, '#f3fbff', oval(4, -9, 8, 7), 1.6);
    for (const s of [-1, 1]) shape(ctx, ice, poly(6 + s * 5, -46, 2 + s * 8, -60, 11 + s * 5, -47));
    shape(ctx, c, oval(10, -40, 12.5, 10));
    shape(ctx, shade(c, 0.3), oval(19, -36, 8, 6));
    shape(ctx, INK, oval(23, -38, 1.2, 1.4), 0);
    eyes(ctx, 11, -43, 5, 3.7, 2);
  },
  snowbot(ctx, c, a) {
    shape(ctx, c, oval(0, -12, 19, 13));
    for (const s of [-1, 1]) line(ctx, '#8a6a4d', 2.2, (g) => { g.moveTo(s * 14, -20); g.lineTo(s * 27, -27 + a.sway * s * 2); g.moveTo(s * 22, -24); g.lineTo(s * 24, -32 + a.sway * s * 2); });
    for (const y of [-15, -8]) shape(ctx, '#e9604f', oval(3, y, 2.4, 2.4), 1.5);
    shape(ctx, c, oval(0, -32, 15, 13));
    shape(ctx, '#4d8f8a', (g) => g.roundRect(-14, -24, 28, 5, 2.5));
    shape(ctx, '#2c3a47', (g) => g.roundRect(-9, -38, 24, 10, 5), 1.8);
    for (const s of [-1, 1]) shape(ctx, '#7fe9ff', oval(3 + s * 5.5, -33, 2.5, 3), 0);
    shape(ctx, '#f7933d', poly(6, -28, 20, -25.5, 6, -24), 1.8);
    shape(ctx, '#657a8c', poly(-13, -43, -10, -56, 9, -56, 12, -43));
    shape(ctx, '#ffd97a', oval(0, -50, 3, 3), 1.6);
  },
  frostimp(ctx, c, a) {
    line(ctx, '#a5734d', 6, (g) => { g.moveTo(18, -12); g.lineTo(27, -38 + a.sway * 2); });
    for (const [x, y] of [[21, -35], [32, -33], [25, -45]]) shape(ctx, '#dff5ff', poly(x, y + a.sway * 2, x + 3, y - 7 + a.sway * 2, x + 6, y + a.sway * 2), 1.8);
    feet(ctx, shade(c, -0.3), 8, a.step);
    shape(ctx, c, oval(0, -22, 18, 18));
    shape(ctx, '#fff8ea', curve(-17, -15, -8, -9, 0, -12, 8, -9, 17, -15, 15, -3, 0, -3, -15, -3, -17, -15));
    for (const x of [-8, 1, 9]) shape(ctx, '#8b6b52', oval(x, -7, 2.4, 1.6), 0);
    shape(ctx, '#dff5ff', poly(-3, -38, 3, -57, 9, -38));
    shape(ctx, '#33476e', curve(-15, -31, -14, -43, -2, -40, 4, -36, 15, -39, 15, -30, 4, -33, -4, -31, -15, -31));
    eyes(ctx, 3, -25, 6.5, 4, 2);
    for (const s of [-1, 1]) shape(ctx, '#fff', poly(3 + s * 4 - 1.6, -17, 3 + s * 4, -22, 3 + s * 4 + 1.6, -17), 1.4);
    shape(ctx, null, (g) => { g.moveTo(-3, -17); g.lineTo(9, -17); }, 1.8);
  },
  // ---------- 구름정원 ----------
  sheep(ctx, c, a) {
    for (const s of [-1, 1]) for (const i of [0, 1]) shape(ctx, '#5d5470', (g) => g.roundRect(s * 9 - 3 + i * 4, -8 - Math.max(0, s * a.step) * 3, 5, 8, 2));
    ctx.beginPath();
    for (const [x, y, r] of [[-16, -15, 10], [-15, -28, 10], [-4, -36, 11], [9, -33, 10], [14, -20, 10], [0, -14, 13], [0, -24, 15]]) { ctx.moveTo(x + r, y); ctx.arc(x, y + a.sway * 0.5, r, 0, 7); }
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = c; ctx.fill();
    shape(ctx, shade(c, -0.1), oval(-6, -11, 13, 5), 0);
    shape(ctx, '#ffd23f', poly(-24, -44, -16, -44, -20, -36, -13, -36, -25, -23, -22, -33, -28, -33), 2);
    shape(ctx, '#75698c', oval(11, -22, 10.5, 11));
    for (const s of [-1, 1]) line(ctx, '#f3cf8a', 3.6, (g) => g.arc(11 + s * 12, -27, 5, s > 0 ? -2.6 : -4, s > 0 ? 1.6 : 0.4));
    eyes(ctx, 12, -24, 5, 3.6, 2);
    shape(ctx, INK, oval(14, -17, 2, 1.4), 0);
  },
  hawk(ctx, c, a) {
    const y = -9 + a.sway * 3, dark = shade(c, -0.3), bolt = '#ffd23f', f = a.sway * 5;
    ctx.translate(0, y);
    shape(ctx, bolt, poly(-10, -14, -26, -10, -21, -5, -34, 3, -14, -2, -18, -7, -6, -8));
    for (const s of [-1, 1]) {
      shape(ctx, dark, poly(s * 8, -26, s * 26, -46 - f, s * 42, -44 - f, s * 36, -36 - f, s * 38, -29 - f, s * 29, -28, s * 28, -20, s * 9, -13));
      shape(ctx, bolt, poly(s * 17, -31, s * 30, -40 - f, s * 27, -33 - f, s * 32, -33 - f, s * 18, -22, s * 21, -28), 1.6);
    }
    shape(ctx, c, oval(0, -20, 14, 15));
    shape(ctx, '#fff4d6', oval(3, -13, 8, 7), 0);
    for (const [x, h] of [[-8, 9], [-2, 13], [4, 10]]) shape(ctx, bolt, poly(x - 3, -32, x - 3, -34 - h, x + 4, -33));
    eyes(ctx, 4, -24, 5.6, 3.9, 3);
    shape(ctx, '#f7a733', curve(5, -21, 18, -21, 16, -11, 12, -15, 5, -15));
    ctx.translate(0, -y);
  },
  serpent(ctx, c, a) {
    const w = a.sway * 2 + a.step * 3;
    const body = (g) => { g.moveTo(-32, -4); g.bezierCurveTo(-24, -24 - w, -14, 10, -2, -6); g.bezierCurveTo(8, -20, -10, -28 + w, 6, -40); };
    line(ctx, c, 14, body);
    ctx.save();
    ctx.setLineDash([4, 11]); ctx.lineCap = 'butt'; ctx.lineWidth = 13;
    for (const [col, off] of [['#ff8f7a', 0], ['#ffd866', -5]]) { ctx.beginPath(); body(ctx); ctx.lineDashOffset = off; ctx.strokeStyle = col; ctx.stroke(); }
    ctx.restore();
    for (const s of [-1, 1]) shape(ctx, '#ffe9a8', curve(8 + s * 5, -50, 8 + s * 9, -56, 6 + s * 9, -66, 8 + s * 15, -58, 8 + s * 10, -47));
    shape(ctx, c, oval(8, -43, 14, 11.5));
    shape(ctx, shade(c, 0.35), oval(17, -39, 9, 7));
    shape(ctx, INK, oval(22, -41, 1.2, 1.4), 0);
    line(ctx, '#ffe9a8', 1.6, (g) => { g.moveTo(22, -36); g.quadraticCurveTo(32, -34, 34, -26 + a.sway * 3); });
    eyes(ctx, 9, -46, 5.4, 4, 2);
  },
  sylph(ctx, c, a) {
    const y = -8 + a.sway * 3, light = shade(c, 0.55);
    ctx.translate(0, y);
    for (const s of [-1, 1]) {
      shape(ctx, light, curve(s * 6, -26, s * 16, -54, s * 32, -48 + a.sway * s * 2, s * 34, -30, s * 6, -21));
      shape(ctx, light, curve(s * 6, -20, s * 26, -22, s * 26, -10 + a.sway * s * 2, s * 18, -4, s * 6, -15));
    }
    shape(ctx, c, curve(-13, -24, -14, -8, 0, -4, 10, 0, 4, 6, 18, 2, 11, -10, 14, -16, 13, -24, 0, -34, -13, -24));
    shape(ctx, null, curve(-7, -12, 0, -7, 8, -11), 2);
    shape(ctx, '#fff2df', oval(0, -31, 12, 11.5));
    shape(ctx, shade(c, -0.25), curve(-13, -28, -18, -48, 0, -47, 14, -50, 24, -58, 20, -42, 13, -29, 10, -39, 2, -39, -6, -38, -13, -28));
    eyes(ctx, 3, -30, 5.2, 3.7, 1);
    cheeks(ctx, 3, -24.5, 7.5);
    mouth(ctx, 4, -25, 2);
    ctx.translate(0, -y);
  },
  // ---------- 태엽유적 ----------
  scarab(ctx, c, a) {
    ctx.save(); ctx.translate(-4, -47); ctx.rotate(a.t * 0.6);
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); shape(ctx, '#ffe07a', poly(-3.5, -11, 3.5, -11, 0, -19), 1.8); }
    ctx.restore();
    shape(ctx, '#ff9d3d', oval(-4, -47, 10, 10));
    for (const x of [-14, -4, 6]) shape(ctx, null, (g) => { g.moveTo(x, -8); g.lineTo(x - 5, -4); g.lineTo(x - 4 + a.step * 3, 0); }, 3.2);
    shape(ctx, shade(c, -0.35), oval(12, -17, 11, 11));
    shape(ctx, c, oval(-5, -19, 20, 16));
    shape(ctx, null, curve(-24, -20, -6, -28, 13, -26), 2.2);
    shape(ctx, null, (g) => { g.moveTo(-6, -25); g.lineTo(-7, -4); }, 2.2);
    shape(ctx, '#3fb8ad', poly(-6, -32, -1, -26, -6, -20, -11, -26), 1.8);
    for (const s of [0, 1]) shape(ctx, c, curve(17, -24 + s * 12, 34, -30 + s * 16, 36, -20 + s * 3, 27, -22 + s * 7, 20, -17 + s * 3));
    eyes(ctx, 14, -20, 4.6, 3.6, 3);
  },
  sage(ctx, c, a) {
    line(ctx, '#6b5138', 3.4, (g) => { g.moveTo(25, 0); g.lineTo(25, -44); g.arc(20, -44, 5, 0, -4, true); });
    shape(ctx, '#8fe3b0', oval(20, -44, 3.5, 3.5), 1.8);
    for (const s of [-1, 1]) shape(ctx, shade(c, -0.2), curve(s * 10, -8, s * 20, -4, s * 22, 0, s * 8, 1, s * 4, -2));
    shape(ctx, c, curve(-15, -2, -19, -22, -15, -42, 0, -47, 15, -42, 19, -22, 15, -2, 0, 2, -15, -2));
    for (const [x, y, r] of [[-13, -44, 8], [-3, -50, 10], [9, -46, 9]]) shape(ctx, '#7fae5a', oval(x + a.sway * 0.6, y, r, r * 0.8));
    for (const [x, y] of [[-8, -51], [6, -52]]) shape(ctx, '#ffb6c8', oval(x + a.sway * 0.6, y, 3, 3), 1.5);
    eyes(ctx, 2, -31, 6.5, 3.8, 0);
    for (const s of [-1, 1]) shape(ctx, '#e8f0d8', curve(2 + s * 2, -37, 2 + s * 8, -43, 2 + s * 14, -36, 2 + s * 8, -36, 2 + s * 2, -35), 1.8);
    shape(ctx, '#e8f0d8', curve(-11, -24, 0, -30, 2, -24, 6, -30, 15, -24, 14, -8, 3, -1 + a.sway, -9, -8, -11, -24));
    shape(ctx, shade(c, -0.25), oval(3, -26, 3.4, 2.6), 1.8);
  },
  mask(ctx, c, a) {
    const y = -8 + a.sway * 3;
    ctx.translate(0, y);
    for (let i = -2; i <= 2; i++) line(ctx, i % 2 ? '#e0a83b' : '#4b2e57', 4, (g) => { g.moveTo(i * 6, -10); g.quadraticCurveTo(i * 9 + Math.sin(a.t * 3 + i) * 5, 0, i * 10 - 4, 8 - Math.abs(i) * 3); });
    for (const s of [-1, 1]) shape(ctx, '#4b2e57', curve(s * 13, -38, s * 32, -46, s * 28, -64, s * 20, -52, s * 6, -46));
    shape(ctx, c, curve(-19, -42, 0, -54, 19, -42, 23, -20, 0, -4, -23, -20, -19, -42));
    shape(ctx, '#f6e6cf', curve(1, -50, 19, -44, 17, -38, 20, -20, 1, -6), 2);
    for (const s of [-1, 1]) shape(ctx, INK, curve(2 + s * 3, -27, 2 + s * 8, -36, 2 + s * 15, -34, 2 + s * 12, -24, 2 + s * 3, -27), 1.5);
    for (const s of [-1, 1]) shape(ctx, '#ffe07a', oval(2 + s * 9, -29.5, 2.4, 2.8), 0);
    shape(ctx, INK, curve(-8, -19, 2, -8, 12, -19, 2, -15, -8, -19), 1.5);
    shape(ctx, '#e0a83b', poly(0, -48, 5, -42, 0, -36, -5, -42), 2);
    ctx.translate(0, -y);
  },
  idol(ctx, c, a) {
    const dark = shade(c, -0.25), light = shade(c, 0.22), glow = `rgba(120,255,225,${0.7 + a.sway * 0.25})`;
    for (const s of [-1, 1]) shape(ctx, dark, (g) => g.roundRect(s * 9 - 7, -9 - Math.max(0, s * a.step) * 4, 14, 9, 2));
    for (const s of [-1, 1]) shape(ctx, dark, (g) => g.roundRect(s * 24 - 7, -31 + a.sway * s, 14, 23, 5));
    shape(ctx, c, poly(-18, -7, -20, -34, -14, -53, 14, -53, 20, -34, 18, -7));
    shape(ctx, light, poly(-15, -42, 20, -42, 22, -36, -16, -36), 2);
    for (const s of [-1, 1]) shape(ctx, glow, (g) => g.rect(3 + s * 8 - 3.5, -34, 7, 4.5), 1.8);
    shape(ctx, light, poly(1, -36, 6, -36, 9, -22, -1, -22), 2);
    shape(ctx, null, (g) => { g.moveTo(-6, -17); g.lineTo(13, -17); }, 2.6);
    ctx.strokeStyle = glow; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-6, -48); ctx.lineTo(0, -45); ctx.lineTo(6, -48); ctx.moveTo(-9, -12); ctx.lineTo(-4, -10); ctx.stroke();
    shape(ctx, '#6fae5a', oval(-13, -53, 7, 3.4), 1.8);
  },
  // ---------- 신화 ----------
  arka(ctx, c, a, base) {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) shape(ctx, ['#ffd97a', '#ffc0b0', '#bfe4ff', '#ffffff'][i], oval(s * (16 + i * 4) - 5, -38 + i * 7 + a.sway * s * 2, 16 - i * 2, 4.6, -s * (0.75 - i * 0.28)));
    base.dragon(ctx, c, 4, a);
    star(ctx, 5, -50, 6, '#ffd23f');
  },
  nell(ctx, c, a) {
    const y = -6 + a.sway * 3;
    ctx.translate(0, y);
    for (const s of [-1, 1]) shape(ctx, '#241a3d', curve(s * 8, -30, s * 30, -62, s * 42, -42, s * 34, -36, s * 38, -20, s * 28, -22, s * 26, -8, s * 18, -14, s * 6, -10));
    shape(ctx, c, curve(-15, -26, -22, -8, -18, 6, -12, -1, -8, 7, -3, 0, 2, 8, 7, 0, 12, 7, 16, -1, 20, 5, 22, -10, 15, -26));
    for (const s of [-1, 1]) shape(ctx, '#d9c6ff', curve(s * 7, -44, s * 10, -58, s * 22, -66, s * 22, -50, s * 14, -38));
    shape(ctx, c, oval(0, -32, 17, 16));
    shape(ctx, '#0f0a1e', oval(3, -31, 12, 10), 2);
    for (const s of [-1, 1]) shape(ctx, '#ff6fb0', oval(3 + s * 5.5, -31, 2.8, 4), 0);
    shape(ctx, '#ffe07a', oval(3, -42, 3.4, 4.4), 1.8);
    for (let i = 0; i < 5; i++) { const g = a.t * 1.2 + i * 1.256; shape(ctx, '#b98cff', oval(Math.cos(g) * 30, -24 + Math.sin(g) * 12, 3, 3), 1.5); }
    ctx.translate(0, -y);
  },
  ygran(ctx, c, a) {
    const wood = '#8d6b48', stone = '#93a08f';
    for (const s of [-1, 1]) shape(ctx, stone, (g) => g.roundRect(s * 10 - 8, -10 - Math.max(0, s * a.step) * 4, 16, 10, 3));
    for (const s of [-1, 1]) {
      line(ctx, wood, 7, (g) => { g.moveTo(s * 14, -26); g.quadraticCurveTo(s * 28, -24, s * 26, -9 + a.sway * s); });
      shape(ctx, stone, oval(s * 26, -8 + a.sway * s, 7, 7));
    }
    for (const [x, y, r] of [[-20, -44, 12], [20, -44, 12], [-9, -56, 13], [10, -56, 13]]) shape(ctx, c, oval(x + a.sway, y, r, r * 0.85));
    shape(ctx, wood, curve(-15, -5, -20, -22, -14, -42, 0, -48, 14, -42, 20, -22, 15, -5, 0, 1, -15, -5));
    for (const s of [-1, 1]) shape(ctx, stone, oval(s * 15, -36, 8, 7));
    shape(ctx, shade(c, 0.2), oval(a.sway, -53, 12, 9));
    for (const [x, y] of [[-19, -46], [18, -48], [3, -58], [-7, -52]]) shape(ctx, '#ffe07a', oval(x + a.sway, y, 2.8, 2.8), 1.5);
    eyes(ctx, 2, -28, 6.5, 4.2, 3);
    shape(ctx, '#8ff0c0', poly(2, -21, 7, -14, 2, -7, -3, -14), 2);
  },
  chrono(ctx, c, a, base) {
    gear(ctx, -3, -34, 34, 10, a.t * 0.5, '#c9973f');
    gear(ctx, 27, -56, 12, 7, -a.t * 1.3, '#d9b36a');
    base.metal(ctx, c, 4, a);
    shape(ctx, '#fff4d6', oval(1, -13, 8, 7));
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath();
    for (const [speed, len] of [[2, 5], [0.4, 3.4]]) { ctx.moveTo(1, -13); ctx.lineTo(1 + Math.cos(a.t * speed) * len, -13 + Math.sin(a.t * speed) * len); }
    ctx.stroke();
  },
};
