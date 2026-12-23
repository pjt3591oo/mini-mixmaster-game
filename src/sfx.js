// WebAudio로 즉석에서 합성하는 효과음. 타격음은 묵직한 울림과 거친 잡음을 겹쳐 만듭니다.
let ac = null, out = null, hiss = null;
let muted = false;
const last = {};

export const setMuted = (v) => { muted = v; };
export function unlock() {
  try {
    if (!ac) {
      ac = new AudioContext();
      // 여러 소리가 겹쳐도 찢어지지 않게 눌러 줍니다.
      out = ac.createDynamicsCompressor();
      out.threshold.value = -16;
      out.ratio.value = 6;
      out.connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    ac.resume();
  } catch { /* 소리를 못 쓰는 환경에서는 조용히 진행 */ }
}

function envelope(t, dur, vol) {
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return g;
}

function tone(freq, dur, { type = 'square', to = freq, vol = 0.05, delay = 0 } = {}) {
  const t = ac.currentTime + delay, o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  o.connect(envelope(t, dur, vol));
  o.start(t);
  o.stop(t + dur);
}

function noise(dur, { freq = 1200, to = freq, q = 1, filter = 'bandpass', vol = 0.1, delay = 0 } = {}) {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = hiss;
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  s.connect(f).connect(envelope(t, dur, vol));
  s.start(t, Math.random() * 0.2);
  s.stop(t + dur);
}

const vary = (v) => v * (0.93 + Math.random() * 0.14); // 같은 소리가 반복돼도 지루하지 않게
const thump = (freq, dur, vol) => tone(vary(freq), dur, { to: 42, type: 'sine', vol });
const tune = (notes, opt) => notes.forEach((n, i) => tone(n, 0.16, { ...opt, delay: i * 0.085 }));

const SOUNDS = {
  // 전투
  swing: (n = 0) => noise(n === 2 ? 0.2 : 0.13, { freq: vary([900, 1200, 600][n]), to: [2600, 3000, 2200][n], q: 1.4, vol: n === 2 ? 0.13 : 0.08 }),
  hit: (n = 0) => { thump([170, 200, 150][n] ?? 170, 0.11, 0.28); noise(0.06, { freq: vary(2400), to: 700, q: 0.7, vol: 0.16 }); },
  heavy: () => { thump(150, 0.24, 0.5); noise(0.14, { freq: vary(1500), to: 220, q: 0.5, vol: 0.32 }); tone(vary(95), 0.16, { to: 45, type: 'square', vol: 0.06 }); },
  crit: () => { tone(vary(1500), 0.12, { to: 2300, type: 'triangle', vol: 0.08 }); noise(0.08, { freq: 5200, to: 3000, q: 1, vol: 0.1 }); },
  tap: () => { thump(210, 0.06, 0.07); noise(0.035, { freq: vary(1700), to: 800, vol: 0.05 }); },
  ouch: () => { thump(120, 0.16, 0.34); tone(vary(260), 0.12, { to: 130, type: 'sawtooth', vol: 0.045 }); },
  kill: () => { noise(0.16, { freq: 700, to: 2600, q: 0.8, vol: 0.13 }); tone(vary(340), 0.14, { to: 820, type: 'triangle', vol: 0.09 }); },
  roll: () => noise(0.22, { freq: 420, to: 1300, q: 0.9, vol: 0.14 }),
  dodge: () => { tone(880, 0.3, { to: 1760, type: 'sine', vol: 0.1 }); tone(1320, 0.4, { to: 2640, type: 'sine', vol: 0.06, delay: 0.05 }); },
  spin: () => { noise(0.34, { freq: 500, to: 2800, q: 1.2, vol: 0.2 }); noise(0.2, { freq: 2200, to: 700, q: 1.2, vol: 0.1, delay: 0.16 }); },
  slam: () => { thump(110, 0.45, 0.6); noise(0.35, { freq: 900, to: 90, q: 0.4, vol: 0.34 }); },
  // 계열별 동료 스킬
  f_beast: () => { thump(130, 0.2, 0.3); noise(0.12, { freq: 500, to: 200, vol: 0.16 }); },
  f_bird: () => [0, 0.11, 0.22].forEach((delay) => noise(0.08, { freq: 2600, to: 4200, q: 2, vol: 0.09, delay })),
  f_bug: () => tone(180, 0.22, { to: 620, type: 'sawtooth', vol: 0.03 }),
  f_plant: () => tune([784, 988], { type: 'sine', vol: 0.06 }),
  f_mystic: () => { tone(520, 0.4, { to: 780, type: 'sine', vol: 0.06 }); tone(536, 0.4, { to: 760, type: 'sine', vol: 0.06 }); },
  f_demon: () => tone(420, 0.35, { to: 90, type: 'sawtooth', vol: 0.04 }),
  f_dragon: () => noise(0.45, { freq: 300, to: 1500, q: 0.5, vol: 0.26 }),
  f_metal: () => { tone(1240, 0.3, { type: 'triangle', vol: 0.06 }); tone(1867, 0.25, { type: 'triangle', vol: 0.04 }); },
  // 보상과 화면
  gold: () => tone(1150, 0.07, { to: 1500, type: 'triangle', vol: 0.05 }),
  core: () => tune([660, 880, 1175], { type: 'triangle', vol: 0.08 }),
  level: () => tune([523, 659, 784, 1047], { type: 'triangle', vol: 0.09 }),
  skill: () => tone(300, 0.2, { to: 760, type: 'triangle', vol: 0.07 }),
  warn: () => tone(150, 0.4, { to: 95, type: 'sawtooth', vol: 0.05 }),
  sealed: () => tone(330, 0.35, { to: 110, type: 'triangle', vol: 0.09 }),
  down: () => tune([392, 330, 262, 196], { type: 'triangle', vol: 0.09 }),
  brew: () => tune([220, 247, 277, 311, 349, 392, 440, 494], { type: 'sine', vol: 0.07 }),
  success: () => tune([523, 659, 784, 1047, 1319, 1568], { type: 'triangle', vol: 0.1 }),
  fail: () => tune([311, 277, 220], { type: 'sawtooth', vol: 0.045 }),
  click: () => tone(620, 0.04, { type: 'triangle', vol: 0.05 }),
};

export function play(name, arg) {
  if (muted || !ac || ac.state !== 'running') return;
  const now = performance.now();
  if (now - (last[name] ?? 0) < 45) return;
  last[name] = now;
  SOUNDS[name]?.(arg);
}
