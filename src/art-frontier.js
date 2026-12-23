// 단풍계곡·별모래사막·달빛늪·별바다 몬스터와 새 신화종, 마지막 보스의 그림. 좌표계는 art.js와 같습니다.
import { INK, shade, shape, oval, poly, curve, eyes, cheeks, mouth, feet, star, line } from './art-kit.js';

export const FRONTIER = {
  // ---------- 단풍계곡 ----------
  squirrel(ctx, c, a) {
    const dark = shade(c, -0.28), light = shade(c, 0.6);
    shape(ctx, dark, curve(-8, -6, -30, -2, -30, -24 + a.sway * 2, -32, -50, -14, -50 + a.sway * 2, -4, -46, -10, -36, -20, -36, -16, -24, -12, -16, -8, -6));
    feet(ctx, dark, 7, a.step);
    for (const s of [-1, 1]) shape(ctx, c, poly(2 + s * 5, -38, 2 + s * 13, -53, 2 + s * 15, -34));
    shape(ctx, c, oval(1, -21, 15, 17));
    shape(ctx, light, oval(4, -13, 9, 9), 0);
    for (const s of [-1, 1]) shape(ctx, light, oval(4 + s * 8, -20, 6.5, 5.5), 1.6); // 가득 찬 볼
    eyes(ctx, 3, -29, 6, 4, 1);
    shape(ctx, INK, oval(5, -23, 1.8, 1.3), 0);
    shape(ctx, '#b57a3e', oval(8, -9, 6, 6.5)); // 도토리
    shape(ctx, '#7a4e2c', curve(1, -11, 2, -18, 8, -18, 14, -18, 15, -11, 8, -13, 1, -11), 2);
  },
  persimmon(ctx, c, a) {
    feet(ctx, '#7c9a45', 7, a.step);
    shape(ctx, c, curve(-19, -18, -20, -36, -2, -35, 18, -37, 20, -18, 19, -3, 0, -3, -19, -3, -19, -18));
    shape(ctx, 'rgba(255,255,255,.4)', oval(-10, -25, 3, 5, 0.5), 0);
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(0, -35); ctx.rotate(-1.25 + i * 0.83 + a.sway * 0.04); shape(ctx, '#7fae4f', curve(-4, 0, -8, -9, 0, -16, 8, -9, 4, 0)); ctx.restore(); }
    line(ctx, '#7a5a38', 2.6, (g) => { g.moveTo(0, -37); g.quadraticCurveTo(1, -46, 6 + a.sway, -50); });
    eyes(ctx, 3, -20, 6.5, 4.2, 1);
    cheeks(ctx, 3, -12, 11);
    mouth(ctx, 4, -13, 3);
  },
  owl(ctx, c, a) {
    const dark = shade(c, -0.3), light = shade(c, 0.6);
    for (const s of [-1, 1]) shape(ctx, '#f7b733', oval(s * 6 + 1, -2 - Math.max(0, s * a.step) * 4, 5.5, 3));
    for (const s of [-1, 1]) shape(ctx, dark, curve(s * 12, -32, s * (24 + a.sway * 2), -24, s * 18, -6, s * 10, -8, s * 11, -30));
    shape(ctx, c, oval(0, -23, 16, 20));
    for (const s of [-1, 1]) shape(ctx, dark, poly(s * 5, -40, s * 17, -52, s * 15, -34));
    shape(ctx, light, oval(3, -12, 10, 9), 0);
    for (const [x, y] of [[-2, -14], [4, -15], [10, -14], [1, -9], [7, -9]]) shape(ctx, null, curve(x - 2.5, y, x, y + 3, x + 2.5, y), 1.6);
    eyes(ctx, 3, -31, 7.5, 5, 0);
    for (const s of [-1, 1]) shape(ctx, null, oval(3 + s * 7.5, -31, 8, 8), 2.4); // 안경
    shape(ctx, '#f7b733', poly(1, -27, 8, -27, 5, -20));
  },
  mantis(ctx, c, a) {
    const dark = shade(c, -0.3), light = shade(c, 0.45);
    for (const x of [-16, -8, 0]) shape(ctx, null, (g) => { g.moveTo(x, -10); g.lineTo(x - 5, -5); g.lineTo(x - 3 + a.step * 3, 0); }, 3);
    shape(ctx, light, curve(-2, -16, -20, -30, -34, -12 + a.sway * 2, -22, -4, -2, -10));
    shape(ctx, c, curve(4, -12, -14, -4, -29, -8, -20, -20, 2, -20));
    line(ctx, c, 8, (g) => { g.moveTo(0, -14); g.quadraticCurveTo(9, -20, 7, -30); });
    for (const s of [0, 1]) shape(ctx, s ? c : dark, curve(8, -24 + s * 3, 24, -22 + s * 5, 27, -38 + s * 4 - a.sway * 2, 38, -30 + s * 6, 30, -16 + s * 5, 20, -14 + s * 4, 8, -19 + s * 3));
    shape(ctx, c, curve(-6, -42, 8, -50, 22, -42, 18, -28, 8, -26, -2, -28, -6, -42));
    for (const s of [-1, 1]) shape(ctx, null, curve(8 + s * 4, -45, 6 + s * 8, -56, 10 + s * 11, -57 + a.sway * 2), 2.2);
    eyes(ctx, 9, -38, 7, 4.2, 2);
    mouth(ctx, 10, -31, 2);
  },
  // ---------- 별모래사막 ----------
  fennec(ctx, c, a) {
    const dark = shade(c, -0.25);
    shape(ctx, c, curve(-8, -8, -32, -6, -32, -24 + a.sway * 3, -18, -26, -8, -14));
    shape(ctx, '#fff', curve(-32, -22 + a.sway * 3, -32, -10, -24, -12, -22, -20, -32, -22 + a.sway * 3), 1.8);
    feet(ctx, dark, 8, a.step);
    for (const s of [-1, 1]) { // 커다란 귀
      shape(ctx, c, curve(2 + s * 4, -32, 2 + s * 12, -66, 2 + s * 26, -62 + a.sway, 2 + s * 26, -40, 2 + s * 14, -26));
      shape(ctx, '#f7a9a0', curve(2 + s * 8, -34, 2 + s * 14, -56, 2 + s * 22, -56 + a.sway, 2 + s * 21, -40, 2 + s * 13, -30), 0);
    }
    shape(ctx, c, oval(0, -11, 13, 10));
    shape(ctx, c, oval(2, -25, 16, 13));
    shape(ctx, '#fff8e8', curve(-8, -20, 2, -26, 5, -20, 10, -26, 17, -20, 10, -11, 4, -12, -4, -12, -8, -20), 0);
    eyes(ctx, 4, -27, 6.5, 4, 2);
    shape(ctx, INK, oval(6, -19.5, 2.2, 1.6), 0);
    shape(ctx, '#3fb8ad', poly(-9, -13, 11, -12, 2, -3), 2);
  },
  cactus(ctx, c, a) {
    const dark = shade(c, -0.25);
    feet(ctx, '#b0744a', 7, a.step);
    for (const s of [-1, 1]) line(ctx, c, 8, (g) => { g.moveTo(s * 12, -18); g.lineTo(s * 23, -18 - (s > 0 ? 3 : 0)); g.lineTo(s * 23, -30 + a.sway * s); });
    shape(ctx, c, (g) => g.roundRect(-14, -46, 28, 44, 14));
    for (const x of [-7, 0, 7]) shape(ctx, null, (g) => { g.moveTo(x, -42 + Math.abs(x) * 0.4); g.lineTo(x, -34); g.moveTo(x, -10); g.lineTo(x, -5); }, 1.6);
    for (const [x, y] of [[-14, -34], [-14, -12], [14, -10], [14, -40], [27, -24], [-27, -24]]) shape(ctx, null, (g) => { g.moveTo(x, y); g.lineTo(x + Math.sign(x) * 5, y - 2); }, 1.8);
    shape(ctx, '#8a4b3a', curve(-17, -44, -8, -50, 0, -49, 10, -50, 19, -44, 0, -39, -17, -44)); // 투구
    shape(ctx, '#c9603f', curve(-10, -47, -8, -60, 1, -59, 11, -60, 12, -47, 0, -44, -10, -47));
    shape(ctx, '#ffd23f', oval(1, -52, 3, 3), 1.6);
    eyes(ctx, 2, -29, 6, 4, 3);
    shape(ctx, dark, curve(-6, -20, 2, -25, 4, -20, 6, -25, 13, -20, 4, -16, -6, -20), 1.6); // 콧수염
  },
  mummy(ctx, c, a) {
    const y = -7 + a.sway * 3, dark = shade(c, -0.2);
    ctx.translate(0, y);
    for (const s of [-1, 1]) line(ctx, c, 5, (g) => { g.moveTo(s * 12, -22); g.quadraticCurveTo(s * 26, -24, s * 27, -34 + a.sway * s * 3); });
    line(ctx, c, 3, (g) => { g.moveTo(-14, -34); g.quadraticCurveTo(-28, -40, -32, -30 + a.sway * 3); });
    shape(ctx, c, curve(-17, -26, -17, -47, 0, -47, 17, -47, 17, -26, 18, -8, 9, 4, 6, -5, 0, 3, -6, -4, -12, 5, -18, -8, -17, -26));
    for (const [x1, y1, x2, y2] of [[-16, -39, 10, -46], [-17, -14, 16, -20], [-16, -7, 15, -12], [-10, -44, 16, -37]]) shape(ctx, null, (g) => { g.moveTo(x1, y1); g.lineTo(x2, y2); }, 1.8);
    shape(ctx, '#3b2a45', curve(-13, -33, 3, -40, 17, -32, 15, -21, 3, -22, -12, -20, -13, -33), 2);
    for (const s of [-1, 1]) shape(ctx, '#ffb03b', oval(3 + s * 6, -28.5, 3, 3.8), 0);
    shape(ctx, dark, poly(-17, -24, 6, -18, 7, -14, -17, -19), 1.8);
    shape(ctx, '#e0a83b', oval(5, -46, 4, 4), 1.8);
    shape(ctx, '#3fb8ad', oval(5, -46, 1.8, 1.8), 0);
    ctx.translate(0, -y);
  },
  scorpion(ctx, c, a) {
    const light = shade(c, 0.35), glow = '#ff8f5c';
    for (const x of [-12, -4, 4]) shape(ctx, null, (g) => { g.moveTo(x, -9); g.lineTo(x - 6, -6); g.lineTo(x - 5 + a.step * 3, 0); }, 3.2);
    const tail = [[-16, -13], [-25, -19], [-29, -29], [-26, -40], [-17, -47]]; // 마디 꼬리
    tail.forEach(([x, y], i) => shape(ctx, i % 2 ? light : c, oval(x + a.sway * i * 0.4, y, 7.5 - i * 0.6, 7 - i * 0.6)));
    shape(ctx, glow, curve(-15 + a.sway * 1.6, -54, -2, -58, 0 + a.sway * 2, -44, -6, -48, -13 + a.sway * 1.6, -45));
    shape(ctx, c, oval(-4, -15, 18, 11));
    for (const x of [-12, -4]) shape(ctx, null, curve(x, -24, x + 4, -15, x, -6), 1.8);
    shape(ctx, c, oval(11, -20, 12, 11));
    for (const s of [0, 1]) { // 집게
      const yy = -10 - s * 22 + a.sway * (s ? 1.5 : -1.5);
      line(ctx, c, 4, (g) => { g.moveTo(16, -14 - s * 6); g.lineTo(26, yy + 3); });
      shape(ctx, light, oval(31, yy, 8, 6.5));
      shape(ctx, INK, poly(31, yy, 41, yy - 4, 41, yy + 3), 0);
    }
    eyes(ctx, 13, -23, 5, 3.8, 3);
    shape(ctx, glow, oval(-4, -16, 3.4, 3.4), 1.8);
  },
  // ---------- 달빛늪 ----------
  toad(ctx, c, a) {
    const dark = shade(c, -0.25), light = shade(c, 0.55);
    for (const s of [-1, 1]) shape(ctx, dark, oval(s * 16, -5, 9, 6, s * 0.3));
    shape(ctx, c, curve(-22, -14, -20, -34, 0, -34, 20, -34, 24, -14, 20, -1, 0, -1, -20, -1, -22, -14));
    shape(ctx, light, curve(-12, -11, 2, -18, 17, -11, 14, -2, 2, -2, -10, -2, -12, -11), 0);
    shape(ctx, null, curve(-14, -17, 3, -9 + a.sway, 20, -17), 2.4);
    for (const s of [-1, 1]) shape(ctx, c, oval(3 + s * 10, -34, 7.5, 7));
    eyes(ctx, 3, -35, 10, 4.8, 1);
    cheeks(ctx, 3, -20, 14);
    for (const [x, y] of [[-15, -25], [-9, -29], [-18, -18]]) shape(ctx, dark, oval(x, y, 2.6, 2), 0);
    // 등에 띄운 초승달
    ctx.save(); ctx.translate(-4, -52 + a.sway * 2); ctx.rotate(-0.4);
    shape(ctx, '#ffe99a', (g) => { g.arc(0, 0, 11, 0.6, 5.7); g.quadraticCurveTo(-4, 0, 11 * Math.cos(0.6), 11 * Math.sin(0.6)); });
    ctx.restore();
  },
  lantern(ctx, c, a) {
    const y = -5 + a.sway * 2, dark = shade(c, -0.35), glow = '#ffd76a';
    ctx.translate(0, y);
    const halo = ctx.createRadialGradient(0, -24, 6, 0, -24, 44);
    halo.addColorStop(0, 'rgba(255,220,110,.6)'); halo.addColorStop(1, 'rgba(255,220,110,0)');
    shape(ctx, halo, oval(0, -24, 44, 44), 0);
    line(ctx, dark, 3, (g) => { g.moveTo(-3, -48); g.quadraticCurveTo(2, -64, 18, -58); g.quadraticCurveTo(26, -54, 24, -46); });
    shape(ctx, '#8fe3b0', oval(24, -43 + a.sway, 3.6, 4.4), 1.8);
    for (const s of [-1, 1]) line(ctx, dark, 4, (g) => { g.moveTo(s * 16, -22); g.quadraticCurveTo(s * 26, -18, s * 24, -7 + a.sway * s * 2); });
    shape(ctx, c, poly(-17, -40, -9, -50, 9, -50, 17, -40));
    shape(ctx, glow, (g) => g.roundRect(-14, -40, 28, 29, 4));
    shape(ctx, '#fff6cf', oval(1, -24, 10, 10), 0);
    for (const s of [-1, 1]) shape(ctx, c, (g) => g.roundRect(s * 14 - 3, -41, 6, 31, 2), 2);
    shape(ctx, c, poly(-18, -11, 18, -11, 13, -2, -13, -2));
    eyes(ctx, 2, -27, 5.6, 4, 2);
    mouth(ctx, 3, -18, 3);
    ctx.translate(0, -y);
  },
  moth(ctx, c, a) {
    const y = -10 + a.sway * 3, light = shade(c, 0.5), dark = shade(c, -0.35), f = Math.sin(a.t * 7) * 3;
    ctx.translate(0, y);
    for (const s of [-1, 1]) {
      shape(ctx, c, curve(s * 5, -24, s * 16, -56 - f, s * 40, -48 - f, s * 44, -30, s * 28, -20, s * 14, -16, s * 5, -18));
      shape(ctx, light, curve(s * 5, -18, s * 26, -18, s * 32, -6 + f, s * 24, 8 + f, s * 14, 0, s * 8, -6, s * 5, -12));
      shape(ctx, '#ffe99a', oval(s * 27, -37 - f * 0.6, 6, 6), 2);
      shape(ctx, dark, oval(s * 28, -37 - f * 0.6, 2.8, 2.8), 0);
      shape(ctx, '#ffe99a', oval(s * 20, -5 + f * 0.6, 3, 3), 1.6);
    }
    shape(ctx, '#fff8ee', oval(0, -14, 8, 13));
    for (const yy of [-10, -5]) shape(ctx, null, curve(-7, yy, 0, yy + 3, 7, yy), 1.7);
    for (let i = -2; i <= 2; i++) shape(ctx, '#fff', oval(i * 5, -20 + Math.abs(i), 4.4, 5), 1.8); // 털목도리
    shape(ctx, '#fff8ee', oval(1, -31, 11.5, 10.5));
    for (const s of [-1, 1]) line(ctx, dark, 2.4, (g) => { g.moveTo(1 + s * 4, -40); g.quadraticCurveTo(1 + s * 8, -52, 1 + s * 17, -52 + a.sway * 2); });
    eyes(ctx, 3, -32, 5.4, 4, 1);
    cheeks(ctx, 3, -26, 7.5);
    ctx.translate(0, -y);
  },
  croc(ctx, c, a) {
    const dark = shade(c, -0.28), belly = '#eef0c0', moss = '#9fce5f';
    shape(ctx, c, curve(-8, -20, -28, -22, -40, -8 + a.sway * 3, -24, 0, -6, -3));
    for (const x of [-31, -24, -17]) shape(ctx, moss, poly(x - 4, -13 - (x + 31) * 0.4, x, -23 - (x + 31) * 0.5, x + 5, -14 - (x + 31) * 0.4), 2);
    feet(ctx, dark, 9, a.step);
    shape(ctx, c, oval(-1, -15, 16, 14));
    shape(ctx, belly, oval(3, -11, 10, 9), 1.6);
    for (const yy of [-14, -9]) shape(ctx, null, curve(-5, yy, 3, yy + 3, 11, yy), 1.5);
    shape(ctx, c, curve(-13, -32, -13, -46, 2, -45, 12, -45, 16, -38, 38, -38, 39, -30, 39, -23, 16, -22, -10, -20, -13, -32));
    shape(ctx, null, curve(6, -28, 20, -25, 38, -30), 2.2);
    for (const x of [16, 23, 30]) shape(ctx, '#fff', poly(x, -27.5, x + 5, -28, x + 2.6, -21), 1.5);
    shape(ctx, INK, oval(35, -34, 1.4, 1.6), 0);
    for (const [x, yy, r] of [[-10, -43, 6], [-2, -47, 7]]) shape(ctx, moss, oval(x, yy, r, r * 0.65), 2);
    shape(ctx, '#ffb6d0', oval(-4, -52 + a.sway * 0.5, 3.6, 3.2), 1.6);
    eyes(ctx, 5, -38, 6, 4.2, 3);
  },
  // ---------- 별바다 ----------
  whale(ctx, c, a) {
    const y = -8 + a.sway * 3, belly = '#dfe9ff', dark = shade(c, -0.25);
    ctx.translate(0, y);
    shape(ctx, dark, curve(-22, -16, -32, -18, -36, -34 + a.sway * 2, -44, -30, -46, -18 + a.sway * 2, -40, -12, -24, -10));
    shape(ctx, c, curve(-26, -14, -22, -42, 4, -42, 28, -42, 29, -20, 28, 0, 2, 0, -18, 0, -26, -14));
    shape(ctx, belly, curve(-14, -4, 0, -14, 29, -15, 26, 0, 2, 0, -8, 0, -14, -4), 1.8);
    for (const x of [6, 13, 20]) shape(ctx, null, curve(x, -11, x - 2, -6, x - 1, -1), 1.5);
    shape(ctx, dark, curve(-4, -10, -12, 4 + a.sway * 2, -20, 4, -16, -8, -8, -14));
    for (const [x, yy, r] of [[-12, -28, 3], [-3, -35, 2.4], [-16, -20, 2], [2, -30, 1.8]]) star(ctx, x, yy, r + 1.6, '#fff3b8');
    eyes(ctx, 16, -23, 6.5, 4.2, 1);
    cheeks(ctx, 16, -17, 10);
    line(ctx, '#bfe4ff', 3, (g) => { g.moveTo(3, -44); g.quadraticCurveTo(2, -54, -5, -55 + a.sway); g.moveTo(3, -46); g.quadraticCurveTo(5, -56, 12, -55 + a.sway); });
    ctx.translate(0, -y);
  },
  comet(ctx, c, a) {
    const y = -10 + a.sway * 3, dark = shade(c, -0.2), f = a.sway * 5;
    ctx.translate(0, y);
    for (const [col, k] of [['#7fd6ff', 1], ['#d8f3ff', 0.62]]) shape(ctx, col, curve(-4, -26, -26 * k, -34, -48 * k, -26 + a.sway * 2, -30 * k, -20, -44 * k, -12, -26 * k, -10, -36 * k, 0 + a.sway * 2, -18 * k, -2, -2, -10), k === 1 ? 2.4 : 0);
    for (const s of [-1, 1]) shape(ctx, s < 0 ? dark : c, curve(s * 4 - 2, -24, s * 14 - 4, -50 - f, s * 26 - 8, -56 - f, s * 26 - 4, -42 - f, s * 18 - 2, -36, s * 16, -26, s * 6, -14));
    shape(ctx, c, oval(3, -20, 14, 14));
    shape(ctx, '#fff4d0', oval(7, -14, 8, 7), 0);
    for (const [x, h] of [[-5, 10], [1, 14], [7, 10]]) shape(ctx, '#7fd6ff', curve(x - 2, -32, x - 7, -36 - h, x + 1, -34 - h, x + 4, -38, x + 4, -32), 2);
    eyes(ctx, 7, -24, 5.6, 4, 3);
    shape(ctx, '#ff6f4d', poly(11, -21, 25, -17, 11, -13));
    star(ctx, 3, -12, 4, '#ffffff');
    ctx.translate(0, -y);
  },
  nebula(ctx, c, a) {
    const light = shade(c, 0.45), pink = '#ff9fd0';
    line(ctx, c, 8, (g) => { g.moveTo(-10, -8); g.bezierCurveTo(-34, -4, -36, -30, -22, -34 + a.sway * 4); });
    star(ctx, -21, -38 + a.sway * 4, 7, '#ffe28a');
    feet(ctx, shade(c, -0.3), 8, a.step);
    shape(ctx, c, oval(0, -13, 14, 12));
    for (const s of [-1, 1]) { shape(ctx, c, poly(3 + s * 5, -38, 3 + s * 17, -53, 3 + s * 17, -30)); shape(ctx, pink, poly(3 + s * 9, -38, 3 + s * 15, -47, 3 + s * 15, -34), 0); }
    shape(ctx, c, oval(3, -29, 18, 14.5));
    ctx.save(); ctx.beginPath(); ctx.ellipse(3, -29, 17, 13.5, 0, 0, 7); ctx.ellipse(0, -13, 13, 11, 0, 0, 7); ctx.clip(); // 몸속의 성운
    shape(ctx, pink, oval(-12, -34, 9, 6, 0.5), 0);
    shape(ctx, '#7fc6ff', oval(-3, -8, 10, 4, -0.4), 0);
    for (const [x, y] of [[-8, -40], [-11, -24], [4, -8], [-5, -14], [14, -40]]) shape(ctx, '#fff', oval(x, y, 1.4, 1.4), 0);
    ctx.restore();
    shape(ctx, light, oval(8, -22, 7, 4.5), 0);
    eyes(ctx, 6, -30, 7, 4.6, 2);
    shape(ctx, INK, oval(8, -24, 1.9, 1.4), 0);
    for (const s of [-1, 1]) shape(ctx, null, (g) => { g.moveTo(8 + s * 8, -23); g.lineTo(8 + s * 17, -25); g.moveTo(8 + s * 8, -21); g.lineTo(8 + s * 16, -19); }, 1.4);
  },
  satellite(ctx, c, a) {
    const y = -12 + a.sway * 3, dark = shade(c, -0.35), panel = '#4f7fd0';
    ctx.translate(0, y);
    for (const s of [-1, 1]) {
      line(ctx, dark, 3, (g) => { g.moveTo(s * 14, -22); g.lineTo(s * 22, -22); });
      ctx.save(); ctx.translate(s * 33, -22); ctx.rotate(s * a.sway * 0.08);
      shape(ctx, panel, (g) => g.rect(-12, -11, 24, 22));
      shape(ctx, null, (g) => { g.moveTo(-4, -11); g.lineTo(-4, 11); g.moveTo(4, -11); g.lineTo(4, 11); g.moveTo(-12, 0); g.lineTo(12, 0); }, 1.6);
      ctx.restore();
    }
    shape(ctx, c, (g) => g.roundRect(-16, -38, 32, 32, 9));
    shape(ctx, shade(c, 0.6), (g) => g.roundRect(-12, -35, 9, 4, 2), 0);
    shape(ctx, '#22304a', (g) => g.roundRect(-11, -31, 27, 15, 7), 2);
    for (const s of [-1, 1]) shape(ctx, '#8ff5e0', oval(4 + s * 6, -24, 3, 4), 0);
    shape(ctx, null, curve(1, -19, 4, -17, 7, -19), 1.8);
    line(ctx, dark, 3, (g) => { g.moveTo(0, -38); g.lineTo(3, -47); });
    ctx.save(); ctx.translate(4, -50); ctx.rotate(0.5 + a.sway * 0.12);
    shape(ctx, '#ffffff', curve(-13, 0, 0, 12, 13, 0, 0, 4, -13, 0));
    shape(ctx, '#ff7a5c', oval(0, -5, 2.8, 2.8), 1.6);
    ctx.restore();
    for (const x of [-7, 7]) shape(ctx, '#ffb04d', curve(x - 4, -5, x, 6 + a.sway * 3, x + 4, -5), 1.8);
    ctx.translate(0, -y);
  },
  // ---------- 신화 ----------
  raon(ctx, c, a) {
    const dark = shade(c, -0.28);
    line(ctx, c, 4, (g) => { g.moveTo(-14, -12); g.quadraticCurveTo(-34, -10, -32, -30 + a.sway * 3); });
    star(ctx, -32, -36 + a.sway * 3, 8, '#fff3b8');
    feet(ctx, dark, 10, a.step);
    shape(ctx, c, oval(-1, -14, 16, 13));
    for (let i = 0; i < 12; i++) { // 별빛 갈기
      const g = (i / 12) * Math.PI * 2 + a.sway * 0.03, x = Math.cos(g), y = Math.sin(g);
      shape(ctx, i % 2 ? '#5a4fb5' : '#8a6fe0', poly(3 + x * 12 - y * 6, -33 + y * 12 + x * 6, 3 + x * 28, -33 + y * 25, 3 + x * 12 + y * 6, -33 + y * 12 - x * 6));
    }
    for (const s of [-1, 1]) shape(ctx, c, oval(3 + s * 13, -45, 5.5, 5.5));
    shape(ctx, c, oval(3, -32, 16, 14.5));
    shape(ctx, '#fff4d6', oval(7, -25, 9, 6.5), 0);
    eyes(ctx, 5, -35, 6.5, 4.4, 3);
    shape(ctx, INK, poly(4, -29, 11, -29, 7.5, -25), 0);
    shape(ctx, null, curve(2, -22, 7, -19, 12, -22), 1.8);
    star(ctx, 4, -45, 5, '#ffffff');
    shape(ctx, '#ffd23f', oval(0, -10, 4.5, 4.5), 1.8);
  },
  hwi(ctx, c, a) {
    const y = -10 + a.sway * 3, f = a.sway * 5, fire = '#ffd24d', deep = shade(c, -0.25);
    ctx.translate(0, y);
    for (const [dx, col] of [[-6, deep], [0, c], [5, fire]]) shape(ctx, col, curve(-6, -14, -26 + dx, -8, -34 + dx, 10 + a.sway * 2, -22 + dx, 4, -16 + dx, 14 + a.sway * 2, -10 + dx, 2, 0, -6));
    for (const s of [-1, 1]) {
      shape(ctx, deep, curve(s * 6, -28, s * 18, -62 - f, s * 46, -60 - f, s * 36, -48 - f, s * 46, -40 - f, s * 34, -34, s * 38, -24, s * 22, -18, s * 6, -12));
      shape(ctx, c, curve(s * 6, -26, s * 18, -48 - f, s * 34, -50 - f, s * 27, -38, s * 32, -30, s * 18, -20, s * 6, -15), 2);
      shape(ctx, fire, curve(s * 6, -24, s * 14, -36 - f, s * 22, -38 - f, s * 19, -26, s * 6, -17), 0);
    }
    shape(ctx, c, oval(2, -20, 13, 15));
    shape(ctx, '#fff0c4', oval(5, -13, 7.5, 8), 0);
    for (const [x, h, col] of [[-7, 13, deep], [7, 13, deep], [0, 20, fire]]) shape(ctx, col, curve(x - 3, -32, x - 7, -36 - h, x + 1 + a.sway, -34 - h, x + 7, -40, x + 4, -32), 2);
    eyes(ctx, 5, -26, 5.6, 4.2, 3);
    shape(ctx, '#ffb52e', poly(9, -23, 23, -18, 9, -15));
    shape(ctx, '#6fe3ff', poly(3, -40, 7, -35, 3, -30, -1, -35), 1.8);
    ctx.translate(0, -y);
  },
  sera(ctx, c, a) {
    const y = -7 + a.sway * 3, hair = '#5d62b8', pale = '#fff1e4';
    ctx.translate(0, y);
    ctx.save(); ctx.translate(-2, -36); ctx.rotate(-0.35 + a.sway * 0.03); // 등 뒤의 초승달
    shape(ctx, '#ffeaa0', (g) => { g.arc(0, 0, 32, 0.5, 5.4); g.quadraticCurveTo(-18, 0, 32 * Math.cos(0.5), 32 * Math.sin(0.5)); });
    ctx.restore();
    shape(ctx, hair, curve(-14, -40, -28, -20, -22, 0 + a.sway * 2, -10, -4, -6, -14));
    shape(ctx, c, curve(-9, -24, -20, -4, -24, 5, -12, 0, -7, 6, 0, 0, 6, 6, 12, 0, 20, 4, 17, -8, 9, -24));
    shape(ctx, hair, curve(-9, -23, 0, -17, 9, -23, 8, -13, 0, -11, -8, -13, -9, -23), 2);
    for (const s of [-1, 1]) line(ctx, pale, 3.4, (g) => { g.moveTo(s * 8, -19); g.quadraticCurveTo(s * 18, -16, s * 21, -25 + a.sway * s * 2); });
    star(ctx, 23, -31 + a.sway * 2, 6, '#ffe28a');
    shape(ctx, pale, oval(2, -34, 13, 12.5));
    shape(ctx, hair, curve(-13, -30, -19, -53, 2, -51, 22, -51, 17, -30, 13, -42, 3, -42, -6, -40, -13, -30));
    shape(ctx, '#ffe28a', curve(-4, -49, -6, -58, 0, -62, 0, -55, 3, -53, 6, -55, 6, -62, 12, -58, 10, -49), 1.8);
    eyes(ctx, 4, -33, 5.6, 4.2, 1);
    cheeks(ctx, 4, -27, 8);
    mouth(ctx, 5, -27.5, 2.2);
    ctx.translate(0, -y);
  },
  // ---------- 마지막 보스 ----------
  orot(ctx, c, a) {
    const y = -8 + a.sway * 2, light = shade(c, 0.35);
    ctx.translate(0, y);
    const ring = (from, to) => { ctx.save(); ctx.translate(0, -30); ctx.rotate(-0.22 + a.sway * 0.03); shape(ctx, null, (g) => g.ellipse(0, 0, 42, 13, 0, from, to), 9); ctx.strokeStyle = '#ffb45c'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore(); };
    ring(Math.PI, Math.PI * 2);
    for (let i = -2; i <= 2; i++) line(ctx, i % 2 ? light : c, 5, (g) => { g.moveTo(i * 7, -12); g.quadraticCurveTo(i * 11 + Math.sin(a.t * 3 + i) * 5, -2, i * 12 - 3, 8 - Math.abs(i) * 2); });
    for (const s of [-1, 1]) shape(ctx, c, curve(s * 10, -46, s * 14, -62, s * 28, -66 + a.sway * s, s * 25, -52, s * 20, -40));
    shape(ctx, c, oval(0, -30, 25, 24));
    shape(ctx, shade(c, -0.4), oval(2, -18, 15, 9)); // 별을 삼키는 입
    ctx.save(); ctx.beginPath(); ctx.ellipse(2, -18, 14, 8, 0, 0, 7); ctx.clip();
    for (let i = 0; i < 3; i++) { const k = (a.t * 0.35 + i / 3) % 1; star(ctx, 2 + Math.cos(i * 2.1 + a.t) * 10 * (1 - k), -18 + Math.sin(i * 2.1 + a.t) * 6 * (1 - k), 4 * (1 - k) + 1, '#ffe28a'); }
    ctx.restore();
    for (const x of [-7, -1, 5, 11]) shape(ctx, '#fff', poly(x - 2.6, -25.5, x + 2.6, -25.5, x, -20), 1.4);
    eyes(ctx, 3, -37, 9.5, 5.6, 3);
    shape(ctx, '#ff6fb0', oval(3, -48, 4, 5), 2);
    for (const [x, yy] of [[-18, -36], [-15, -22], [18, -46], [-9, -47]]) shape(ctx, '#cfd6ff', oval(x, yy, 1.6, 1.6), 0);
    ring(0, Math.PI);
    ctx.translate(0, -y);
  },
};
