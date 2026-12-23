// 그림 파일들이 함께 쓰는 기본 도형과 표정.
export const INK = '#33283a';

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const to = amount > 0 ? 255 : 0, k = Math.abs(amount);
  const mix = (c) => Math.round(c + (to - c) * k);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

export function shape(ctx, fill, draw, line = 2.4) {
  ctx.beginPath();
  draw(ctx);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke(); }
}
/** 외곽선이 있는 굵은 선 */
export const line = (ctx, color, width, draw) => {
  ctx.beginPath(); draw(ctx); ctx.strokeStyle = INK; ctx.lineWidth = width + 4.5; ctx.stroke();
  ctx.beginPath(); draw(ctx); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
};
export const oval = (x, y, rx, ry, rot = 0) => (c) => c.ellipse(x, y, rx, ry, rot, 0, 7);
export const poly = (...p) => (c) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
export const curve = (sx, sy, ...q) => (c) => { c.moveTo(sx, sy); for (let i = 0; i < q.length; i += 4) c.quadraticCurveTo(q[i], q[i + 1], q[i + 2], q[i + 3]); };

export function eyes(ctx, x, y, gap, size, mood = 0) {
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    shape(ctx, '#fff', oval(ex, y, size, size * 1.2), 1.6);
    shape(ctx, INK, oval(ex + size * 0.25, y + size * 0.15, size * 0.55, size * 0.75), 0);
    shape(ctx, '#fff', oval(ex + size * 0.45, y - size * 0.25, size * 0.2, size * 0.24), 0);
    // 높은 단계일수록 눈썹이 매서워집니다.
    if (mood) shape(ctx, null, curve(ex - s * size * 0.9, y - size * (0.9 + mood * 0.1), ex, y - size * 1.5, ex + s * size, y - size * 1.7), 2.6);
  }
}
export const cheeks = (ctx, x, y, gap) => { for (const s of [-1, 1]) shape(ctx, 'rgba(255,110,110,.45)', oval(x + s * gap, y, 3.2, 2), 0); };
export const mouth = (ctx, x, y, w = 4) => shape(ctx, null, curve(x - w, y, x, y + w, x + w, y), 1.8);
export const feet = (ctx, color, gap, step, y = -3) => { for (const s of [-1, 1]) shape(ctx, color, oval(s * gap, y - Math.max(0, s * step) * 4, 6, 4)); };

export function star(ctx, x, y, r, color) {
  shape(ctx, color, (g) => {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    g.closePath();
  }, 1.4);
}
