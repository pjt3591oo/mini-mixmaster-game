// 실시간 월드 시뮬레이션. DOM을 쓰지 않으므로 Node에서도 그대로 돌릴 수 있습니다.
import { SPECIES, ZONES, BOSSES, BOSS_GAP, PREFIXES } from './data.js';
import {
  clamp, pick, creatureStats, coreStats, heroStats, rollAttack, addExp, mobExp, expScale, maxLevel,
  captureChance, MUTANT_CAPTURE, MUTANT_SPAWN, makeCore, getCore, bagFull,
} from './rules.js';

const HERO_SPEED = 195;
const ALLY_SPEED = 215;
const ROLL = { time: 0.26, speed: 560, safe: 0.34 }; // 구르기: 지속 시간, 속도, 무적 시간
const COMBO = [{ power: 0.95, rest: 0.92 }, { power: 1, rest: 0.92 }, { power: 1.5, rest: 1.25 }]; // 3타째가 강한 연속 베기
const IMPACT = 0.1; // 휘두르기 시작부터 무기가 닿기까지
// 네 방향의 문. dx, dy는 문에서 지역 안쪽을 향하는 방향입니다.
const GATES = {
  west: (z) => ({ x: 70, y: z.h / 2, dx: 1, dy: 0 }),
  east: (z) => ({ x: z.w - 70, y: z.h / 2, dx: -1, dy: 0 }),
  north: (z) => ({ x: z.w / 2, y: 120, dx: 0, dy: 1 }),
  south: (z) => ({ x: z.w / 2, y: z.h - 60, dx: 0, dy: -1 }),
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SKILLS = {
  roll: { name: '구르기', cd: 1.4, desc: '구르는 동안 무적. 공격을 피하면 다음 공격이 반드시 치명타' },
  spin: { name: '회전베기', cd: 6, desc: '주변 적 모두에게 1.6배 피해' },
  cheer: { name: '응원', cd: 14, desc: '아군 체력 25% 회복, 5초간 공격 속도 상승' },
  potion: { name: '물약', cd: 3, desc: '아군 체력 40% 회복' },
};

export class World {
  constructor(state, emit = () => {}, rng = Math.random) {
    this.state = state;
    this.emit = emit;
    this.rng = rng;
    this.mode = 'guard'; // guard: 호위 / hunt: 사냥
    this.input = { x: 0, y: 0 };
    this.later = []; // 잠시 뒤에 일어날 일
    this.cooldowns = { roll: 0, spin: 0, cheer: 0, potion: 0 };
    const hero = state.hero;
    this.hero = {
      kind: 'hero', family: null, x: 0, y: 0, r: 16, face: 1, moving: false, target: null, dest: null, goal: null,
      atkCd: 0, swing: 0, hurt: 0, shield: 0, down: 0, stats: heroStats(hero),
      combo: 2, comboT: 0, roll: null, safe: 0, focus: 0, spin: 0,
      get hp() { return hero.hp; },
      set hp(v) { hero.hp = v; },
    };
    this.allies = [];
    this.enterZone('town');
  }

  // ---------- 지역 ----------
  enterZone(id, from) {
    const z = ZONES[id];
    this.zoneId = id;
    this.zone = z;
    this.time = 0;
    this.haste = 0;
    this.mobs = [];
    this.drops = [];
    this.fx = [];
    this.respawns = [];
    this.later = [];
    this.portals = Object.entries(z.links).map(([side, to]) => ({ to, side, ...GATES[side](z) }));
    this.npcs = z.npcs ?? [];
    this.obstacles = buildObstacles(z, this.portals, this.npcs);

    const gate = this.portals.find((p) => p.to === from) ?? this.portals.find((p) => p.side === z.entry);
    const h = this.hero;
    h.x = gate ? gate.x + gate.dx * 90 : z.w / 2;
    h.y = gate ? gate.y + gate.dy * 90 : z.h / 2 + 170;
    Object.assign(h, { target: null, dest: null, goal: null, down: 0, act: null, roll: null, safe: 0, kx: 0, ky: 0 });

    if (!this.state.visited.includes(id)) this.state.visited.push(id);
    this.allies = [];
    this.syncParty();
    if (!z.safe) for (let i = 0; i < z.count; i++) this.spawnMob();
    if (z.boss) this.spawnBoss();
    this.emit('zone', { id });
  }

  spawnMob() {
    const z = this.zone;
    let x, y, tries = 0;
    do {
      x = 140 + this.rng() * (z.w - 280);
      y = 110 + this.rng() * (z.h - 220);
    } while (++tries < 30 && (Math.hypot(x - this.hero.x, y - this.hero.y) < 330 || this.blocked(x, y, 24) || (z.boss && Math.abs(x - (z.w - BOSS_GAP)) < 340)));
    // 들어온 문에서 멀어질수록 레벨이 높아집니다.
    const [lo, hi] = z.levels, deep = { west: x / z.w, east: 1 - x / z.w, north: y / z.h, south: 1 - y / z.h }[z.entry];
    const level = clamp(Math.round(lo + deep * (hi - lo) + (this.rng() - 0.5)), lo, hi);
    const rare = z.mutant && this.rng() < MUTANT_SPAWN && !this.mobs.some((m) => m.sp.mutant);
    const m = this.makeMob(SPECIES[rare ? z.mutant : pick(z.spawns, this.rng)], level, x, y);
    if (rare) {
      m.stats.maxHp *= 2.5;
      m.hp = m.stats.maxHp;
      m.stats.atk *= 1.2;
      this.emit('mutant', { sp: m.sp });
    }
    this.mobs.push(m);
  }

  spawnBoss() {
    const z = this.zone;
    const def = BOSSES[this.zoneId];
    const m = this.makeMob(def, def.level, z.w - BOSS_GAP, z.h / 2);
    m.stats.maxHp *= def.hp;
    m.stats.atk *= def.atk;
    m.hp = m.stats.maxHp;
    m.boss = true;
    m.r = 46;
    m.slamCd = 4;
    this.mobs.push(m);
  }

  makeMob(sp, level, x, y) {
    const prefix = pick(Object.keys(PREFIXES), this.rng);
    const stats = creatureStats(sp, prefix, level);
    stats.maxHp = Math.round(stats.maxHp * 0.85);
    stats.atk *= 0.64;
    stats.attr *= 0.64;
    return {
      kind: 'mob', sp, family: sp.family, prefix, level, stats, hp: stats.maxHp, x, y, home: { x, y }, r: 15 + sp.tier * 2,
      face: 1, moving: false, target: null, wander: this.rng() * 3, dest: null, atkCd: 0.5, swing: 0, hurt: 0, stun: 0, poison: null, bob: this.rng() * 6,
    };
  }

  blocked(x, y, r) {
    return this.obstacles.some((o) => o.r && Math.hypot(o.x - x, o.y - y) < o.r + r);
  }

  // ---------- 파티 ----------
  syncParty() {
    const old = this.allies;
    this.allies = this.state.party.map((uid, i) => {
      const found = old.find((a) => a.core.uid === uid);
      if (found) return found;
      const core = getCore(this.state, uid);
      const sp = SPECIES[core.species];
      return {
        kind: 'ally', core, sp, family: sp.family, x: this.hero.x - 40 - i * 12, y: this.hero.y + (i - 1) * 34, r: 13 + sp.tier * 2,
        face: 1, moving: false, target: null, atkCd: 0.3, skillCd: 2, swing: 0, hurt: 0, shield: 0, bob: i * 1.7, stats: coreStats(core),
        get hp() { return core.hp; },
        set hp(v) { core.hp = v; },
      };
    });
    // 싸우는 중에 물러난 동료를 적이 계속 때리지 않게 합니다.
    const gone = old.filter((a) => !this.allies.includes(a));
    for (const m of this.mobs) {
      if (gone.includes(m.act?.target)) m.act = null;
      if (gone.includes(m.target)) m.target = this.hero;
    }
  }

  refreshStats() {
    this.hero.stats = heroStats(this.state.hero);
    for (const a of this.allies) a.stats = coreStats(a.core);
  }

  get team() { return [this.hero, ...this.allies]; }

  healTeam(ratio) {
    for (const u of this.team) {
      if (u.hp <= 0) continue;
      const amount = Math.round(u.stats.maxHp * ratio);
      u.hp = Math.min(u.stats.maxHp, u.hp + amount);
      this.text(u, `+${amount}`, 'heal');
    }
  }

  // ---------- 플레이어 명령 ----------
  clickAt(x, y) {
    if (this.hero.down) return;
    const h = this.hero;
    const near = (list, pad) => list.map((o) => ({ o, d: Math.hypot(o.x - x, o.y - (o.r ?? 20) - y) })).filter((e) => e.d < (e.o.r ?? 26) + pad).sort((a, b) => a.d - b.d)[0]?.o;
    const mob = near(this.mobs, 16);
    if (mob) return Object.assign(h, { target: mob, dest: null, goal: null });
    const npc = near(this.npcs, 26);
    if (npc) return this.visit(npc);
    this.walkTo(x, y);
  }

  visit(npc) { Object.assign(this.hero, { target: null, goal: npc, dest: { x: npc.x, y: npc.y + 58 } }); }

  /** 지도에서 고른 곳으로 갑니다. 지도는 작으므로 문이나 마을 사람 근처를 누르면 그쪽으로 맞춰 줍니다. */
  travel(x, y) {
    if (this.hero.down) return;
    const near = (list) => list.find((o) => Math.hypot(o.x - x, o.y - y) < 80);
    const gate = near(this.portals), npc = near(this.npcs);
    if (gate) this.walkTo(gate.x, gate.y);
    else if (npc) this.visit(npc);
    else this.walkTo(x, y);
  }

  walkTo(x, y) {
    if (this.hero.down) return;
    Object.assign(this.hero, { target: null, goal: null, dest: { x: clamp(x, 24, this.zone.w - 24), y: clamp(y, 50, this.zone.h - 20) } });
  }

  attackNearest() {
    const h = this.hero;
    if (h.down || (h.target && h.target.hp > 0)) return;
    const mob = this.nearestMob(h, 260);
    if (mob) Object.assign(h, { target: mob, dest: null, goal: null });
  }

  nearestMob(from, range) {
    let best = null, bd = range;
    for (const m of this.mobs) {
      const d = dist(m, from);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }

  nearNpc() { return this.npcs.find((n) => Math.hypot(n.x - this.hero.x, n.y - this.hero.y) < 95); }

  useSkill(id) {
    const h = this.hero;
    if (h.down || this.cooldowns[id] > 0) return false;
    if (id === 'roll') return this.roll();
    if (id === 'potion') {
      if (this.state.hero.potions <= 0) { this.emit('toast', { msg: '물약이 없어요. 마을 잡화상에서 살 수 있어요.' }); return false; }
      this.state.hero.potions--;
      this.healTeam(0.4);
    } else if (id === 'spin') {
      this.fx.push({ type: 'slash', x: h.x, y: h.y - 16, r: 112, full: true, dir: h.face, angle: 0, t: 0, life: 0.34, color: '#ffe28a' });
      Object.assign(h, { spin: 0.34, act: null });
      this.after(0.08, () => {
        for (const m of [...this.mobs]) if (dist(m, h) < 115 + m.r) this.strike(h, m, 1.6, { knock: 400, heavy: true });
      });
    } else {
      this.healTeam(0.25);
      this.haste = 5;
      this.fx.push({ type: 'ring', x: h.x, y: h.y - 12, r: 150, t: 0, life: 0.6, color: '#ffd166' });
    }
    this.cooldowns[id] = SKILLS[id].cd;
    this.emit('skill', { id });
    return true;
  }

  /** 방향이 없으면 이동 중인 쪽, 위험한 장판의 바깥, 바라보는 쪽 순서로 고릅니다. */
  roll(dx = this.input.x, dy = this.input.y) {
    const h = this.hero;
    if (h.down || h.roll || this.cooldowns.roll > 0) return false;
    const steering = dx || dy, slam = this.danger(h, 0);
    if (!steering) {
      if (slam) { dx = h.x - slam.x || -h.face; dy = h.y - slam.y; }
      else if (h.dest) { dx = h.dest.x - h.x; dy = h.dest.y - h.y; }
      else dx = h.face;
    }
    const n = Math.hypot(dx, dy) || 1;
    // 방향키로 구르면 싸움에서 빠지고, 버튼이나 우클릭이면 구른 뒤 계속 싸웁니다.
    if (this.input.x || this.input.y) h.target = null;
    Object.assign(h, { roll: { t: 0, dx: dx / n, dy: dy / n, trail: 0 }, safe: ROLL.safe, act: null, dest: null, goal: null, dodged: false, wary: true, kx: 0, ky: 0 });
    if (Math.abs(dx) > 0.1) h.face = Math.sign(dx);
    this.burst(h.x, h.y - 2, 5, '#fff3dc', 60, 'dot');
    this.cooldowns.roll = SKILLS.roll.cd;
    this.emit('skill', { id: 'roll' });
    return true;
  }

  // ---------- 프레임 ----------
  after(t, fn) { this.later.push({ t, fn }); }

  update(dt, input = { x: 0, y: 0, attack: false }) {
    this.time += dt;
    this.input = input;
    for (const k in this.cooldowns) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    this.haste = Math.max(0, this.haste - dt);
    this.updateHero(dt, input);
    if (this.hero.down) { this.updateFx(dt); return; }
    const due = this.later.filter((e) => (e.t -= dt) <= 0);
    this.later = this.later.filter((e) => e.t > 0);
    for (const e of due) e.fn();
    if (this.hero.down) return;
    for (const [i, a] of [...this.allies].entries()) this.updateAlly(a, i, dt);
    for (const m of [...this.mobs]) this.updateMob(m, dt);
    // 싸우지 않을 때는 체력이 서서히 회복됩니다.
    if (!this.hero.target && !this.mobs.some((m) => m.target)) {
      for (const u of this.team) u.hp = Math.min(u.stats.maxHp, u.hp + u.stats.maxHp * 0.035 * dt);
    }
    this.separate();
    this.updateDrops(dt);
    this.updateFx(dt);
    this.respawns = this.respawns.filter((r) => {
      if ((r.t -= dt) > 0) return true;
      this.spawnMob();
      return false;
    });
    const gate = this.portals.find((p) => dist(p, this.hero) < 42);
    if (gate) {
      // 이동 전에 살짝 밀어내 같은 포털이 연달아 발동하지 않게 합니다.
      this.hero.x += gate.dx * 50;
      this.hero.y += gate.dy * 50;
      Object.assign(this.hero, { dest: null, target: null });
      if (this.locked(gate.to)) this.emit('toast', { msg: `${BOSSES[ZONES[gate.to].needs].name}의 힘이 길을 막고 있어요. 먼저 보스를 쓰러뜨리세요.` });
      else this.emit('portal', { to: gate.to });
    }
  }

  locked(zoneId) {
    const need = ZONES[zoneId].needs;
    return !!need && !this.state.counters.bosses[need];
  }

  tick(u, dt) {
    u.atkCd -= dt;
    u.swing = Math.max(0, u.swing - dt * 4);
    u.hurt = Math.max(0, u.hurt - dt * 5);
    if (u.shield) u.shield = Math.max(0, u.shield - dt);
    if (u.kx || u.ky) { // 맞고 밀려나는 속도는 빠르게 줄어듭니다.
      u.x += u.kx * dt;
      u.y += u.ky * dt;
      const k = Math.exp(-9 * dt);
      u.kx *= k; u.ky *= k;
      if (Math.hypot(u.kx, u.ky) < 8) u.kx = u.ky = 0;
      this.collide(u);
    }
    if (u.act) { // 준비 동작이 끝나야 실제로 맞습니다.
      const a = u.act;
      a.t -= dt;
      if (a.t <= IMPACT && !a.swung) {
        a.swung = true;
        u.swing = 1;
        if (u.kind === 'hero') this.slash(u, a.target);
      }
      if (a.t <= 0) { u.act = null; a.fire(); }
    }
  }

  slash(h, t) {
    const angle = Math.atan2((t.y - h.y) * 0.8, t.x - h.x), big = h.combo === 2;
    this.fx.push({ type: 'slash', follow: h, x: h.x, y: h.y - 18, r: big ? 74 : 54, angle, dir: h.combo === 1 ? -1 : 1, wide: big ? 1.7 : 1.25, t: 0, life: big ? 0.26 : 0.19, color: h.focus > 0 ? '#ffe04d' : big ? '#ffd98a' : '#cfeaff' });
    this.emit('swing', { n: h.combo });
  }

  step(u, tx, ty, speed, dt, stop = 3) {
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
    if (d <= stop) { u.moving = false; return true; }
    const k = Math.min(d, speed * dt) / d;
    u.x += dx * k;
    u.y += dy * k;
    if (Math.abs(dx) > 4) u.face = Math.sign(dx);
    u.moving = true;
    this.collide(u);
    return false;
  }

  collide(u) {
    for (const o of this.obstacles) {
      if (!o.r) continue;
      const dx = u.x - o.x, dy = u.y - o.y, d = Math.hypot(dx, dy) || 0.01, min = o.r + u.r * 0.6;
      if (d >= min) continue;
      // 밀어내면서 옆으로 살짝 흘려 정면에서 부딪혀도 끼지 않게 합니다.
      const push = min - d;
      u.x += (dx / d) * push - (dy / d) * push * 0.6;
      u.y += (dy / d) * push + (dx / d) * push * 0.6;
    }
    u.x = clamp(u.x, 24, this.zone.w - 24);
    u.y = clamp(u.y, 50, this.zone.h - 20);
  }

  updateHero(dt, input) {
    const h = this.hero;
    this.tick(h, dt);
    h.safe = Math.max(0, h.safe - dt);
    h.focus = Math.max(0, h.focus - dt);
    h.comboT = Math.max(0, h.comboT - dt);
    h.spin = Math.max(0, h.spin - dt);
    if (h.down) {
      if ((h.down -= dt) <= 0) {
        h.down = 0;
        const lost = Math.floor(this.state.hero.gold * 0.1);
        this.state.hero.gold -= lost;
        h.hp = h.stats.maxHp;
        this.enterZone('town');
        this.emit('toast', { msg: `마을에서 정신을 차렸어요. ${lost}골드를 잃었어요.` });
      }
      return;
    }
    if (h.roll) {
      const r = h.roll;
      r.t += dt;
      const v = ROLL.speed * (1.35 - (r.t / ROLL.time) * 0.7);
      h.x += r.dx * v * dt;
      h.y += r.dy * v * dt;
      h.moving = false;
      this.collide(h);
      if ((r.trail -= dt) <= 0) { r.trail = 0.05; this.fx.push({ type: 'trail', x: h.x, y: h.y, face: h.face, spin: r.t / ROLL.time, t: 0, life: 0.22 }); }
      if (r.t >= ROLL.time) h.roll = null;
      return;
    }
    if (input.x || input.y) {
      const n = Math.hypot(input.x, input.y);
      Object.assign(h, { target: null, dest: null, goal: null });
      // 공격 키를 누른 채 움직이면 닿는 적을 베면서 천천히 나아갑니다.
      if (input.attack && h.atkCd <= 0 && !h.act) {
        const m = this.nearestMob(h, 130);
        if (m && dist(m, h) <= h.r + m.r + 34) this.attack(h, m, h.r + m.r + 34);
      }
      const busy = h.act || h.swing > 0, face = h.face;
      this.step(h, h.x + (input.x / n) * 50, h.y + (input.y / n) * 50, HERO_SPEED * (busy ? 0.55 : 1), dt);
      if (busy) h.face = face;
      return;
    }
    if (input.attack) this.attackNearest();
    if (h.target) {
      if (h.target.hp <= 0) { h.target = null; h.moving = false; return; }
      // 장판을 피해 구른 뒤에는 터질 때까지 기다렸다가 다시 붙습니다.
      if (!h.target.slam) h.wary = false;
      if (h.wary && dist(h, h.target) > h.r + h.target.r + 26) { h.moving = false; return; }
      this.engage(h, h.target, HERO_SPEED, dt, 26);
    } else if (h.dest) {
      const before = { x: h.x, y: h.y };
      const arrived = this.step(h, h.dest.x, h.dest.y, HERO_SPEED, dt);
      h.stuck = dist(before, h) < HERO_SPEED * dt * 0.25 ? (h.stuck ?? 0) + dt : 0;
      const talk = h.goal && Math.hypot(h.goal.x - h.x, h.goal.y - h.y) < 72;
      if (arrived || talk || h.stuck > 0.5) {
        const goal = h.goal;
        Object.assign(h, { dest: null, goal: null, moving: false, stuck: 0 });
        if (goal && Math.hypot(goal.x - h.x, goal.y - h.y) < 110) this.emit('npc', { id: goal.id });
      }
    } else h.moving = false;
  }

  /** 사거리까지 다가가서 공격. 공격이 나가면 true. */
  engage(u, t, speed, dt, reach = 16) {
    const range = u.r + t.r + reach;
    if (u.kind === 'mob' && u.act) { u.moving = false; return false; } // 준비 동작 중에는 따라가지 않아 피할 틈이 생깁니다.
    if (dist(u, t) > range) { this.step(u, t.x, t.y, speed, dt); return false; }
    u.moving = false;
    if (Math.abs(t.x - u.x) > 4) u.face = Math.sign(t.x - u.x);
    if (u.atkCd > 0 || u.act) return false;
    this.attack(u, t, range);
    return true;
  }

  attack(u, t, range) {
    u.atkCd = u.stats.interval * (u.kind !== 'mob' && this.haste > 0 ? 0.65 : 1);
    if (Math.abs(t.x - u.x) > 4) u.face = Math.sign(t.x - u.x);
    if (u.kind === 'hero') {
      u.combo = u.comboT > 0 ? (u.combo + 1) % 3 : 0;
      u.comboT = 1.6;
      u.atkCd *= 0.6 * COMBO[u.combo].rest;
    }
    const wind = u.boss ? 0.5 : u.kind === 'mob' ? 0.38 : IMPACT;
    u.act = { t: wind, wind, target: t, swung: false, fire: () => {
      if (t.hp <= 0 || u.hp <= 0) return;
      if (dist(u, t) > range + (u.kind === 'mob' ? 22 : 44)) { if (t.kind === 'hero') this.text(t, '피했다!', 'miss'); return; }
      if (u.kind === 'hero') this.heroHit(t);
      else if (u.kind === 'mob') this.strike(u, t, 1, { knock: u.boss ? 200 : 0 });
      else if (!(u.skillCd <= 0 && this.allySkill(u, t))) this.strike(u, t);
    } };
  }

  heroHit(t) {
    const h = this.hero, last = h.combo === 2, power = COMBO[h.combo].power, focus = h.focus > 0;
    h.focus = 0;
    this.strike(h, t, power, { knock: last ? 340 : 50, heavy: last, focus });
    if (!last) return;
    // 마무리 일격은 앞쪽의 다른 적도 함께 벱니다.
    const dx = t.x - h.x, dy = t.y - h.y;
    for (const m of [...this.mobs]) {
      if (m === t || dist(m, h) > 92 + m.r || (m.x - h.x) * dx + (m.y - h.y) * dy < 0) continue;
      this.strike(h, m, power * 0.55, { knock: 260, heavy: true });
    }
  }

  updateAlly(a, i, dt) {
    if (a.hp <= 0) return;
    this.tick(a, dt);
    a.skillCd -= dt;
    const h = this.hero;
    if (a.target && (a.target.hp <= 0 || dist(a, h) > 430)) a.target = null;
    if (!a.target) {
      a.target = h.target
        ?? this.mobs.find((m) => m.target && dist(m, h) < 360)
        ?? (this.mode === 'hunt' ? this.nearestMob(h, 300) : null);
    }
    // 동료는 조금 늦게 반응해 장판을 피합니다. 한가운데 있으면 맞을 수 있습니다.
    const slam = this.danger(a, 0.6);
    if (slam) {
      const d = Math.hypot(a.x - slam.x, a.y - slam.y) || 1;
      this.step(a, a.x + ((a.x - slam.x || 1) / d) * 60, a.y + ((a.y - slam.y) / d) * 60, ALLY_SPEED, dt);
      return;
    }
    if (a.target) {
      const t = a.target;
      if (a.atkCd <= 0 || dist(a, t) > a.r + t.r + 22) { this.engage(a, t, ALLY_SPEED, dt); return; }
      // 공격 대기 중에는 주인공과 겹치지 않게 적 둘레의 자기 자리로 돌아 들어갑니다.
      const angle = Math.atan2(h.y - t.y, h.x - t.x) + [1.35, -1.35, 2.6][i], reach = a.r + t.r + 8;
      this.step(a, t.x + Math.cos(angle) * reach, t.y + Math.sin(angle) * reach, ALLY_SPEED * 0.8, dt, 8);
      if (Math.abs(t.x - a.x) > 4) a.face = Math.sign(t.x - a.x);
      return;
    }
    const ox = -h.face * (52 + (i === 1 ? 30 : 0)), oy = (i - 1) * 50 + 4;
    const far = dist(a, h);
    if (far > 700) { a.x = h.x + ox; a.y = h.y + oy; }
    this.step(a, h.x + ox, h.y + oy, far > 160 ? ALLY_SPEED * 1.4 : ALLY_SPEED, dt, 10);
    if (!a.moving) a.face = h.face;
  }

  /** 예고가 delay초 넘게 진행된 장판 중 u가 서 있는 것 */
  danger(u, delay) {
    for (const m of this.mobs) {
      if (m.slam?.t > delay) {
        const spot = m.slam.spots.find((s) => Math.hypot(u.x - s.x, u.y - s.y) < s.r + 6);
        if (spot) return spot;
      }
    }
    return null;
  }

  allySkill(a, t) {
    if (this.rng() > 0.55 + a.stats.luk * 0.006) return false;
    a.skillCd = 5;
    this.text(a, FAMILY_SHOUT[a.family], 'skill');
    const ring = (x, y, r, color) => this.fx.push({ type: 'ring', x, y, r, t: 0, life: 0.4, color });
    const orb = (from, to, color, delay = 0) => this.fx.push({ type: 'orb', x: from.x, y: from.y - 16, from: { x: from.x, y: from.y - 18 }, to, bend: (this.rng() - 0.5) * 90, t: -delay, life: 0.45, color });
    this.emit('allySkill', { family: a.family });
    switch (a.family) {
      case 'beast':
        this.burst(a.x, a.y - 4, 5, '#d9c3a0', 70, 'dot');
        this.strike(a, t, 2.2, { knock: 360, heavy: true });
        break;
      case 'bird':
        for (let i = 0; i < 3; i++) {
          this.after(i * 0.11, () => {
            if (t.hp <= 0 || a.hp <= 0) return;
            a.swing = 1;
            this.fx.push({ type: 'slash', x: t.x, y: t.y - 18, r: 34, angle: i * 2.1 - 1, dir: i % 2 ? -1 : 1, wide: 1.3, t: 0, life: 0.16, color: '#bfe6ff' });
            this.strike(a, t, 0.8);
          });
        }
        break;
      case 'bug':
        this.strike(a, t);
        this.burst(t.x, t.y - 18, 9, '#a5d13a', 90, 'dot');
        if (t.hp > 0) t.poison = { t: 5, dps: a.stats.atk * 0.3, by: a };
        break;
      case 'plant':
        this.strike(a, t);
        this.healTeam(0.12);
        for (const u of this.team) this.burst(u.x, u.y - 14, 5, '#7fd06a', 55, 'leaf');
        break;
      case 'mystic':
        this.strike(a, t, 1.2);
        t.stun = t.boss ? 0.7 : 2;
        t.act = null;
        for (let i = 0; i < 3; i++) this.fx.push({ type: 'ring', x: t.x, y: t.y - 18, r: 58, t: -i * 0.1, life: 0.4, color: '#c79bff' });
        break;
      case 'demon': {
        const dealt = this.strike(a, t, 1.6);
        a.hp = Math.min(a.stats.maxHp, a.hp + Math.round(dealt * 0.5));
        for (let i = 0; i < 4 && dealt; i++) orb(t, a, '#e0415f', i * 0.05);
        break;
      }
      case 'dragon':
        ring(t.x, t.y - 10, 95, '#ff9d5c');
        this.burst(t.x, t.y - 12, 16, '#ff8a3d', 190, 'flame');
        for (const m of [...this.mobs]) if (dist(m, t) < 95) this.strike(a, m, 1.5, { knock: 200, heavy: true });
        break;
      case 'metal':
        this.strike(a, t);
        for (const u of this.team) u.shield = 4;
        ring(this.hero.x, this.hero.y - 10, 90, '#bcd3e6');
        break;
    }
    return true;
  }

  updateMob(m, dt) {
    if (m.hp <= 0) return;
    this.tick(m, dt);
    if (m.poison) {
      m.poison.t -= dt;
      m.hp -= m.poison.dps * dt;
      if (this.rng() < dt * 5) this.fx.push({ type: 'puff', x: m.x + (this.rng() - 0.5) * 20, y: m.y - 14, t: 0, life: 0.6, color: '#a5c83a' });
      if (m.hp <= 0) return this.kill(m);
      if (m.poison.t <= 0) m.poison = null;
    }
    if (m.stun > 0) { m.stun -= dt; m.moving = false; return; }
    if (m.slam) return this.updateSlam(m, dt);
    if (m.stagger > 0) { m.stagger -= dt; m.moving = false; return; }

    const aggro = m.boss ? 260 : this.zone.aggro;
    if (!m.target && aggro) m.target = this.team.find((u) => u.hp > 0 && dist(u, m) < aggro) ?? null;
    if (m.target) {
      if (m.target.hp <= 0) m.target = this.team.filter((u) => u.hp > 0).sort((a, b) => dist(a, m) - dist(b, m))[0] ?? null;
      if (!m.target || Math.hypot(m.x - m.home.x, m.y - m.home.y) > (m.boss ? 520 : 480)) {
        // 너무 멀리 끌려오면 돌아가며 회복합니다.
        Object.assign(m, { target: null, dest: { ...m.home }, hp: m.stats.maxHp, poison: null });
        return;
      }
      if (m.boss && (m.slamCd -= dt) <= 0) {
        // 체력이 절반 아래면 더 자주, 보스에 따라 여러 곳을 동시에 노립니다.
        const angry = m.hp < m.stats.maxHp / 2;
        const targets = [m.target, ...this.team.filter((u) => u !== m.target && u.hp > 0)].slice(0, angry ? m.sp.slams : 1);
        m.slam = { spots: targets.map((u) => ({ x: u.x, y: u.y, r: targets.length > 1 ? 95 : 115 })), t: 0, wind: 1.15 };
        m.slamCd = angry ? 3.6 : 5.5;
        m.act = null;
        this.emit('warn', {});
        return;
      }
      this.engage(m, m.target, m.boss ? 105 : 125, dt);
      return;
    }
    if (m.dest) {
      if (this.step(m, m.dest.x, m.dest.y, 55, dt, 6) || this.rng() < dt * 0.2) { m.dest = null; m.moving = false; }
    } else if ((m.wander -= dt) <= 0) {
      m.wander = 1.5 + this.rng() * 3.5;
      if (!m.boss) m.dest = { x: m.home.x + (this.rng() - 0.5) * 160, y: m.home.y + (this.rng() - 0.5) * 120 };
    }
  }

  updateSlam(m, dt) {
    const s = m.slam;
    m.moving = false;
    if ((s.t += dt) < s.wind) return;
    // 장판이 겹쳐도 한 번만 맞습니다.
    for (const u of [...this.team]) if (s.spots.some((p) => Math.hypot(u.x - p.x, u.y - p.y) < p.r)) this.strike(m, u, 2, { sure: true, knock: 420 });
    for (const p of s.spots) {
      this.fx.push({ type: 'ring', x: p.x, y: p.y, r: p.r, t: 0, life: 0.5, color: '#ff6a3d' });
      this.burst(p.x, p.y, 12, '#c98a5c', 210, 'dot');
    }
    this.emit('shake', { power: 9 });
    m.slam = null;
    m.swing = 1;
  }

  // ---------- 피해와 처치 ----------
  /** opts: sure(반드시 명중), focus(반드시 명중하는 치명타), knock(밀어내는 속도), heavy(강타: 적의 준비 동작을 끊음) */
  strike(a, d, power = 1, { sure = false, focus = false, knock = a.kind === 'ally' ? 35 : 0, heavy = false } = {}) {
    if (d.hp <= 0 || (d.kind === 'hero' && d.down)) return 0;
    if (d.kind === 'hero' && d.safe > 0) { this.dodge(); return 0; }
    const stats = focus ? { ...a.stats, crit: 1 } : a.stats;
    let r = rollAttack(stats, a.family, d.stats, d.family, power, this.rng);
    if ((sure || focus) && r.miss) r = rollAttack({ ...stats, acc: 999 }, a.family, d.stats, d.family, power, () => 0.5);
    if (d.kind === 'mob' && !d.target) d.target = a;
    if (d.kind === 'mob' && d.target !== a && this.rng() < 0.12) d.target = a;
    if (r.miss) { this.text(d, '빗나감', 'miss'); this.emit('miss', {}); return 0; }
    let dmg = r.dmg;
    if (d.shield > 0) dmg = Math.max(1, Math.round(dmg / 2));
    d.hp -= dmg;
    d.hurt = 1;
    this.text(d, String(dmg), d.kind !== 'mob' ? 'taken' : r.crit ? 'crit' : heavy && a.kind === 'hero' ? 'heavy' : r.mult > 1 ? 'strong' : r.mult < 1 ? 'weak' : 'hit');
    const gap = dist(a, d) || 1, ux = (d.x - a.x) / gap, uy = (d.y - a.y) / gap;
    if (knock && !d.boss) {
      const v = (knock * (r.crit ? 1.35 : 1)) / (1 + (d.sp?.tier ?? 1) * 0.08);
      d.kx = ux * v;
      d.ky = uy * v;
    }
    if (heavy && d.kind === 'mob' && !d.boss) { d.stagger = 0.32; d.act = null; }
    d.push = { x: ux, y: uy };
    const big = heavy || r.crit, sx = d.x - ux * d.r * 0.4, sy = d.y - d.r - 4;
    if (d.kind === 'mob') {
      this.fx.push({ type: 'spark', x: sx, y: sy, r: big ? 34 : a.kind === 'hero' ? 22 : 14, rot: this.rng() * 6, t: 0, life: big ? 0.2 : 0.14, color: r.crit ? '#ffd23f' : '#ffffff' });
      if (a.kind === 'hero' || big) this.burst(sx, sy, big ? 9 : 4, r.crit ? '#ffd23f' : '#fff2cf', big ? 190 : 120, 'streak', Math.atan2(uy, ux));
    }
    this.emit('hit', { by: a.kind, to: d.kind, crit: r.crit, heavy, combo: a.combo, dead: d.hp <= 0, dx: ux, dy: uy });
    if (d.hp <= 0) {
      if (d.kind === 'mob') this.kill(d, a.kind);
      else if (d.kind === 'ally') this.sealAlly(d);
      else this.heroDown();
    }
    return dmg;
  }

  dodge() {
    const h = this.hero;
    if (h.dodged) return; // 한 번 구를 때 한 번만
    h.dodged = true;
    h.focus = 3;
    this.text(h, '완벽 회피!', 'level');
    this.fx.push({ type: 'ring', x: h.x, y: h.y - 14, r: 70, t: 0, life: 0.4, color: '#9fe8ff' });
    this.emit('dodge', {});
  }

  kill(m, by) {
    if (!this.mobs.includes(m)) return;
    m.hp = 0;
    this.mobs = this.mobs.filter((x) => x !== m);
    const s = this.state;
    for (const u of this.team) if (u.target === m) u.target = null;
    const push = m.push ?? { x: 0, y: 0 }, life = m.boss ? 1.3 : 0.38;
    this.fx.push({ type: 'corpse', x: m.x, y: m.y, sp: m.sp, face: m.face, boss: m.boss, vx: m.boss ? 0 : push.x * 210, vy: m.boss ? 0 : push.y * 150, t: 0, life });
    this.after(life * 0.8, () => this.burst(m.x + (m.boss ? 0 : push.x * 60), m.y - 14 + (m.boss ? 0 : push.y * 40), m.boss ? 40 : 10, m.sp.color, m.boss ? 320 : 120, 'dot'));
    s.counters.kills[this.zoneId] = (s.counters.kills[this.zoneId] ?? 0) + 1;

    // 경험치는 주인공과 출전 중인 동료가 똑같이 나눕니다.
    this.giveExp((mobExp(m.level) * (m.boss ? 25 : m.sp.mutant ? 4 : 1)) / this.team.length, m.level);

    const gold = Math.round((4 + m.level * 1.6) * (0.8 + this.rng() * 0.4) * (m.boss ? 25 : 1));
    this.drops.push({ gold, x: m.x - 12, y: m.y + 4, t: 0 });
    if (m.boss) {
      s.counters.bosses[this.zoneId] = (s.counters.bosses[this.zoneId] ?? 0) + 1;
      this.emit('boss', { zone: this.zoneId, first: s.counters.bosses[this.zoneId] === 1 });
    } else {
      s.dex.seen[m.sp.id] = true;
      const total = Object.values(s.counters.kills).reduce((a, b) => a + b, 0);
      // 처음 두 마리는 반드시 코어를 떨어뜨려 게임의 핵심을 바로 보여 줍니다.
      if (total <= 2 || this.rng() < (m.sp.mutant ? MUTANT_CAPTURE : captureChance(m.sp.tier, this.hero.stats.luk))) this.drops.push({ core: m.sp.id, x: m.x + 12, y: m.y + 4, t: 0 });
      this.respawns.push({ t: 6 });
    }
    this.emit('kill', { mob: m, by });
  }

  giveExp(share, mobLevel) {
    const h = this.state.hero;
    const ups = addExp(h, Math.round(share * expScale(h.level, mobLevel)));
    if (ups) {
      h.points += ups * 4;
      this.refreshStats();
      h.hp = this.hero.stats.maxHp;
      this.text(this.hero, '레벨 업!', 'level');
      this.emit('level', { hero: true, level: h.level });
    }
    for (const a of this.allies) {
      if (addExp(a.core, Math.round(share * expScale(a.core.level, mobLevel)), maxLevel(a.core))) {
        a.stats = coreStats(a.core);
        a.hp = a.stats.maxHp;
        this.text(a, '레벨 업!', 'level');
        this.emit('level', { hero: false });
      }
    }
  }

  sealAlly(a) {
    a.hp = 0;
    this.state.party = this.state.party.filter((uid) => uid !== a.core.uid);
    this.allies = this.allies.filter((x) => x !== a);
    this.emit('sealed', { name: a.sp.name });
  }

  heroDown() {
    const h = this.hero;
    Object.assign(h, { hp: 0, down: 2.6, act: null, roll: null, target: null, dest: null, goal: null, moving: false });
    this.emit('down', {});
  }

  // ---------- 드롭과 효과 ----------
  updateDrops(dt) {
    const h = this.hero;
    this.drops = this.drops.filter((d) => {
      d.t += dt;
      if (d.t > 60) return false;
      const gap = dist(d, h);
      // 잠시 놔두면 자석 범위가 넓어져, 동료가 멀리서 잡은 것도 따라옵니다.
      if (d.t < 0.45 || gap > (d.t > 2.5 ? 340 : 110)) return true;
      if (d.core && bagFull(this.state)) {
        if (gap < 30 && !d.warned) { d.warned = true; this.emit('toast', { msg: '가방이 가득 찼어요. 코어를 놓아주거나 믹스해 보세요.' }); }
        return true;
      }
      const k = Math.min(1, (360 * dt) / Math.max(gap, 1));
      d.x += (h.x - d.x) * k;
      d.y += (h.y - d.y) * k;
      if (gap > 22) return true;
      if (d.gold) {
        this.state.hero.gold += d.gold;
        this.text(h, `+${d.gold}G`, 'gold');
        this.emit('gold', {});
      } else {
        const isNew = !this.state.dex.got[d.core];
        const core = makeCore(this.state, d.core, this.rng);
        this.state.counters.cores++;
        this.emit('core', { core, isNew });
      }
      return false;
    });
  }

  text(u, msg, style) {
    this.fx.push({ type: 'text', x: u.x + (this.rng() - 0.5) * 16, y: u.y - u.r * 2 - (style === 'skill' ? 34 : 16), t: 0, life: style === 'level' || style === 'skill' ? 1.1 : 0.75, msg, style });
  }

  /** 조각을 흩뿌립니다. angle을 주면 그쪽으로 모아 튑니다. */
  burst(x, y, n, color, speed, shape, angle) {
    for (let i = 0; i < n; i++) {
      const dir = angle === undefined ? (i / n) * Math.PI * 2 + this.rng() * 0.6 : angle + (this.rng() - 0.5) * 1.7;
      const v = speed * (0.5 + this.rng() * 0.7);
      this.fx.push({ type: 'bit', shape, x, y, vx: Math.cos(dir) * v, vy: Math.sin(dir) * v * 0.8, drag: 5, fall: shape === 'flame' ? -260 : shape === 'streak' ? 0 : 160, size: 3 + this.rng() * 4, spin: this.rng() * 6, t: 0, life: 0.28 + this.rng() * 0.25, color });
    }
  }

  updateFx(dt) {
    this.fx = this.fx.filter((f) => {
      f.t += dt;
      if (f.t < 0) return true; // 아직 시작하지 않은 효과
      if (f.vx || f.vy) {
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.drag) { const k = Math.exp(-f.drag * dt); f.vx *= k; f.vy = f.vy * k + (f.fall ?? 0) * dt; }
      }
      return f.t < f.life;
    });
  }

  separate() {
    const units = [...this.allies, ...this.mobs];
    for (let i = 0; i < units.length; i++) {
      for (let j = i + 1; j < units.length; j++) {
        const a = units[i], b = units[j];
        const dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * 0.8;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= min) continue;
        const p = (min - d) / 2 / d;
        if (!a.boss) { a.x -= dx * p; a.y -= dy * p; }
        if (!b.boss) { b.x += dx * p; b.y += dy * p; }
      }
    }
  }
}

const FAMILY_SHOUT = { beast: '들이받기!', bird: '연속 쪼기!', bug: '독침!', plant: '이슬비!', mystic: '최면!', demon: '흡혈!', dragon: '숨결!', metal: '철벽!' };

function buildObstacles(z, portals, npcs) {
  const rng = seeded(z.seed);
  const list = [];
  if (z.theme === 'town') {
    list.push({ kind: 'house', x: 410, y: 235, r: 62, hue: 0 }, { kind: 'house', x: 800, y: 235, r: 62, hue: 1 });
    list.push({ kind: 'house', x: 190, y: 560, r: 62, hue: 2 }, { kind: 'house', x: 960, y: 700, r: 62, hue: 3 });
  }
  const free = (x, y, r) =>
    [...portals, ...npcs].every((p) => Math.hypot(p.x - x, p.y - y) > 130) &&
    !(z.safe && Math.abs(y - z.h / 2) < 110) &&
    !(z.boss && Math.abs(x - (z.w - BOSS_GAP)) < 340 && Math.abs(y - z.h / 2) < 320) &&
    list.every((o) => Math.hypot(o.x - x, o.y - y) > (o.r ?? 0) + r + 46);
  const solid = z.safe ? 14 : 34;
  for (let i = 0, tries = 0; i < solid && tries < 600; tries++) {
    const r = 16 + rng() * 14, x = 60 + rng() * (z.w - 120), y = 90 + rng() * (z.h - 140);
    if (!free(x, y, r)) continue;
    list.push({ kind: 'solid', x, y, r, v: rng() });
    i++;
  }
  return list;
}
