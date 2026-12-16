// Звук: Web Audio API, все эффекты и мелодии синтезируются кодом
(function () {
  'use strict';
  const G = window.G;

  const A = G.audio = { muted: false, ready: false, track: null };
  let ac = null, master, musicBus, sfxBus, noiseBuf, pulseWave, pulseWave50;
  let wantTrack = null;
  const playing = [];
  let schedTimer = null;

  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ac = new AC({ latencyHint: 'interactive' }); } catch (e) { ac = new AC(); }
    master = ac.createGain();
    master.gain.value = A.muted ? 0 : 1;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);

    // музыкальная шина + мягкое эхо для «сказочности»
    musicBus = ac.createGain(); musicBus.gain.value = 0.42;
    const delay = ac.createDelay(1.0); delay.delayTime.value = 0.33;
    const fb = ac.createGain(); fb.gain.value = 0.28;
    const wet = ac.createGain(); wet.gain.value = 0.22;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    musicBus.connect(master);
    musicBus.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(wet); wet.connect(master);

    sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);

    // буфер шума
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // «8-битный» пульс со скважностью 25% и 50%
    pulseWave = makePulse(0.25);
    pulseWave50 = makePulse(0.5);

    schedTimer = setInterval(schedule, 30);
    return true;
  }

  function makePulse(duty) {
    const n = 32;
    const re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (4 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return ac.createPeriodicWave(re, im);
  }

  // Разблокировка по первому взаимодействию
  A.unlock = function () {
    if (!init()) return;
    if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {});
    if (!A.ready) {
      A.ready = true;
      if (wantTrack) startTrack(wantTrack);
    }
  };
  A.suspend = function () { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); };
  A.resume = function () { if (ac && A.ready && ac.state === 'suspended') ac.resume().catch(() => {}); };

  A.setMuted = function (m) {
    A.muted = !!m;
    if (G.save && G.save.data) { G.save.data.sound = !A.muted; G.save.write(); }
    if (ac) {
      const t = ac.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(A.muted ? 0 : 1, t + 0.15);
    }
  };
  A.toggleMute = function () { A.setMuted(!A.muted); };

  // ---------- Ноты ----------
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(name) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
    if (!m) return 60;
    let n = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return n + (parseInt(m[3], 10) + 1) * 12;
  }
  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // аккорд 'Am', 'F#', 'G7', 'Dm' → midi-ноты (от корня в 3-й октаве)
  function chordNotes(name) {
    const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(name);
    let root = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 48;
    const third = m[3] ? 3 : 4;
    const notes = [root, root + third, root + 7];
    if (m[4]) notes.push(root + (m[3] ? 10 : 10));
    return notes;
  }

  // ---------- Инструменты ----------
  function env(g, t, vol, a, dur, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setTargetAtTime(vol * 0.55, t + a, dur * 0.4);
    g.gain.setTargetAtTime(0.0001, t + dur, rel);
  }
  function instLead(t, f, dur, bus, vol) {
    const o = ac.createOscillator(); o.setPeriodicWave(pulseWave); o.frequency.value = f;
    // лёгкое вибрато на длинных нотах
    if (dur > 0.4) {
      const l = ac.createOscillator(); l.frequency.value = 5.2;
      const lg = ac.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + 0.35);
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.4);
    }
    const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1900; flt.Q.value = 0.3;
    const g = ac.createGain(); env(g, t, vol, 0.012, dur, 0.06);
    o.connect(flt); flt.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.5);
  }
  function instBell(t, f, dur, bus, vol) {
    const o1 = ac.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 3.01;
    const g1 = ac.createGain(), g2 = ac.createGain();
    const len = Math.max(0.6, Math.min(1.8, dur * 1.5));
    g1.gain.setValueAtTime(0.0001, t); g1.gain.linearRampToValueAtTime(vol, t + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(vol * 0.35, t + 0.003);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + len * 0.35);
    o1.connect(g1); o2.connect(g2); g1.connect(bus); g2.connect(bus);
    o1.start(t); o2.start(t); o1.stop(t + len + 0.05); o2.stop(t + len + 0.05);
  }
  function instBass(t, f, dur, bus, vol) {
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = ac.createGain(); env(g, t, vol, 0.01, dur, 0.05);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.3);
  }
  function instHat(t, bus, vol) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t, Math.random() * 0.5); s.stop(t + 0.06);
  }

  // ---------- Мелодии (оригинальные). Шаг = восьмая; '-' — продление, '.' — пауза ----------
  const TRACKS = {
    // Заставка: музыкальная шкатулка, вальсово-мечтательно
    title: {
      bpm: 92, lead: 'bell', leadVol: 0.16, bass: 'soft', arp: 'up', hat: false,
      chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G'],
      mel: 'G5 - E5 - G5 - C6 - | B5 - A5 - E5 - - - | F5 - A5 - C6 - A5 - | G5 - - - . . D5 - | ' +
           'E5 - G5 - C6 - D6 - | E6 - D6 - B5 - G5 - | A5 - C6 - F5 - A5 - | G5 - - - - - . .'
    },
    // Карта: весёлая прогулка
    map: {
      bpm: 108, lead: 'pulse', leadVol: 0.09, bass: 'walk', arp: 'soft', hat: true,
      chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D'],
      mel: 'D5 - G5 - B5 - G5 - | E5 - G5 - B5 - - - | C6 - B5 - A5 - G5 - | F#5 - A5 - D5 - - - | ' +
           'D5 G5 B5 D6 - B5 G5 - | E5 G5 B5 E6 - D6 B5 - | C6 - A5 - E5 - A5 - | D5 - F#5 - A5 - . .'
    },
    // Уровни: бодро, но спокойно
    level: {
      bpm: 120, lead: 'pulse', leadVol: 0.085, bass: 'walk', arp: 'soft', hat: true,
      chords: ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'G'],
      mel: 'C5 E5 G5 E5 C6 - G5 - | A5 - F5 - C5 - F5 - | G5 - B5 - D6 - B5 - | C6 - - - . . G5 - | ' +
           'A5 - C6 - E5 - A5 - | F5 A5 C6 A5 F5 - . . | G5 - F5 - E5 - D5 - | B4 - D5 - G5 - - -'
    },
    // Спокойная: для размышлений (memory, рисование)
    calm: {
      bpm: 76, lead: 'bell', leadVol: 0.14, bass: 'long', arp: 'slow', hat: false,
      chords: ['F', 'Em', 'Dm', 'C', 'F', 'G', 'Am', 'G'],
      mel: 'A5 - - - C6 - - - | B5 - - - G5 - - - | A5 - - - F5 - D5 - | E5 - - - - - . . | ' +
           'A5 - - - C6 - F6 - | D6 - - - B5 - - - | C6 - - - A5 - E5 - | D5 - - - - - . .'
    },
    // Финал: нежно и торжественно
    finale: {
      bpm: 84, lead: 'pulse', leadVol: 0.09, leadBell: true, bass: 'soft', arp: 'up', hat: false,
      chords: ['C', 'G', 'Am', 'Em', 'F', 'C', 'F', 'G'],
      mel: 'E5 - - - G5 - C6 - | B5 - - - D5 - G5 - | A5 - - - C6 - E6 - | B5 - - - G5 - E5 - | ' +
           'F5 - A5 - C6 - F6 - | E6 - - - C6 - G5 - | A5 - C6 - F6 - E6 - | D6 - - - - - . .'
    }
  };
  for (const k in TRACKS) {
    const tr = TRACKS[k];
    tr.steps = tr.mel.replace(/\|/g, ' ').split(/\s+/).filter(Boolean);
    tr.chordMidi = tr.chords.map(chordNotes);
    tr.total = tr.steps.length;
  }
  A.TRACKS = TRACKS;

  function scheduleStep(p, s, t) {
    const d = p.def, sd = 60 / d.bpm / 2;
    const bar = Math.floor(s / 8) % d.chordMidi.length, pos = s % 8;
    const ch = d.chordMidi[bar];
    const bus = p.gain;
    // мелодия
    const tok = d.steps[s];
    if (tok && tok !== '-' && tok !== '.') {
      let len = 1;
      while (d.steps[(s + len) % d.total] === '-' && len < 16) len++;
      const f = freq(midi(tok));
      if (d.lead === 'bell') instBell(t, f, len * sd, bus, d.leadVol);
      else instLead(t, f, len * sd * 0.92, bus, d.leadVol);
      if (d.leadBell) instBell(t, f * 2, len * sd, bus, 0.035);
    }
    // бас
    const root = freq(ch[0] - 12), fifth = freq(ch[2] - 12);
    if (d.bass === 'walk') {
      if (pos === 0) instBass(t, root, sd * 1.8, bus, 0.16);
      else if (pos === 2) instBass(t, fifth, sd * 1.6, bus, 0.11);
      else if (pos === 4) instBass(t, root * 2, sd * 1.6, bus, 0.12);
      else if (pos === 6) instBass(t, fifth, sd * 1.6, bus, 0.11);
    } else if (d.bass === 'soft') {
      if (pos === 0) instBass(t, root, sd * 3.6, bus, 0.15);
      else if (pos === 4) instBass(t, fifth, sd * 3.4, bus, 0.11);
    } else if (d.bass === 'long') {
      if (pos === 0) instBass(t, root, sd * 7.5, bus, 0.13);
    }
    // колокольчики-арпеджио
    if (d.arp === 'up' && pos % 2 === 1) {
      const n = ch[((pos - 1) / 2) % 3] + 24;
      instBell(t, freq(n), sd * 2, bus, 0.035);
    } else if (d.arp === 'soft' && (pos === 1 || pos === 5)) {
      instBell(t, freq(ch[pos === 1 ? 1 : 2] + 24), sd * 2, bus, 0.03);
    } else if (d.arp === 'slow' && pos % 2 === 0) {
      instBell(t, freq(ch[(pos / 2) % 3] + 24), sd * 3, bus, 0.03);
    }
    // хэт
    if (d.hat && pos % 2 === 1) instHat(t, bus, pos === 3 || pos === 7 ? 0.035 : 0.022);
  }

  function schedule() {
    if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime;
    for (let i = playing.length - 1; i >= 0; i--) {
      const p = playing[i];
      if (p.stopAt && now > p.stopAt) {
        try { p.gain.disconnect(); } catch (e) { /* ignore */ }
        playing.splice(i, 1);
        continue;
      }
      if (p.stopAt) continue;
      if (p.next < now - 0.15) p.next = now + 0.05; // догоняем после сна вкладки
      const sd = 60 / p.def.bpm / 2;
      while (p.next < now + 0.25) {
        scheduleStep(p, p.step, p.next);
        p.next += sd;
        p.step = (p.step + 1) % p.def.total;
      }
    }
  }

  function startTrack(name) {
    if (!ac) return;
    const now = ac.currentTime;
    playing.forEach((p) => {
      if (!p.stopAt) {
        p.gain.gain.cancelScheduledValues(now);
        p.gain.gain.setValueAtTime(p.gain.gain.value, now);
        p.gain.gain.linearRampToValueAtTime(0.0001, now + 1.0);
        p.stopAt = now + 1.1;
      }
    });
    A.track = name;
    if (!name || !TRACKS[name]) return;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(1, now + 1.4);
    g.connect(musicBus);
    playing.push({ name, def: TRACKS[name], gain: g, step: 0, next: now + 0.12, stopAt: 0 });
  }

  // Музыка: 'title' | 'map' | 'level' | 'calm' | 'finale' | null — плавный кроссфейд
  A.music = function (name) {
    if (name === undefined) name = null;
    if (name === wantTrack) return;
    wantTrack = name;
    if (ac && A.ready) startTrack(name);
  };

  // ---------- Звуковые эффекты ----------
  function tone(o) {
    const t = ac.currentTime + (o.t || 0);
    const osc = ac.createOscillator();
    if (o.type === 'pulse') osc.setPeriodicWave(pulseWave);
    else if (o.type === 'pulse50') osc.setPeriodicWave(pulseWave50);
    else osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    const g = ac.createGain();
    const vol = o.vol == null ? 0.15 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (o.a || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g); g.connect(sfxBus);
    osc.start(t); osc.stop(t + o.dur + 0.02);
  }
  function noise(o) {
    const t = ac.currentTime + (o.t || 0);
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    f.Q.value = o.q || 1;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.vol || 0.2, t + (o.a || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t, Math.random() * 0.4); s.stop(t + o.dur + 0.02);
  }
  function bellSfx(f, t, vol, len) {
    const start = ac.currentTime + (t || 0);
    instBell(start, f, len || 0.8, sfxBus, vol || 0.12);
  }
  const N = (n) => freq(midi(n));

  const SFX = {
    click: () => { tone({ type: 'pulse', f0: 880, f1: 1320, dur: 0.06, vol: 0.09 }); },
    heart: () => {
      tone({ type: 'pulse', f0: N('E6'), dur: 0.08, vol: 0.09 });
      tone({ type: 'pulse', f0: N('B6'), dur: 0.16, vol: 0.09, t: 0.07 });
      bellSfx(N('E7'), 0.07, 0.06, 0.5);
    },
    jump: () => { tone({ type: 'pulse', f0: 280, f1: 620, dur: 0.15, vol: 0.09 }); },
    flap: () => {
      noise({ filter: 'bandpass', f0: 700, f1: 1800, dur: 0.12, vol: 0.18, q: 1.2 });
      tone({ type: 'triangle', f0: 320, f1: 520, dur: 0.09, vol: 0.12 });
    },
    bad: () => {
      tone({ type: 'pulse50', f0: 330, f1: 110, dur: 0.32, vol: 0.1 });
      noise({ filter: 'lowpass', f0: 900, f1: 200, dur: 0.25, vol: 0.12 });
    },
    win: () => {
      ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => tone({ type: 'pulse', f0: N(n), dur: 0.14, vol: 0.1, t: i * 0.09 }));
      tone({ type: 'pulse', f0: N('E6'), dur: 0.5, vol: 0.1, t: 0.38 });
      ['C6', 'E6', 'G6'].forEach((n, i) => bellSfx(N(n), 0.38 + i * 0.03, 0.08, 1.2));
    },
    finale: () => {
      ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => {
        tone({ type: 'pulse', f0: N(n), dur: 0.2, vol: 0.07, t: i * 0.1 });
        bellSfx(N(n) * 2, i * 0.1, 0.05, 0.9);
      });
      ['C6', 'E6', 'G6', 'C7'].forEach((n) => bellSfx(N(n), 0.75, 0.09, 2.2));
      noise({ filter: 'highpass', f0: 5000, f1: 9000, dur: 1.2, vol: 0.05, a: 0.4, t: 0.6 });
    },
    flip: () => {
      noise({ filter: 'highpass', f0: 2500, dur: 0.05, vol: 0.12 });
      tone({ type: 'triangle', f0: 520, f1: 820, dur: 0.07, vol: 0.12 });
    },
    match: () => {
      tone({ type: 'pulse', f0: N('A5'), dur: 0.1, vol: 0.09 });
      tone({ type: 'pulse', f0: N('E6'), dur: 0.22, vol: 0.09, t: 0.09 });
      bellSfx(N('A6'), 0.09, 0.08, 0.9);
    },
    mismatch: () => {
      tone({ type: 'triangle', f0: 392, f1: 370, dur: 0.12, vol: 0.14 });
      tone({ type: 'triangle', f0: 330, f1: 300, dur: 0.2, vol: 0.14, t: 0.11 });
    },
    pop: () => { tone({ type: 'sine', f0: 380, f1: 1100, dur: 0.09, vol: 0.2 }); },
    whoosh: () => { noise({ filter: 'bandpass', f0: 350, f1: 2400, dur: 0.38, vol: 0.12, a: 0.12, q: 0.8 }); },
    land: () => {
      tone({ type: 'triangle', f0: 170, f1: 60, dur: 0.11, vol: 0.2 });
      noise({ filter: 'lowpass', f0: 700, dur: 0.06, vol: 0.1 });
    },
    unlock: () => {
      ['G5', 'B5', 'D6', 'G6'].forEach((n, i) => tone({ type: 'pulse', f0: N(n), dur: 0.12, vol: 0.08, t: i * 0.07 }));
      bellSfx(N('G6'), 0.28, 0.1, 1.4);
      bellSfx(N('D7'), 0.32, 0.06, 1.0);
    },
    step: () => { noise({ filter: 'lowpass', f0: 1400, dur: 0.035, vol: 0.07 }); },
    type: () => { tone({ type: 'pulse', f0: 620 + Math.random() * 260, dur: 0.03, vol: 0.035 }); }
  };
  A.SFX_NAMES = Object.keys(SFX);

  const lastPlay = {};
  A.sfx = function (name) {
    if (!ac || !A.ready || A.muted || ac.state !== 'running') return;
    const fn = SFX[name];
    if (!fn) { console.warn('[audio] неизвестный звук', name); return; }
    const now = performance.now();
    if (lastPlay[name] && now - lastPlay[name] < 35) return; // не складываем одинаковые звуки
    lastPlay[name] = now;
    try { fn(); } catch (e) { console.warn('[audio]', e); }
  };
})();
