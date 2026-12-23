import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, RECIPES, ZONES, FAMILY_ORDER, strongAgainst } from '../src/data.js';
import * as R from '../src/rules.js';
import { World } from '../src/world.js';

const always = () => 0;        // 확률 판정은 성공, 추첨은 첫 번째
const never = () => 0.999;     // 확률 판정은 실패

test('믹스 공식은 실제 몬스터만 가리키고 주·부 조합이 겹치지 않는다', () => {
  const seen = new Set();
  for (const r of RECIPES) {
    for (const id of [r.main, r.sub, r.result]) assert.ok(SPECIES[id], id);
    assert.ok(!seen.has(R.recipeKey(r)));
    seen.add(R.recipeKey(r));
  }
});

test('모든 몬스터는 야생 포획이나 믹스로 얻을 수 있다', () => {
  const have = new Set(Object.values(ZONES).flatMap((z) => [...(z.spawns ?? []), ...(z.mutant ? [z.mutant] : [])]));
  for (let grew = true; grew; ) {
    grew = false;
    for (const r of RECIPES) if (have.has(r.main) && have.has(r.sub) && !have.has(r.result)) { have.add(r.result); grew = true; }
  }
  assert.deepEqual(Object.keys(SPECIES).filter((id) => !have.has(id)), []);
});

test('상성은 고리를 이루고 같은 계열끼리는 속성이 상쇄된다', () => {
  let f = 'beast';
  const ring = FAMILY_ORDER.map(() => (f = strongAgainst(f)));
  assert.equal(new Set(ring).size, 8);
  assert.deepEqual(R.familyBonus({ attr: 10 }, 'beast', { attr: 4 }, 'beast'), { add: 6, mult: 1 });
  assert.deepEqual(R.familyBonus({ attr: 4 }, 'beast', { attr: 10 }, 'beast'), { add: 0, mult: 1 });
  assert.equal(R.familyBonus({ attr: 10 }, 'beast', { attr: 4 }, 'bird').mult, 1.3);
  assert.equal(R.familyBonus({ attr: 10 }, 'bird', { attr: 4 }, 'beast').mult, 0.8);
});

test('첫 믹스는 반드시 성공하고 재료를 소모한다', () => {
  const s = R.newState();
  const a = R.makeCore(s, 'beast1'), b = R.makeCore(s, 'bug1');
  s.party = [a.uid];
  const res = R.doMix(s, a.uid, b.uid, never);
  assert.equal(res.success, true);
  assert.equal(res.core.species, 'beast2');
  assert.equal(s.cores.length, 1);
  assert.deepEqual(s.party, []);
});

test('주·부 순서가 바뀌면 반응하지 않고 재료도 그대로다', () => {
  const s = R.newState();
  const a = R.makeCore(s, 'beast1'), b = R.makeCore(s, 'bug1');
  assert.equal(R.doMix(s, b.uid, a.uid).ok, false);
  assert.equal(s.cores.length, 2);
});

test('믹스 실패: 키운 코어는 레벨이 떨어져 봉인되고, 기본 레벨 코어는 사라진다', () => {
  const s = R.newState();
  s.counters.mixes = 1;
  const a = R.makeCore(s, 'beast1'), b = R.makeCore(s, 'bug1');
  a.level = 10;
  const res = R.doMix(s, a.uid, b.uid, never);
  assert.equal(res.success, false);
  assert.equal(a.level, 7);
  assert.equal(a.hp, 0);
  assert.equal(R.getCore(s, b.uid), undefined);
  assert.equal(R.toggleParty(s, a.uid).ok, false);
});

test('시도와 육성으로 믹스 확률이 오르되 95%를 넘지 않는다', () => {
  const s = R.newState();
  s.counters.mixes = 1;
  const a = R.makeCore(s, 'beast1'), b = R.makeCore(s, 'bug1');
  const base = R.mixChance(s, a, b);
  a.level = 8;
  assert.ok(R.mixChance(s, a, b) > base);
  s.attempts[2] = 999;
  a.level = 26;
  assert.equal(R.mixChance(s, a, b), 0.95);
});

test('통솔 제한: 기본 레벨이 주인공보다 6 이상 높으면 출전할 수 없다', () => {
  const s = R.newState();
  const c = R.makeCore(s, 'beast3');
  assert.equal(R.toggleParty(s, c.uid).ok, false);
  s.hero.level = 7;
  assert.equal(R.toggleParty(s, c.uid).ok, true);
});

test('레벨 상한을 넘지 않는다', () => {
  const s = R.newState();
  const c = R.makeCore(s, 'beast1');
  R.addExp(c, 1e9, R.maxLevel(c));
  assert.equal(c.level, 26);
  assert.equal(c.exp, 0);
});

test('퀘스트 보상은 한 번만 지급된다', () => {
  const s = R.newState();
  s.counters.kills.meadow = 3;
  assert.equal(R.claimQuests(s).length, 1);
  assert.equal(R.claimQuests(s).length, 0);
  assert.equal(s.hero.gold, 160);
});

test('저장 데이터: 왕복은 유지되고 깨진 데이터는 거른다', () => {
  const s = R.newState();
  const c = R.makeCore(s, 'metal1');
  s.party = [c.uid, 999];
  const back = R.reviveState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.party, [c.uid]);
  assert.equal(R.reviveState({ version: 99 }), null);
  assert.equal(R.reviveState(null), null);
});

test('버전 1 저장 데이터는 진행을 유지한 채 변환된다', () => {
  const { quests, ...old } = R.newState();
  old.version = 1;
  old.quest = 5; // hunt, core, party, mix, forest 완료
  old.counters = { kills: { meadow: 9, forest: 8 }, cores: 5, mixes: 2, boss: 1 };
  R.makeCore(old, 'dragon3');
  const s = R.reviveState(JSON.parse(JSON.stringify(old)));
  assert.equal(s.version, 2);
  assert.deepEqual(Object.keys(s.quests), ['hunt', 'core', 'party', 'mix', 'forest']);
  assert.deepEqual(s.counters.bosses, { volcano: 1 });
  assert.equal(s.cores[0].species, 'dragon3');
  assert.equal(R.currentQuest(s).id, 'beach');
  assert.equal('quest' in s || 'boss' in s.counters, false);
});

test('보스를 쓰러뜨리기 전에는 구름정원으로 갈 수 없다', () => {
  const s = R.newState();
  const events = [];
  const w = new World(s, (type, d) => events.push([type, d]));
  w.enterZone('volcano', 'snow');
  w.mobs = [];
  const gate = w.portals.find((p) => p.to === 'sky');
  Object.assign(w.hero, { x: gate.x, y: gate.y });
  w.update(0.016);
  assert.ok(events.some(([type]) => type === 'toast') && !events.some(([type]) => type === 'portal'));
  s.counters.bosses.volcano = 1;
  Object.assign(w.hero, { x: gate.x, y: gate.y });
  w.update(0.016);
  assert.ok(events.some(([type, d]) => type === 'portal' && d.to === 'sky'));
});

test('지역은 앞뒤로 빠짐없이 이어지고 돌연변이는 믹스 공식에 쓰이지 않는다', () => {
  for (const [id, z] of Object.entries(ZONES)) {
    if (z.next) assert.equal(ZONES[z.next].prev, id);
    if (z.prev) assert.equal(ZONES[z.prev].next, id);
    for (const sp of [...(z.spawns ?? []), ...(z.mutant ? [z.mutant] : [])]) assert.ok(SPECIES[sp], sp);
  }
  assert.ok(!RECIPES.some((r) => [r.main, r.sub, r.result].some((id) => SPECIES[id].mutant)));
});

test('쓰러진 동료는 봉인되어 파티에서 빠지고, 경험치는 남은 인원이 나눈다', () => {
  const s = R.newState();
  const c = R.makeCore(s, 'beast1');
  R.toggleParty(s, c.uid);
  const w = new World(s, undefined, always);
  assert.equal(w.allies.length, 1);
  w.sealAlly(w.allies[0]);
  assert.equal(c.hp, 0);
  assert.equal(w.allies.length, 0);
  assert.equal(s.party.length, 0);
});
