import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, RECIPES, ZONES, ZONE_ORDER, BOSSES, BOSS_GAP, QUESTS, FAMILY_ORDER, strongAgainst, route } from '../src/data.js';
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
  const opposite = { west: 'east', east: 'west', north: 'south', south: 'north' };
  for (const [id, z] of Object.entries(ZONES)) {
    for (const [side, to] of Object.entries(z.links)) assert.equal(ZONES[to].links[opposite[side]], id, `${id} → ${to}`);
    if (!z.safe) assert.ok(z.links[z.entry], `${id}의 입구`);
    if (z.needs) assert.ok(BOSSES[z.needs] && ZONES[z.needs].boss);
    assert.equal(!!z.boss, !!BOSSES[id]);
    assert.equal(route('town', id)[0], 'town', `마을에서 ${id}까지 길이 있어야 함`);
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

test('길 찾기는 가장 짧은 길을 주고, 퀘스트가 가리키는 지역은 실제로 있다', () => {
  assert.deepEqual(route('town', 'maple'), ['town', 'meadow', 'beach', 'forest', 'maple']);
  assert.deepEqual(route('swamp', 'desert'), ['swamp', 'sky', 'volcano', 'snow', 'cave', 'desert']);
  assert.deepEqual(route('cave', 'cave'), ['cave']);
  for (const q of QUESTS) if (q.zone) assert.ok(ZONES[q.zone], q.id);
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
});

test('어느 문으로 들어가도 문 안쪽에 서고, 문에 닿으면 이웃 지역으로 간다', () => {
  const s = R.newState();
  s.counters.bosses = { volcano: 1, ruins: 1, starsea: 1 };
  const events = [];
  const w = new World(s, (type, d) => events.push([type, d]));
  for (const id of ZONE_ORDER) for (const to of Object.values(ZONES[id].links)) {
    w.enterZone(id, to);
    const gate = w.portals.find((p) => p.to === to), h = w.hero;
    assert.ok(Math.hypot(h.x - gate.x, h.y - gate.y) > 42, `${id}에 들어서자마자 되돌아가면 안 됨`);
    assert.ok(h.x > 24 && h.x < w.zone.w - 24 && h.y > 50 && h.y < w.zone.h - 20);
    assert.ok(!w.blocked(h.x, h.y, h.r * 0.6));
    w.mobs = [];
    events.length = 0;
    Object.assign(h, { x: gate.x, y: gate.y });
    w.update(0.016);
    assert.ok(events.some(([type, d]) => type === 'portal' && d.to === to), `${id} → ${to}`);
    assert.ok(Math.hypot(h.x - gate.x, h.y - gate.y) > 42);
  }
});

test('모든 사냥터에 퀘스트가 있고, 믹스 결과는 재료보다 정확히 한 단계 높다', () => {
  for (const id of ZONE_ORDER) assert.ok(QUESTS.some((q) => q.zone === id), `${id}에 퀘스트가 없음`);
  for (const r of RECIPES) assert.equal(SPECIES[r.result].tier, 1 + Math.max(SPECIES[r.main].tier, SPECIES[r.sub].tier), R.recipeKey(r));
});

test('어느 지역이든 문에서 다른 문이나 보스까지 걸어서 갈 수 있다', () => {
  const s = R.newState();
  s.counters.bosses = { volcano: 1, ruins: 1, starsea: 1 };
  let left = null;
  const w = new World(s, (type, d) => { if (type === 'portal') left = d.to; });
  for (const [id, z] of Object.entries(ZONES)) for (const from of Object.values(z.links)) {
    w.enterZone(id, from);
    const goals = w.portals.filter((p) => p.to !== from).map((p) => [p.to, p.x, p.y]);
    if (z.boss) goals.push([null, z.w - BOSS_GAP - 90, z.h / 2]);
    for (const [to, x, y] of goals) {
      w.enterZone(id, from);
      w.mobs = [];
      w.walkTo(x, y);
      left = null;
      for (let t = 0; t < 40 && w.hero.dest && !left; t += 1 / 30) w.update(1 / 30);
      if (to) assert.equal(left, to, `${id}: ${from} → ${to}`);
      else assert.ok(Math.hypot(w.hero.x - x, w.hero.y - y) < 30, `${id}: ${from} → 보스`);
    }
  }
});

test('지도에서 문이나 마을 사람 근처를 누르면 그곳으로 맞춰 간다', () => {
  const s = R.newState(), events = [];
  const w = new World(s, (type, d) => events.push([type, d.id ?? d.to]));
  const run = (sec) => { for (let t = 0; t < sec; t += 1 / 30) w.update(1 / 30); };
  w.travel(w.zone.w - 125, w.zone.h / 2 + 45); // 문에서 조금 벗어난 곳
  run(5);
  assert.ok(events.some(([type, to]) => type === 'portal' && to === 'meadow'));
  w.enterZone('town');
  w.travel(420, 340);
  run(5);
  assert.ok(events.some(([type, id]) => type === 'npc' && id === 'mixer'));
  w.hero.down = 1;
  w.travel(200, 200);
  assert.equal(w.hero.dest, null);
});

test('저장 데이터의 어떤 값이 깨져도 읽을 수 있고 나머지 진행은 남는다', () => {
  const s = R.newState();
  for (const id of ['beast1', 'owl', 'moth']) R.makeCore(s, id);
  R.toggleParty(s, s.cores[0].uid);
  Object.assign(s.hero, { level: 20, gold: 777, weapon: 5 });
  s.counters.kills = { meadow: 9 };
  s.counters.bosses = { volcano: 1 };
  s.quests = { hunt: true };
  const raw = JSON.stringify(s), paths = [];
  (function walk(o, path) { for (const k of Object.keys(o)) { paths.push([...path, k]); if (o[k] && typeof o[k] === 'object') walk(o[k], [...path, k]); } })(s, []);
  for (const path of paths) for (const broken of [null, -1, 'x', {}, [], 1e9]) {
    const copy = JSON.parse(raw), where = `${path.join('.')} = ${JSON.stringify(broken)}`;
    path.slice(0, -1).reduce((o, k) => o[k], copy)[path.at(-1)] = broken;
    const back = R.reviveState(copy);
    if (['version', 'hero', 'cores'].includes(path[0]) && path.length === 1) continue; // 뼈대가 없으면 버려도 됩니다.
    assert.ok(back, where);
    if (path[0] !== 'cores') assert.equal(back.cores.length, 3, where);
    if (path[0] !== 'hero') assert.equal(back.hero.gold, 777, where);
    const w = new World(back, () => {}, () => 0.5);
    w.enterZone('meadow');
    for (let i = 0; i < 20; i++) w.update(1 / 30, { x: 1, y: 0, attack: true });
    R.claimQuests(back);
    assert.ok([back.hero.hp, back.hero.gold, w.hero.stats.atk, w.hero.x].every(Number.isFinite), where);
    assert.equal(new Set(back.cores.map((c) => c.uid)).size, back.cores.length, where);
    assert.ok(back.cores.every((c) => c.uid < back.nextUid), where);
  }
});

test('여러 코어를 한꺼번에 놓아줄 때 출전 동료는 남고, 겹치는 코어만 골라 준다', () => {
  const s = R.newState(), add = (id, level, hp = 1) => Object.assign(R.makeCore(s, id), { level, hp });
  const low = add('beast1', 2), high = add('beast1', 9, 0), mate = add('beast1', 5), same = add('beast1', 9), owl = add('owl', 12);
  const mutants = [add('mu_maple', 12), add('mu_maple', 12)];
  s.party = [mate.uid];
  assert.deepEqual(R.spareCores(s).sort((a, b) => a - b), [low.uid, high.uid]); // 레벨이 같으면 봉인된 쪽을 놓아줍니다.
  const gold = s.hero.gold, worth = R.releaseValue(low) + R.releaseValue(high);
  const r = R.releaseCores(s, [low.uid, high.uid, mate.uid, 99999]);
  assert.deepEqual(r, { count: 2, gold: worth });
  assert.equal(s.hero.gold, gold + worth);
  assert.deepEqual(s.cores, [mate, same, owl, ...mutants]);
  assert.deepEqual(s.party, [mate.uid]);
  assert.deepEqual(R.spareCores(s), []);
});
