// Уровень 3 «Сердцепад» — Принцесса с корзинкой ловит падающие сердечки на ночном катке.
// Хорошее: сердечко +1, золотая монетка +2 («в копилку на Египет»), мандарин +1, гантелька — корзинка шире на 6 с.
// Плохое: снежок/сосулька — корзинка «замерзает» на 0.6 с (сердечки не отнимаются).
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;
  const IDX = 2;

  // ---------- Спрайты предметов (10–12 px) ----------
  const HEART_MASK = [
    '.xxx...xxx.',
    'xrrrx.xrrrx',
    'xrwrrxrrrrx',
    'xrwrrrrrrRx',
    'xrrrrrrrrRx',
    '.xrrrrrrRx.',
    '..xrrrrRx..',
    '...xrrRx...',
    '....xRx....',
    '.....x.....'
  ];
  // второй кадр — блик чуть смещён (мерцание)
  const HEART_MASK2 = HEART_MASK.map((r, i) => (i === 2 ? 'xrrwrxrrrrx' : i === 3 ? 'xrrrrrrrrRx' : i === 1 ? 'xrwrx.xrrrx' : r));
  G.gfx.defineSprite('l3_heart', {
    palette: { x: '#5a1030', r: '#ff4f7e', R: '#c8284f', w: '#ffffff' },
    frames: [HEART_MASK, HEART_MASK2]
  });
  // Золотая монетка «в копилку на Египет» 11×11: ободок, пирамидка-чекан в центре,
  // кадры 0–3 — блик пробегает по диагонали, кадр 4 — без блика
  const COIN = [
    '...xxxxx...',
    '.xxyyyyyxx.',
    '.xyoooooOx.',
    'xyooodoooOx',
    'xyoodddooOx',
    'xyodddddoOx',
    'xyOOOOOOOOx',
    'xyooooooOOx',
    '.xoooooOOx.',
    '.xxOOOOOxx.',
    '...xxxxx...'
  ];
  function coinFrame(k) {
    if (k > 3) return COIN;
    const s = 3 + k * 3; // диагональ x+y = s (и соседняя потоньше)
    return COIN.map((row, y) => row.split('').map((ch, x) => {
      if (ch === '.' || ch === 'x') return ch;
      if (x + y === s) return 'w';
      if (x + y === s + 1) return 'W';
      return ch;
    }).join(''));
  }
  G.gfx.defineSprite('l3_coin', {
    palette: { x: '#5a3008', y: '#fff1b0', o: '#ffd56b', O: '#e09a20', d: '#b8741a', w: '#ffffff', W: '#fff6d0' },
    frames: [0, 1, 2, 3, 4].map(coinFrame)
  });
  G.gfx.defineSprite('l3_mandarin', {
    palette: { x: '#5a2a08', o: '#ffa030', O: '#e06a10', w: '#ffe0a0', g: '#7fe3c4', G: '#3fa37a' },
    frames: [[
      '......gg...',
      '....xgGx...',
      '..xxooxxx..',
      '.xoowoooOx.',
      'xoowoooooOx',
      'xoooooooOOx',
      'xoooooooOOx',
      'xooooooOOOx',
      '.xoooooOOx.',
      '..xOOOOOx..',
      '...xxxxx...'
    ]]
  });
  G.gfx.defineSprite('l3_dumbbell', {
    palette: { x: '#2a1838', D: '#ff6b9d', d: '#b8396a', h: '#e8e4f7', H: '#8f87b8', w: '#ffd1e3' },
    frames: [[
      '.xx......xx.',
      'xwDx....xwDx',
      'xDdxxxxxxDdx',
      'xDdhhhhhhDdx',
      'xDdHHHHHHDdx',
      'xDdxxxxxxDdx',
      'xDDx....xDDx',
      '.xx......xx.'
    ]]
  });
  G.gfx.defineSprite('l3_snowball', {
    palette: { x: '#2a3a6a', w: '#f4f0ff', W: '#ffffff', s: '#c8d4f0', S: '#8fa4d0', e: '#2a3a6a' },
    frames: [[
      '...xxxx...',
      '.xxwwwsxx.',
      '.xwwwwwsx.',
      'xwwWwwwssx',
      'xwWewwesSx',
      'xwwwwwsssx',
      'xswweesssx',
      '.xsssssSx.',
      '.xxsSSSxx.',
      '...xxxx...'
    ]]
  });
  G.gfx.defineSprite('l3_icicle', {
    palette: { x: '#1d3a5c', w: '#ffffff', i: '#bfe8ff', I: '#6fb6ea' },
    frames: [[
      'xxxxxxx',
      'xwwiiIx',
      'xwiiiIx',
      '.xwiIx.',
      '.xwiIx.',
      '.xwiIx.',
      '..xix..',
      '..xIx..',
      '..xIx..',
      '...x...'
    ]]
  });

  // Типы предметов
  const KINDS = {
    heart: { sprite: 'l3_heart', good: true, pts: 1, glow: '#ff9ec4', sway: 6 },
    gold: { sprite: 'l3_coin', good: true, pts: 2, glow: '#ffd56b', sway: 5 },
    mandarin: { sprite: 'l3_mandarin', good: true, pts: 1, glow: '#ffb347', sway: 3 },
    dumbbell: { sprite: 'l3_dumbbell', good: true, pts: 0, glow: '#ff9ec4', sway: 4 },
    snowball: { sprite: 'l3_snowball', good: false, pts: 0, glow: '#8ad3ff', sway: 0 },
    icicle: { sprite: 'l3_icicle', good: false, pts: 0, glow: '#8ad3ff', sway: 0 }
  };

  G.registerScene('level3', function () {
    const lv = G.LEVELS[IDX];
    const TARGET = lv.target;
    const GROUND = 187;          // линия льда под ногами Принцессы
    const RIM = GROUND - 8;      // верх корзинки (линия ловли)
    const BASKET_W = 22, BASKET_WIDE = 36;
    const FROZEN_T = 0.6, WIDE_T = 6;

    const snow = G.fx.snowLayer({ count: 55, wind: 3 });
    let stars = [];
    let bg = null;               // кэш статичного фона (дома, бортик, лёд)
    let bgW = 0;
    let t = 0;

    // состояние игры (сбрасывается в reset)
    let state, elapsed, spawnT, items, flyers, hearts, caught, spawned, badCount, lastBad;
    let lastGold, lastBell, partyT, partyAcc, firstBadShown, halfShown;
    const hero = { x: 0, vx: 0, target: 0, walkT: 0, flip: false, frozen: 0, wide: 0, bounce: 0, blinkT: 0 };
    let drag = null;             // {id, off}

    function reset() {
      state = 'play';
      elapsed = 0; spawnT = 1.2;
      items = []; flyers = [];
      hearts = 0; caught = 0; spawned = 0; badCount = 0; lastBad = true;
      lastGold = -99; lastBell = -99; partyT = 0; partyAcc = 0; firstBadShown = false; halfShown = false;
      hero.x = hero.target = Math.round(G.W / 2); hero.vx = 0; hero.walkT = 0;
      hero.frozen = 0; hero.wide = 0; hero.bounce = 0; hero.flip = false;
      drag = null;
      G.fx.clear();
      G.ui.hudReset();
    }

    // ---------- Фон ----------
    function buildBg() {
      bgW = G.W;
      bg = G.gfx.makeCanvas(G.W, G.H);
      const c = bg.getContext('2d');
      const r = U.seeded(33);
      // дальние дома с окошками
      let x = -6;
      while (x < G.W + 10) {
        const w = 22 + Math.floor(r() * 26);
        const h = 26 + Math.floor(r() * 30);
        const top = 152 - h;
        c.fillStyle = r() < 0.5 ? '#171036' : '#1c1446';
        c.fillRect(x, top, w, h);
        // крыша-треугольник или плоская со снегом
        if (r() < 0.55) {
          for (let i = 0; i < Math.ceil(w / 2); i++) {
            c.fillRect(x + i, top - Math.min(i, w - i) / 2, 1, 1 + Math.min(i, w - i) / 2);
            c.fillRect(x + w - 1 - i, top - Math.min(i, w - i) / 2, 1, 1 + Math.min(i, w - i) / 2);
          }
          c.fillStyle = '#c8c3e6';
          for (let i = 0; i < w; i++) c.fillRect(x + i, Math.round(top - Math.min(i, w - 1 - i) / 2) - 1, 1, 1);
        } else {
          c.fillStyle = '#c8c3e6';
          c.fillRect(x, top - 1, w, 2);
          c.fillStyle = '#e8e4f7';
          c.fillRect(x + 1, top - 2, w - 2, 1);
        }
        // окна
        for (let wy = top + 5; wy < 146; wy += 8) {
          for (let wx = x + 4; wx < x + w - 5; wx += 7) {
            const v = r();
            if (v < 0.42) {
              c.fillStyle = v < 0.2 ? '#ffd56b' : '#ffb347';
              c.globalAlpha = 0.6;
              c.fillRect(wx, wy, 3, 4);
              c.globalAlpha = 0.12;
              c.fillRect(wx - 1, wy - 1, 5, 6);
              c.globalAlpha = 1;
            } else {
              c.fillStyle = '#2c2266';
              c.fillRect(wx, wy, 3, 4);
            }
          }
        }
        x += w + 2 + Math.floor(r() * 6);
      }
      // сугробы за бортиком
      c.fillStyle = '#b9b2dc';
      for (let i = 0; i < G.W; i += 2) {
        const yy = Math.round(149 + Math.sin(i * 0.07) * 2 + Math.sin(i * 0.19 + 1) * 1);
        c.fillRect(i, yy, 2, 160 - yy);
      }
      // лёд катка
      const iceTop = 157;
      const bands = ['#7aa6d8', '#80acdc', '#86b2e0', '#8cb8e3', '#93bee6', '#9ac4e9'];
      for (let y = iceTop; y < G.H; y++) {
        const k = Math.min(bands.length - 1, Math.floor((y - iceTop) / 7));
        c.fillStyle = bands[k];
        c.fillRect(0, y, G.W, 1);
      }
      // царапины от коньков
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 9; i++) {
        const cx = r() * G.W, cy = 164 + r() * 30, len = 14 + r() * 26, a = (r() - 0.5) * 0.25;
        for (let k = 0; k < len; k++) c.fillRect(Math.round(cx + k), Math.round(cy + k * a + Math.sin(k * 0.15) * 2), 1, 1);
      }
      // бортик катка
      c.fillStyle = '#2a1d5e';
      c.fillRect(0, 150, G.W, 8);
      c.fillStyle = '#f4f0ff';
      c.fillRect(0, 151, G.W, 5);
      c.fillStyle = '#ff6b9d';
      c.fillRect(0, 153, G.W, 1);
      c.fillStyle = '#c8c3e6';
      c.fillRect(0, 155, G.W, 1);
      for (let i = 6; i < G.W; i += 28) { c.fillStyle = '#c8c3e6'; c.fillRect(i, 151, 1, 5); }
      // снег на бортике
      c.fillStyle = '#ffffff';
      for (let i = 0; i < G.W; i += 1) if (Math.sin(i * 0.5) + Math.sin(i * 0.13) > 0.3) c.fillRect(i, 150, 1, 1);
      c.fillStyle = 'rgba(20,13,43,0.25)';
      c.fillRect(0, 158, G.W, 2);
    }

    function lamps() { return [Math.round(G.W * 0.13), Math.round(G.W * 0.87)]; }

    function drawLamp(ctx, x) {
      // столб
      ctx.fillStyle = '#140d2b';
      ctx.fillRect(x - 1, 100, 3, 52);
      ctx.fillRect(x - 3, 148, 7, 4);
      ctx.fillStyle = '#3b2c6e';
      ctx.fillRect(x, 101, 1, 47);
      // фонарь
      ctx.fillStyle = '#140d2b';
      ctx.fillRect(x - 4, 90, 9, 2);
      ctx.fillRect(x - 3, 92, 7, 8);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x - 2, 93, 5, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, 94, 1, 3);
      ctx.fillStyle = '#f4f0ff';
      ctx.fillRect(x - 4, 89, 9, 1);
    }

    function drawBackground(ctx) {
      if (!bg || bgW !== G.W) buildBg();
      G.gfx.sky(ctx, ['#0b0820', '#1d1446', '#3a2a74'], G.W, 152, 13);
      G.gfx.drawStars(ctx, stars, t);
      G.gfx.moon(ctx, Math.round(G.W * 0.7), 30, 8);
      ctx.drawImage(bg, 0, 0);
      const cx = Math.round(G.W / 2);
      const [l1, l2] = lamps();
      // тёплое свечение фонарей и ёлки
      const pulse = 0.05 * Math.sin(t * 2);
      G.gfx.glow(ctx, l1, 96, 26, '#ffb347', 0.4 + pulse);
      G.gfx.glow(ctx, l2, 96, 26, '#ffb347', 0.4 - pulse);
      G.gfx.glow(ctx, cx, 120, 44, '#ffd56b', 0.22);
      // отражения на льду
      G.gfx.glow(ctx, l1, 176, 14, '#ffd56b', 0.25);
      G.gfx.glow(ctx, l2, 176, 14, '#ffd56b', 0.25);
      G.gfx.glow(ctx, cx, 172, 22, '#7fe3c4', 0.18);
      // ёлка
      G.gfx.draw(ctx, 'tree', cx, 152, { anchor: 'bottom', scale: 2, frame: Math.floor(t * 1.5) % 3 });
      G.gfx.glow(ctx, cx, 92, 10, '#ffd56b', 0.5 + 0.2 * Math.sin(t * 3));
      // гирлянды от фонарей к ёлке
      drawLamp(ctx, l1); drawLamp(ctx, l2);
      G.gfx.garland(ctx, l1 + 4, cx - 10, 92, 18, t, { step: 12 });
      G.gfx.garland(ctx, cx + 10, l2 - 4, 92, 18, t, { step: 12, phase: 2 });
      // крайние гирлянды за экран
      G.gfx.garland(ctx, -8, l1 - 4, 84, 10, t, { step: 12, phase: 4 });
      G.gfx.garland(ctx, l2 + 4, G.W + 8, 84, 10, t, { step: 12, phase: 1 });
    }

    // ---------- Корзинка ----------
    function basketW() {
      if (hero.wide <= 0) return BASKET_W;
      const grow = U.clamp((WIDE_T - hero.wide) / 0.25, 0, 1); // плавное расширение
      const shrink = U.clamp(hero.wide / 0.25, 0, 1);
      return Math.round(BASKET_W + (BASKET_WIDE - BASKET_W) * Math.min(U.easeOutBack(grow), shrink));
    }

    function drawBasket(ctx, cx, w, hop) {
      const fr = hero.frozen > 0;
      const C = fr
        ? { o: '#1d3a5c', a: '#bfe8ff', b: '#6fb6ea', l: '#ffffff', rim: '#8ad3ff' }
        : { o: '#3a1f14', a: '#d49250', b: '#9a6230', l: '#f0bd7a', rim: '#b8743a' };
      const sq = hero.bounce > 0.5 ? 1 : 0;   // «пружинка» при поимке
      const y0 = RIM + sq - (hop || 0);
      const h = 4 - sq;                       // плетёное тело (ножки и ботиночки остаются видны)
      const x0 = Math.round(cx - w / 2);
      // тело (сужается книзу)
      for (let j = 0; j < h; j++) {
        const inset = j >= h - 2 ? 1 : 0;
        const xa = x0 + inset, wa = w - inset * 2, yy = y0 + 2 + j;
        ctx.fillStyle = C.o;
        ctx.fillRect(xa - 1, yy, wa + 2, 1);
        for (let i = 0; i < wa; i++) {
          ctx.fillStyle = ((i >> 1) + j) % 2 === 0 ? C.a : C.b;
          ctx.fillRect(xa + i, yy, 1, 1);
        }
      }
      ctx.fillStyle = C.o;
      ctx.fillRect(x0 + 1, y0 + 2 + h, w - 2, 1);
      // ободок
      ctx.fillStyle = C.o;
      ctx.fillRect(x0 - 2, y0 - 1, w + 4, 3);
      ctx.fillStyle = hero.wide > 0 && !fr ? (hero.wide < 1.5 && Math.floor(t * 8) % 2 ? C.rim : '#ffd56b') : C.rim;
      ctx.fillRect(x0 - 1, y0, w + 2, 1);
      ctx.fillStyle = C.l;
      for (let i = 1; i < w; i += 3) ctx.fillRect(x0 + i, y0, 1, 1);
      // бантик
      if (!fr) {
        const bx = Math.round(cx);
        ctx.fillStyle = '#3b0f2a';
        ctx.fillRect(bx - 4, y0 + 2, 9, 4);
        ctx.fillStyle = '#ff6b9d';
        ctx.fillRect(bx - 3, y0 + 3, 3, 2); ctx.fillRect(bx + 1, y0 + 3, 3, 2);
        ctx.fillStyle = '#ffd1e3';
        ctx.fillRect(bx, y0 + 3, 1, 2);
      } else {
        // сосульки снизу
        ctx.fillStyle = '#e8f8ff';
        for (let i = 2; i < w - 2; i += 4) ctx.fillRect(x0 + i, y0 + 3 + h, 1, 1 + ((i >> 2) % 2));
      }
      // ладошки по краям
      ctx.fillStyle = '#1a1226';
      ctx.fillRect(x0 - 4, y0 - 1, 4, 4); ctx.fillRect(x0 + w, y0 - 1, 4, 4);
      ctx.fillStyle = '#ffe4d6';
      ctx.fillRect(x0 - 3, y0, 2, 2); ctx.fillRect(x0 + w + 1, y0, 2, 2);
    }

    // ---------- Предметы ----------
    function fallTime(it) { return (RIM - it.y) / it.vy; }

    // Можно ли поставить предмет kindGood в x так, чтобы не было неизбежной ловушки
    function safeSpot(x, good, vy) {
      const tNew = (RIM + 12) / vy;
      const dx = BASKET_WIDE / 2 + 18;
      for (const it of items) {
        if (it.done) continue;
        if (KINDS[it.kind].good === good) continue;
        if (Math.abs(fallTime(it) - tNew) < 1.4 && Math.abs(it.x0 - x) < dx) return false;
      }
      return true;
    }

    function pickGood() {
      const r = Math.random();
      if (elapsed - lastGold > 12 && r < 0.08) return 'gold';
      if (hero.wide <= 0 && elapsed - lastBell > 16 && elapsed > 10 && r > 0.9) return 'dumbbell';
      if (r < 0.32) return 'mandarin';
      return 'heart';
    }

    function spawn() {
      const k = U.easeInOutQuad(U.clamp(elapsed / 75, 0, 1));
      const vy = U.lerp(32, 50, k) * U.rand(0.94, 1.06);
      // плохой предмет: не чаще 25%, не два подряд, не в первые 7 с
      let bad = elapsed > 6 && !lastBad && (badCount + 1) / (spawned + 1) <= 0.25 && Math.random() < 0.5;
      let kind = bad ? (Math.random() < 0.65 ? 'snowball' : 'icicle') : pickGood();
      // гантелька «Сила качалки» — хотя бы одна за уровень, ближе к середине
      if (!bad && hero.wide <= 0 && lastBell < 0 && elapsed > 22) kind = 'dumbbell';
      const m = 14;
      let x = null;
      for (let tries = 0; tries < 10; tries++) {
        let cx;
        if (spawned < 3) cx = U.clamp(hero.x + U.rand(-50, 50), m, G.W - m); // первые — поближе
        else cx = U.rand(m, G.W - m);
        if (safeSpot(cx, !bad, vy * (kind === 'icicle' ? 1.15 : 1))) { x = cx; break; }
      }
      if (x == null) {
        if (bad) { bad = false; kind = 'heart'; x = U.rand(m, G.W - m); if (!safeSpot(x, true, vy)) return; } else return;
      }
      const K = KINDS[kind];
      items.push({
        kind, x0: x, x, y: -10, vy: vy * (kind === 'icicle' ? 1.15 : 1), t: 0, ph: U.rand(0, 6.28),
        sway: K.sway, spin: U.rand(-1, 1) < 0 ? -1 : 1, done: false, landT: 0, sparkT: 0
      });
      spawned++;
      if (bad) badCount++;
      lastBad = bad;
      if (kind === 'gold') lastGold = elapsed;
      if (kind === 'dumbbell') lastBell = elapsed;
    }

    function itemRot(it) {
      if (it.kind === 'mandarin') return Math.sin(it.t * 2 + it.ph) * 0.5;
      if (it.kind === 'snowball') return it.t * 3 * it.spin;
      if (it.kind === 'icicle') return Math.sin(it.t * 9) * 0.06;
      if (it.kind === 'dumbbell') return Math.sin(it.t * 3 + it.ph) * 0.45;
      return Math.sin(it.t * 3.2 + it.ph) * 0.3;
    }

    function catchItem(it) {
      const K = KINDS[it.kind];
      it.done = true;
      hero.bounce = 1;
      const bx = it.x, by = RIM - 4;
      if (!K.good) {
        hero.frozen = FROZEN_T;
        G.audio.sfx('bad');
        G.fx.shake(2, 0.25);
        G.fx.burst(bx, by, { kind: 'snow', count: 14, colors: ['#ffffff', '#bfe8ff', '#8ad3ff'] });
        G.fx.text(U.clamp(bx, 20, G.W - 20), by - 10, 'Брр!', { color: '#bfe8ff', outline: '#1d3a5c' });
        if (!firstBadShown) { firstBadShown = true; G.fx.text(G.W / 2, 62, 'Снежки только морозят — сердечки целы ♥', { color: '#bfe8ff', outline: '#1d3a5c', life: 2.6, rise: 8 }); }
        return;
      }
      if (it.kind === 'dumbbell') {
        hero.wide = WIDE_T;
        G.audio.sfx('unlock');
        G.fx.burst(bx, by, { kind: 'sparkle', count: 18 });
        G.fx.text(U.clamp(hero.x, 80, G.W - 80), RIM - 34, 'Го делать болгарские выпады!', { color: '#ffd56b', outline: '#5a1030', life: 1.6, rise: 14 });
        return;
      }
      caught += K.pts;
      G.audio.sfx('heart');
      G.fx.burst(bx, by, { kind: 'hearts', count: it.kind === 'gold' ? 12 : 7, colors: it.kind === 'gold' ? ['#ffd56b', '#ffe9a8', '#ffb347'] : undefined });
      if (it.kind === 'gold') G.fx.burst(bx, by, { kind: 'sparkle', count: 12 });
      if (it.kind === 'gold') {
        G.fx.text(U.clamp(bx, 82, G.W - 82), by - 26, '+2 — в копилку на Египет!', { color: '#ffd56b', outline: '#5a3008', life: 1.9, rise: 16 });
      } else {
        G.fx.text(U.clamp(bx, 14, G.W - 14), by - 12, '+' + K.pts, { color: it.kind === 'mandarin' ? '#ffb347' : '#ff9ec4' });
      }
      for (let i = 0; i < K.pts; i++) {
        flyers.push({ sx: bx, sy: by, t: -i * 0.12, dur: 0.65, gold: it.kind === 'gold', side: U.rand(-1, 1) });
      }
    }

    // ---------- Обновление ----------
    function updateHero(dt) {
      const keys = G.input.keys;
      const dir = ((keys.has('ArrowRight') || keys.has('KeyD')) ? 1 : 0) - ((keys.has('ArrowLeft') || keys.has('KeyA')) ? 1 : 0);
      if (dir) { hero.target = hero.x + dir * 40; drag = null; hero.keyed = true; }
      else if (hero.keyed && !drag) { hero.target = hero.x; hero.keyed = false; }
      const m = 14;
      hero.target = U.clamp(hero.target, m, G.W - m);
      const maxV = hero.frozen > 0 ? 50 : 240;
      const want = U.clamp((hero.target - hero.x) * 11, -maxV, maxV);
      hero.vx = U.approach(hero.vx, want, 2200 * dt);
      hero.x = U.clamp(hero.x + hero.vx * dt, m, G.W - m);
      if (Math.abs(hero.vx) > 10) { hero.walkT += Math.abs(hero.vx) * dt / 10; hero.flip = hero.vx < 0; }
      hero.frozen = Math.max(0, hero.frozen - dt);
      hero.wide = Math.max(0, hero.wide - dt);
      hero.bounce = Math.max(0, hero.bounce - dt * 5);
    }

    function updateItems(dt) {
      const half = basketW() / 2;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.t += dt;
        if (it.done) { items.splice(i, 1); continue; }
        if (it.landT > 0) { // упал на лёд — тает
          it.landT += dt;
          if (it.landT > 0.7) items.splice(i, 1);
          continue;
        }
        const prevY = it.y;
        it.y += it.vy * dt;
        it.x = U.clamp(it.x0 + Math.sin(it.t * 1.7 + it.ph) * it.sway, 6, G.W - 6);
        // искорки-след у хороших
        if (KINDS[it.kind].good) {
          it.sparkT += dt;
          if (it.sparkT > 0.16) {
            it.sparkT = 0;
            G.fx.burst(it.x + U.rand(-2, 2), it.y - 5, { kind: 'sparkle', count: 1, speed: 0.15, life: 0.5,
              colors: it.kind === 'gold' ? ['#ffd56b', '#fff6c8'] : ['#ffd1e3', '#ffffff'] });
          }
        }
        // ловля: низ предмета пересекает линию ободка
        const bottom = it.y + 4, pb = prevY + 4;
        if (state === 'play' && bottom >= RIM - 1 && pb <= RIM + 5 && Math.abs(it.x - hero.x) <= half + 3) {
          if (hero.frozen > 0 && KINDS[it.kind].good) {
            // замёрзшая корзинка: хорошее отскакивает и падает дальше
            if (!it.bounced) { it.bounced = true; it.x0 += it.x < hero.x ? -half - 6 : half + 6; G.audio.sfx('pop'); }
          } else if (!it.bounced) {
            catchItem(it);
            items.splice(i, 1);
            continue;
          }
        }
        if (it.y >= GROUND - 4) { // мимо — без штрафа
          it.y = GROUND - 4;
          it.landT = 0.0001;
          if (!KINDS[it.kind].good) G.fx.burst(it.x, GROUND - 3, { kind: 'snow', count: 6, speed: 0.6 });
          else G.fx.burst(it.x, GROUND - 4, { kind: 'sparkle', count: 4, speed: 0.4 });
        }
      }
    }

    function updateFlyers(dt) {
      for (let i = flyers.length - 1; i >= 0; i--) {
        const f = flyers[i];
        f.t += dt;
        if (f.t >= f.dur) {
          flyers.splice(i, 1);
          hearts = Math.min(TARGET, hearts + 1);
          G.audio.sfx('pop');
          G.fx.burst(G.ui.HUD_HEART.x, G.ui.HUD_HEART.y, { kind: 'sparkle', count: 6, speed: 0.6 });
          if (hearts === Math.ceil(TARGET / 2) && !halfShown) { halfShown = true; G.fx.text(G.W / 2, 62, 'Уже половина! Ты умничка ♥', { color: '#ffd1e3', outline: '#5a1030', life: 2.4, rise: 8 }); }
        }
      }
    }

    function startParty() {
      state = 'party';
      partyT = 0;
      for (const it of items) {
        if (it.landT > 0) continue;
        G.fx.burst(it.x, it.y, { kind: 'sparkle', count: 5, speed: 0.5 });
      }
      items = [];
      G.fx.text(G.W / 2, 70, 'Ура! Все сердечки!', { color: '#ffd56b', outline: '#5a1030', scale: 2, life: 2.2, rise: 10 });
      G.audio.sfx('match');
    }

    const scene = {
      enter() {
        stars = G.gfx.makeStars(46, G.W, 80, 11);
        reset();
        G.level.begin(scene, IDX);
        G.audio.music('level');
      },
      resize() {
        stars = G.gfx.makeStars(46, G.W, 80, 11);
        hero.x = U.clamp(hero.x, 14, G.W - 14);
        hero.target = U.clamp(hero.target, 14, G.W - 14);
      },
      restart() { reset(); },
      // для автотестов в консоли
      _dbg() { return { items, hero, hearts, caught, state, elapsed, spawned, badCount, RIM, basketW: basketW() }; },
      updatePaused(dt) { t += dt; snow.update(dt); },
      update(dt) {
        if (G.level.paused) return;
        t += dt;
        snow.update(dt);
        G.fx.update(dt);
        updateHero(dt);
        if (state === 'play') {
          elapsed += dt;
          if (caught < TARGET) {
            spawnT -= dt;
            if (spawnT <= 0) {
              spawn();
              const k = U.clamp(elapsed / 75, 0, 1);
              spawnT = U.lerp(3.8, 2.4, k) * U.rand(0.85, 1.15);
            }
          }
          updateItems(dt);
          updateFlyers(dt);
          if (hearts >= TARGET && flyers.length === 0) startParty();
        } else if (state === 'party') {
          partyT += dt;
          partyAcc += dt;
          if (partyAcc > 0.35 && partyT < 1.8) {
            partyAcc = 0;
            G.fx.burst(U.rand(30, G.W - 30), U.rand(40, 90), { kind: 'confetti', count: 22 });
            G.fx.burst(hero.x, RIM - 26, { kind: 'hearts', count: 5 });
          }
          if (partyT > 2.3) {
            state = 'done';
            G.level.complete(IDX, TARGET);
          }
        }
      },

      draw(ctx) {
        drawBackground(ctx);
        // тени предметов на льду (растут по мере приближения)
        for (const it of items) {
          const k = U.clamp(it.y / GROUND, 0, 1);
          const w = Math.round(2 + k * 7);
          ctx.globalAlpha = it.landT > 0 ? Math.max(0, 0.35 * (1 - it.landT / 0.7)) : 0.12 + k * 0.25;
          ctx.fillStyle = '#2a1d5e';
          ctx.fillRect(Math.round(it.x - w / 2), GROUND - 1, w, 2);
          ctx.globalAlpha = 1;
        }
        // Принцесса: тень, отражение на льду
        const happy = state !== 'play';
        const PF = G.gfx.PRINCESS_FRAMES;
        let frame;
        if (happy) frame = PF.happy;
        else if (Math.abs(hero.vx) > 10) frame = PF.walk[Math.floor(hero.walkT) % 4];
        else frame = (t % 3.2 < 0.14) ? PF.idle[1] : PF.idle[0];
        const hop = happy ? Math.round(Math.abs(Math.sin(partyT * 7)) * 5) : 0;
        const px = Math.round(hero.x), py = GROUND - hop;
        ctx.fillStyle = 'rgba(30,20,70,0.35)';
        ctx.fillRect(px - 8, GROUND - 1, 17, 2);
        ctx.fillRect(px - 6, GROUND + 1, 13, 1);
        ctx.save();
        ctx.translate(0, GROUND * 2 + 2);
        ctx.scale(1, -1);
        G.gfx.draw(ctx, 'princess', px, py, { anchor: 'bottom', frame, flip: hero.flip, alpha: 0.16 });
        ctx.restore();
        G.gfx.glow(ctx, px, GROUND - 12, 20, hero.frozen > 0 ? '#8ad3ff' : '#ffd1e3', 0.22);
        if (hero.wide > 0) G.gfx.glow(ctx, px, RIM, 24, '#ffd56b', 0.3);
        G.gfx.draw(ctx, 'princess', px, py, { anchor: 'bottom', frame, flip: hero.flip });
        if (hero.frozen > 0) {
          G.gfx.draw(ctx, 'princess', px, py, { anchor: 'bottom', frame, flip: hero.flip, silhouette: '#8ad3ff', alpha: 0.35 * Math.min(1, hero.frozen / 0.2) });
        }
        drawBasket(ctx, px, basketW(), hop + (happy ? 20 : 0)); // в празднике — корзинка над головой
        if (hero.frozen > 0 && Math.floor(t * 10) % 2 === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + U.randInt(-10, 10), RIM + U.randInt(-2, 6), 1, 1);
        }

        // падающие предметы
        for (const it of items) {
          const K = KINDS[it.kind];
          const a = it.landT > 0 ? Math.max(0, 1 - it.landT / 0.7) : 1;
          G.gfx.glow(ctx, it.x, it.y, it.kind === 'gold' ? 14 : 11, K.glow, (it.kind === 'gold' ? 0.6 : 0.45) * a);
          const sq = it.landT > 0 ? 1 - Math.min(0.5, it.landT) : 1;
          if (it.kind === 'gold') {
            // монетка медленно вращается, по ней пробегает блик
            const f = Math.floor(it.t * 9 + it.ph) % 11;
            const spin = it.landT > 0 ? 1 : 0.3 + 0.7 * Math.abs(Math.cos(it.t * 2.2 + it.ph));
            G.gfx.draw(ctx, K.sprite, it.x, it.y, { anchor: 'center', alpha: a, sx: spin, sy: sq, frame: f < 4 ? f : 4 });
            if (it.landT <= 0 && (it.t * 1.3 + it.ph) % 1.6 < 0.18) { // искорка-звёздочка
              ctx.fillStyle = '#ffffff';
              const gx = Math.round(it.x + 4), gy = Math.round(it.y - 5);
              ctx.fillRect(gx - 1, gy, 3, 1); ctx.fillRect(gx, gy - 1, 1, 3);
            }
            continue;
          }
          G.gfx.draw(ctx, K.sprite, it.x, it.y, {
            anchor: 'center', rot: it.landT > 0 ? 0 : itemRot(it), alpha: a, sy: sq,
            frame: Math.floor(it.t * 3 + it.ph) % 2
          });
        }

        snow.draw(ctx);
        G.fx.draw(ctx);

        // летящие в HUD сердечки
        for (const f of flyers) {
          if (f.t < 0) continue;
          const k = U.easeInOutQuad(U.clamp(f.t / f.dur, 0, 1));
          const tx = G.ui.HUD_HEART.x, ty = G.ui.HUD_HEART.y;
          const cx = (f.sx + tx) / 2 + f.side * 30, cy = Math.min(f.sy, ty) - 30;
          const x = (1 - k) * (1 - k) * f.sx + 2 * (1 - k) * k * cx + k * k * tx;
          const y = (1 - k) * (1 - k) * f.sy + 2 * (1 - k) * k * cy + k * k * ty;
          G.gfx.glow(ctx, x, y, 7, f.gold ? '#ffd56b' : '#ff9ec4', 0.4);
          G.gfx.draw(ctx, 'heart', x, y, { anchor: 'center', scale: 1.4 - k * 0.4, frame: Math.floor(G.time * 8) % 4 });
        }

        G.ui.hud(ctx, { title: lv.title, hearts, target: TARGET });
      },

      // Палец в любом месте: если коснулись рядом с Принцессой — тянем её относительно,
      // иначе она бежит к x пальца и дальше следует за ним.
      pointerDown(p) {
        const off = hero.x - p.x;
        drag = { id: p.id, off: Math.abs(off) < 34 ? off : 0 };
        hero.target = U.clamp(p.x + drag.off, 14, G.W - 14);
        hero.keyed = false;
      },
      pointerMove(p) {
        if (!drag || drag.id !== p.id) return;
        hero.target = U.clamp(p.x + drag.off, 14, G.W - 14);
      },
      pointerUp(p) {
        if (drag && drag.id === p.id) drag = null;
      }
    };
    return scene;
  });
})();
