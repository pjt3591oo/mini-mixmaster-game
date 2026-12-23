// 지역 지도 그리기. 미니맵과 지도 창이 함께 씁니다. 게임 상태는 읽기만 합니다.
import { ZONES } from './data.js';
import { INK, star } from './art-kit.js';

const SOLID = { town: '#5f9a4e', meadow: '#5f9a4e', forest: '#8a4f45', cave: '#a9c8f0', volcano: '#4a2f30', beach: '#3f9560', snow: '#5b93a0', sky: '#f3bfd2', ruins: '#cfd0ba', maple: '#9c4a34', desert: '#5f9a5a', swamp: '#2f5f52', starsea: '#ffe08a' };
export const MAP_COLORS = { mob: '#ff9a3d', boss: '#e0263c', ally: '#6fe07c', portal: '#59b4ff', locked: '#8b8296', core: '#c89bff', npc: '#ffd23f', mutant: '#ffe04d' };

const base = document.createElement('canvas'); // 바닥과 지형지물은 지역이 바뀔 때만 다시 그립니다.
let baseOf = null;
function drawBase(world, ground) {
  const z = world.zone;
  base.width = 640; base.height = Math.round((640 * z.h) / z.w);
  const g = base.getContext('2d'), k = 640 / z.w;
  g.drawImage(ground, 0, 0, base.width, base.height);
  g.globalAlpha = 0.75; // 움직이는 표식이 눈에 띄게 지형지물은 옅게
  for (const o of world.obstacles) {
    g.beginPath(); g.arc(o.x * k, (o.y - o.r * 0.4) * k, Math.max(4, o.r * k * (o.kind === 'house' ? 0.8 : 1.15)), 0, 7);
    g.fillStyle = o.kind === 'house' ? '#b06a4a' : SOLID[z.theme]; g.fill();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(40,28,48,.55)'; g.stroke();
  }
  g.globalAlpha = 1;
  baseOf = world.obstacles;
}

/** canvas 전체에 지금 지역을 그립니다. scale은 표식 크기, labels는 이름 표시, guide는 다음에 갈 지역 id. */
export function drawZoneMap(canvas, world, view, { scale = 1, labels = false, guide = null } = {}) {
  if (view.groundId !== world.zoneId) return;
  if (baseOf !== world.obstacles) drawBase(world, view.ground);
  const c = canvas.getContext('2d'), z = world.zone, w = canvas.width, h = canvas.height, k = w / z.w;
  c.drawImage(base, 0, 0, w, h);
  const dot = (o, r, color, edge = INK) => { c.beginPath(); c.arc(o.x * k, o.y * k, r * scale, 0, 7); c.fillStyle = color; c.fill(); if (edge) { c.lineWidth = 1.2 * scale; c.strokeStyle = edge; c.stroke(); } };
  const label = (text, o, dy, color = '#fff') => {
    c.font = `800 ${13 * scale}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round';
    const half = c.measureText(text).width / 2 + 5, x = Math.min(w - half, Math.max(half, o.x * k)), y = Math.min(h - 6, Math.max(16 * scale, o.y * k + dy * scale));
    c.lineWidth = 4 * scale; c.strokeStyle = INK; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y);
  };

  // 지금 화면에 보이는 범위
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4 * scale;
  c.strokeRect(view.cam.x * k, view.cam.y * k, ((view.w - view.cover.right) / view.zoom) * k, ((view.h - view.cover.bottom) / view.zoom) * k);

  for (const p of world.portals) {
    const locked = world.locked(p.to), next = p.to === guide;
    if (next) { c.globalAlpha = 0.45 + 0.4 * Math.sin(world.time * 5); dot(p, 11, '#ffe04d', null); c.globalAlpha = 1; }
    dot(p, 5.5, locked ? MAP_COLORS.locked : MAP_COLORS.portal, '#fff');
    if (labels) label(ZONES[p.to].name + (locked ? ' (잠김)' : ''), p, p.y > z.h * 0.8 ? -14 : 24, next ? '#ffe04d' : '#fff');
  }
  for (const n of world.npcs) { dot(n, 4.5, MAP_COLORS.npc); if (labels) label(n.name, n, -12, '#fff6cf'); }
  for (const d of world.drops) if (d.core) dot(d, 3.4, MAP_COLORS.core, '#fff');
  for (const m of world.mobs) if (!m.boss && !m.sp.mutant) dot(m, 3.8, MAP_COLORS.mob);
  for (const m of world.mobs) {
    if (m.boss) { dot(m, 7, MAP_COLORS.boss, '#fff'); if (labels) label(m.sp.name, m, -14, '#ffb3a8'); }
    else if (m.sp.mutant) { star(c, m.x * k, m.y * k, 7 * scale, MAP_COLORS.mutant); if (labels) label(m.sp.name, m, -12, '#ffe04d'); }
  }
  for (const a of world.allies) dot(a, 3.8, MAP_COLORS.ally);
  const hero = world.hero;
  if (hero.dest) { c.setLineDash([4 * scale, 4 * scale]); c.strokeStyle = '#fff'; c.lineWidth = 1.8 * scale; c.beginPath(); c.moveTo(hero.x * k, hero.y * k); c.lineTo(hero.dest.x * k, hero.dest.y * k); c.stroke(); c.setLineDash([]); }
  const beat = (world.time * 1.2) % 1; // 내 위치는 물결로 퍼져 바로 찾을 수 있게
  c.globalAlpha = 1 - beat; c.strokeStyle = '#fff'; c.lineWidth = 2.4 * scale;
  c.beginPath(); c.arc(hero.x * k, hero.y * k, (7 + beat * 10) * scale, 0, 7); c.stroke(); c.globalAlpha = 1;
  dot(hero, 7, '#fff', INK);
  dot(hero, 4.2, '#e9604f', null);
}
