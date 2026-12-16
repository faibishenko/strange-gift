// Глобальный неймспейс G и утилиты
(function () {
  'use strict';
  const G = window.G = window.G || {};

  G.W = 356;        // виртуальная ширина (пересчитывается в main.js)
  G.H = 200;        // виртуальная высота (всегда 200)
  G.time = 0;       // секунды с запуска (идут только в update)
  G.debug = { unlock: false };

  // Реестр сцен. Фабрика вызывается при КАЖДОМ входе в сцену (свежее состояние).
  G.scenes = {};
  G.registerScene = function (name, factory) { G.scenes[name] = factory; };

  // Общая палитра (ориентир из SPEC)
  G.PAL = {
    night0: '#0b0718', night1: '#140d2b', night2: '#22164a', night3: '#34226b', night4: '#4b3585',
    pink: '#ff6b9d', pink2: '#ff9ec4', pink3: '#ffd1e3', red: '#e63950',
    gold: '#ffd56b', gold2: '#ffb347',
    snow: '#f4f0ff', snow2: '#c8c3e6', snow3: '#8f87b8',
    mint: '#3fa37a', mint2: '#7fe3c4', mint3: '#1f5e4a',
    ice: '#8ad3ff', ice2: '#4a8fd6',
    cream: '#fff3e0', ink: '#2a1838', white: '#ffffff'
  };

  const U = G.util = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a = 0, b = 1) => a + Math.random() * (b - a),
    randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    choice: (arr) => arr[Math.floor(Math.random() * arr.length)],
    easeOutBack: (t, s = 1.70158) => { t -= 1; return t * t * ((s + 1) * t + s) + 1; },
    easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeInCubic: (t) => t * t * t,
    easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
    easeInQuad: (t) => t * t,
    easeOutElastic: (t) => {
      if (t <= 0) return 0; if (t >= 1) return 1;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1;
    },
    // Сдвинуть v к target не больше чем на step
    approach: (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target)),
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    shuffle: (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    },
    // Точка внутри прямоугольника {x,y,w,h} с запасом m
    inRect: (p, r, m = 0) => p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m,
    // Детерминированный ГПСЧ (для звёзд/декора, чтобы не «прыгали»)
    seeded: (seed) => {
      let a = seed >>> 0;
      return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    // Значение свойства, которое может быть функцией
    val: (v, self) => (typeof v === 'function' ? v(self) : v),
    // Склонение: plural(5, 'день', 'дня', 'дней') → 'дней'
    plural: (n, one, few, many) => {
      const a = Math.abs(n) % 100, b = a % 10;
      if (a > 10 && a < 20) return many;
      if (b === 1) return one;
      if (b >= 2 && b <= 4) return few;
      return many;
    },
    // Целые календарные дни от GIFT_CONFIG.relationshipStart до date (по локальной дате).
    // 25.07.2026 → 31.12.2026 = 159. До начала — 0.
    daysTogether: (date) => {
      const s = startDate();
      if (!s) return 0;
      const d = date || new Date();
      const a = Date.UTC(s.y, s.m, s.d);
      const b = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      return Math.max(0, Math.round((b - a) / 86400000));
    },
    // Полные календарные месяцы вместе (25.01.2027 → 6)
    monthsTogether: (date) => {
      const s = startDate();
      if (!s) return 0;
      const d = date || new Date();
      let m = (d.getFullYear() - s.y) * 12 + (d.getMonth() - s.m);
      if (d.getDate() < s.d) m--;
      return Math.max(0, m);
    },
    // Подпись для счётчика: «Вместе уже 159 дней ♥» → «Уже полгода вместе ♥» → месяцы → годы
    togetherLabel: (date) => {
      const m = U.monthsTogether(date);
      if (m < 6) { const n = U.daysTogether(date); return 'Вместе уже ' + n + ' ' + U.plural(n, 'день', 'дня', 'дней') + ' ♥'; }
      if (m === 6) return 'Уже полгода вместе ♥';
      if (m < 12) return 'Вместе уже ' + m + ' ' + U.plural(m, 'месяц', 'месяца', 'месяцев') + ' ♥';
      const y = Math.floor(m / 12);
      return 'Вместе уже ' + (y === 1 ? 'год' : y + ' ' + U.plural(y, 'год', 'года', 'лет')) + ' ♥';
    }
  };

  // Дата начала отношений из config.js ('ГГГГ-ММ-ДД') → {y, m (0..11), d}
  function startDate() {
    const raw = ((window.GIFT_CONFIG || {}).relationshipStart || '').trim();
    const mt = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
    return mt ? { y: +mt[1], m: +mt[2] - 1, d: +mt[3] } : null;
  }
})();
