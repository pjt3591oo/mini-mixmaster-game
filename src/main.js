// 진입점: 저장, 입력, 게임 루프를 연결합니다.
import { ZONES, SPECIES } from './data.js';
import { newState, reviveState, claimQuests } from './rules.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';
import { portrait } from './art.js';
import { play, unlock, setMuted } from './sfx.js';

const KEY = 'monggle-mix';
const $ = (id) => document.getElementById(id);

// 브라우저가 저장을 막아 두었거나 공간이 없어도 게임은 돌아가야 합니다.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* 저장하지 못해도 계속 */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* 위와 같음 */ } },
};

function load() {
  const raw = store.get(KEY);
  if (!raw) return null;
  let state = null;
  try { state = reviveState(JSON.parse(raw)); } catch { /* 아래에서 보관 */ }
  if (!state) store.set(`${KEY}:broken`, raw); // 읽지 못한 저장은 새 게임이 덮어쓰기 전에 따로 남겨 둡니다.
  return state;
}

const saved = load();
const game = {
  view: null,
  state: saved ?? newState(),
  world: null,
  running: false,
  stop: 0, // 타격 순간 화면이 멈칫하는 시간
  slow: 0, // 느린 화면으로 보여 주는 시간
  muted: store.get(`${KEY}:muted`) === '1',
  save() { if (this.running) store.set(KEY, JSON.stringify(this.state)); },
  toggleSound() { this.muted = !this.muted; setMuted(this.muted); store.set(`${KEY}:muted`, this.muted ? '1' : '0'); },
  reset() { this.running = false; store.remove(KEY); location.reload(); },
  home() {
    if (this.world.zoneId === 'town' || this.world.hero.down) return;
    if (this.world.mobs.some((m) => m.target)) return ui.toast('싸우는 중에는 귀환할 수 없어요.');
    this.world.enterZone('town');
  },
};
setMuted(game.muted);

const view = game.view = new Renderer($('view'));

function onEvent(type, d) {
  switch (type) {
    case 'zone': ui?.zoneName(ZONES[d.id].name); game.save(); break;
    case 'portal':
      if (game.world.zoneId === 'town' && game.state.visited.length > 2) {
        keys.clear(); // 누르고 있던 방향키로 포털에 계속 부딪히지 않게
        if (ui.open !== 'warp') ui.show('warp');
      } else game.world.enterZone(d.to, game.world.zoneId);
      break;
    case 'npc': ui.npc(d.id); break;
    case 'toast': ui.toast(d.msg); break;
    case 'core': play('core'); ui.toast(`${SPECIES[d.core.species].name} 코어를 얻었어요${d.isNew ? '. 도감에 새로 등록!' : ''}`, d.core.species); break;
    case 'level': play('level'); if (d.hero) ui.toast(`레벨 ${d.level}! 능력치 포인트 4를 얻었어요.`); break;
    case 'sealed': play('sealed'); ui.toast(`${d.name}의 코어가 봉인됐어요. 마을의 보글에게 회복할 수 있어요.`); break;
    case 'down': play('down'); break;
    case 'hit': onHit(d); break;
    case 'swing': play('swing', d.n); break;
    case 'dodge': play('dodge'); game.slow = 0.45; break;
    case 'kill':
      play('kill');
      if (d.by === 'hero' && !d.mob.boss) game.stop = Math.max(game.stop, 0.075);
      if (d.mob.boss) { game.slow = 1.6; view.shake = 14; }
      break;
    case 'allySkill': play(`f_${d.family}`); break;
    case 'shake': view.shake = d.power; play('slam'); break;
    case 'boss':
      play('success');
      if (d.first && d.zone === 'starsea') setTimeout(() => ui.show('ending'), 1400);
      else if (d.first) ui.toast('길을 막던 힘이 사라졌어요. 동쪽 포털이 열렸습니다!');
      break;
    case 'mutant': ui.toast(`돌연변이 ${d.sp.name}의 기척이 느껴져요!`, d.sp.id); break;
    case 'skill': play(d.id === 'roll' || d.id === 'spin' ? d.id : 'skill'); break;
    case 'gold': case 'warn': play(type); break;
  }
}

let painAt = 0;
/** 내가 때리고 맞을 때만 화면이 반응합니다. 동료의 타격까지 넣으면 어지럽습니다. */
function onHit(d) {
  if (d.by === 'hero') {
    play(d.heavy ? 'heavy' : 'hit', d.combo);
    if (d.crit) play('crit');
    game.stop = Math.max(game.stop, d.heavy ? 0.085 : d.crit ? 0.07 : 0.035);
    view.punch(d.dx, d.dy, d.heavy ? 9 : d.crit ? 6 : 2.5);
  } else if (d.to === 'hero') {
    play('ouch');
    const now = performance.now();
    if (now - painAt > 600) { painAt = now; game.stop = Math.max(game.stop, 0.045); } // 둘러싸여도 화면이 뚝뚝 끊기지 않게
    view.pain = 1;
    view.punch(d.dx, d.dy, 5);
  } else play('tap');
}

let ui = null;
game.world = new World(game.state, onEvent);
ui = new UI(game);

// ---------- 시작 화면 ----------
$('title-cast').innerHTML = ['bug1', 'dragon2', 'beast1', 'mystic3'].map((id) => `<img src="${portrait(id)}" alt="">`).join('');
$('title-actions').innerHTML = `<button class="btn accent" id="start">${saved ? `이어하기 (Lv${saved.hero.level})` : '모험 시작'}</button>`;
// 같은 게임을 두 탭에서 열면 서로의 저장을 덮어씁니다. 나중에 시작한 탭만 이어가고 먼저 있던 탭은 저장한 뒤 멈춥니다.
const TAB = `${KEY}:tab`;
addEventListener('storage', (e) => {
  if (e.key !== TAB || !game.running) return;
  game.save();
  game.running = false;
  ui.close();
  $('title').hidden = false;
  $('title-actions').innerHTML = '<p>다른 탭에서 이어서 하고 있어요.</p><button class="btn accent" id="here">여기서 이어하기</button>';
  $('here').addEventListener('click', () => location.reload());
});
$('start').addEventListener('click', async () => {
  $('start').disabled = true;
  unlock();
  store.set(TAB, String(Date.now() + Math.random()));
  await new Promise((done) => setTimeout(done, 150)); // 먼저 열려 있던 탭이 저장할 시간
  const latest = load();
  if (latest) { game.state = latest; game.world = new World(latest, onEvent); }
  $('title').hidden = true;
  $('hud').hidden = false;
  game.running = true;
  ui.zoneName(ZONES[game.world.zoneId].name);
  if (!saved) ui.toast('동쪽 포털로 나가 첫 사냥을 시작해 보세요.');
});
$('start').focus();

// ---------- 입력 ----------
const keys = new Set();
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const PRESS = { KeyQ: ['skill', 'spin'], KeyE: ['skill', 'cheer'], KeyR: ['skill', 'potion'], KeyV: ['skill', 'roll'], KeyF: ['interact'], KeyT: ['mode'], KeyH: ['home'] };
const PANELS = { KeyI: 'bag', KeyC: 'stats', KeyK: 'dex', KeyM: 'map' };

addEventListener('keydown', (e) => {
  if (!game.running || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape') { ui.open ? ui.close() : ui.show('help'); return; }
  if (PANELS[e.code] && !e.repeat) { ui.act(PANELS[e.code]); return; }
  // 창이 열려 있어도 조작은 그대로 됩니다. 스페이스는 늘 공격이고, 창의 버튼은 Enter로 누릅니다.
  if (MOVE[e.code] || e.code === 'Space') { if (!e.repeat) keys.add(e.code); e.preventDefault(); }
  if (e.code === 'Space' && !e.repeat) game.world.attackNearest(); // 짧게 눌러도 놓치지 않게 즉시 반응
  if (PRESS[e.code] && !e.repeat) ui.act(...PRESS[e.code]);
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (game.running && e.code === 'Space') e.preventDefault(); // 방금 누른 버튼이 스페이스로 또 눌리지 않게
});
addEventListener('blur', () => keys.clear());

let drag = null;
$('view').addEventListener('pointerdown', (e) => {
  if (!game.running) return;
  document.activeElement?.blur();
  const p = view.toWorld(e.clientX, e.clientY);
  if (e.button === 2) { game.world.roll(p.x - game.world.hero.x, p.y - game.world.hero.y); return; } // 우클릭: 그쪽으로 구르기
  if (e.button) return;
  game.world.clickAt(p.x, p.y);
  drag = game.world.hero.target || game.world.hero.goal ? null : { x: e.clientX, y: e.clientY };
});
$('view').addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointermove', (e) => { if (drag) drag = { x: e.clientX, y: e.clientY }; });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { drag = null; });

// ---------- 루프 ----------
function step(dt) {
  if (!game.running) return;
  const input = { x: 0, y: 0, attack: keys.has('Space') };
  for (const k of keys) if (MOVE[k]) { input.x += MOVE[k][0]; input.y += MOVE[k][1]; }
  if (drag && game.world.hero.dest) { // 누른 채로 끌면 계속 따라갑니다.
    const p = view.toWorld(drag.x, drag.y);
    Object.assign(game.world.hero.dest, p);
  }
  if (game.stop > 0) { game.stop -= dt; return; }
  if (game.slow > 0) { game.slow -= dt; dt *= 0.3; }
  game.world.update(dt, input);
  for (const q of claimQuests(game.state)) {
    play('level');
    ui.toast(`퀘스트 완료: ${q.title} (+${q.gold}G${q.cores ? ', 코어 2개' : ''})`);
    game.save();
  }
}

let last = performance.now(), hudAt = 0, saveAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  if (!game.running) game.world.time += dt;
  view.cover = ui.cover;
  view.draw(game.world, dt);
  if (game.running && now - hudAt > 100) { hudAt = now; ui.hud(); ui.refresh(); }
  if (now - saveAt > 10000) { saveAt = now; game.save(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener('pagehide', () => game.save());

// 개발용: 주소에 ?debug를 붙이면 콘솔에서 game을 만질 수 있습니다.
if (new URLSearchParams(location.search).has('debug')) window.game = Object.assign(game, { ui, step });
