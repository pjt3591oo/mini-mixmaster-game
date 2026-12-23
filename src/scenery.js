// 새 지역의 지형지물. outline(색, 경로, 선굵기)은 render.js가 넘겨주는 외곽선 도우미입니다.
import { INK } from './art-kit.js';

export const SCENERY = {
  beach(c, r, v, outline) {
    if (v < 0.55) { // 야자수
      c.lineCap = 'round';
      for (const [col, lw] of [[INK, r * 0.55 + 5], ['#b98a56', r * 0.55]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-r * 0.4, -r * 1.6, r * 0.5, -r * 3); c.stroke(); }
      for (const [dx, dy] of [[-2, 0.5], [2, 0.6], [-1.7, -0.7], [1.8, -0.6]]) {
        outline('#4fae6a', () => { c.moveTo(r * 0.5, -r * 3); c.quadraticCurveTo(r * (0.5 + dx * 0.55), -r * (3.9 - dy * 0.2), r * (0.5 + dx), -r * (3 - dy)); c.quadraticCurveTo(r * (0.5 + dx * 0.5), -r * (3.1 - dy * 0.1), r * 0.5, -r * 2.8); c.closePath(); }, 2.4);
      }
      for (const x of [0.2, 0.75]) outline('#8a5a34', () => c.arc(r * x, -r * 2.75, r * 0.22, 0, 7), 2);
      return;
    }
    outline('#f7b7a0', () => { c.moveTo(-r * 1.2, 4); c.quadraticCurveTo(-r * 1.3, -r * 1.2, 0, -r * 1.7); c.quadraticCurveTo(r * 1.3, -r * 1.2, r * 1.2, 4); c.closePath(); });
    c.strokeStyle = '#d98573'; c.lineWidth = 2.6;
    for (const x of [-0.7, -0.25, 0.25, 0.7]) { c.beginPath(); c.moveTo(x * r * 1.1, 1); c.lineTo(x * r * 0.35, -r * 1.35); c.stroke(); }
  },
  snow(c, r, v, outline) {
    outline('#86654a', () => c.roundRect(-r * 0.25, -r * 0.6, r * 0.5, r * 0.6 + 4, 3));
    for (const [y, w] of [[-0.4, 1.35], [-1.3, 1.1], [-2.15, 0.8]]) {
      outline(v < 0.5 ? '#4f8f86' : '#5b93a8', () => { c.moveTo(-w * r, y * r); c.quadraticCurveTo(0, (y + 0.3) * r, w * r, y * r); c.lineTo(0, (y - 1.45) * r); c.closePath(); });
      outline('#fff', () => { c.moveTo(-w * r * 0.52, (y - 0.7) * r); c.quadraticCurveTo(-w * r * 0.2, (y - 0.35) * r, 0, (y - 0.65) * r); c.quadraticCurveTo(w * r * 0.25, (y - 0.35) * r, w * r * 0.52, (y - 0.7) * r); c.lineTo(0, (y - 1.45) * r); c.closePath(); }, 2);
    }
  },
  sky(c, r, v, outline) {
    if (v < 0.5) { // 흰 기둥
      outline('#fff4d6', () => c.roundRect(-r * 0.5, -r * 2.6, r, r * 2.6 + 4, 3));
      c.strokeStyle = '#dcc58f'; c.lineWidth = 2;
      for (const x of [-0.18, 0.18]) { c.beginPath(); c.moveTo(x * r, -r * 2.4); c.lineTo(x * r, 0); c.stroke(); }
      for (const y of [-2.8, -0.1]) outline('#ffe6a8', () => c.roundRect(-r * 0.8, y * r, r * 1.6, r * 0.38, 4));
      return;
    }
    outline('#d6b98d', () => c.roundRect(-r * 0.2, -r * 1.3, r * 0.4, r * 1.3 + 4, 3));
    c.beginPath();
    for (const [x, y, s] of [[-0.8, -1.7, 0.75], [0.8, -1.7, 0.75], [0, -2.4, 0.95], [0, -1.6, 0.8]]) { c.moveTo(x * r + s * r, y * r); c.arc(x * r, y * r, s * r, 0, 7); }
    c.strokeStyle = INK; c.lineWidth = 5.4; c.stroke();
    c.fillStyle = v < 0.75 ? '#ffd5e2' : '#fff'; c.fill();
  },
  ruins(c, r, v, outline) {
    if (v < 0.6) { // 부러진 기둥
      outline('#b5b8a4', () => { c.moveTo(-r * 0.65, 4); c.lineTo(-r * 0.65, -r * 2.1); c.lineTo(-r * 0.2, -r * 2.5); c.lineTo(r * 0.15, -r * 2); c.lineTo(r * 0.65, -r * 2.4); c.lineTo(r * 0.65, 4); c.closePath(); });
      c.strokeStyle = '#8d917f'; c.lineWidth = 2.4;
      for (const x of [-0.25, 0.2]) { c.beginPath(); c.moveTo(x * r, -r * 1.8); c.lineTo(x * r, 0); c.stroke(); }
      outline('#cfd0ba', () => c.roundRect(-r * 0.9, -r * 0.25, r * 1.8, r * 0.45, 3));
      outline('#6fae5a', () => c.ellipse(-r * 0.4, -r * 0.3, r * 0.4, r * 0.2, 0, 0, 7), 2);
      return;
    }
    c.save(); // 반쯤 묻힌 톱니바퀴
    c.beginPath(); c.rect(-r * 3, -r * 4, r * 6, r * 4 + 5); c.clip();
    outline('#c9973f', () => { for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, k = i % 4 < 2 ? 1.5 : 1.2; c.lineTo(Math.cos(a) * k * r, -r * 0.6 + Math.sin(a) * k * r); } c.closePath(); });
    outline('#7f9088', () => c.arc(0, -r * 0.6, r * 0.5, 0, 7));
    c.restore();
  },
};
