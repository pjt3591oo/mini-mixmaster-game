// 게임 콘텐츠: 계열, 몬스터, 믹스 공식, 지역, 퀘스트.
// 새 몬스터나 지역은 대부분 이 파일만 고치면 추가됩니다.

// 배열 순서가 곧 상성 고리: 각 계열은 바로 다음 계열에 강합니다(마지막은 처음으로).
export const FAMILY_ORDER = ['beast', 'bird', 'bug', 'plant', 'mystic', 'demon', 'dragon', 'metal'];

export const FAMILIES = {
  beast:  { name: '짐승', color: '#d98a3d', skill: '들이받기', skillDesc: '한 번에 2.2배 피해' },
  bird:   { name: '새',   color: '#3f9fd1', skill: '연속 쪼기', skillDesc: '0.8배 피해로 3회 공격' },
  bug:    { name: '곤충', color: '#7f9c2c', skill: '독침', skillDesc: '5초 동안 지속 피해' },
  plant:  { name: '식물', color: '#3f9b57', skill: '이슬비', skillDesc: '아군 전체 체력 12% 회복' },
  mystic: { name: '신비', color: '#8b68cf', skill: '최면', skillDesc: '2초 동안 적을 기절' },
  demon:  { name: '악마', color: '#c2476b', skill: '흡혈', skillDesc: '1.6배 피해, 절반을 체력으로' },
  dragon: { name: '용',   color: '#dd5533', skill: '숨결', skillDesc: '주변 적 모두에게 1.5배 피해' },
  metal:  { name: '메탈', color: '#657a8c', skill: '철벽', skillDesc: '4초 동안 아군 피해 절반' },
};

export const strongAgainst = (f) => FAMILY_ORDER[(FAMILY_ORDER.indexOf(f) + 1) % FAMILY_ORDER.length];

// 성향: 코어를 얻거나 믹스할 때 무작위로 정해지고, 해당 능력치가 더 빨리 자랍니다.
export const PREFIXES = {
  str:  { name: '우람한', stat: '힘' },
  agi:  { name: '날렵한', stat: '민첩' },
  acc:  { name: '꼼꼼한', stat: '정확' },
  luk:  { name: '행운의', stat: '행운' },
  attr: { name: '영롱한', stat: '속성' },
};

export const TIER_BASE_LEVEL = { 1: 1, 2: 6, 3: 12, 4: 18, 5: 24, 6: 30 };
export const LEVEL_SPAN = 25; // 최대 레벨 = 기본 레벨 + 25

const NAMES = {
  beast:  [['몽실이', '#f2c288'], ['뭉치곰', '#c98a55'], ['바람갈기', '#8fc7c0'], ['천둥갈기왕', '#f0bf3a']],
  bird:   [['삐리', '#8fd3ee'], ['휘파리', '#f59f7c'], ['노을깃', '#ee6f57'], ['폭풍나래', '#5767c9']],
  bug:    [['또르벌레', '#b9d356'], ['톡톡충', '#e8a13c'], ['칼날집게', '#5a9a88'], ['황금투구', '#e6b422']],
  plant:  [['씨앗콩', '#9ad77e'], ['꽃망치', '#f2a0bd'], ['가시덩굴경', '#4f9f5f'], ['천년목령', '#a88558']],
  mystic: [['물방울이', '#a7d8f0'], ['달그림자', '#8d86d6'], ['별무리', '#d391df'], ['은하술사', '#5a4fb5']],
  demon:  [['꼬마뿔', '#ee91a6'], ['장난꾼', '#a56bc0'], ['그을음귀', '#6b5c74'], ['심야백작', '#a8324f']],
  dragon: [['알껍용', '#a5dcae'], ['콧김용', '#f08a5d'], ['비늘파수', '#4e9bb0'], ['창공룡', '#5f8bea']],
  metal:  [['깡통이', '#c3ced6'], ['태엽병', '#d9b36a'], ['강철수레', '#7e93a6'], ['거신기', '#55708a']],
};

export const SPECIES = {};
for (const family of FAMILY_ORDER) {
  NAMES[family].forEach(([name, color], i) => {
    const id = `${family}${i + 1}`;
    SPECIES[id] = { id, name, color, family, tier: i + 1, base: TIER_BASE_LEVEL[i + 1] };
  });
}
// 지역 특산종과 전설종. id마다 전용 그림이 art.js에 있습니다.
const add = (id, name, color, family, tier, extra) => { SPECIES[id] = { id, name, color, family, tier, base: TIER_BASE_LEVEL[tier], ...extra }; };
add('crab', '집게랑', '#f0785a', 'bug', 2);
add('seal', '둥글물범', '#a9bccb', 'beast', 2);
add('penguin', '통통펭', '#4b6a9b', 'bird', 2);
add('jelly', '하늘해파리', '#f2a6cf', 'mystic', 2);
add('snowflower', '눈꽃송이', '#cfe9fb', 'plant', 3);
add('icedragon', '고드름룡', '#8ecbe8', 'dragon', 3);
add('snowbot', '눈덩로봇', '#eef4fa', 'metal', 3);
add('frostimp', '서리도깨비', '#6f9fe0', 'demon', 3);
add('sheep', '구름양', '#fffdf6', 'beast', 4);
add('hawk', '뇌운매', '#6d63b8', 'bird', 4);
add('serpent', '무지개뱀', '#4fc0a5', 'dragon', 4);
add('sylph', '바람정령', '#9fe6c8', 'mystic', 4);
add('scarab', '태양풍뎅이', '#e9a92f', 'bug', 5);
add('sage', '고목현자', '#8a7355', 'plant', 5);
add('mask', '그림자가면', '#8c3f6e', 'demon', 5);
add('idol', '수호석상', '#8d9a92', 'metal', 5);
add('solari', '여명룡 솔라리', '#ffd166', 'dragon', 5);
add('grava', '흑철왕 그라바', '#4a4058', 'demon', 5);
add('arka', '태초룡 아르카', '#f4f0ff', 'dragon', 6);
add('nell', '공허마신 넬', '#3d2f63', 'demon', 6);
add('ygran', '세계수 유그란', '#6f8f5a', 'plant', 6);

// 돌연변이: 모습은 원종과 같지만 색이 다르고 훨씬 강합니다. 믹스로는 얻을 수 없습니다.
const mutate = (id, of, name, color) => add(id, name, color, SPECIES[of].family, SPECIES[of].tier, { look: of, mutant: true });
mutate('mu_meadow', 'beast1', '꿀빛 몽실이', '#ffc93c');
mutate('mu_beach', 'crab', '진주 집게랑', '#e6def5');
mutate('mu_forest', 'plant2', '한밤 꽃망치', '#5d63c9');
mutate('mu_cave', 'metal2', '자수정 태엽병', '#b06be0');
mutate('mu_snow', 'icedragon', '노을 고드름룡', '#ff9a8a');
mutate('mu_volcano', 'demon3', '백염 그을음귀', '#f3ede2');
mutate('mu_sky', 'hawk', '황금 뇌운매', '#f5bd2e');
mutate('mu_ruins', 'idol', '홍옥 수호석상', '#d9485f');

// 보스는 도감·믹스에 들어가지 않습니다. slams: 한 번에 떨어지는 예고 공격 수(체력 절반 이하일 때)
export const BOSSES = {
  volcano: { id: 'boss', name: '잿더미 군주', color: '#8d3b2f', family: 'demon', tier: 5, boss: true, level: 23, hp: 11, atk: 1.25, slams: 1 },
  ruins: { id: 'chrono', name: '태엽대제 크로노', color: '#4f6a86', family: 'metal', tier: 6, boss: true, level: 32, hp: 11, atk: 1.15, slams: 3 },
};

// 믹스 공식 [주, 부, 결과]. 주와 부의 순서가 중요합니다.
export const RECIPES = [];
const partner = { 2: 2, 3: 3, 4: 5 }; // 결과 단계별로 부 재료가 상성 고리에서 몇 칸 떨어져 있는지
for (const tier of [2, 3, 4]) {
  FAMILY_ORDER.forEach((family, i) => {
    const sub = FAMILY_ORDER[(i + partner[tier]) % 8];
    RECIPES.push({ main: `${family}${tier - 1}`, sub: `${sub}${tier - 1}`, result: `${family}${tier}` });
  });
}
RECIPES.push({ main: 'dragon4', sub: 'mystic4', result: 'solari' });
RECIPES.push({ main: 'demon4', sub: 'metal4', result: 'grava' });
// 특산종 공식: 기본 계보와 특산종을 섞습니다.
for (const [main, sub, result] of [
  ['plant2', 'penguin', 'snowflower'], ['dragon2', 'seal', 'icedragon'], ['metal2', 'jelly', 'snowbot'], ['demon2', 'crab', 'frostimp'],
  ['beast3', 'snowflower', 'sheep'], ['bird3', 'snowbot', 'hawk'], ['dragon3', 'icedragon', 'serpent'], ['mystic3', 'frostimp', 'sylph'],
  ['bug4', 'sheep', 'scarab'], ['plant4', 'hawk', 'sage'], ['demon4', 'sylph', 'mask'], ['metal4', 'serpent', 'idol'],
  ['solari', 'scarab', 'arka'], ['grava', 'mask', 'nell'], ['sage', 'idol', 'ygran'],
]) RECIPES.push({ main, sub, result });

export const ZONES = {
  town: {
    name: '몽글마을', w: 1200, h: 860, theme: 'town', safe: true, next: 'meadow', seed: 11,
    npcs: [
      { id: 'mixer', name: '믹스 장인 보글', x: 410, y: 300 },
      { id: 'shop', name: '잡화상 도토리', x: 800, y: 300 },
      { id: 'spring', name: '치유의 샘', x: 600, y: 480 },
    ],
  },
  meadow: {
    name: '새싹초원', w: 1800, h: 1200, theme: 'meadow', prev: 'town', next: 'beach', seed: 23, mutant: 'mu_meadow',
    count: 18, aggro: 0, levels: [1, 4],
    spawns: ['beast1', 'bird1', 'bug1', 'plant1', 'mystic1', 'demon1', 'dragon1', 'metal1'],
  },
  beach: {
    name: '조개해변', w: 1900, h: 1200, theme: 'beach', prev: 'meadow', next: 'forest', seed: 29, mutant: 'mu_beach',
    count: 18, aggro: 0, levels: [4, 7], spawns: ['crab', 'seal', 'penguin', 'jelly'],
  },
  forest: {
    name: '버섯숲', w: 1900, h: 1300, theme: 'forest', prev: 'beach', next: 'cave', seed: 37, mutant: 'mu_forest',
    count: 18, aggro: 120, levels: [6, 9], spawns: ['beast2', 'bird2', 'bug2', 'plant2'],
  },
  cave: {
    name: '수정동굴', w: 1900, h: 1300, theme: 'cave', prev: 'forest', next: 'snow', seed: 41, mutant: 'mu_cave',
    count: 18, aggro: 140, levels: [11, 14], spawns: ['mystic2', 'demon2', 'dragon2', 'metal2', 'mystic3', 'metal3'],
  },
  snow: {
    name: '눈꽃설원', w: 2000, h: 1300, theme: 'snow', prev: 'cave', next: 'volcano', seed: 47, mutant: 'mu_snow',
    count: 18, aggro: 140, levels: [13, 17], spawns: ['snowflower', 'icedragon', 'snowbot', 'frostimp'],
  },
  volcano: {
    name: '잿불화산', w: 2400, h: 1300, theme: 'volcano', prev: 'snow', next: 'sky', seed: 59, mutant: 'mu_volcano',
    count: 18, aggro: 150, levels: [17, 22], spawns: ['beast3', 'bug3', 'demon3', 'dragon3'], boss: true,
  },
  sky: {
    name: '구름정원', w: 2100, h: 1300, theme: 'sky', prev: 'volcano', next: 'ruins', seed: 67, mutant: 'mu_sky',
    count: 18, aggro: 150, levels: [21, 25], spawns: ['sheep', 'hawk', 'serpent', 'sylph'], needs: 'volcano',
  },
  ruins: {
    name: '태엽유적', w: 2400, h: 1300, theme: 'ruins', prev: 'sky', seed: 73, mutant: 'mu_ruins',
    count: 18, aggro: 160, levels: [26, 30], spawns: ['scarab', 'sage', 'mask', 'idol'], needs: 'volcano', boss: true,
  },
};
export const ZONE_ORDER = Object.keys(ZONES);
export const BOSS_GAP = 580; // 보스는 동쪽 끝에서 이만큼 안쪽에 있어 다음 지역 포털과 겹치지 않습니다.

// 진행도는 누적 기록(counters·도감)에서 바로 계산하므로 순서가 어긋나도 막히지 않습니다.
const dexCount = (s) => Object.keys(s.dex.got).length;
const bestTier = (s) => Math.max(0, ...Object.keys(s.dex.got).map((id) => SPECIES[id]?.tier ?? 0));
const kills = (zone) => (s) => s.counters.kills[zone] ?? 0;
const slain = (zone) => (s) => s.counters.bosses[zone] ?? 0;
const reached = (tier) => (s) => (bestTier(s) >= tier ? 1 : 0);
const mutants = (s) => Object.keys(s.dex.got).filter((id) => SPECIES[id]?.mutant).length;
// 완료 여부는 id로 저장하므로, 중간에 퀘스트를 끼워 넣어도 저장 데이터가 어긋나지 않습니다.
export const QUESTS = [
  { id: 'hunt', title: '첫 사냥', text: '마을 동쪽 새싹초원에서 몬스터 처치', goal: 3, count: kills('meadow'), gold: 60 },
  { id: 'core', title: '반짝이는 코어', text: '몬스터가 떨어뜨린 코어 줍기', goal: 2, count: (s) => s.counters.cores, gold: 60 },
  { id: 'party', title: '함께 가자', text: '가방에서 동료 출전시키기', goal: 1, count: (s) => s.party.length, gold: 80, cores: ['beast1', 'bug1'] },
  { id: 'mix', title: '첫 믹스', text: '마을의 보글에게 몽실이(주)와 또르벌레(부) 믹스', goal: 1, count: (s) => s.counters.mixes, gold: 120 },
  { id: 'beach', title: '바닷바람', text: '조개해변에서 몬스터 처치', goal: 6, count: kills('beach'), gold: 150 },
  { id: 'forest', title: '숲의 소문', text: '버섯숲에서 몬스터 처치', goal: 8, count: kills('forest'), gold: 200 },
  { id: 'collect', title: '수집가의 길', text: '서로 다른 몬스터 모으기', goal: 10, count: dexCount, gold: 300 },
  { id: 'tier3', title: '더 강한 조합', text: '3단계 몬스터 얻기', goal: 1, count: reached(3), gold: 400 },
  { id: 'snow', title: '하얀 발자국', text: '눈꽃설원에서 몬스터 처치', goal: 10, count: kills('snow'), gold: 500 },
  { id: 'volcano', title: '뜨거운 땅', text: '잿불화산에서 몬스터 처치', goal: 10, count: kills('volcano'), gold: 600 },
  { id: 'boss', title: '잿더미 군주', text: '화산 동쪽의 보스 쓰러뜨리기', goal: 1, count: slain('volcano'), gold: 1500 },
  { id: 'sky', title: '하늘길', text: '구름정원에서 몬스터 처치', goal: 12, count: kills('sky'), gold: 1500 },
  { id: 'tier5', title: '전설의 믹스', text: '5단계 몬스터 얻기', goal: 1, count: reached(5), gold: 3000 },
  { id: 'ruins', title: '멈춘 시간', text: '태엽유적에서 몬스터 처치', goal: 12, count: kills('ruins'), gold: 2500 },
  { id: 'chrono', title: '태엽대제', text: '유적 동쪽의 크로노 쓰러뜨리기', goal: 1, count: slain('ruins'), gold: 5000 },
  { id: 'mutant', title: '별난 만남', text: '돌연변이 몬스터 얻기', goal: 1, count: mutants, gold: 3000 },
  { id: 'tier6', title: '신화의 믹스', text: '6단계 몬스터 만들기', goal: 1, count: reached(6), gold: 8000 },
  { id: 'dex', title: '몽글 박사', text: '도감 완성하기', goal: Object.keys(SPECIES).length, count: dexCount, gold: 20000 },
];

export const PARTY_MAX = 3;
export const BAG_MAX = 60;
