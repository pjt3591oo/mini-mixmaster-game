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
// 단풍계곡, 별모래사막, 달빛늪, 별바다
add('squirrel', '볼록다람', '#d9824a', 'beast', 2);
add('persimmon', '꼭지감', '#f28b3a', 'plant', 2);
add('owl', '안경부엉', '#b08a68', 'bird', 3);
add('mantis', '단풍사마귀', '#d95f45', 'bug', 3);
add('fennec', '모래여우', '#f0cd92', 'beast', 3);
add('cactus', '선인장군', '#6fb06a', 'plant', 3);
add('mummy', '붕대유령', '#ece2ca', 'demon', 4);
add('scorpion', '흑요전갈', '#5d4d70', 'bug', 4);
add('toad', '달두꺼비', '#86ad5c', 'mystic', 4);
add('lantern', '등불지기', '#6d7f99', 'metal', 4);
add('moth', '달나방', '#cbbdf0', 'bug', 5);
add('croc', '이끼악어', '#5c9468', 'dragon', 5);
add('whale', '은하고래', '#4c6fc6', 'beast', 5);
add('comet', '혜성새', '#ffab4a', 'bird', 5);
add('nebula', '성운냥', '#9a70de', 'mystic', 5);
add('satellite', '떠돌위성', '#bccad9', 'metal', 5);
add('arka', '태초룡 아르카', '#f4f0ff', 'dragon', 6);
add('nell', '공허마신 넬', '#3d2f63', 'demon', 6);
add('ygran', '세계수 유그란', '#6f8f5a', 'plant', 6);
add('raon', '별사자 라온', '#f6c667', 'beast', 6);
add('hwi', '불사조 휘', '#ff7a4d', 'bird', 6);
add('sera', '달그늘 세라', '#dfe4ff', 'mystic', 6);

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
mutate('mu_maple', 'squirrel', '초록꿈 볼록다람', '#7cc48a');
mutate('mu_desert', 'scorpion', '백금 흑요전갈', '#e9e6f2');
mutate('mu_swamp', 'croc', '산호빛 이끼악어', '#f08a86');
mutate('mu_starsea', 'whale', '새벽놀 은하고래', '#f59ac0');

// 보스는 도감·믹스에 들어가지 않습니다. slams: 한 번에 떨어지는 예고 공격 수(체력 절반 이하일 때)
export const BOSSES = {
  volcano: { id: 'boss', name: '잿더미 군주', color: '#8d3b2f', family: 'demon', tier: 5, boss: true, level: 23, hp: 11, atk: 1.25, slams: 1 },
  ruins: { id: 'chrono', name: '태엽대제 크로노', color: '#4f6a86', family: 'metal', tier: 6, boss: true, level: 32, hp: 11, atk: 1.15, slams: 3 },
  starsea: { id: 'orot', name: '별삼킴 오로트', color: '#3a3168', family: 'mystic', tier: 6, boss: true, level: 38, hp: 12, atk: 1.15, slams: 4 },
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
  ['bird2', 'squirrel', 'owl'], ['bug2', 'persimmon', 'mantis'], ['beast2', 'persimmon', 'fennec'], ['plant2', 'squirrel', 'cactus'],
  ['demon3', 'cactus', 'mummy'], ['bug3', 'fennec', 'scorpion'], ['mystic3', 'owl', 'toad'], ['metal3', 'mantis', 'lantern'],
  ['bug4', 'toad', 'moth'], ['dragon4', 'lantern', 'croc'], ['beast4', 'scorpion', 'whale'], ['bird4', 'mummy', 'comet'],
  ['mystic4', 'sylph', 'nebula'], ['metal4', 'hawk', 'satellite'],
  ['whale', 'croc', 'raon'], ['comet', 'satellite', 'hwi'], ['nebula', 'moth', 'sera'],
  ['solari', 'scarab', 'arka'], ['grava', 'mask', 'nell'], ['sage', 'idol', 'ygran'],
]) RECIPES.push({ main, sub, result });

// links: 네 방향의 이웃 지역. 서로 반대 방향으로 이어져 있어야 합니다(테스트가 확인).
// entry: 마을에서 바로 올 때 도착하는 문. 레벨은 이 문에서 멀어질수록 높아집니다.
// at: 세계 지도 위의 위치(%). needs: 먼저 쓰러뜨려야 하는 보스의 지역.
export const ZONES = {
  town: {
    name: '몽글마을', desc: '믹스 장인과 잡화상이 있는 안전한 마을', w: 1200, h: 860, theme: 'town', safe: true, seed: 11, at: [7, 74],
    links: { east: 'meadow' },
    npcs: [
      { id: 'mixer', name: '믹스 장인 보글', x: 410, y: 300 },
      { id: 'shop', name: '잡화상 도토리', x: 800, y: 300 },
      { id: 'spring', name: '치유의 샘', x: 600, y: 480 },
    ],
  },
  meadow: {
    name: '새싹초원', desc: '여덟 계열의 새끼 몬스터가 모두 사는 첫 사냥터', w: 1800, h: 1200, theme: 'meadow', seed: 23, at: [20, 60],
    links: { west: 'town', east: 'beach' }, entry: 'west', mutant: 'mu_meadow',
    count: 18, aggro: 0, levels: [1, 4],
    spawns: ['beast1', 'bird1', 'bug1', 'plant1', 'mystic1', 'demon1', 'dragon1', 'metal1'],
  },
  beach: {
    name: '조개해변', desc: '바닷바람이 부는 느긋한 모래밭', w: 1900, h: 1200, theme: 'beach', seed: 29, at: [33, 76],
    links: { west: 'meadow', east: 'forest' }, entry: 'west', mutant: 'mu_beach',
    count: 18, aggro: 0, levels: [4, 7], spawns: ['crab', 'seal', 'penguin', 'jelly'],
  },
  forest: {
    name: '버섯숲', desc: '여기부터는 몬스터가 먼저 덤벼드는 숲', w: 1900, h: 1300, theme: 'forest', seed: 37, at: [46, 62],
    links: { west: 'beach', east: 'cave', south: 'maple' }, entry: 'west', mutant: 'mu_forest',
    count: 18, aggro: 120, levels: [6, 9], spawns: ['beast2', 'bird2', 'bug2', 'plant2'],
  },
  maple: {
    name: '단풍계곡', desc: '숲 남쪽으로 이어진 가을빛 골짜기', w: 2000, h: 1500, theme: 'maple', seed: 101, at: [46, 83],
    links: { north: 'forest' }, entry: 'north', mutant: 'mu_maple',
    count: 20, aggro: 130, levels: [8, 12], spawns: ['squirrel', 'persimmon', 'owl', 'mantis'],
  },
  cave: {
    name: '수정동굴', desc: '빛나는 수정이 길을 밝히는 동굴', w: 1900, h: 1300, theme: 'cave', seed: 41, at: [61, 64],
    links: { west: 'forest', east: 'snow', north: 'desert' }, entry: 'west', mutant: 'mu_cave',
    count: 18, aggro: 140, levels: [11, 14], spawns: ['mystic2', 'demon2', 'dragon2', 'metal2', 'mystic3', 'metal3'],
  },
  snow: {
    name: '눈꽃설원', desc: '눈이 그치지 않는 하얀 벌판', w: 2000, h: 1300, theme: 'snow', seed: 47, at: [76, 66],
    links: { west: 'cave', east: 'volcano' }, entry: 'west', mutant: 'mu_snow',
    count: 18, aggro: 140, levels: [13, 17], spawns: ['snowflower', 'icedragon', 'snowbot', 'frostimp'],
  },
  desert: {
    name: '별모래사막', desc: '동굴 북쪽 끝, 모래가 별처럼 반짝이는 사막', w: 2300, h: 1500, theme: 'desert', seed: 103, at: [61, 37],
    links: { south: 'cave' }, entry: 'south', mutant: 'mu_desert',
    count: 20, aggro: 150, levels: [15, 19], spawns: ['fennec', 'cactus', 'mummy', 'scorpion'],
  },
  volcano: {
    name: '잿불화산', desc: '잿더미 군주가 하늘길을 막고 있는 화산', w: 2400, h: 1300, theme: 'volcano', seed: 59, at: [91, 60],
    links: { west: 'snow', east: 'sky' }, entry: 'west', mutant: 'mu_volcano',
    count: 18, aggro: 150, levels: [17, 22], spawns: ['beast3', 'bug3', 'demon3', 'dragon3'], boss: true,
  },
  sky: {
    name: '구름정원', desc: '화산 너머 구름 위에 떠 있는 정원', w: 2100, h: 1300, theme: 'sky', seed: 67, at: [89, 25],
    links: { west: 'volcano', east: 'ruins', south: 'swamp' }, entry: 'west', mutant: 'mu_sky',
    count: 18, aggro: 150, levels: [21, 25], spawns: ['sheep', 'hawk', 'serpent', 'sylph'], needs: 'volcano',
  },
  swamp: {
    name: '달빛늪', desc: '정원에서 떨어진 달빛이 고인 늪', w: 2200, h: 1500, theme: 'swamp', seed: 107, at: [75, 39],
    links: { north: 'sky' }, entry: 'north', mutant: 'mu_swamp',
    count: 20, aggro: 155, levels: [23, 27], spawns: ['toad', 'lantern', 'moth', 'croc'], needs: 'volcano',
  },
  ruins: {
    name: '태엽유적', desc: '시간이 멈춘 태엽대제의 유적', w: 2400, h: 1300, theme: 'ruins', seed: 73, at: [52, 12],
    links: { west: 'sky', east: 'starsea' }, entry: 'west', mutant: 'mu_ruins',
    count: 18, aggro: 160, levels: [26, 30], spawns: ['scarab', 'sage', 'mask', 'idol'], needs: 'volcano', boss: true,
  },
  starsea: {
    name: '별바다', desc: '멈췄던 시간 너머, 별이 흐르는 바다', w: 2700, h: 1500, theme: 'starsea', seed: 109, at: [18, 20],
    links: { west: 'ruins' }, entry: 'west', mutant: 'mu_starsea',
    count: 20, aggro: 165, levels: [31, 36], spawns: ['whale', 'comet', 'nebula', 'satellite'], needs: 'ruins', boss: true,
  },
};
/** from에서 to까지 거쳐 가는 지역 목록(양 끝 포함). 길이 없으면 빈 배열. */
export function route(from, to) {
  const back = { [from]: null };
  for (const queue = [from]; queue.length; ) {
    const id = queue.shift();
    if (id === to) { const path = []; for (let k = to; k; k = back[k]) path.unshift(k); return path; }
    for (const next of Object.values(ZONES[id].links)) if (!(next in back)) { back[next] = id; queue.push(next); }
  }
  return [];
}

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
  { id: 'hunt', title: '첫 사냥', text: '마을 동쪽 새싹초원에서 몬스터 처치', goal: 3, count: kills('meadow'), gold: 60, zone: 'meadow' },
  { id: 'core', title: '반짝이는 코어', text: '몬스터가 떨어뜨린 코어 줍기', goal: 2, count: (s) => s.counters.cores, gold: 60 },
  { id: 'party', title: '함께 가자', text: '가방에서 동료 출전시키기', goal: 1, count: (s) => s.party.length, gold: 80, cores: ['beast1', 'bug1'] },
  { id: 'mix', title: '첫 믹스', text: '마을의 보글에게 몽실이(주)와 또르벌레(부) 믹스', goal: 1, count: (s) => s.counters.mixes, gold: 120, zone: 'town' },
  { id: 'beach', title: '바닷바람', text: '조개해변에서 몬스터 처치', goal: 6, count: kills('beach'), gold: 150, zone: 'beach' },
  { id: 'forest', title: '숲의 소문', text: '버섯숲에서 몬스터 처치', goal: 8, count: kills('forest'), gold: 200, zone: 'forest' },
  { id: 'maple', title: '가을 나들이', text: '버섯숲 남쪽 단풍계곡에서 몬스터 처치', goal: 8, count: kills('maple'), gold: 250, zone: 'maple' },
  { id: 'collect', title: '수집가의 길', text: '서로 다른 몬스터 모으기', goal: 10, count: dexCount, gold: 300 },
  { id: 'tier3', title: '더 강한 조합', text: '3단계 몬스터 얻기', goal: 1, count: reached(3), gold: 400 },
  { id: 'cave', title: '빛나는 길', text: '수정동굴에서 몬스터 처치', goal: 8, count: kills('cave'), gold: 450, zone: 'cave' },
  { id: 'snow', title: '하얀 발자국', text: '눈꽃설원에서 몬스터 처치', goal: 10, count: kills('snow'), gold: 500, zone: 'snow' },
  { id: 'desert', title: '별을 밟는 길', text: '수정동굴 북쪽 별모래사막에서 몬스터 처치', goal: 10, count: kills('desert'), gold: 550, zone: 'desert' },
  { id: 'volcano', title: '뜨거운 땅', text: '잿불화산에서 몬스터 처치', goal: 10, count: kills('volcano'), gold: 600, zone: 'volcano' },
  { id: 'boss', title: '잿더미 군주', text: '화산 동쪽의 보스 쓰러뜨리기', goal: 1, count: slain('volcano'), gold: 1500, zone: 'volcano' },
  { id: 'sky', title: '하늘길', text: '구름정원에서 몬스터 처치', goal: 12, count: kills('sky'), gold: 1500, zone: 'sky' },
  { id: 'swamp', title: '달이 고인 곳', text: '구름정원 남쪽 달빛늪에서 몬스터 처치', goal: 12, count: kills('swamp'), gold: 2000, zone: 'swamp' },
  { id: 'tier5', title: '전설의 믹스', text: '5단계 몬스터 얻기', goal: 1, count: reached(5), gold: 3000 },
  { id: 'ruins', title: '멈춘 시간', text: '태엽유적에서 몬스터 처치', goal: 12, count: kills('ruins'), gold: 2500, zone: 'ruins' },
  { id: 'chrono', title: '태엽대제', text: '유적 동쪽의 크로노 쓰러뜨리기', goal: 1, count: slain('ruins'), gold: 5000, zone: 'ruins' },
  { id: 'starsea', title: '별이 흐르는 곳', text: '유적 너머 별바다에서 몬스터 처치', goal: 12, count: kills('starsea'), gold: 4000, zone: 'starsea' },
  { id: 'orot', title: '별삼킴', text: '별바다 동쪽의 오로트 쓰러뜨리기', goal: 1, count: slain('starsea'), gold: 8000, zone: 'starsea' },
  { id: 'mutant', title: '별난 만남', text: '돌연변이 몬스터 얻기', goal: 1, count: mutants, gold: 3000 },
  { id: 'tier6', title: '신화의 믹스', text: '6단계 몬스터 만들기', goal: 1, count: reached(6), gold: 8000 },
  { id: 'dex', title: '몽글 박사', text: '도감 완성하기', goal: Object.keys(SPECIES).length, count: dexCount, gold: 20000 },
];

export const PARTY_MAX = 3;
export const BAG_MAX = 60;
