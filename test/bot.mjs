// 밸런스 확인용 봇: 게임을 화면 없이 처음부터 보스까지 플레이하고 걸린 시간을 출력합니다.
// 실행: npm run balance   (시드를 바꾸려면 node test/bot.mjs 5)
// 퀘스트를 순서대로 따라가게 하려면: node test/bot.mjs 5 quest
import { SPECIES, ZONES, ZONE_ORDER, QUESTS, PARTY_MAX, RECIPES } from '../src/data.js';
import * as R from '../src/rules.js';
import { World, seeded } from '../src/world.js';

const POWER = (c) => SPECIES[c.species].tier * 12 + c.level;
const NEED = { meadow: 1, beach: 4, forest: 6, maple: 8, cave: 11, snow: 13, desert: 15, volcano: 17, sky: 21, swamp: 24, ruins: 26, starsea: 31 };

function play(seed, byQuest = false, limitMin = 180) {
  const rng = seeded(seed);
  const s = R.newState();
  const log = [], quests = [];
  const stat = { downs: 0, sealed: 0, mixOk: 0, mixFail: 0 };
  let t = 0;
  const bossAt = { volcano: 21, ruins: 30, starsea: 36 };
  const slainAt = {}, downsAt = {}, spent = {};
  const w = new World(s, (type, d) => {
    if (type === 'down') {
      const boss = w.mobs.some((m) => m.boss && m.target), key = w.zoneId + (boss ? ':보스' : '');
      stat.downs++;
      downsAt[key] = (downsAt[key] ?? 0) + 1;
      if (boss) bossAt[w.zoneId] = s.hero.level + 1;
    }
    if (type === 'boss' && d.first) slainAt[d.zone] = `${(t / 60).toFixed(1)}분(Lv${s.hero.level})`;
    if (type === 'sealed') stat.sealed++;
    if (type === 'portal') w.enterZone(d.to, w.zoneId);
  }, rng);

  const town = () => {
    w.enterZone('town');
    const h = s.hero;
    for (const c of s.cores) {
      if (c.hp > 0) c.hp = R.coreStats(c).maxHp;
      else if (h.gold >= R.reviveCost(c)) { h.gold -= R.reviveCost(c); c.hp = R.coreStats(c).maxHp; }
    }
    // 확률이 괜찮으면 믹스
    for (let again = true; again; ) {
      again = false;
      for (const r of [...RECIPES].reverse()) {
        const live = (id) => s.cores.filter((c) => c.species === id && c.hp > 0).sort((a, b) => b.level - a.level)[0];
        const a = live(r.main), b = live(r.sub);
        if (!a || !b || R.mixChance(s, a, b) < 0.3) continue;
        R.doMix(s, a.uid, b.uid, rng).success ? stat.mixOk++ : stat.mixFail++;
        again = true;
        break;
      }
    }
    s.party = [...s.cores].filter((c) => c.hp > 0 && R.canLead(s, c)).sort((a, b) => POWER(b) - POWER(a)).slice(0, PARTY_MAX).map((c) => c.uid);
    for (const c of [...s.cores].sort((a, b) => POWER(a) - POWER(b))) if (s.cores.length > 40 && !s.party.includes(c.uid)) { h.gold += R.releaseValue(c); R.removeCore(s, c.uid); }
    while (h.potions < 6 && h.gold >= R.POTION_COST) { h.gold -= R.POTION_COST; h.potions++; }
    for (const g of ['weapon', 'armor']) if (h[g] < R.GEAR_MAX && h.gold >= R.gearCost(h[g])) { h.gold -= R.gearCost(h[g]); h[g]++; }
    w.syncParty(); w.refreshStats(); w.hero.hp = w.hero.stats.maxHp;
    const avg = s.hero.level;
    const best = ZONE_ORDER.filter((z) => NEED[z] && avg >= NEED[z] && !w.locked(z)).pop();
    // 퀘스트 지역의 최저 레벨보다 2 넘게 낮으면 먼저 알맞은 곳에서 키웁니다.
    const want = byQuest && R.currentQuest(s)?.zone, goal = want && NEED[want] && avg >= NEED[want] - 2 && !w.locked(want) ? want : best;
    w.enterZone(goal);
    if (!log.some((l) => l.zone === goal)) log.push({ zone: goal, min: +(t / 60).toFixed(1), hero: s.hero.level, party: s.party.map((u) => { const c = R.getCore(s, u); return `${SPECIES[c.species].name}${c.level}`; }).join(' ') });
  };

  town();
  let since = 0;
  while (t < limitMin * 60 && !s.counters.bosses.starsea) {
    const dt = 1 / 30;
    t += dt; since += dt;
    spent[w.zoneId] = (spent[w.zoneId] ?? 0) + dt / 60;
    const h = w.hero;
    for (const q of R.claimQuests(s, rng)) quests.push(`${q.title} ${(t / 60).toFixed(0)}분 Lv${s.hero.level}`);
    while (s.hero.points > 0) { s.hero.stats[['str', 'str', 'agi', 'acc', 'luk'][s.hero.points % 5]]++; s.hero.points--; w.refreshStats(); }
    if (w.zoneId === 'town') { since = 0; town(); }
    if (since > 200) { since = 0; t += 20; town(); } // 귀환·정비에 20초
    if (!h.target) {
      const core = w.drops.find((d) => d.core && d.t > 0.4);
      const wantBoss = w.zone.boss && !s.counters.bosses[w.zoneId] && s.hero.level >= bossAt[w.zoneId];
      const m = wantBoss ? w.mobs.find((x) => x.boss) : w.mobs.filter((x) => !x.boss).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
      if (core && !R.bagFull(s)) h.dest = { x: core.x, y: core.y };
      else if (m) { h.target = m; h.dest = null; }
    }
    if (h.hp < h.stats.maxHp * 0.4) w.useSkill('potion') || w.useSkill('cheer');
    if (h.target && Math.hypot(h.target.x - h.x, h.target.y - h.y) < 90) w.useSkill('spin');
    // 보스의 예고 장판은 밖으로 걸어 나가 피합니다.
    const slam = w.danger(h, 0.25);
    const input = { x: 0, y: 0 };
    if (slam) Object.assign(input, { x: h.x - slam.x || 1, y: h.y - slam.y });
    w.update(dt, input);
  }
  return { seed, minutes: +(t / 60).toFixed(1), clear: !!s.counters.bosses.starsea, slainAt, hero: s.hero.level, quest: `${Object.keys(s.quests).length}/${QUESTS.length}`, dex: Object.keys(s.dex.got).length, ...stat, downsAt, spent, log, quests };
}

const byQuest = process.argv[3] === 'quest';
const seeds = process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3, 4, 5];
for (const seed of seeds) {
  const { log, quests, spent, ...r } = play(seed, byQuest);
  console.log(JSON.stringify(r));
  for (const l of log) console.log(`   ${String(l.min).padStart(5)}분  ${ZONES[l.zone].name}  주인공 Lv${l.hero}  [${l.party}]`);
  console.log(`   지역별 분: ${Object.entries(spent).map(([z, m]) => `${ZONES[z].name} ${m.toFixed(1)}`).join(', ')}`);
  if (byQuest) console.log(`   퀘스트: ${quests.join(' > ')}`);
}
