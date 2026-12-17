// Уровень 1 «Снежная прогулка» — платформер.
// Сенсорные кнопки ◀ ▶ (слева) и прыжок (справа), мультитач; клавиатура: стрелки / A D / пробел.
// Физика: ускорение/торможение, coyote time, jump buffer, переменная высота прыжка, сквош/стретч.
// Ям-смертей нет: падение в речку → мягкий возврат на последнюю точку, сердечки сохраняются.
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;
  const IDX = 0;

  // ---------- Константы ----------
  const GY = 172;            // верх земли
  const WORLD_W = 2080;      // длина уровня (~5.8 экрана)
  const HW = 5, HH = 21;     // полуширина и высота хитбокса Принцессы (x — центр, y — ступни)
  const PH = {
    accel: 760, airAccel: 560, decel: 1000, airDecel: 360, turn: 1.8,
    maxV: 92, grav: 640, jumpV: 245, cutV: 105, maxFall: 300,
    coyote: 0.11, buffer: 0.14,
    minHold: 0.12            // минимальная «удержка» прыжка: короткий тап всё равно даёт ~30 px
  };
  const TILE = 512;          // ширина повторяющихся фоновых полос

  // ---------- Карта уровня ----------
  const GROUND = [[-60, 530], [572, 910], [1110, WORLD_W + 60]];
  const HEARTS = [[325, 120], [760, 92], [1010, 121], [1295, 88], [1605, 80]];
  const CHECKPOINTS = [140, 600, 880, 1130, 1480];
  const HIM_X = 1930;
  const TREE_X = 1990;
  const LAMPS = [70, 480, 600, 880, 1130, 1450, 1720, 1870, 2040];
  const GARLANDS = [[480, 600, 10], [880, 1130, 26], [1870, 2040, 16]];
  const DECOR_TREES = [[30, 1], [205, 1.25], [395, 1], [680, 1.25], [850, 1], [1180, 1.25], [1385, 1], [1660, 1.25], [1790, 1]];
  const SNOWMEN = [255, 1560, 1760];
  // Воспоминания: n-е собранное сердечко показывает n-ю фразу (по ходу уровня)
  const MEMORIES = [
    'Диванчики на 9 этаже ♥',
    'Первый поцелуй — там же ♥',
    'Капчагай и наше море',
    'Копим на Египет!',
    'Наш первый Новый год вместе'
  ];
  const MEMO_LIFE = 2.8;     // ~0.3 с появление + ~2.5 с на экране

  // ---------- Спрайты уровня (рисуются кодом) ----------
  const mk = G.gfx.makeCanvas;
  function bake(w, h, fn) { const c = mk(w, h); const cx = c.getContext('2d'); fn(cx, w, h); return c; }
  function px(cx, x, y, w, h, col) { cx.fillStyle = col; cx.fillRect(x, y, w, h); }

  // Снеговик с розовым шарфом и шляпой
  (function makeSnowman() {
    const c = bake(16, 24, (cx) => {
      const O = '#2a1d4e';
      G.gfx.circle(cx, 8, 17, 6, O); G.gfx.circle(cx, 8, 8, 4.5, O);
      G.gfx.circle(cx, 8, 17, 5, '#f4f0ff'); G.gfx.circle(cx, 8, 8, 3.5, '#ffffff');
      // тень справа
      px(cx, 11, 15, 2, 5, '#c8c3e6'); px(cx, 10, 20, 2, 2, '#c8c3e6'); px(cx, 10, 9, 1, 2, '#e1dcf5');
      // шляпа
      px(cx, 4, 4, 9, 1, O); px(cx, 5, 0, 7, 4, O); px(cx, 6, 1, 5, 2, '#3a2a78'); px(cx, 5, 3, 7, 1, '#e63950');
      // лицо
      px(cx, 6, 7, 1, 1, O); px(cx, 10, 7, 1, 1, O);
      px(cx, 8, 9, 3, 1, '#ff9a3c'); px(cx, 8, 10, 1, 1, '#ff9a3c');
      // шарф
      px(cx, 4, 12, 9, 2, '#ff6b9d'); px(cx, 4, 13, 9, 1, '#e63950'); px(cx, 10, 14, 2, 4, '#ff6b9d'); px(cx, 10, 17, 2, 1, '#e63950');
      // пуговки
      px(cx, 8, 15, 1, 1, O); px(cx, 8, 18, 1, 1, O);
      // ручки-веточки
      px(cx, 1, 13, 2, 1, '#6b4226'); px(cx, 0, 12, 1, 1, '#6b4226'); px(cx, 14, 14, 2, 1, '#6b4226'); px(cx, 15, 13, 1, 1, '#6b4226');
    });
    G.gfx.defineCanvasSprite('l1_snowman', c);
  })();

  // Подарочная коробка 18×16 (+ бантик сверху, если коробка верхняя)
  const GIFT_PALS = [
    { f: '#e63950', d: '#b02a40', l: '#ff6b9d', r: '#ffd56b', rd: '#e0a030' },
    { f: '#3fa37a', d: '#1f5e4a', l: '#7fe3c4', r: '#ff9ec4', rd: '#e06b9a' },
    { f: '#4a8fd6', d: '#2c5a9a', l: '#8ad3ff', r: '#ffffff', rd: '#c8c3e6' },
    { f: '#9a5cd6', d: '#5e3496', l: '#c9a8ff', r: '#ffd56b', rd: '#e0a030' }
  ];
  function bakeGift(pal, bow, seed) {
    const rnd = U.seeded(seed);
    return bake(18, 22, (cx) => {
      const y0 = 6, O = '#2a0f1f';
      px(cx, 0, y0, 18, 16, O);
      px(cx, 1, y0 + 1, 16, 14, pal.f);
      px(cx, 1, y0 + 1, 16, 1, pal.l); px(cx, 1, y0 + 1, 1, 13, pal.l);
      px(cx, 16, y0 + 2, 1, 13, pal.d); px(cx, 1, y0 + 14, 16, 1, pal.d);
      // горошек
      for (let i = 0; i < 5; i++) px(cx, 3 + Math.floor(rnd() * 12), y0 + 4 + Math.floor(rnd() * 9), 1, 1, pal.l);
      // ленты
      px(cx, 8, y0 + 1, 2, 14, pal.r); px(cx, 9, y0 + 1, 1, 14, pal.rd);
      px(cx, 1, y0 + 6, 16, 2, pal.r); px(cx, 1, y0 + 7, 16, 1, pal.rd);
      // снег на крышке
      px(cx, 1, y0, 16, 2, '#f4f0ff'); px(cx, 2, y0 - 1, 13, 1, '#ffffff');
      px(cx, 3, y0 + 2, 2, 1, '#f4f0ff'); px(cx, 12, y0 + 2, 1, 1, '#f4f0ff');
      if (bow) {
        px(cx, 4, y0 - 5, 4, 4, O); px(cx, 10, y0 - 5, 4, 4, O);
        px(cx, 5, y0 - 4, 3, 2, pal.r); px(cx, 10, y0 - 4, 3, 2, pal.r);
        px(cx, 8, y0 - 3, 2, 3, O); px(cx, 8, y0 - 3, 2, 2, pal.rd);
        px(cx, 5, y0 - 4, 1, 1, '#ffffff');
      }
    });
  }

  // Ледяной блок 18×h
  function bakeIce(h) {
    return bake(18, h + 2, (cx) => {
      const O = '#2c5a9a';
      for (let k = 0; k < h / 16; k++) {
        const y = 2 + k * 16;
        px(cx, 0, y, 18, 16, O);
        px(cx, 1, y + 1, 16, 14, '#8ad3ff');
        px(cx, 1, y + 1, 16, 1, '#d6f0ff'); px(cx, 1, y + 1, 1, 14, '#bfe6ff');
        px(cx, 16, y + 1, 1, 14, '#4a8fd6'); px(cx, 1, y + 14, 16, 1, '#4a8fd6');
        // блики-диагонали
        for (let i = 0; i < 5; i++) { px(cx, 4 + i, y + 9 - i, 1, 1, '#e8f7ff'); px(cx, 8 + i, y + 12 - i, 1, 1, '#bfe6ff'); }
        px(cx, 12, y + 4, 2, 2, '#e8f7ff');
      }
      // снежная шапочка
      px(cx, 1, 1, 16, 2, '#ffffff'); px(cx, 2, 0, 12, 1, '#f4f0ff'); px(cx, 13, 3, 2, 1, '#ffffff');
    });
  }

  // Снежная платформа на бревне (проходима снизу)
  function bakeSnowPlat(w, seed) {
    const rnd = U.seeded(seed);
    return bake(w, 18, (cx) => {
      // бревно
      px(cx, 1, 5, w - 2, 6, '#3d2616');
      px(cx, 2, 6, w - 4, 4, '#6b4226'); px(cx, 2, 6, w - 4, 1, '#8a5a36');
      for (let x = 6; x < w - 6; x += 7 + Math.floor(rnd() * 5)) px(cx, x, 7 + Math.floor(rnd() * 2), 3, 1, '#4f311c');
      px(cx, 1, 6, 2, 4, '#c08a5a'); px(cx, w - 3, 6, 2, 4, '#c08a5a');
      // снежная шапка
      px(cx, 2, 0, w - 4, 1, '#ffffff'); px(cx, 1, 1, w - 2, 4, '#f4f0ff'); px(cx, 0, 2, w, 2, '#f4f0ff');
      px(cx, 1, 4, w - 2, 1, '#c8c3e6');
      for (let x = 3; x < w - 3; x += 3 + Math.floor(rnd() * 6)) px(cx, x, 5, 2 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 2), '#f4f0ff');
      // сосульки
      for (let x = 4; x < w - 4; x += 5 + Math.floor(rnd() * 7)) {
        const l = 2 + Math.floor(rnd() * 4);
        px(cx, x, 11, 1, l, '#bfe6ff'); px(cx, x, 11, 1, 1, '#ffffff');
      }
    });
  }

  // Льдина-платформа (движущаяся)
  function bakeFloe(w) {
    return bake(w, 14, (cx) => {
      px(cx, 1, 2, w - 2, 7, '#2c5a9a');
      px(cx, 2, 3, w - 4, 5, '#8ad3ff'); px(cx, 2, 7, w - 4, 1, '#4a8fd6');
      for (let x = 5; x < w - 4; x += 9) { px(cx, x, 4, 3, 1, '#e8f7ff'); px(cx, x + 1, 5, 1, 1, '#ffffff'); }
      px(cx, 2, 0, w - 4, 1, '#ffffff'); px(cx, 1, 1, w - 2, 2, '#f4f0ff');
      px(cx, 3, 9, w - 6, 1, '#2c5a9a');
      for (let x = 4; x < w - 4; x += 6) px(cx, x, 10, 1, 2 + (x % 3), '#bfe6ff');
    });
  }

  // Участок земли: снежный сугроб (сверху лишние 3 px под «барханчики»)
  function bakeGround(x0, x1, seed) {
    const w = x1 - x0, h = G.H - GY + 3 + 30;
    const rnd = U.seeded(seed);
    return bake(w, h, (cx) => {
      const rows = [[0, '#ffffff'], [1, '#f4f0ff'], [5, '#e1dcf5'], [9, '#c8c3e6'], [15, '#a9a2cc'], [22, '#8a82b8']];
      for (let i = 0; i < rows.length; i++) {
        const y = 3 + rows[i][0], ye = i < rows.length - 1 ? 3 + rows[i + 1][0] : h;
        px(cx, 0, y, w, ye - y, rows[i][1]);
        // дизеринг на стыке
        if (i > 0) { cx.fillStyle = rows[i][1]; for (let x = (i % 2); x < w; x += 2) cx.fillRect(x, y - 1, 1, 1); }
      }
      // барханчики
      for (let x = 0; x < w;) {
        const bw = 8 + Math.floor(rnd() * 16), bh = 1 + Math.floor(rnd() * 2);
        if (rnd() < 0.55) { px(cx, x + 2, 3 - bh, bw - 4, bh, '#f4f0ff'); px(cx, x + 3, 3 - bh, bw - 6, 1, '#ffffff'); }
        x += bw + Math.floor(rnd() * 10);
      }
      // искорки и тени
      for (let i = 0; i < w / 6; i++) px(cx, Math.floor(rnd() * w), 4 + Math.floor(rnd() * 8), 1, 1, rnd() < 0.5 ? '#bfe6ff' : '#ffffff');
      for (let i = 0; i < w / 10; i++) px(cx, Math.floor(rnd() * w), 14 + Math.floor(rnd() * 16), 2, 1, '#9b94c4');
      // скруглённые края у речки
      [[0, 1], [w - 1, -1]].forEach(([ex, d]) => {
        cx.clearRect(ex - (d < 0 ? 1 : 0), 0, 2, 4); cx.clearRect(ex, 4, 1, 1);
        px(cx, ex, 6, 1, h - 6, '#8a82b8'); px(cx, ex + d, 8, 1, h - 8, '#a9a2cc');
        px(cx, ex + d * 2, 18, 1, 3, '#bfe6ff');
      });
    });
  }

  // ---------- Фоновые полосы параллакса (повторяются по TILE) ----------
  function wrapDist(a, b) { let d = Math.abs(a - b) % TILE; return Math.min(d, TILE - d); }
  function drawPine(cx, x, base, h, body, snow, dark) {
    const tiers = 3;
    for (let t = 0; t < tiers; t++) {
      const top = base - h + t * h * 0.26, bot = top + h * 0.42;
      for (let y = Math.round(top); y < bot; y++) {
        const k = (y - top) / (bot - top);
        const half = Math.round(1 + k * h * (0.22 + t * 0.05));
        for (const dx of [0, TILE, -TILE]) {
          px(cx, x - half + dx, y, half * 2 + 1, 1, body);
          if (dark) px(cx, x + 1 + dx, y, half, 1, dark);
        }
      }
      for (const dx of [0, TILE, -TILE]) {
        const yb = Math.round(bot) - 1, hw = Math.round(1 + h * (0.22 + t * 0.05));
        px(cx, x - hw + dx, yb, hw * 2 + 1, 1, snow);
        px(cx, x - hw + 1 + dx, yb - 1, Math.max(1, hw - 1), 1, snow);
      }
    }
    for (const dx of [0, TILE, -TILE]) px(cx, x - 1 + dx, base - h - 1, 3, 2, snow);
  }

  function bakeMountains() {
    const rnd = U.seeded(11);
    const H = 110;
    const peaks = [];
    for (let i = 0; i < 7; i++) peaks.push({ x: i * TILE / 7 + rnd() * 40, h: 38 + rnd() * 50, s: 0.6 + rnd() * 0.6 });
    const hAt = (x) => { let m = 14; for (const p of peaks) m = Math.max(m, p.h - wrapDist(x, p.x) * p.s); return m; };
    return bake(TILE, H, (cx) => {
      for (let x = 0; x < TILE; x++) {
        const h = hAt(x), y = Math.round(H - h);
        const lit = hAt(x + 1) < h; // правый склон освещён луной
        px(cx, x, y, 1, H - y, lit ? '#33287a' : '#271e63');
        if (h > 44) {
          const cap = Math.round(3 + (h - 44) * 0.18 + ((x * 7) % 3));
          px(cx, x, y, 1, cap, lit ? '#b4add9' : '#8178b8');
        }
        px(cx, x, y, 1, 1, lit ? '#d6d0f0' : '#a69fd0');
      }
    });
  }

  function bakeHills() {
    const rnd = U.seeded(23);
    const H = 80;
    const yAt = (x) => 30 + Math.sin(x / TILE * Math.PI * 4) * 7 + Math.sin(x / TILE * Math.PI * 10 + 1) * 3;
    return bake(TILE, H, (cx) => {
      for (let x = 0; x < TILE; x++) {
        const y = Math.round(yAt(x));
        px(cx, x, y, 1, H - y, '#4a3f8c');
        px(cx, x, y, 1, 1, '#8a80c8'); px(cx, x, y + 1, 1, 1, '#655aa8');
      }
      // домики с тёплыми окнами
      [[90, 0], [330, 1]].forEach(([hx, v]) => {
        const by = Math.round(yAt(hx)) + 4;
        const w = v ? 18 : 14, hh = v ? 11 : 9;
        G.gfx.glow(cx, hx + w / 2, by - hh / 2, 16, '#ffb347', 0.35);
        px(cx, hx, by - hh, w, hh, '#1f1a4a');
        for (let i = 0; i < 6; i++) px(cx, hx - 2 + i, by - hh - i, w + 4 - i * 2, 1, i < 2 ? '#c8c3e6' : '#e1dcf5');
        px(cx, hx + w - 5, by - hh - 9, 3, 5, '#1f1a4a'); px(cx, hx + w - 5, by - hh - 10, 3, 1, '#e1dcf5');
        px(cx, hx + 3, by - hh + 3, 3, 3, '#ffd56b'); px(cx, hx + w - 6, by - hh + 3, 3, 3, '#ffb347');
        px(cx, hx + 4, by - hh + 3, 1, 3, '#a86a20');
      });
      for (let i = 0; i < 26; i++) {
        const x = Math.floor(rnd() * TILE);
        if (wrapDist(x, 97) < 14 || wrapDist(x, 339) < 16) continue;
        const h = 9 + Math.floor(rnd() * 10);
        drawPine(cx, x, Math.round(yAt(x)) + 3, h, '#2a2163', '#8f87b8', null);
      }
    });
  }

  function bakePines() {
    const rnd = U.seeded(37);
    const H = 70, base = 58;
    return bake(TILE, H, (cx) => {
      for (let x = 0; x < TILE; x++) {
        const y = Math.round(base - 4 + Math.sin(x / TILE * Math.PI * 6) * 2);
        px(cx, x, y, 1, H - y, '#2c2466'); px(cx, x, y, 1, 1, '#6a60a8');
      }
      let x = 4;
      while (x < TILE - 4) {
        const h = 26 + Math.floor(rnd() * 26);
        drawPine(cx, x, base, h, '#191340', '#5b5296', '#140f33');
        x += 14 + Math.floor(rnd() * 26);
      }
    });
  }

  let BG = null; // кэш фонов (общий на все входы в сцену)
  function bg() {
    if (!BG) BG = { mountains: bakeMountains(), hills: bakeHills(), pines: bakePines() };
    return BG;
  }

  // ---------- Сцена ----------
  G.registerScene('level1', function () {
    const lv = G.LEVELS[IDX];
    const wfx = G.fx.create();   // частицы в координатах мира
    const sfx = G.fx.create();   // частицы в координатах экрана (HUD)
    const snow = G.fx.snowLayer({ count: 70, wind: 7 });
    const stars = G.gfx.makeStars(70, 460, 120, 3);

    // ---- статичные объекты ----
    const solids = [];   // {x,y,w,h,type,img,ix,iy}
    const oneways = [];  // {x,y,w,type,img, move?}
    const groundImgs = GROUND.map((g, i) => ({ x0: g[0], x1: g[1], img: bakeGround(g[0], g[1], 101 + i) }));
    GROUND.forEach((g) => solids.push({ x: g[0], y: GY, w: g[1] - g[0], h: 200, type: 'ground' }));

    let giftSeed = 1;
    function gift(x, row, top) {
      const pal = GIFT_PALS[(giftSeed++) % GIFT_PALS.length];
      solids.push({ x, y: GY - 16 * (row + 1), w: 18, h: 16, type: 'gift', img: bakeGift(pal, top, giftSeed * 7), iy: -6 });
    }
    function ice(x, h) { solids.push({ x, y: GY - h, w: 18, h, type: 'ice', img: bakeIce(h), iy: -2 }); }
    function plat(x, y, w) { oneways.push({ x, y, w, type: 'snow', img: bakeSnowPlat(w, x), iy: 0 }); }

    // участок 1 — знакомство
    gift(230, 0, true);
    plat(290, 140, 72);
    gift(430, 0, false); gift(430, 1, true); gift(448, 0, true);
    // участок 2 — ледяная лесенка
    ice(640, 16); ice(680, 32);
    plat(720, 112, 80);
    ice(842, 16);
    // участок 3 — после большой речки
    gift(1190, 0, true); gift(1215, 0, false); gift(1215, 1, true);
    plat(1255, 108, 80);
    ice(1400, 16); ice(1418, 16);
    plat(1555, 100, 86);

    // движущиеся льдины
    const movers = [
      { x: 918, y: 152, w: 44, type: 'floe', ax: 918, bx: 1062, ay: 152, by: 152, period: 6.5, holds: 0.12 },
      { x: 1500, y: 160, w: 44, type: 'floe', ax: 1500, bx: 1500, ay: 160, by: 96, period: 5.2, holds: 0.22 }
    ];
    movers.forEach((m) => { m.img = bakeFloe(m.w); m.iy = 0; m.dx = 0; m.dy = 0; m.vx = 0; oneways.push(m); });

    // ---- состояние ----
    let P, hearts, hudHearts, flying, camX, state, meet, t, lastCP, respawnT, hintT, hintCooldown, firstFall;
    let shownAllToast, fellCount, keyMode, memo;
    const touch = new Map(); // pointerId → 'left' | 'right' | 'jump'
    let jumpTap = false, prevJumpHeld = false;

    function reset() {
      P = { x: CHECKPOINTS[0], y: GY, vx: 0, vy: 0, face: 1, grounded: true, ground: null, coyote: 0, buffer: 0,
        sx: 1, sy: 1, carry: 0, anim: 0, stepAcc: 0, dustAcc: 0, blink: 0, idleT: 0, visible: true, jumpT: 1 };
      hearts = HEARTS.map(([x, y], i) => ({ x, y, got: false, ph: i * 1.3 }));
      hudHearts = 0; flying = [];
      state = 'play'; meet = null; t = 0; lastCP = CHECKPOINTS[0]; respawnT = 0; hintT = 0; hintCooldown = 0;
      firstFall = true; shownAllToast = false; fellCount = 0; memo = null;
      movers.forEach((m) => { m.x = m.ax; m.y = m.ay; m.dx = 0; m.dy = 0; m.vx = 0; });
      wfx.clear(); sfx.clear();
      camX = camTarget();
    }
    function collected() { return hearts.filter((h) => h.got).length; }

    // ---------- Ввод ----------
    function btnRects() {
      const by = G.H - 12;
      return {
        left: { x: 18, y: by - 38, w: 40, h: 38 },
        right: { x: 64, y: by - 38, w: 40, h: 38 },
        jump: { x: G.W - 18 - 50, y: by - 44, w: 50, h: 44 }
      };
    }
    // Щедрые зоны касания: левая часть снизу — ходьба, правая половина — прыжок
    function zoneAt(p) {
      const r = btnRects();
      if (p.x >= G.W * 0.5) return (p.x > G.W - 40 && p.y < 34) ? null : 'jump';
      if (p.y < 70) return null;
      return p.x < (r.left.x + r.left.w + r.right.x) / 2 ? 'left' : 'right';
    }
    function readInput() {
      const k = G.input.keys;
      let left = k.has('ArrowLeft') || k.has('KeyA');
      let right = k.has('ArrowRight') || k.has('KeyD');
      let jump = k.has('Space') || k.has('ArrowUp') || k.has('KeyW') || k.has('KeyZ');
      if (left || right || jump) keyMode = true;
      touch.forEach((z) => { if (z === 'left') left = true; else if (z === 'right') right = true; else if (z === 'jump') jump = true; });
      const pressed = (jump && !prevJumpHeld) || jumpTap;
      prevJumpHeld = jump; jumpTap = false;
      return { left, right, jumpHeld: jump, jumpPressed: pressed };
    }

    // ---------- Камера ----------
    function camTarget() {
      let x;
      if (state === 'meet') x = (P.x + HIM_X) / 2 - G.W / 2;
      else x = P.x - G.W * 0.42 + P.face * 18;
      return U.clamp(x, 0, WORLD_W - G.W);
    }

    // ---------- Платформы ----------
    function moverPhase(m, tt) {
      // ping-pong с остановками на концах; 0..1
      let u = (tt / m.period) % 1;
      const hd = m.holds, mv = 0.5 - hd;
      if (u < hd) return 0;
      if (u < 0.5) return U.easeInOutQuad((u - hd) / mv);
      if (u < 0.5 + hd) return 1;
      return 1 - U.easeInOutQuad((u - 0.5 - hd) / mv);
    }
    function updateMovers(dt) {
      for (const m of movers) {
        const k = moverPhase(m, t);
        const nx = U.lerp(m.ax, m.bx, k), ny = U.lerp(m.ay, m.by, k);
        m.dx = nx - m.x; m.dy = ny - m.y; m.vx = m.dx / dt;
        m.x = nx; m.y = ny;
      }
    }

    // ---------- Физика Принцессы ----------
    function overlapsSolid(s) {
      return P.x + HW > s.x && P.x - HW < s.x + s.w && P.y > s.y + 0.001 && P.y - HH < s.y + s.h;
    }
    function moveX(dx) {
      P.x += dx;
      for (const s of solids) {
        if (!overlapsSolid(s)) continue;
        if (dx > 0) P.x = s.x - HW; else if (dx < 0) P.x = s.x + s.w + HW;
        P.vx = 0; P.carry = 0;
      }
      let maxX = WORLD_W - 12;
      if (collected() < HEARTS.length) maxX = Math.min(maxX, HIM_X - 14); // мимо «него» без сердечек не пройти
      P.x = U.clamp(P.x, 10, maxX);
    }
    function moveY(dy) {
      const prevY = P.y;
      P.y += dy;
      let land = null;
      for (const s of solids) {
        if (!overlapsSolid(s)) continue;
        if (dy > 0) { P.y = s.y; land = s; } else if (dy < 0) { P.y = s.y + s.h + HH; P.vy = 0; }
      }
      if (dy >= 0) {
        for (const o of oneways) {
          if (P.x + HW <= o.x || P.x - HW >= o.x + o.w) continue;
          const oy0 = o.y - (o.dy || 0);
          if (prevY <= oy0 + 1.5 && P.y >= o.y) { P.y = o.y; land = o; }
        }
      }
      return land;
    }

    function updatePlayer(dt, inp) {
      const wasGrounded = P.grounded;
      const fallV = P.vy;
      // катаемся на льдине
      if (P.grounded && P.ground && P.ground.dx != null) { moveX(P.ground.dx); P.y += P.ground.dy; }

      P.coyote = P.grounded ? PH.coyote : Math.max(0, P.coyote - dt);
      P.buffer = inp.jumpPressed ? PH.buffer : Math.max(0, P.buffer - dt);

      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const slip = P.grounded && P.ground && P.ground.type === 'ice';
      if (dir) {
        const a = (P.grounded ? PH.accel : PH.airAccel) * (slip ? 0.5 : 1) * (P.vx * dir < 0 ? PH.turn : 1);
        P.vx = U.approach(P.vx, dir * PH.maxV, a * dt);
        P.face = dir;
      } else {
        P.vx = U.approach(P.vx, 0, (P.grounded ? PH.decel * (slip ? 0.3 : 1) : PH.airDecel) * dt);
      }

      // прыжок (buffer + coyote)
      if (P.buffer > 0 && P.coyote > 0) {
        P.vy = -PH.jumpV;
        P.carry = (P.ground && P.ground.vx) || 0; // инерция льдины: в прыжке летим вместе с ней
        P.buffer = 0; P.coyote = 0; P.grounded = false; P.ground = null;
        P.sx = 0.72; P.sy = 1.3; P.jumpT = 0;
        G.audio.sfx('jump');
        wfx.burst(P.x, P.y, { kind: 'snow', count: 6, speed: 0.8 });
      }
      // переменная высота: отпустила кнопку — прыжок короче
      P.jumpT += dt;
      if (!inp.jumpHeld && P.jumpT >= PH.minHold && P.vy < -PH.cutV) P.vy = -PH.cutV;
      // гравитация: мягкое «зависание» в верхней точке, падение чуть быстрее
      let g = PH.grav;
      if (P.vy > 0) g *= 1.15;
      if (Math.abs(P.vy) < 40 && inp.jumpHeld) g *= 0.6;
      P.vy = Math.min(PH.maxFall, P.vy + g * dt);

      moveX((P.vx + P.carry) * dt);
      const land = moveY(P.vy * dt);
      if (land) {
        P.vy = 0; P.grounded = true; P.ground = land; P.carry = 0;
        if (!wasGrounded) {
          const k = U.clamp(fallV / 260, 0.25, 1);
          P.sx = 1 + 0.35 * k; P.sy = 1 - 0.3 * k;
          if (fallV > 120) {
            wfx.burst(P.x, P.y, { kind: 'snow', count: Math.round(5 + 6 * k), speed: 0.9 });
            G.audio.sfx('land');
          }
        }
      } else {
        P.grounded = false; P.ground = null;
      }

      // сквош/стретч возвращается к 1
      const kk = 1 - Math.exp(-dt * 12);
      P.sx = U.lerp(P.sx, 1, kk); P.sy = U.lerp(P.sy, 1, kk);
      if (!P.grounded && P.vy < -60) { P.sx = Math.min(P.sx, 0.95); P.sy = Math.max(P.sy, 1.04); }

      // снежок из-под ног и шаги
      if (P.grounded && Math.abs(P.vx) > 35) {
        P.dustAcc += dt;
        if (P.dustAcc > 0.07) {
          P.dustAcc = 0;
          wfx.burst(P.x - P.face * 4, P.y - 1, { kind: 'snow', count: 1, speed: 0.45, gravity: 40 });
        }
        P.stepAcc += dt * Math.abs(P.vx) / PH.maxV;
        if (P.stepAcc > 0.3) { P.stepAcc = 0; G.audio.sfx('step'); }
      }
      // анимация
      P.anim += dt * (P.grounded ? Math.max(4, Math.abs(P.vx) / 9) : 6);
      P.idleT += dt;
      if (Math.abs(P.vx) > 5 || !P.grounded) P.idleT = 0;

      // контрольные точки
      if (P.grounded && P.ground && (P.ground.type === 'ground')) {
        for (const c of CHECKPOINTS) if (P.x > c && c > lastCP) lastCP = c;
      }
    }

    function frameFor() {
      const F = G.gfx.PRINCESS_FRAMES;
      if (state === 'meet' && meet && meet.phase !== 'walk') return F.happy;
      if (!P.grounded) return P.vy < 0 ? F.jump : F.fall;
      if (Math.abs(P.vx) > 8) return F.walk[Math.floor(P.anim) % 4];
      return (G.time % 3.2) > 3.05 ? F.idle[1] : F.idle[0];
    }

    // ---------- Сердечки ----------
    function checkHearts() {
      for (const h of hearts) {
        if (h.got) continue;
        const hy = h.y + Math.sin(t * 2.5 + h.ph) * 2;
        const cx = U.clamp(h.x, P.x - HW, P.x + HW), cy = U.clamp(hy, P.y - HH, P.y);
        if (U.dist(cx, cy, h.x, hy) < 8) {
          h.got = true;
          G.audio.sfx('heart');
          wfx.burst(h.x, hy, { kind: 'hearts', count: 10, radial: true, speed: 1.1 });
          wfx.burst(h.x, hy, { kind: 'sparkle', count: 12 });
          wfx.text(h.x, hy - 10, '+1', { color: '#ffd1e3', outline: '#a8305c' });
          flying.push({ sx: h.x - camX, sy: hy, t: 0, dur: 0.75 });
          const n = collected();
          memo = { text: MEMORIES[Math.min(n, MEMORIES.length) - 1], t: 0, n };
          G.fx.shake(1, 0.12);
        }
      }
    }
    function updateFlying(dt) {
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i];
        f.t += dt;
        if (f.t >= f.dur) {
          flying.splice(i, 1);
          hudHearts++;
          sfx.burst(G.ui.HUD_HEART.x, G.ui.HUD_HEART.y, { kind: 'sparkle', count: 10 });
          sfx.burst(G.ui.HUD_HEART.x, G.ui.HUD_HEART.y, { kind: 'hearts', count: 4, radial: true, speed: 0.6 });
          G.audio.sfx('pop');
          if (hudHearts >= HEARTS.length && !shownAllToast) {
            shownAllToast = true;
            G.level.toast('Все сердечки собраны! Беги к Деду Морозу ♥', 3);
          }
        }
      }
    }
    function flyPos(f) {
      const k = U.easeInOutQuad(Math.min(1, f.t / f.dur));
      const ex = G.ui.HUD_HEART.x, ey = G.ui.HUD_HEART.y;
      const cx = (f.sx + ex) / 2, cy = Math.min(f.sy, ey) - 30;
      const x = (1 - k) * (1 - k) * f.sx + 2 * (1 - k) * k * cx + k * k * ex;
      const y = (1 - k) * (1 - k) * f.sy + 2 * (1 - k) * k * cy + k * k * ey;
      return { x, y, s: U.lerp(2, 1, k) };
    }
    function nearestMissing() {
      let best = null, bd = 1e9;
      for (const h of hearts) if (!h.got) { const d = Math.abs(h.x - P.x); if (d < bd) { bd = d; best = h; } }
      return best;
    }

    // ---------- Финиш ----------
    function updateFinish(dt) {
      hintCooldown = Math.max(0, hintCooldown - dt);
      if (state !== 'play') return;
      if (P.x > HIM_X - 46 && P.grounded) {
        const n = collected();
        if (n >= HEARTS.length) {
          state = 'meet';
          meet = { phase: 'walk', t: 0, heart: 0 };
          G.audio.sfx('whoosh');
        } else if (hintCooldown <= 0) {
          hintCooldown = 4;
          hintT = 8;
          G.level.toast('Собери все сердечки ♥ (' + n + '/' + HEARTS.length + ')', 3);
        }
      }
    }
    function updateMeet(dt) {
      meet.t += dt;
      if (meet.phase === 'walk') {
        const tx = HIM_X - 19;
        const d = tx - P.x;
        const inp = { left: d < -1.5, right: d > 1.5, jumpHeld: false, jumpPressed: false };
        updatePlayer(dt, inp);
        if (Math.abs(d) <= 1.5 || meet.t > 3) {
          P.x = tx; P.vx = 0; P.face = 1;
          meet.phase = 'love'; meet.t = 0;
          P.sx = 1.15; P.sy = 0.88;
        }
      } else {
        updatePlayer(dt, { left: false, right: false, jumpHeld: false, jumpPressed: false });
        P.face = 1;
        const mx = (P.x + HIM_X) / 2;
        meet.heart = U.clamp(meet.t / 0.6, 0, 1);
        if (meet.t > 0.35 && !meet.burst) {
          meet.burst = true;
          G.audio.sfx('heart');
          wfx.burst(mx, GY - 40, { kind: 'hearts', count: 18, radial: true, speed: 1.3 });
          wfx.burst(mx, GY - 40, { kind: 'sparkle', count: 16 });
        }
        meet.acc = (meet.acc || 0) + dt;
        if (meet.acc > 0.18) {
          meet.acc = 0;
          wfx.burst(mx + U.rand(-14, 14), GY - 30, { kind: 'hearts', count: 1, speed: 0.5, gravity: -20 });
        }
        if (meet.t > 2.6 && !meet.done) {
          meet.done = true;
          G.level.complete(IDX, collected());
        }
      }
    }

    // ---------- Падение в речку ----------
    function startRespawn() {
      state = 'respawn'; respawnT = 0; fellCount++;
      G.audio.sfx('whoosh');
      wfx.burst(P.x, GY + 10, { kind: 'snow', count: 14, colors: ['#8ad3ff', '#bfe6ff', '#ffffff'], speed: 1.2 });
      P.visible = false;
    }
    function updateRespawn(dt) {
      respawnT += dt;
      if (respawnT > 0.7) {
        P.x = lastCP; P.y = GY; P.vx = 0; P.vy = 0; P.carry = 0; P.grounded = true; P.ground = null;
        P.visible = true; P.blink = 1.2; P.sx = 0.7; P.sy = 1.3; P.face = 1;
        wfx.burst(P.x, P.y - 12, { kind: 'sparkle', count: 16 });
        state = 'play';
        if (firstFall) { firstFall = false; G.level.toast('Ой! Ничего страшного, попробуй ещё ♥', 2.5); }
      }
    }

    // ---------- Отрисовка мира ----------
    function drawTiled(ctx, img, f, y) {
      const off = -Math.round(camX * f) % TILE;
      for (let x = off; x < G.W; x += TILE) ctx.drawImage(img, x, y);
    }

    function drawLamp(ctx, x) {
      const top = GY - 46;
      const fl = 0.85 + 0.15 * Math.sin(G.time * 7 + x) * Math.sin(G.time * 3.1 + x * 0.3);
      // свет на снегу
      ctx.save(); ctx.translate(x, GY + 1); ctx.scale(1, 0.22);
      G.gfx.glow(ctx, 0, 0, 34, '#ffd56b', 0.45 * fl);
      ctx.restore();
      px(ctx, x - 3, GY - 4, 7, 4, '#1a1226'); px(ctx, x - 2, GY - 5, 5, 1, '#3a2a78');
      px(ctx, x - 1, top + 9, 3, GY - top - 13, '#1a1226'); px(ctx, x, top + 9, 1, GY - top - 13, '#4b3585');
      px(ctx, x - 2, top + 12, 5, 2, '#1a1226');
      // фонарь
      px(ctx, x - 4, top, 9, 10, '#1a1226');
      px(ctx, x - 3, top + 2, 7, 6, '#ffd56b'); px(ctx, x - 2, top + 3, 5, 4, '#fff3c0');
      px(ctx, x - 5, top - 1, 11, 2, '#1a1226'); px(ctx, x - 4, top - 3, 9, 2, '#f4f0ff'); px(ctx, x - 3, top - 4, 7, 1, '#ffffff');
      px(ctx, x - 1, top - 1, 3, 1, '#ffffff');
    }
    function drawLampGlow(ctx, x) {
      const fl = 0.85 + 0.15 * Math.sin(G.time * 7 + x) * Math.sin(G.time * 3.1 + x * 0.3);
      G.gfx.glow(ctx, x, GY - 41, 26, '#ffb347', 0.4 * fl);
      G.gfx.glow(ctx, x, GY - 41, 10, '#fff3c0', 0.5 * fl);
    }

    function drawWater(ctx, x0, x1) {
      const top = GY + 9;
      px(ctx, x0, top, x1 - x0, G.H - top, '#16205a');
      px(ctx, x0, top + 6, x1 - x0, G.H - top - 6, '#111848');
      for (let x = x0; x < x1; x += 2) {
        const w = Math.sin(x * 0.15 + G.time * 2.2) + Math.sin(x * 0.07 - G.time * 1.3);
        px(ctx, x, top + Math.round(w * 0.8), 2, 1, w > 0.6 ? '#8ad3ff' : '#4a8fd6');
      }
      // блики луны и льдинки
      for (let i = 0; i < (x1 - x0) / 24; i++) {
        const bx = x0 + 8 + i * 24 + Math.sin(G.time * 0.8 + i) * 4;
        const on = Math.sin(G.time * 3 + i * 2.1) > 0.2;
        if (on) px(ctx, Math.round(bx), top + 5 + (i % 3) * 3, 3 + (i % 2), 1, '#c8d8ff');
      }
      for (let i = 0; i < (x1 - x0) / 60; i++) {
        const fx = x0 + 20 + ((i * 53 + G.time * 6) % (x1 - x0 - 40));
        px(ctx, Math.round(fx), top + 1, 7, 2, '#e8f7ff'); px(ctx, Math.round(fx) + 1, top + 3, 5, 1, '#8ad3ff');
      }
    }

    function drawHim(ctx) {
      const near = Math.abs(P.x - HIM_X) < 130;
      const HF = G.gfx.HIM_FRAMES;
      let fr = (G.time % 3.6) > 3.45 ? HF.idle[1] : HF.idle[0];
      if ((near && state === 'play') || (state === 'meet' && meet && meet.phase === 'walk')) fr = HF.wave[Math.floor(G.time * 4) % 2];
      if (state === 'meet' && meet && meet.phase !== 'walk') fr = (G.time % 2 < 1.6) ? HF.idle[0] : HF.idle[1];
      const bob = state === 'meet' && meet && meet.phase !== 'walk' ? Math.abs(Math.sin(meet.t * 5)) * -1.5 : 0;
      ctx.fillStyle = 'rgba(40,30,90,0.35)'; ctx.fillRect(HIM_X - 6, GY - 1, 13, 2);
      G.gfx.draw(ctx, 'santa', HIM_X, GY + bob, { anchor: 'bottom', frame: fr, flip: true });
      // облачко с количеством сердечек
      if (near && state === 'play' && collected() < HEARTS.length) {
        const bx = HIM_X - 3, by = GY - 46 + Math.sin(G.time * 3) * 1.5;
        G.gfx.panel(ctx, bx, by, 34, 15, { outer: '#4a2340', border: '#ffb3cf', fill: '#ffffff', hi: null, lo: '#f3e6ee', shadow: null });
        px(ctx, HIM_X + 2, by + 14, 3, 2, '#4a2340'); px(ctx, HIM_X + 3, by + 14, 1, 1, '#ffffff');
        G.gfx.draw(ctx, 'heart', bx + 5, by + 4, { frame: Math.floor(G.time * 4) % 4 });
        G.font.draw(ctx, collected() + '/' + HEARTS.length, bx + 15, by + 4, { color: '#a8305c' });
      }
    }

    function drawPlayer(ctx) {
      if (!P.visible) return;
      if (P.blink > 0 && Math.floor(P.blink * 12) % 2 === 0) return;
      // тень на ближайшей поверхности под ногами
      let sy = 1e9;
      for (const s of solids) if (P.x > s.x && P.x < s.x + s.w && s.y >= P.y - 0.5 && s.y < sy) sy = s.y;
      for (const o of oneways) if (P.x > o.x && P.x < o.x + o.w && o.y >= P.y - 0.5 && o.y < sy) sy = o.y;
      if (sy < G.H) {
        const k = U.clamp(1 - (sy - P.y) / 70, 0.3, 1);
        ctx.fillStyle = 'rgba(40,30,90,' + (0.35 * k) + ')';
        const w = Math.round(12 * k);
        ctx.fillRect(Math.round(P.x - w / 2), Math.round(sy) - 1, w, 2);
      }
      G.gfx.draw(ctx, 'princess', Math.round(P.x), Math.round(P.y), {
        anchor: 'bottom', frame: frameFor(), flip: P.face < 0, sx: P.sx, sy: P.sy
      });
    }

    function drawHeartsWorld(ctx) {
      for (const h of hearts) {
        if (h.got) continue;
        const hy = h.y + Math.sin(t * 2.5 + h.ph) * 2;
        const pulse = 1 + 0.12 * Math.max(0, Math.sin(G.time * 5 + h.ph));
        G.gfx.glow(ctx, h.x, hy, 13, '#ff6b9d', 0.35 + 0.1 * Math.sin(G.time * 4 + h.ph));
        G.gfx.draw(ctx, 'heart', h.x, hy, { anchor: 'center', scale: 1.5 * pulse, frame: Math.floor(G.time * 4 + h.ph) % 4 });
        // бегущий блик-искорка
        const sp = (G.time * 0.7 + h.ph) % 2;
        if (sp < 0.25) { px(ctx, Math.round(h.x + 4), Math.round(hy - 6), 1, 3, '#ffffff'); px(ctx, Math.round(h.x + 3), Math.round(hy - 5), 3, 1, '#ffffff'); }
      }
    }

    function drawMeetHeart(ctx) {
      if (!(state === 'meet' && meet && meet.phase !== 'walk')) return;
      const mx = (P.x + HIM_X) / 2;
      const k = U.easeOutBack(meet.heart);
      const y = GY - 40 + Math.sin(meet.t * 3) * 2;
      G.gfx.glow(ctx, mx, y, 26, '#ff9ec4', 0.5 * meet.heart);
      G.gfx.draw(ctx, 'heart_big', mx, y, { anchor: 'center', scale: Math.max(0.01, k) * (1 + 0.08 * Math.sin(meet.t * 8)), frame: Math.floor(meet.t * 3) % 2 });
    }

    function drawWorld(ctx) {
      const cx = Math.round(camX);
      const vis = (x0, x1) => x1 > cx - 40 && x0 < cx + G.W + 40;
      ctx.save();
      ctx.translate(-cx, 0);
      // речки (под землёй — щели между участками)
      for (let i = 0; i < GROUND.length - 1; i++) {
        const a = GROUND[i][1], b = GROUND[i + 1][0];
        if (vis(a, b)) drawWater(ctx, a - 2, b + 2);
      }
      // декор позади
      for (const [x, s] of DECOR_TREES) if (vis(x - 20, x + 20)) G.gfx.draw(ctx, 'tree', x, GY + 2, { anchor: 'bottom', scale: s, frame: Math.floor(G.time * 2 + x) % 3 });
      for (const x of LAMPS) if (vis(x - 40, x + 40)) drawLamp(ctx, x);
      // финиш: большая ёлка
      if (vis(TREE_X - 30, TREE_X + 30)) {
        G.gfx.glow(ctx, TREE_X, GY - 60, 30, '#ffd56b', 0.25 + 0.08 * Math.sin(G.time * 2));
        G.gfx.draw(ctx, 'tree', TREE_X, GY + 3, { anchor: 'bottom', scale: 2, frame: Math.floor(G.time * 2.5) % 3 });
        G.gfx.draw(ctx, 'gift', TREE_X - 22, GY + 1, { anchor: 'bottom' });
        G.gfx.draw(ctx, 'gift', TREE_X + 16, GY + 1, { anchor: 'bottom', scale: 0.75 });
      }
      for (const x of SNOWMEN) if (vis(x - 10, x + 10)) G.gfx.draw(ctx, 'l1_snowman', x, GY + 1, { anchor: 'bottom' });
      // гирлянды (поверх ёлки на финише)
      for (const [a, b, sag] of GARLANDS) if (vis(a, b)) G.gfx.garland(ctx, a, b, GY - 44, sag, G.time, { step: 13, phase: a * 0.01 });
      // земля
      for (const g of groundImgs) if (vis(g.x0, g.x1)) ctx.drawImage(g.img, g.x0, GY - 3);
      // платформы
      for (const o of oneways) if (vis(o.x, o.x + o.w)) {
        if (o.type === 'floe') {
          G.gfx.glow(ctx, o.x + o.w / 2, o.y + 10, 16, '#8ad3ff', 0.18 + 0.06 * Math.sin(G.time * 3 + o.ax));
        }
        ctx.drawImage(o.img, Math.round(o.x), Math.round(o.y) + o.iy);
      }
      for (const s of solids) if (s.img && vis(s.x, s.x + s.w)) ctx.drawImage(s.img, s.x, s.y + s.iy);
      // искорки на льду
      for (const s of solids) if (s.type === 'ice' && vis(s.x, s.x + s.w)) {
        const k = (G.time * 0.9 + s.x * 0.013) % 2.2;
        if (k < 0.3) { const sx = s.x + 4 + ((s.x * 7) % 10), sy = s.y + 5; px(ctx, sx - 1, sy, 3, 1, '#ffffff'); px(ctx, sx, sy - 1, 1, 3, '#ffffff'); }
      }
      if (vis(HIM_X - 40, HIM_X + 40)) drawHim(ctx);
      drawHeartsWorld(ctx);
      drawPlayer(ctx);
      drawMeetHeart(ctx);
      for (const x of LAMPS) if (vis(x - 40, x + 40)) drawLampGlow(ctx, x);
      wfx.draw(ctx);
      ctx.restore();
    }

    function drawHint(ctx) {
      if (hintT <= 0 || state !== 'play') return;
      const h = nearestMissing();
      if (!h) return;
      const a = Math.min(1, hintT / 0.5);
      const sx = h.x - camX;
      const bob = Math.sin(G.time * 6) * 2;
      ctx.save(); ctx.globalAlpha = a;
      if (sx > 8 && sx < G.W - 8) {
        G.gfx.draw(ctx, 'arrow_down', sx, h.y - 12 + bob, { anchor: 'bottom', scale: 1.5 });
      } else {
        const left = sx < 0;
        const x = left ? 16 + bob : G.W - 16 - bob, y = U.clamp(h.y, 60, 130);
        G.gfx.glow(ctx, x, y, 12, '#ff6b9d', 0.4);
        G.gfx.draw(ctx, 'heart', x + (left ? 5 : -5), y, { anchor: 'center', frame: Math.floor(G.time * 4) % 4 });
        // треугольник-стрелка
        const tip = Math.round(left ? x - 9 : x + 9), yy = Math.round(y);
        for (let i = 0; i < 5; i++) px(ctx, left ? tip + i : tip - i, yy - i, 1, i * 2 + 1, '#ffd56b');
      }
      ctx.restore();
    }

    // Плашка-воспоминание: всплывает под HUD по центру, не мешает управлению
    function drawMemo(ctx) {
      if (!memo) return;
      const k = memo.t;
      const kin = U.clamp(k / 0.3, 0, 1);
      const kout = U.clamp((MEMO_LIFE - k) / 0.4, 0, 1);
      const a = Math.min(kin, kout);
      if (a <= 0) return;
      const tw = G.font.measure(memo.text);
      const w = tw + 30, h = 19;
      const cx = Math.round(G.W / 2);
      const y = 42 + Math.round(Math.sin(G.time * 2.4) * 1) - Math.round((1 - kout) * 6);
      const x = cx - Math.round(w / 2);
      const sc = 0.55 + 0.45 * U.easeOutBack(kin);
      const pa = ctx.globalAlpha;
      ctx.save();
      ctx.globalAlpha = pa * a;
      ctx.translate(cx, y + h / 2); ctx.scale(sc, sc); ctx.translate(-cx, -(y + h / 2));
      G.gfx.glow(ctx, cx, y + h / 2, Math.round(Math.min(w * 0.5, 70)), '#ff9ec4', 0.25);
      G.gfx.panel(ctx, x, y, w, h, 'card');
      // сердечко-значок слева и номер воспоминания точками справа
      G.gfx.draw(ctx, 'heart', x + 10, y + h / 2, { anchor: 'center', frame: Math.floor(G.time * 4) % 4 });
      G.font.draw(ctx, memo.text, x + 18, y + h / 2, { valign: 'middle', color: '#7a2950', heartColor: '#e63950' });
      for (let i = 0; i < MEMORIES.length; i++) {
        px(ctx, x + w - 7, y + 4 + i * 2, 2, 1, i < memo.n ? '#ff6b9d' : '#f1dcc6');
      }
      ctx.restore();
      ctx.globalAlpha = pa;
    }

    // Сенсорные кнопки
    function drawArrow(ctx, cx, cy, dir, col) {
      // dir: -1 влево, 1 вправо, 0 вверх
      for (let i = 0; i < 7; i++) {
        const len = 13 - i * 2;
        if (dir === 0) px(ctx, cx - (i * 2 + 1) / 2 + 0.5, cy - 3 + i, i * 2 + 1, 1, col);
        else if (dir > 0) px(ctx, cx - 3 + i, cy - len / 2 + 0.5, 1, len, col);
        else px(ctx, cx + 3 - i, cy - len / 2 + 0.5, 1, len, col);
      }
    }
    function drawPad(ctx, r, on, kind) {
      const press = on ? 1 : 0;
      const baseA = keyMode && !touch.size ? 0.45 : 1;
      ctx.save();
      ctx.globalAlpha = baseA;
      const x = Math.round(r.x), y = Math.round(r.y) + press, w = r.w, h = r.h - press;
      if (on) G.gfx.glow(ctx, x + w / 2, y + h / 2, Math.round(w * 0.75), '#ff9ec4', 0.45);
      ctx.fillStyle = on ? 'rgba(255,107,157,0.55)' : 'rgba(20,13,43,0.38)';
      ctx.fillRect(x + 3, y, w - 6, h); ctx.fillRect(x, y + 3, w, h - 6); ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = on ? 'rgba(255,230,240,0.95)' : 'rgba(255,209,227,0.55)';
      ctx.fillRect(x + 3, y, w - 6, 1); ctx.fillRect(x + 3, y + h - 1, w - 6, 1);
      ctx.fillRect(x, y + 3, 1, h - 6); ctx.fillRect(x + w - 1, y + 3, 1, h - 6);
      ctx.fillRect(x + 1, y + 1, 2, 2); ctx.fillRect(x + w - 3, y + 1, 2, 2);
      ctx.fillRect(x + 1, y + h - 3, 2, 2); ctx.fillRect(x + w - 3, y + h - 3, 2, 2);
      const col = on ? '#ffffff' : 'rgba(255,230,240,0.85)';
      const cx = Math.round(x + w / 2), cy = Math.round(y + h / 2);
      if (kind === 'jump') {
        drawArrow(ctx, cx, cy - 4, 0, col);
        drawArrow(ctx, cx, cy + 4, 0, on ? '#ffd1e3' : 'rgba(255,209,227,0.45)');
      } else {
        drawArrow(ctx, cx, cy, kind === 'left' ? -1 : 1, col);
      }
      ctx.restore();
    }
    function drawControls(ctx, inp) {
      if (state === 'meet') return;
      const r = btnRects();
      drawPad(ctx, r.left, inp.left, 'left');
      drawPad(ctx, r.right, inp.right, 'right');
      drawPad(ctx, r.jump, inp.jump, 'jump');
    }
    function heldState() {
      const k = G.input.keys;
      const s = { left: k.has('ArrowLeft') || k.has('KeyA'), right: k.has('ArrowRight') || k.has('KeyD'),
        jump: k.has('Space') || k.has('ArrowUp') || k.has('KeyW') || k.has('KeyZ') };
      touch.forEach((z) => { s[z] = true; });
      return s;
    }

    // ---------- Объект сцены ----------
    const scene = {
      // тосты ядра — над сенсорными кнопками (верх кнопок ≈ G.H - 56)
      toastY: () => G.H - 60,
      enter() { keyMode = false; reset(); G.level.begin(scene, IDX); G.audio.music('level'); },
      resize() { camX = U.clamp(camX, 0, WORLD_W - G.W); },
      restart() { reset(); },
      updatePaused(dt) { snow.update(dt); },
      update(dt) {
        if (G.level.paused) return;
        t += dt;
        updateMovers(dt);
        if (state === 'play') {
          const inp = readInput();
          updatePlayer(dt, inp);
          if (P.blink > 0) P.blink -= dt;
          if (P.y > G.H + 24) startRespawn();
          checkHearts();
          updateFinish(dt);
        } else if (state === 'respawn') {
          readInput();
          updateRespawn(dt);
        } else if (state === 'meet') {
          readInput();
          updateMeet(dt);
        }
        hintT = Math.max(0, hintT - dt);
        if (memo) { memo.t += dt; if (memo.t > MEMO_LIFE) memo = null; }
        updateFlying(dt);
        const k = 1 - Math.exp(-dt * (state === 'respawn' ? 3 : 5));
        camX = U.lerp(camX, camTarget(), k);
        snow.update(dt);
        wfx.update(dt);
        sfx.update(dt);
      },
      draw(ctx) {
        const B = bg();
        G.gfx.sky(ctx, ['#0b0820', '#1a1040', '#2e1f62', '#4b3585'], G.W, G.H, 16);
        G.gfx.drawStars(ctx, stars, G.time);
        G.gfx.moon(ctx, Math.round(G.W * 0.76 - camX * 0.02), 38, 11);
        drawTiled(ctx, B.mountains, 0.1, 62);
        drawTiled(ctx, B.hills, 0.25, 106);
        drawTiled(ctx, B.pines, 0.5, 116);
        drawWorld(ctx);
        snow.draw(ctx);
        drawHint(ctx);
        // летящие в HUD сердечки
        for (const f of flying) {
          const p = flyPos(f);
          G.gfx.glow(ctx, p.x, p.y, 8, '#ff9ec4', 0.4);
          G.gfx.draw(ctx, 'heart', p.x, p.y, { anchor: 'center', scale: p.s, frame: Math.floor(G.time * 8) % 4 });
        }
        drawControls(ctx, heldState());
        drawMemo(ctx);
        G.ui.hud(ctx, { title: lv.title, hearts: hudHearts, target: lv.target });
        sfx.draw(ctx);
      },
      pointerDown(p) {
        if (state === 'meet') return;
        const z = zoneAt(p);
        if (!z) return;
        touch.set(p.id, z);
        keyMode = false;
        if (z === 'jump') jumpTap = true;
      },
      pointerMove(p) {
        const z = touch.get(p.id);
        if (!z || z === 'jump') return;
        // палец скользит между ◀ и ▶
        const nz = zoneAt(p);
        if (nz === 'left' || nz === 'right') touch.set(p.id, nz);
      },
      pointerUp(p) { touch.delete(p.id); }
    };
    // отладка/автотест
    scene._debug = { get P() { return P; }, get hearts() { return hearts; }, get state() { return state; }, get camX() { return camX; },
      get hud() { return hudHearts; }, get memo() { return memo; }, MEMORIES, movers, touch, HEARTS, HIM_X, CHECKPOINTS, get lastCP() { return lastCP; } };
    return scene;
  });
})();
