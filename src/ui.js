// HUD와 창(가방·믹스·상점·도감·능력치·이동). 모든 버튼은 data-act로 처리합니다.
import { SPECIES, FAMILIES, FAMILY_ORDER, PREFIXES, RECIPES, ZONES, ZONE_ORDER, BOSSES, BAG_MAX, PARTY_MAX, strongAgainst, route } from './data.js';
import * as R from './rules.js';
import { SKILLS } from './world.js';
import { portrait } from './art.js';
import { drawZoneMap, MAP_COLORS } from './map.js';
import { play } from './sfx.js';

const $ = (id) => document.getElementById(id);
const josa = (word, withFinal, without) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0 ? withFinal : without);
const pct = (v) => `${Math.round(v * 100)}%`;
const bar = (cls, now, max, text = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, (now / max) * 100))}%"></i>${text && `<span>${text}</span>`}</div>`;
const fam = (f) => `<span class="fam" style="--c:${FAMILIES[f].color}">${FAMILIES[f].name}</span>`;

/** 이미 그려진 화면을 새 내용에 맞춰 바뀐 곳만 고칩니다. 누르던 버튼, 초점, 스크롤이 유지됩니다. */
function morph(a, b) {
  if (a.nodeName !== b.nodeName) return a.replaceWith(b);
  if (a.nodeType === Node.TEXT_NODE) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const old = [...a.childNodes], next = [...b.childNodes];
  next.forEach((n, i) => (old[i] ? morph(old[i], n) : a.append(n)));
  for (const n of old.slice(next.length)) n.remove();
}

export class UI {
  constructor(game) {
    this.g = game; // { state, world, save, sound(), toggleSound(), reset(), home() }
    this.open = null;
    this.sel = null;
    this.mix = { main: null, sub: null, busy: false, result: null };
    this.confirm = null;
    this.picks = null; // 가방에서 여러 개 고르는 중이면 고른 코어 번호의 Set
    this.map = { tab: 'zone', sel: null };
    this.cover = { right: 0, bottom: 0 };
    this.pressing = false; // 창의 버튼을 누르고 있는 중
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b && !b.disabled) { play('click'); this.act(b.dataset.act, b.dataset.v); }
      else if (e.target.id === 'zone-map') { // 지도를 누른 곳으로 걸어갑니다.
        const { world: w } = this.g;
        w.travel((e.offsetX / e.target.clientWidth) * w.zone.w, (e.offsetY / e.target.clientHeight) * w.zone.h);
      }
    });
    $('panel').addEventListener('pointerdown', () => { this.pressing = true; });
    for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { this.pressing = false; });
    addEventListener('resize', () => this.measure());
    $('menu').innerHTML = [['stats', '능력치', 'C'], ['bag', '가방', 'I'], ['dex', '도감', 'K'], ['map', '지도', 'M'], ['mode', '호위', 'T'], ['home', '귀환', 'H'], ['help', '설정', 'Esc']]
      .map(([id, name, key]) => `<button class="btn menu" data-act="${id}" id="m-${id}"><span>${name}</span><small>${key}</small></button>`).join('');
    $('skills').innerHTML = [['roll', 'V'], ['spin', 'Q'], ['cheer', 'E'], ['potion', 'R']]
      .map(([id, key]) => `<button class="btn skill" data-act="skill" data-v="${id}" id="s-${id}" title="${SKILLS[id].desc}"><span>${SKILLS[id].name}</span><small>${key}</small><i></i></button>`).join('');
  }

  // ---------- HUD ----------
  setHtml(id, html) {
    if (this[`_${id}`] === html) return;
    this[`_${id}`] = html;
    $(id).innerHTML = html;
  }

  hud() {
    const { state: s, world: w } = this.g, h = s.hero, max = w.hero.stats.maxHp;
    this.setHtml('hero-card', `<img src="${portrait('hero')}" alt=""><div><div class="row"><b>Lv ${h.level}</b><b class="gold">${h.gold.toLocaleString()}G</b></div>
      ${bar('', h.hp, max, `${Math.max(0, Math.ceil(h.hp))} / ${max}`)}${bar('exp', h.exp, R.expToNext(h.level))}</div>`);
    this.setHtml('party', w.allies.map((a) => `<div class="card mate"><img src="${portrait(a.sp.id)}" alt=""><div>Lv${a.core.level} ${a.sp.name}
      ${bar('ally', a.hp, a.stats.maxHp)}${bar('exp', a.core.exp, R.expToNext(a.core.level))}</div></div>`).join(''));
    const q = R.currentQuest(s);
    this.setHtml('quest', q
      ? `<div class="row"><h2>${q.title}</h2><b>${Math.min(q.count(s), q.goal)}/${q.goal}</b></div><p>${q.text}</p>`
      : '<h2>모든 퀘스트 완료</h2><p>도감을 채우며 자유롭게 모험하세요.</p>');
    for (const id of ['roll', 'spin', 'cheer', 'potion']) $(`s-${id}`).lastElementChild.style.height = pct(w.cooldowns[id] / SKILLS[id].cd);
    $('s-potion').firstElementChild.textContent = `물약 ${h.potions}`;
    $('m-stats').classList.toggle('alert', h.points > 0);
    $('m-mode').firstElementChild.textContent = w.mode === 'hunt' ? '사냥' : '호위';
    $('m-home').disabled = w.zoneId === 'town';
    this.minimap();
    const found = w.nearNpc(), npc = found?.id === this.open ? null : found;
    $('prompt').hidden = !npc;
    if (npc) $('prompt').textContent = npc.id === 'mixer' ? '보글과 믹스하기 (F)' : npc.id === 'shop' ? '물건 보기 (F)' : '샘물 마시기 (F)';
  }

  // ---------- 지도 ----------
  /** 지금 퀘스트를 하러 가려면 다음에 어느 지역으로 가야 하는지 */
  guide() {
    const zone = R.currentQuest(this.g.state)?.zone;
    return zone ? route(this.g.world.zoneId, zone)[1] ?? null : null;
  }

  minimap() {
    const { world: w } = this.g, z = w.zone, c = $('minimap').firstElementChild;
    const width = 300, height = Math.round((width * z.h) / z.w);
    if (c.height !== height || c.width !== width) { c.width = width; c.height = height; }
    drawZoneMap(c, w, this.g.view, { scale: 1.8, guide: this.guide() });
    const text = z.name + (z.levels ? ` Lv${z.levels.join('~')}` : ''), tag = $('minimap').lastElementChild;
    if (tag.textContent !== text) tag.textContent = text;
  }

  toast(msg, species) {
    for (const old of [...$('toasts').children]) if (old.textContent === msg) old.remove(); // 같은 알림은 겹쳐 쌓지 않습니다.
    const el = document.createElement('div');
    el.className = 'toast';
    if (species) { const img = new Image(); img.src = portrait(species); img.alt = ''; el.append(img); }
    el.append(msg);
    $('toasts').append(el);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => el.remove(), 3600);
  }

  zoneName(name) {
    const el = $('zone-name');
    el.textContent = name;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  // ---------- 창 ----------
  show(name) {
    if (this.mix.busy) return;
    this.open = name;
    this.confirm = null;
    this.picks = null;
    if (name === 'mixer') this.mix = { main: null, sub: null, busy: false, result: null };
    $('overlay').hidden = false;
    this.pressing = false;
    this.draw();
    $('panel').focus();
  }

  close() {
    if (this.mix.busy) return;
    this.open = null;
    $('overlay').hidden = true;
    this.measure();
    this.g.save();
  }

  /** 창이 화면을 얼마나 가리는지 재서 주인공과 알림을 보이는 쪽으로 옮깁니다. */
  measure() {
    const r = this.open && $('panel').getBoundingClientRect(), wide = r && r.width < innerWidth * 0.7;
    this.cover = { right: wide ? innerWidth - r.left : 0, bottom: r && !wide ? innerHeight - r.top : 0 };
    const css = $('hud').style;
    css.setProperty('--cover', `${this.cover.right}px`);
    if (this.cover.bottom) css.setProperty('--toast', `${this.cover.bottom + 8}px`); else css.removeProperty('--toast');
  }

  /** 마을 사람과 포털의 창은 곁에 있을 때만 쓸 수 있습니다. */
  inReach(name) {
    const { world: w } = this.g;
    if (!['mixer', 'shop', 'warp'].includes(name)) return true;
    const spots = name === 'warp' ? (w.zoneId === 'town' ? w.portals : []) : w.npcs.filter((n) => n.id === name);
    return spots.some((p) => Math.hypot(p.x - w.hero.x, p.y - w.hero.y) < 170);
  }

  /** 창을 열어 둔 동안 바뀐 체력, 골드, 코어를 반영합니다. */
  refresh() {
    this.paint();
    if (!this.open || this.mix.busy || this.pressing) return;
    if (!this.inReach(this.open) && !(this.open === 'mixer' && this.mix.result)) return this.close();
    const { html, title, small } = this.view();
    if (html === this.html) return;
    this.html = html;
    const next = $('panel').cloneNode(false);
    next.className = small ? 'small' : '';
    next.setAttribute('aria-label', title);
    next.innerHTML = html;
    morph($('panel'), next);
    this.paint(); // 지도 크기가 바뀌면 캔버스가 비워지므로 바로 다시 그립니다.
    this.measure();
  }

  /** 지도 창의 캔버스는 움직이는 점이 많아 글자와 따로 매번 그립니다. */
  paint() {
    const c = this.open === 'map' && $('zone-map');
    if (c) drawZoneMap(c, this.g.world, this.g.view, { scale: 2, labels: true, guide: this.guide() });
  }

  view() {
    const [title, body, small] = this[`${this.open}Panel`]();
    return { title, small, html: `<div class="head"><h2>${title}</h2><b class="gold">${this.g.state.hero.gold.toLocaleString()}G</b><button class="btn" data-act="close">닫기</button></div><div class="body">${body}</div>` };
  }

  draw() {
    if (!this.open) return;
    const focus = document.activeElement?.dataset;
    const old = $('panel').querySelector('.body')?.scrollTop ?? 0;
    const { html, title, small } = this.view();
    this.html = html;
    $('panel').className = small ? 'small' : '';
    $('panel').setAttribute('aria-label', title);
    $('panel').innerHTML = html;
    if (this.drawn === this.open) $('panel').querySelector('.body').scrollTop = old;
    this.drawn = this.open;
    if (focus?.act) [...$('panel').querySelectorAll('[data-act]')].find((b) => b.dataset.act === focus.act && b.dataset.v === focus.v && !b.disabled)?.focus({ preventScroll: true });
    this.paint();
    this.measure();
  }

  coreCard(c, act, on, disabled = false) {
    const s = this.g.state, sp = SPECIES[c.species];
    const tag = c.hp <= 0 ? '봉인' : s.party.includes(c.uid) ? '출전' : '';
    return `<button class="core ${on ? 'on' : ''} ${c.hp <= 0 ? 'sealed' : ''}" data-act="${act}" data-v="${c.uid}" ${on ? 'aria-pressed="true"' : ''} ${disabled ? 'disabled' : ''}>
      ${tag && `<em>${tag}</em>`}<img src="${portrait(sp.id)}" alt="">${sp.name}<br>Lv${c.level}</button>`;
  }

  sorted() {
    const s = this.g.state;
    return [...s.cores].sort((a, b) => s.party.includes(b.uid) - s.party.includes(a.uid) || SPECIES[b.species].tier - SPECIES[a.species].tier || b.level - a.level || a.uid - b.uid);
  }

  bagPanel() {
    const s = this.g.state, list = this.sorted();
    if (!list.length) return ['가방', '<p>아직 코어가 없어요. 새싹초원에서 몬스터를 쓰러뜨리면 코어가 떨어집니다.</p>', true];
    if (this.picks) return this.pickPanel(list);
    const c = R.getCore(s, this.sel) ?? list[0], sp = SPECIES[c.species], st = R.coreStats(c), f = FAMILIES[sp.family];
    this.sel = c.uid;
    const weakTo = FAMILY_ORDER.find((x) => strongAgainst(x) === sp.family);
    const inParty = s.party.includes(c.uid);
    const why = c.hp <= 0 ? '봉인됨: 마을의 보글에게 회복' : !inParty && !R.canLead(s, c) ? `주인공 Lv${sp.base - 5}부터 출전` : '';
    return [`가방 ${s.cores.length}/${BAG_MAX}`, `<div class="split"><div><p class="note" style="margin-bottom:8px">출전 ${s.party.length}/${PARTY_MAX}. 동료와 경험치를 똑같이 나눕니다.</p><button class="btn" data-act="picks" style="margin-bottom:10px">여러 개 놓아주기</button><div class="grid">${list.map((x) => this.coreCard(x, 'pick', x === c)).join('')}</div></div>
      <div class="detail"><img class="big" src="${portrait(sp.id)}" alt=""><h3>${PREFIXES[c.prefix].name} ${sp.name}</h3>
      <p class="center">${fam(sp.family)} ${sp.tier}단계, Lv${c.level}/${R.maxLevel(c)}</p>
      ${bar('ally', c.hp, st.maxHp, `${Math.max(0, Math.ceil(c.hp))} / ${st.maxHp}`)}${bar('exp', c.exp, R.expToNext(c.level))}
      <dl class="stats">${[['힘', st.str], ['민첩', st.agi], ['정확', st.acc], ['행운', st.luk], ['속성', st.attr], ['공격력', Math.round(st.atk)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <p class="note">${f.skill}: ${f.skillDesc}<br>${FAMILIES[strongAgainst(sp.family)].name}에 강하고 ${FAMILIES[weakTo].name}에 약해요.</p>
      <div class="actions"><button class="btn accent" data-act="party" data-v="${c.uid}" ${why ? 'disabled' : ''}>${why || (inParty ? '쉬게 하기' : '출전시키기')}</button>
      <button class="btn danger" data-act="release" data-v="${c.uid}">${this.confirm === c.uid ? '정말 놓아줄까요? 되돌릴 수 없어요' : `놓아주기 (+${R.releaseValue(c)}G)`}</button></div></div></div>`];
  }

  /** 가방에서 여러 개를 골라 한꺼번에 놓아주는 화면 */
  pickPanel(list) {
    const s = this.g.state, chosen = list.filter((c) => this.picks.has(c.uid));
    const gold = chosen.reduce((sum, c) => sum + R.releaseValue(c), 0), rare = chosen.filter((c) => SPECIES[c.species].mutant).length;
    const sure = this.confirm === 'many';
    const text = !chosen.length ? '놓아줄 코어를 눌러 고르세요.' : `<b>${chosen.length}개</b> 골랐어요. +${gold.toLocaleString()}G${rare ? `<br><b class="warn">돌연변이 ${rare}개가 들어 있어요.</b>` : ''}`;
    return [`가방 ${s.cores.length}/${BAG_MAX}`, `<div class="pickbar"><p>${text}</p><div>
        <button class="btn" data-act="spare">겹치는 코어 고르기</button>
        <button class="btn" data-act="picks">취소</button>
        <button class="btn danger" data-act="releasemany" ${chosen.length ? '' : 'disabled'}>${sure ? `정말 ${chosen.length}개를 놓아줄까요? 되돌릴 수 없어요` : '놓아주기'}</button></div></div>
      <p class="note" style="margin-bottom:8px">출전 중인 동료는 고를 수 없어요. '겹치는 코어 고르기'는 종마다 레벨이 가장 높은 하나와 돌연변이를 남깁니다.</p>
      <div class="grid">${list.map((c) => this.coreCard(c, 'picktoggle', this.picks.has(c.uid), s.party.includes(c.uid))).join('')}</div>`];
  }

  mixerPanel() {
    const s = this.g.state, m = this.mix;
    if (m.result) return ['보글의 믹스 솥', this.resultView(m.result)];
    const main = R.getCore(s, m.main), sub = R.getCore(s, m.sub);
    const slot = (c, label, act) => c
      ? `<button class="slot full" data-act="${act}"><img src="${portrait(c.species)}" alt="">${SPECIES[c.species].name} Lv${c.level}</button>`
      : `<div class="slot"><b>${label}</b><span class="note">아래에서 고르세요</span></div>`;
    const recipe = main && sub && R.findRecipe(main.species, sub.species);
    const known = recipe && (s.known[R.recipeKey(recipe)] || s.dex.got[recipe.result]);
    const out = recipe
      ? `<div class="slot full"><img src="${portrait(recipe.result, { silhouette: !known })}" alt="">${known ? SPECIES[recipe.result].name : '새로운 반응'}</div>`
      : `<div class="slot"><b>${main && sub ? '반응 없음' : '결과'}</b></div>`;

    let info = '먼저 결과의 뼈대가 될 주 코어를 고르세요.';
    if (main && !sub) {
      const next = RECIPES.filter((r) => r.main === main.species);
      info = next.length
        ? `${SPECIES[main.species].name}${josa(SPECIES[main.species].name, '은', '는')} ${next.map((r) => `${fam(SPECIES[r.sub].family)} ${s.dex.seen[r.sub] ? SPECIES[r.sub].name : `${SPECIES[r.sub].tier}단계 ???`}`).join(' 또는 ')} 코어와 반응해요.`
        : `${SPECIES[main.species].name}${josa(SPECIES[main.species].name, '은', '는')} 주 코어로 반응하지 않아요.`;
    } else if (recipe) {
      const risk = [main, sub].filter((c) => c.level - 3 < SPECIES[c.species].base).map((c) => SPECIES[c.species].name);
      const ch = R.mixChance(s, main, sub);
      info = `성공률 <strong>${pct(ch)}</strong><br><span class="note">${ch >= 1 ? '첫 믹스는 반드시 성공해요.' : `실패하면 레벨이 1~3 내려가고 봉인돼요.${risk.length ? ` ${risk.join(', ')}${josa(risk.at(-1), '은', '는')} 사라질 수 있어요.` : ''}`}</span>`;
    } else if (main && sub) info = '이 조합은 반응이 없어요. 주와 부의 순서도 바꿔 보세요.';

    const sealed = s.cores.filter((c) => c.hp <= 0), cost = sealed.reduce((a, c) => a + R.reviveCost(c), 0);
    return ['보글의 믹스 솥', `<div class="brew ${m.busy ? 'boil' : ''}">${slot(main, '주 코어', 'unmain')}<b>+</b>${slot(sub, '부 코어', 'unsub')}<b>=</b>${out}</div>
      <div class="mixbar"><div>${m.busy ? '보글보글…' : info}</div><div style="display:flex;gap:8px"><button class="btn" data-act="swap" ${main && sub && !m.busy ? '' : 'disabled'}>순서 바꾸기</button><button class="btn accent" data-act="brew" ${recipe && !m.busy ? '' : 'disabled'}>믹스</button></div></div>
      ${sealed.length ? `<div class="item"><span>봉인된 코어 ${sealed.length}개</span><button class="btn" data-act="revive" ${s.hero.gold >= Math.min(...sealed.map(R.reviveCost)) ? '' : 'disabled'}>모두 회복 (${cost}G)</button></div>` : ''}
      <div class="grid">${this.sorted().map((c) => this.coreCard(c, 'mixpick', c === main || c === sub, c.hp <= 0 || m.busy)).join('') || '<p>섞을 코어가 없어요.</p>'}</div>`];
  }

  resultView(r) {
    if (r.success) {
      const sp = SPECIES[r.core.species];
      return `<div class="result"><img src="${portrait(sp.id)}" alt=""><h3>${PREFIXES[r.core.prefix].name} ${sp.name}</h3><p>${fam(sp.family)} ${sp.tier}단계 믹스 성공!</p>
        <button class="btn accent" data-act="again">계속 믹스하기</button></div>`;
    }
    return `<div class="result"><h3>믹스 실패</h3><p>두 코어의 레벨이 ${r.drop} 내려가고 봉인됐어요.${r.lost.length ? `<br>${r.lost.join(', ')}${josa(r.lost.at(-1), '은', '는')} 견디지 못하고 사라졌어요.` : ''}</p>
      <p class="note">실패해도 연습이 쌓여 다음 성공률이 3% 올라가요.</p><button class="btn accent" data-act="again">돌아가기</button></div>`;
  }

  shopPanel() {
    const h = this.g.state.hero;
    const gear = (id, name, desc) => {
      const full = h[id] >= R.GEAR_MAX, cost = R.gearCost(h[id]);
      return `<div class="item"><div><b>${name} +${h[id]}</b><p class="note">${desc}</p></div><button class="btn" data-act="buy" data-v="${id}" ${full || h.gold < cost ? 'disabled' : ''}>${full ? '최대 강화' : `강화 ${cost}G`}</button></div>`;
    };
    return ['잡화상 도토리', `<div class="item"><div><b>물약</b><p class="note">아군 모두의 체력 40% 회복. ${h.potions}개 있어요.</p></div><button class="btn" data-act="buy" data-v="potion" ${h.gold < R.POTION_COST ? 'disabled' : ''}>구입 ${R.POTION_COST}G</button></div>
      ${gear('weapon', '국자검', '강화할 때마다 공격력 +5')}${gear('armor', '누빔 조끼', '강화할 때마다 방어력 +5')}`, true];
  }

  statsPanel() {
    const { state: s, world: w } = this.g, h = s.hero, st = w.hero.stats;
    const rows = [['str', '힘', '공격력과 체력, 방어력'], ['agi', '민첩', '공격 속도와 회피'], ['acc', '정확', '명중률과 공격력 조금'], ['luk', '행운', '방어력, 치명타, 코어 획득률']];
    return ['능력치', `<p>남은 포인트 <b>${h.points}</b></p>${rows.map(([k, n, d]) => `<div class="item"><div><b>${n} ${h.stats[k]}</b><p class="note">${d}</p></div><button class="btn" data-act="point" data-v="${k}" aria-label="${n} 올리기" ${h.points ? '' : 'disabled'}>+1</button></div>`).join('')}
      <dl class="stats">${[['최대 체력', st.maxHp], ['공격력', Math.round(st.atk)], ['방어력', Math.round(st.def)], ['치명타', pct(st.crit)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`, true];
  }

  dexPanel() {
    const { got, seen } = this.g.state.dex, known = this.g.state.known;
    const wild = {};
    for (const z of ZONE_ORDER) for (const id of ZONES[z].spawns ?? []) (wild[id] ??= []).push(ZONES[z].name);
    const card = (sp) => {
      const r = RECIPES.find((x) => x.result === sp.id);
      const name = (id) => (got[id] || seen[id] ? SPECIES[id].name : '???');
      const how = [];
      if (sp.mutant) how.push(`${Object.values(ZONES).find((z) => z.mutant === sp.id).name}에 드물게 출현`);
      if (wild[sp.id]) how.push(`${wild[sp.id].join(', ')} 서식`);
      if (r) how.push(`${name(r.main)} + ${known[R.recipeKey(r)] ? SPECIES[r.sub].name : `${FAMILIES[SPECIES[r.sub].family].name} ?`}`);
      const vis = got[sp.id] || seen[sp.id];
      return `<div class="core"><img src="${portrait(sp.id, { silhouette: !vis })}" alt=""${got[sp.id] ? '' : ' style="opacity:.55"'}>${vis ? sp.name : '???'} <small>${sp.tier}단계</small><p>${how.join('<br>')}</p></div>`;
    };
    const all = Object.values(SPECIES);
    return [`도감 ${Object.keys(got).length}/${all.length}`, FAMILY_ORDER.map((f) => `<section class="dex-row"><h3>${fam(f)} ${FAMILIES[strongAgainst(f)].name}에 강함</h3><div class="dex">${all.filter((x) => x.family === f && x.tier < 6 && !x.mutant).sort((a, b) => a.tier - b.tier).map(card).join('')}</div></section>`).join('')
      + `<section class="dex-row"><h3>신화</h3><div class="dex">${all.filter((x) => x.tier === 6).map(card).join('')}</div></section><section class="dex-row"><h3>돌연변이 (믹스 불가, 사냥으로만 획득)</h3><div class="dex">${all.filter((x) => x.mutant).map(card).join('')}</div></section>`];
  }

  mapPanel() {
    const { state: s, world: w } = this.g, here = w.zoneId, z = w.zone, m = this.map;
    const tabs = `<div class="tabs">${[['zone', '지금 지역'], ['world', '세계 지도']].map(([id, name]) => `<button class="btn ${m.tab === id ? 'accent' : ''}" data-act="maptab" data-v="${id}" aria-pressed="${m.tab === id}">${name}</button>`).join('')}</div>`;
    const quest = R.currentQuest(s), goal = quest?.zone;
    if (m.tab === 'zone') {
      const next = this.guide();
      const tip = goal === here ? `퀘스트 '${quest.title}'${josa(quest.title, '을', '를')} 여기서 할 수 있어요.` : next ? `퀘스트 '${quest.title}': ${ZONES[next].name} 쪽 문으로 가세요.` : z.desc;
      const legend = [['mob', '몬스터'], ['mutant', '돌연변이'], ['boss', '보스'], ['ally', '동료'], ['core', '코어'], ['portal', '문']];
      return [`${z.name}${z.levels ? ` Lv${z.levels.join('~')}` : ''}`, `${tabs}<canvas id="zone-map" width="1160" height="${Math.round((1160 * z.h) / z.w)}" role="img" aria-label="${z.name} 지도"></canvas>
        <p class="legend">${legend.map(([k, name]) => `<span style="--c:${MAP_COLORS[k]}">${name}</span>`).join('')}</p><p>${tip}</p><p class="note">지도를 누르면 그곳으로 걸어가요.</p>`];
    }
    const been = (id) => id === 'town' || s.visited.includes(id);
    const heard = (id) => been(id) || id === goal || Object.values(ZONES[id].links).some(been); // 가 본 곳과 그 이웃만 이름을 압니다.
    const lines = Object.entries(ZONES).flatMap(([id, a]) => Object.values(a.links).filter((to) => ZONE_ORDER.indexOf(to) > ZONE_ORDER.indexOf(id)).map((to) => {
      const [x1, y1] = a.at, [x2, y2] = ZONES[to].at;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${been(id) && been(to) ? 'on' : ''}"/>`;
    })).join('');
    const sel = ZONES[m.sel] ? m.sel : here, t = ZONES[sel];
    const nodes = ZONE_ORDER.map((id) => {
      const a = ZONES[id], cls = [been(id) ? 'been' : '', id === here ? 'here' : '', id === sel ? 'sel' : '', id === goal ? 'goal' : ''].join(' ');
      return `<button class="node ${cls}" style="left:${a.at[0]}%;top:${a.at[1]}%;--t:var(--z-${a.theme})" data-act="mapsel" data-v="${id}" aria-pressed="${id === sel}"><i>${a.boss ? '♛' : a.safe ? '⌂' : ''}</i>${heard(id) ? a.name : '???'}${a.levels ? `<small>Lv${a.levels.join('~')}</small>` : ''}</button>`;
    }).join('');

    let detail;
    if (!heard(sel)) detail = '<h3>???</h3><p class="note">가까운 지역까지 가면 이름을 알 수 있어요.</p>';
    else {
      const boss = BOSSES[sel], lock = w.locked(sel);
      const mons = [...(t.spawns ?? []), ...(t.mutant ? [t.mutant] : [])].map((id) => {
        const got = s.dex.got[id], seen = got || s.dex.seen[id];
        return `<span class="mon ${got ? '' : 'miss'}"><img src="${portrait(id, { silhouette: !seen })}" alt="">${seen ? SPECIES[id].name : '???'}</span>`;
      }).join('');
      const go = sel === here ? '<b>지금 여기 있어요</b>'
        : sel === 'town' ? '<button class="btn accent" data-act="home">귀환</button>'
        : lock ? `<span class="note">${BOSSES[t.needs].name}${josa(BOSSES[t.needs].name, '을', '를')} 쓰러뜨리면 열려요.</span>`
        : !been(sel) ? '<span class="note">아직 걸어서 가 보지 않았어요.</span>'
        : here === 'town' ? `<button class="btn accent" data-act="warp" data-v="${sel}">이동</button>`
        : '<span class="note">마을에서 바로 이동할 수 있어요.</span>';
      detail = `<div class="row"><h3>${t.name}${t.levels ? ` Lv${t.levels.join('~')}` : ''}</h3>${go}</div><p class="note">${t.desc}${t.safe ? '' : `. 처치 ${s.counters.kills[sel] ?? 0}마리`}${boss ? `, 보스 Lv${boss.level} ${boss.name}(${s.counters.bosses[sel] ? `${s.counters.bosses[sel]}번 물리침` : '아직 못 이김'})` : ''}</p><div class="mons">${mons}</div>`;
    }
    return ['세계 지도', `${tabs}<div class="world"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}</div><div class="place">${detail}</div>`];
  }

  warpPanel() {
    return ['어디로 갈까요?', ZONE_ORDER.slice(1).filter((id) => this.canWarp(id)).map((id) =>
      `<div class="item"><div><b>${ZONES[id].name}</b><p class="note">몬스터 Lv${ZONES[id].levels.join('~')}</p></div><button class="btn accent" data-act="warp" data-v="${id}">이동</button></div>`).join(''), true];
  }

  canWarp(id) {
    const { state: s, world: w } = this.g;
    return w.zoneId === 'town' && ZONES[id] && !ZONES[id].safe && (id === 'meadow' || s.visited.includes(id)) && !w.locked(id);
  }

  helpPanel() {
    return ['설정과 도움말', `<div class="item"><b>효과음</b><button class="btn" data-act="sound">${this.g.muted ? '켜기' : '끄기'}</button></div>
      <div class="item"><div><b>전투</b><p class="note">이어서 때리면 세 번째가 강타예요. 적을 밀어내고 공격 준비를 끊습니다. 느낌표가 뜨면 구르기(V 또는 우클릭)로 피하세요. 제때 피하면 다음 공격이 반드시 치명타예요.</p></div></div>
      <div class="item"><div><b>창</b><p class="note">창을 열어도 게임은 멈추지 않아요. 열어 둔 채로 움직이고 싸울 수 있습니다. 쉬고 싶으면 마을이 안전해요.</p></div></div>
      <div class="item"><div><b>동료 지시</b><p class="note">호위는 내가 싸우는 적만, 사냥은 가까운 적을 먼저 공격해요.</p></div></div>
      <div class="item"><div><b>속성</b><p class="note">다른 계열에는 속성만큼 추가 피해를 주고, 같은 계열끼리는 서로 상쇄돼요. 상성이 좋으면 1.3배입니다.</p></div></div>
      <div class="item"><div><b>처음부터 다시</b><p class="note">저장된 진행이 모두 지워지고 되돌릴 수 없어요.</p></div><button class="btn danger" data-act="reset">${this.confirm === 'reset' ? '정말 지우기' : '기록 지우기'}</button></div>`, true];
  }

  endingPanel() {
    const s = this.g.state;
    return ['별삼킴 오로트를 물리쳤어요!', `<div class="result"><img src="${portrait('hero')}" alt=""><h3>최고의 믹스 장인</h3><p>주인공 Lv${s.hero.level}, 도감 ${Object.keys(s.dex.got).length}/${Object.keys(SPECIES).length}</p><p class="note">삼켜졌던 별들이 하늘로 돌아갔어요. 신화의 6단계와 돌연변이가 아직 기다리고 있어요.</p><button class="btn accent" data-act="close">모험 계속하기</button></div>`, true];
  }

  // ---------- 버튼 ----------
  act(name, v) {
    const { state: s, world: w } = this.g, h = s.hero, m = this.mix;
    if (m.busy && name !== 'skill' && name !== 'mode') return; // 솥이 끓는 동안에는 창만 잠급니다.
    if (name !== 'release' && name !== 'releasemany' && name !== 'reset') this.confirm = null;
    switch (name) {
      case 'close': return this.close();
      case 'map':
        if (v) this.map.tab = v;
        this.map.sel = null;
        return this.open === 'map' ? this.close() : this.show('map');
      case 'maptab': this.map.tab = v; break;
      case 'mapsel': this.map.sel = v; break;
      case 'bag': case 'dex': case 'stats': case 'help': return this.open === name ? this.close() : this.show(name);
      case 'mode': w.mode = w.mode === 'hunt' ? 'guard' : 'hunt'; return this.toast(w.mode === 'hunt' ? '동료들이 가까운 적을 먼저 공격해요.' : '동료들이 곁을 지키며 함께 싸워요.');
      case 'home': return this.g.home();
      case 'interact': { const id = w.nearNpc()?.id; return id && id === this.open ? this.close() : this.npc(id); }
      case 'skill': w.useSkill(v); return;
      case 'pick': this.sel = +v; break;
      case 'party': {
        const r = R.toggleParty(s, +v);
        if (!r.ok) this.toast(r.msg);
        w.syncParty();
        break;
      }
      case 'release':
        if (this.confirm !== +v) { this.confirm = +v; break; }
        h.gold += R.releaseValue(R.getCore(s, +v));
        R.removeCore(s, +v);
        this.confirm = null;
        w.syncParty();
        break;
      case 'picks': this.picks = this.picks ? null : new Set(); break;
      case 'picktoggle': if (!this.picks.delete(+v)) this.picks.add(+v); break;
      case 'spare':
        this.picks = new Set(R.spareCores(s));
        if (!this.picks.size) this.toast('겹치는 코어가 없어요.');
        break;
      case 'releasemany': {
        if (this.confirm !== 'many') { this.confirm = 'many'; break; }
        const r = R.releaseCores(s, this.picks);
        this.confirm = this.picks = null;
        w.syncParty();
        this.g.save();
        this.toast(`코어 ${r.count}개를 놓아주고 ${r.gold.toLocaleString()}G를 받았어요.`);
        break;
      }
      case 'mixpick': {
        const uid = +v;
        if (m.main === uid) m.main = null;
        else if (m.sub === uid) m.sub = null;
        else if (!m.main) m.main = uid;
        else m.sub = uid;
        break;
      }
      case 'unmain': m.main = null; break;
      case 'unsub': m.sub = null; break;
      case 'swap': [m.main, m.sub] = [m.sub, m.main]; break;
      case 'brew':
        m.busy = true;
        play('brew');
        this.draw();
        setTimeout(() => {
          m.busy = false;
          const r = R.doMix(s, m.main, m.sub);
          if (r.ok) { m.result = r; play(r.success ? 'success' : 'fail'); } else this.toast(r.msg);
          w.syncParty();
          this.g.save();
          this.draw();
        }, 1000);
        return;
      case 'again': this.mix = { main: null, sub: null, busy: false, result: null }; break;
      case 'revive':
        for (const c of s.cores) if (c.hp <= 0 && h.gold >= R.reviveCost(c)) { h.gold -= R.reviveCost(c); c.hp = R.coreStats(c).maxHp; }
        break;
      case 'buy': {
        const cost = v === 'potion' ? R.POTION_COST : R.gearCost(h[v]);
        if (h.gold < cost) break;
        h.gold -= cost;
        if (v === 'potion') h.potions++; else h[v]++;
        w.refreshStats();
        break;
      }
      case 'point':
        if (h.points > 0) { h.points--; h.stats[v]++; w.refreshStats(); }
        break;
      case 'warp':
        if (!this.canWarp(v)) return;
        this.close(); w.enterZone(v); return;
      case 'sound': this.g.toggleSound(); break;
      case 'reset':
        if (this.confirm !== 'reset') { this.confirm = 'reset'; break; }
        return this.g.reset();
      default: return;
    }
    this.draw();
  }

  npc(id) {
    if (id === this.open) return;
    if (id === 'mixer') this.show('mixer');
    else if (id === 'shop') this.show('shop');
    else if (id === 'spring') { this.g.world.healTeam(1); play('level'); this.toast('샘물을 마시고 모두 기운을 차렸어요.'); }
  }
}
