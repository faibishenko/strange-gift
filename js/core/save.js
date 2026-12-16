// Сохранение прогресса в localStorage
(function () {
  'use strict';
  const G = window.G;
  const KEY = 'strange-gift-v1';
  const N_LEVELS = 5;

  function defaults() {
    const levels = [];
    for (let i = 0; i < N_LEVELS; i++) levels.push({ done: false, hearts: 0 });
    return { levels, sound: true, finaleSeen: false, drawing: null };
  }

  function normalize(d) {
    const def = defaults();
    if (!d || typeof d !== 'object') return def;
    const out = def;
    if (Array.isArray(d.levels)) {
      for (let i = 0; i < N_LEVELS; i++) {
        const l = d.levels[i];
        if (l && typeof l === 'object') {
          out.levels[i].done = !!l.done;
          out.levels[i].hearts = Math.max(0, Math.floor(Number(l.hearts) || 0));
        }
      }
    }
    out.sound = d.sound !== false;
    out.finaleSeen = !!d.finaleSeen;
    out.drawing = typeof d.drawing === 'string' && d.drawing.indexOf('data:image') === 0 ? d.drawing : null;
    // сохраняем любые дополнительные поля, которые добавят уровни
    for (const k in d) if (!(k in out)) out[k] = d[k];
    return out;
  }

  const S = G.save = {
    KEY,
    data: defaults(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        S.data = raw ? normalize(JSON.parse(raw)) : defaults();
      } catch (e) {
        console.warn('[save] повреждённое сохранение — начинаем заново', e);
        S.data = defaults();
      }
      return S.data;
    },
    write() {
      try {
        localStorage.setItem(KEY, JSON.stringify(S.data));
        return true;
      } catch (e) {
        console.warn('[save] не удалось записать', e);
        return false;
      }
    },
    reset() {
      const sound = S.data ? S.data.sound : true;
      S.data = defaults();
      S.data.sound = sound;
      S.write();
    },
    // i = 0..4 — уровни, i = 5 — финал
    isUnlocked(i) {
      if (G.debug && G.debug.unlock) return true;
      if (i <= 0) return true;
      if (i >= N_LEVELS) return S.allDone();
      return !!(S.data.levels[i - 1] && S.data.levels[i - 1].done);
    },
    isDone(i) { return !!(S.data.levels[i] && S.data.levels[i].done); },
    // Сколько сердечек засчитано (не больше цели уровня)
    totalHearts() {
      let s = 0;
      S.data.levels.forEach((l, i) => {
        const target = G.LEVELS && G.LEVELS[i] ? G.LEVELS[i].target : Infinity;
        s += Math.min(l.hearts, target);
      });
      return s;
    },
    maxHearts() {
      return (G.LEVELS || []).reduce((a, l) => a + l.target, 0);
    },
    doneCount() { return S.data.levels.filter((l) => l.done).length; },
    allDone() { return S.data.levels.every((l) => l.done); },
    hasProgress() { return S.data.levels.some((l) => l.done || l.hearts > 0); },
    // Отметить уровень пройденным (сердечки — по максимуму)
    completeLevel(i, hearts) {
      const l = S.data.levels[i];
      if (!l) return;
      l.done = true;
      l.hearts = Math.max(l.hearts, Math.floor(hearts || 0));
      S.write();
    }
  };
})();
