import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES } from '../src/data.js';
import * as R from '../src/rules.js';
import { World } from '../src/world.js';

/** 주인공 오른쪽에 튼튼한 적 하나만 있는 초원 */
function arena(gap = 40) {
  const events = [];
  const s = R.newState();
  const w = new World(s, (type, d) => events.push([type, d]), () => 0.5);
  w.enterZone('meadow', 'town');
  w.obstacles = [];
  Object.assign(w.hero, { x: 800, y: 500 });
  const m = w.makeMob(SPECIES.beast1, 1, 800 + gap, 500);
  m.hp = m.stats.maxHp = 1e6;
  w.mobs = [m];
  return { s, w, m, h: w.hero, events, of: (type) => events.filter((e) => e[0] === type).map((e) => e[1]) };
}
const run = (w, sec, input) => { for (let t = 0; t < sec; t += 1 / 60) w.update(1 / 60, input); };

test('휘두르고 나서 무기가 닿을 때 피해가 들어간다', () => {
  const { w, m, h, of } = arena();
  h.target = m;
  run(w, 0.05);
  assert.equal(of('swing').length, 1);
  assert.equal(of('hit').length, 0);
  run(w, 0.1);
  assert.equal(of('hit').length, 1);
});

test('이어서 때리면 세 번째마다 강타가 나가고, 쉬면 처음부터 다시 센다', () => {
  const { w, m, h, of } = arena();
  h.target = m;
  run(w, 5);
  const mine = of('hit').filter((e) => e.by === 'hero').map((e) => e.heavy);
  assert.deepEqual(mine.slice(0, 6), [false, false, true, false, false, true]);
  h.target = null;
  run(w, 2);
  h.target = m;
  run(w, 0.2);
  assert.equal(h.combo, 0);
});

test('강타는 적을 밀어내고 공격 준비를 끊지만 보스에게는 통하지 않는다', () => {
  for (const boss of [false, true]) {
    const { w, m, h } = arena();
    m.boss = boss;
    m.act = { t: 0.3, wind: 0.38, target: h, swung: false, fire() {} };
    const x = m.x;
    w.strike(h, m, 1, { knock: 340, heavy: true, sure: true });
    assert.equal(m.act === null, !boss);
    m.act = null;
    m.slamCd = 99;
    run(w, 0.25);
    assert.equal(m.x > x + 15, !boss);
  }
});

test('구르는 동안에는 맞지 않고, 피하면 다음 공격이 치명타가 된다', () => {
  const { w, m, h, of } = arena();
  const hp = h.hp;
  assert.equal(w.useSkill('roll'), true);
  assert.equal(w.useSkill('roll'), false);
  w.strike(m, h, 1, { sure: true });
  w.strike(m, h, 1, { sure: true });
  assert.equal(h.hp, hp);
  assert.equal(of('dodge').length, 1);
  w.strike(h, m, 1, { focus: true });
  assert.equal(of('hit').at(-1).crit, true);
  h.safe = 0;
  w.strike(m, h, 1, { sure: true });
  assert.ok(h.hp < hp);
});

test('적의 준비 동작을 보고 물러나면 맞지 않는다', () => {
  const { w, m, h } = arena();
  const hp = h.hp;
  m.target = h;
  m.atkCd = 0;
  run(w, 0.05);
  assert.ok(m.act);
  h.x -= 120;
  while (m.act) w.update(1 / 60);
  assert.ok(h.hp >= hp);
});

test('공격 키를 누른 채 움직여도 닿는 적을 벤다', () => {
  const { w, h, of } = arena();
  const x = h.x;
  run(w, 0.3, { x: 0, y: 1, attack: true });
  assert.ok(of('hit').some((e) => e.by === 'hero'));
  assert.ok(h.y > 500 && h.x === x);
});

test('싸우는 중에 동료를 쉬게 하면 적은 주인공을 노리고, 물러난 동료는 다치지 않는다', () => {
  const { s, w, m, h } = arena();
  const core = R.makeCore(s, 'beast1', () => 0.5);
  R.toggleParty(s, core.uid);
  w.syncParty();
  const ally = w.allies[0];
  Object.assign(ally, { x: m.x + 30, y: m.y });
  m.target = ally;
  w.attack(m, ally, 80);
  R.toggleParty(s, core.uid);
  w.syncParty();
  const hp = core.hp;
  run(w, 2);
  assert.equal(m.target, h);
  assert.equal(core.hp, hp);
});
