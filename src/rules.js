// 순수 규칙: 능력치, 전투, 성장, 믹스. 화면이나 브라우저에 의존하지 않습니다.
import { SPECIES, ZONES, RECIPES, PREFIXES, LEVEL_SPAN, PARTY_MAX, BAG_MAX, QUESTS, strongAgainst } from './data.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const pick = (list, rng = Math.random) => list[Math.floor(rng() * list.length)];

// ---------- 능력치 ----------
const FAMILY_STAT = { beast: 'str', bird: 'agi', bug: 'acc', plant: 'luk', mystic: 'attr', demon: 'agi', dragon: 'str', metal: 'attr' };

export function creatureStats(species, prefix, level) {
  const base = 5 + (species.tier - 1) * 4 + level;
  const s = { str: base, agi: base, acc: base, luk: base, attr: 3 + species.tier * 3 };
  s[FAMILY_STAT[species.family]] += 2 + species.tier;
  // 성향 능력치는 레벨마다 두 배로 자랍니다(속성은 기본 성장이 없어 절반만).
  if (species.mutant) for (const k in s) s[k] += 5;
  s[prefix] += prefix === 'attr' ? Math.ceil(level / 2) : level;
  return derive(s, level, 30, 6);
}

export function heroStats(hero) {
  const d = derive({ ...hero.stats, attr: 0 }, hero.level, 80, 10);
  d.atk += hero.weapon * 5;
  d.def += hero.armor * 5;
  return d;
}

function derive(s, level, hpBase, hpPerLevel) {
  return {
    ...s,
    maxHp: Math.round(hpBase + s.str * 4 + level * hpPerLevel),
    atk: 3 + s.str * 1.1 + s.acc * 0.3,
    def: s.str * 0.3 + s.luk * 0.6,
    crit: clamp(0.04 + s.luk * 0.003, 0, 0.35),
    interval: clamp(1.3 - s.agi * 0.012, 0.6, 1.3),
  };
}

// ---------- 전투 ----------
export const hitChance = (a, d) => clamp(0.9 + (a.acc - d.agi) * 0.01, 0.45, 0.98);

/** 다른 계열이면 속성 수치만큼 추가 피해, 같은 계열이면 서로 상쇄. 상성이면 ×1.3 / ×0.8. */
export function familyBonus(att, attFamily, def, defFamily) {
  if (!attFamily) return { add: 0, mult: 1 };
  if (attFamily === defFamily) return { add: Math.max(0, att.attr - def.attr), mult: 1 };
  const mult = !defFamily ? 1 : strongAgainst(attFamily) === defFamily ? 1.3 : strongAgainst(defFamily) === attFamily ? 0.8 : 1;
  return { add: att.attr, mult };
}

export function rollAttack(a, aFam, d, dFam, power = 1, rng = Math.random) {
  if (rng() > hitChance(a, d)) return { miss: true, dmg: 0 };
  const { add, mult } = familyBonus(a, aFam, d, dFam);
  const crit = rng() < a.crit;
  const raw = (a.atk * (0.9 + rng() * 0.2) + add) * power * mult * (crit ? 1.6 : 1);
  return { miss: false, crit, mult, dmg: Math.max(1, Math.round((raw * 60) / (60 + d.def))) };
}

// ---------- 성장 ----------
export const expToNext = (level) => Math.round(14 + 11 * level ** 1.6);
export const mobExp = (level) => 10 + 7 * level;
/** 나보다 약한 몬스터는 경험치가 빠르게 줄고, 강한 몬스터는 조금 더 줍니다. */
export const expScale = (own, mob) => clamp(1 + (mob - own) * (mob < own ? 0.16 : 0.06), 0.08, 1.4);
export const maxLevel = (core) => SPECIES[core.species].base + LEVEL_SPAN;

export function addExp(target, amount, cap = 99) {
  let ups = 0;
  if (target.level >= cap) return 0;
  target.exp += amount;
  while (target.level < cap && target.exp >= expToNext(target.level)) {
    target.exp -= expToNext(target.level);
    target.level++;
    ups++;
  }
  if (target.level >= cap) target.exp = 0;
  return ups;
}

export const coreStats = (core) => creatureStats(SPECIES[core.species], core.prefix, core.level);

// ---------- 저장 상태 ----------
export function newState() {
  const s = {
    version: 2,
    nextUid: 1,
    hero: { level: 1, exp: 0, points: 0, hp: 1, gold: 100, potions: 3, weapon: 0, armor: 0, stats: { str: 6, agi: 6, acc: 6, luk: 6 } },
    cores: [],
    party: [],
    dex: { seen: {}, got: {} },
    known: {},
    attempts: {},
    counters: { kills: {}, cores: 0, mixes: 0, bosses: {} },
    quests: {},
    visited: ['town'],
  };
  s.hero.hp = heroStats(s.hero).maxHp;
  return s;
}

export function makeCore(state, speciesId, rng = Math.random) {
  const core = { uid: state.nextUid++, species: speciesId, prefix: pick(Object.keys(PREFIXES), rng), level: SPECIES[speciesId].base, exp: 0, hp: 1 };
  core.hp = coreStats(core).maxHp;
  state.cores.push(core);
  state.dex.seen[speciesId] = true;
  state.dex.got[speciesId] = true;
  return core;
}

export const getCore = (state, uid) => state.cores.find((c) => c.uid === uid);
export const bagFull = (state) => state.cores.length >= BAG_MAX;

export function removeCore(state, uid) {
  state.cores = state.cores.filter((c) => c.uid !== uid);
  state.party = state.party.filter((id) => id !== uid);
}

/** 여러 코어를 한꺼번에 놓아줍니다. 출전 중인 동료는 골랐더라도 남깁니다. */
export function releaseCores(state, uids) {
  const chosen = new Set(uids), gone = state.cores.filter((c) => chosen.has(c.uid) && !state.party.includes(c.uid));
  const gold = gone.reduce((sum, c) => sum + releaseValue(c), 0);
  state.cores = state.cores.filter((c) => !gone.includes(c));
  state.hero.gold += gold;
  return { count: gone.length, gold };
}

/** 겹치는 코어: 종마다 레벨이 가장 높은 하나와 출전 중인 동료, 돌연변이는 빼고 고릅니다. */
export function spareCores(state) {
  const best = {}, rank = (c) => c.level + (c.hp > 0 ? 0.5 : 0) + (state.party.includes(c.uid) ? 0.2 : 0);
  for (const c of state.cores) if (!best[c.species] || rank(c) > rank(best[c.species])) best[c.species] = c;
  return state.cores.filter((c) => c !== best[c.species] && !state.party.includes(c.uid) && !SPECIES[c.species].mutant).map((c) => c.uid);
}

/** 통솔: 기본 레벨이 주인공 레벨+5 이하인 몬스터만 출전할 수 있습니다. */
export const leadLevel = (state) => state.hero.level + 5;
export const canLead = (state, core) => SPECIES[core.species].base <= leadLevel(state);

export function toggleParty(state, uid) {
  const core = getCore(state, uid);
  if (!core) return { ok: false, msg: '없는 코어예요.' };
  if (state.party.includes(uid)) {
    state.party = state.party.filter((id) => id !== uid);
    return { ok: true };
  }
  if (core.hp <= 0) return { ok: false, msg: '봉인된 코어예요. 마을의 보글에게 회복을 부탁하세요.' };
  if (!canLead(state, core)) return { ok: false, msg: `주인공 레벨 ${SPECIES[core.species].base - 5}부터 함께 싸울 수 있어요.` };
  if (state.party.length >= PARTY_MAX) return { ok: false, msg: `동료는 ${PARTY_MAX}마리까지 출전할 수 있어요.` };
  state.party.push(uid);
  return { ok: true };
}

export const releaseValue = (core) => 5 + core.level * 4 * SPECIES[core.species].tier;
export const reviveCost = (core) => 10 + core.level * 5;
export const gearCost = (level) => Math.round(120 * 1.7 ** level);
export const GEAR_MAX = 12;
export const POTION_COST = 25;

export const captureChance = (tier, luk) => clamp({ 1: 0.38, 2: 0.26, 3: 0.17, 4: 0.12, 5: 0.09 }[tier] + luk * 0.002, 0, 0.6);
export const MUTANT_CAPTURE = 0.6;
export const MUTANT_SPAWN = 0.02;

// ---------- 믹스 ----------
const MIX_BASE = { 2: 0.6, 3: 0.45, 4: 0.3, 5: 0.2, 6: 0.15 };
export const findRecipe = (mainId, subId) => RECIPES.find((r) => r.main === mainId && r.sub === subId);
export const recipeKey = (r) => `${r.main}+${r.sub}`;

/** 시도할수록, 재료를 기본 레벨보다 키울수록 성공률이 오릅니다. 생애 첫 믹스는 반드시 성공합니다. */
export function mixChance(state, main, sub) {
  const recipe = findRecipe(main.species, sub.species);
  if (!recipe) return 0;
  if (state.counters.mixes === 0) return 1;
  const tier = SPECIES[recipe.result].tier;
  const practice = Math.min(0.3, (state.attempts[tier] ?? 0) * 0.03);
  const trained = Math.min(0.2, (main.level - SPECIES[main.species].base + sub.level - SPECIES[sub.species].base) * 0.015);
  return Math.min(0.95, MIX_BASE[tier] + practice + trained);
}

export function doMix(state, mainUid, subUid, rng = Math.random) {
  const main = getCore(state, mainUid);
  const sub = getCore(state, subUid);
  if (!main || !sub || main === sub) return { ok: false, msg: '서로 다른 코어 두 개를 올려 주세요.' };
  if (main.hp <= 0 || sub.hp <= 0) return { ok: false, msg: '봉인된 코어는 먼저 회복해야 해요.' };
  const recipe = findRecipe(main.species, sub.species);
  if (!recipe) return { ok: false, msg: '이 조합은 반응이 없어요.' };

  const chance = mixChance(state, main, sub);
  const tier = SPECIES[recipe.result].tier;
  state.attempts[tier] = (state.attempts[tier] ?? 0) + 1;

  if (rng() < chance) {
    removeCore(state, mainUid);
    removeCore(state, subUid);
    state.known[recipeKey(recipe)] = true;
    state.counters.mixes++;
    return { ok: true, success: true, core: makeCore(state, recipe.result, rng) };
  }

  // 실패: 레벨이 1~3 떨어지고 봉인. 기본 레벨 아래로 내려가면 코어가 사라집니다.
  const lost = [];
  const drop = 1 + Math.floor(rng() * 3);
  for (const core of [main, sub]) {
    core.level -= drop;
    core.exp = 0;
    core.hp = 0;
    state.party = state.party.filter((id) => id !== core.uid);
    if (core.level < SPECIES[core.species].base) {
      lost.push(SPECIES[core.species].name);
      removeCore(state, core.uid);
    }
  }
  return { ok: true, success: false, drop, lost };
}

// ---------- 퀘스트 ----------
export const currentQuest = (state) => QUESTS.find((q) => !state.quests[q.id]);

export function claimQuests(state, rng = Math.random) {
  const done = [];
  for (let q; (q = currentQuest(state)) && q.count(state) >= q.goal; ) {
    state.quests[q.id] = true;
    state.hero.gold += q.gold;
    (q.cores ?? []).forEach((id) => makeCore(state, id, rng));
    done.push(q);
  }
  return done;
}

// 버전 1은 퀘스트를 순번으로, 보스 처치를 숫자 하나로 저장했습니다.
const V1_QUESTS = ['hunt', 'core', 'party', 'mix', 'forest', 'collect', 'tier3', 'volcano', 'boss', 'tier5'];
function migrate(raw) {
  if (raw?.version !== 1 || !raw.counters) return raw;
  const { quest = 0, ...rest } = raw;
  const { boss = 0, ...counters } = raw.counters;
  return {
    ...rest, version: 2,
    quests: Object.fromEntries(V1_QUESTS.slice(0, quest).map((id) => [id, true])),
    counters: { ...counters, bosses: boss ? { volcano: boss } : {} },
  };
}

const num = (v, fallback, lo = 0, hi = 1e12) => (Number.isFinite(v) ? clamp(v, lo, hi) : fallback);
const whole = (...a) => Math.floor(num(...a));
const dict = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const tally = (v) => Object.fromEntries(Object.entries(dict(v)).map(([k, n]) => [k, whole(n, 0)]));
const list = (v) => (Array.isArray(v) ? v : []);

/** 저장 데이터를 읽습니다. 깨진 값은 그 값만 기본값으로 되돌리고 나머지 진행은 살립니다. */
export function reviveState(raw) {
  raw = migrate(raw);
  if (!raw || raw.version !== 2 || !raw.hero || typeof raw.hero !== 'object' || !Array.isArray(raw.cores)) return null;
  const fresh = newState(), s = { ...fresh, ...raw }, h = raw.hero, stats = dict(h.stats);
  s.hero = {
    ...fresh.hero, ...h,
    level: whole(h.level, 1, 1, 99), exp: num(h.exp, 0), points: whole(h.points, 0), hp: num(h.hp, 0), gold: whole(h.gold, 0), potions: whole(h.potions, 0),
    weapon: whole(h.weapon, 0, 0, GEAR_MAX), armor: whole(h.armor, 0, 0, GEAR_MAX),
    stats: Object.fromEntries(Object.entries(fresh.hero.stats).map(([k, v]) => [k, whole(stats[k], v, 1)])),
  };
  const uids = new Set();
  s.cores = raw.cores.filter((c) => {
    if (!c || !SPECIES[c.species] || !PREFIXES[c.prefix] || !Number.isFinite(c.level) || !Number.isInteger(c.uid) || uids.has(c.uid)) return false;
    uids.add(c.uid);
    return true;
  }).map((c) => {
    const core = { ...c, level: whole(c.level, 1, 1, maxLevel(c)), exp: num(c.exp, 0) };
    core.hp = num(c.hp, 0, 0, coreStats(core).maxHp);
    return core;
  });
  s.nextUid = Math.max(whole(raw.nextUid, 1, 1), 1, ...[...uids].map((u) => u + 1));
  s.party = [...new Set(list(raw.party))].filter((uid) => (getCore(s, uid)?.hp ?? 0) > 0).slice(0, PARTY_MAX);
  const dex = dict(raw.dex), counters = dict(raw.counters);
  s.dex = { seen: { ...dict(dex.seen) }, got: { ...dict(dex.got) } };
  for (const c of s.cores) s.dex.seen[c.species] = s.dex.got[c.species] = true;
  s.known = { ...dict(raw.known) };
  s.quests = { ...dict(raw.quests) };
  s.attempts = tally(raw.attempts);
  s.counters = { ...counters, kills: tally(counters.kills), bosses: tally(counters.bosses), cores: whole(counters.cores, 0), mixes: whole(counters.mixes, 0) };
  s.visited = [...new Set(['town', ...list(raw.visited).filter((id) => ZONES[id])])];
  const maxHp = heroStats(s.hero).maxHp;
  s.hero.hp = s.hero.hp > 0 ? Math.min(s.hero.hp, maxHp) : maxHp;
  return s;
}

export { clamp };
