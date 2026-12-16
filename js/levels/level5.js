// Уровень 5 «Последнее испытание» — рисовалка: нарисуй сердечко пальцем.
// Рисунок хранится векторно (штрихи) и рендерится в оффскрин-канвас в реальных device-пикселях,
// поэтому при ресайзе он перерисовывается чётко, а в PNG экспортируется в хорошем качестве.
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;
  const IDX = 4;

  const COLORS = [
    { name: 'красный', c: '#e63950' },
    { name: 'розовый', c: '#ff6b9d' },
    { name: 'малиновый', c: '#c2185b' },
    { name: 'фиолетовый', c: '#8e44c9' },
    { name: 'голубой', c: '#4fb3f0' },
    { name: 'золотой', c: '#ffbf2e' },
    { name: 'мятный', c: '#3fcf9c' },
    { name: 'чёрный', c: '#1d1424' }
  ];
  const SIZES = [2.5, 5, 9];      // толщина кисти в виртуальных px
  const ERASER_K = 2;             // ластик толще кисти
  const PANEL_W = 84;

  // ---------- спрайты ----------
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))));
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
  }
  // «капля краски»
  const DROP = [
    '.....x.....',
    '....xcx....',
    '....xcx....',
    '...xcccx...',
    '..xclcccx..',
    '.xclcccccx.',
    'xclwcccccdx',
    'xcwccccccdx',
    'xclccccccdx',
    'xcccccccddx',
    '.xccccccdx.',
    '..xdddddx..',
    '...xxxxx...'
  ];
  COLORS.forEach((col, i) => {
    G.gfx.defineSprite('l5_drop' + i, { palette: { x: '#140d2b', c: col.c, d: shade(col.c, 0.7), l: i === 7 ? '#7a6a8c' : shade(col.c, 1.45), w: '#ffffff' }, frames: [DROP] });
  });
  G.gfx.defineSprite('l5_eraser', { palette: { x: '#2a1838', p: '#ff9ec4', P: '#d9668e', w: '#ffffff', b: '#8ad3ff', B: '#4a8fd6' }, frames: [[
    '.....xxxxx.',
    '....xwppppx',
    '...xwpppPPx',
    '..xbwppPPx.',
    '.xbbbxPPx..',
    'xbbbBBxx...',
    'xbbBBx.....',
    '.xBBx......',
    '..xx.......'
  ]] });
  G.gfx.defineSprite('l5_undo', { palette: { x: '#ffe6f0' }, frames: [[
    '...x......',
    '..xx......',
    '.xxxxxxx..',
    'xxxxxxxxx.',
    '.xxx....xx',
    '..xx....xx',
    '...x....xx',
    '........xx',
    '...xxxxxx.',
    '...xxxxx..'
  ]] });
  G.gfx.defineSprite('l5_trash', { palette: { x: '#ffe6f0' }, frames: [[
    '...xxx...',
    'xxxxxxxxx',
    '.........',
    '.xxxxxxx.',
    '.x.x.x.x.',
    '.x.x.x.x.',
    '.x.x.x.x.',
    '.xxxxxxx.'
  ]] });

  // ---------- рисование штриха (общий код для экрана и экспорта) ----------
  // pts в виртуальных координатах листа; k — пикселей на виртуальный px; ox/oy — смещение
  function strokeStyle(c, s, k) {
    c.strokeStyle = s.erase ? '#ffffff' : s.color;
    c.fillStyle = c.strokeStyle;
    c.lineWidth = s.size * k;
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }
  function drawDot(c, s, k, ox, oy) {
    const p = s.pts[0];
    strokeStyle(c, s, k);
    c.beginPath();
    c.arc((p.x - ox) * k, (p.y - oy) * k, s.size * k / 2, 0, Math.PI * 2);
    c.fill();
  }
  // сегмент, заканчивающийся в точке i (квадратичная кривая через середины)
  function drawSeg(c, s, i, k, ox, oy) {
    const P = s.pts;
    if (i < 1) return;
    strokeStyle(c, s, k);
    c.beginPath();
    const X = (p) => (p.x - ox) * k, Y = (p) => (p.y - oy) * k;
    if (i === 1) {
      c.moveTo(X(P[0]), Y(P[0]));
      c.lineTo((X(P[0]) + X(P[1])) / 2, (Y(P[0]) + Y(P[1])) / 2);
    } else {
      const a = P[i - 2], b = P[i - 1], d = P[i];
      c.moveTo((X(a) + X(b)) / 2, (Y(a) + Y(b)) / 2);
      c.quadraticCurveTo(X(b), Y(b), (X(b) + X(d)) / 2, (Y(b) + Y(d)) / 2);
    }
    c.stroke();
  }
  // хвост штриха: от последней середины до последней точки
  function drawTail(c, s, k, ox, oy) {
    const P = s.pts, n = P.length;
    if (n < 2) return;
    strokeStyle(c, s, k);
    const a = P[n - 2], b = P[n - 1];
    c.beginPath();
    c.moveTo(((a.x + b.x) / 2 - ox) * k, ((a.y + b.y) / 2 - oy) * k);
    c.lineTo((b.x - ox) * k, (b.y - oy) * k);
    c.stroke();
  }
  function drawStroke(c, s, k, ox, oy, finished) {
    drawDot(c, s, k, ox, oy);
    for (let i = 1; i < s.pts.length; i++) drawSeg(c, s, i, k, ox, oy);
    if (finished) drawTail(c, s, k, ox, oy);
  }

  G.registerScene('level5', function () {
    const lv = G.LEVELS[IDX];
    const snow = G.fx.snowLayer({ count: 40, wind: 3 });
    let stars = [];
    let t = 0;

    // документ
    let strokes = [];          // {color, size, erase, pts:[{x,y}], done}
    let cur = null;            // текущий штрих
    let drawId = null;         // id пальца, который рисует
    let colorI = 0, sizeI = 1, eraser = false;

    // геометрия
    const paper = { x: 10, y: 40, w: 200, h: 150 };
    const panel = { x: 0, y: 38, w: PANEL_W, h: 156 };
    let colorSlots = [], sizeSlots = [];
    let buttons = [], confirmButtons = [];
    let confirmOpen = false, confirmT = 0;

    // оффскрин высокого разрешения
    let off = null, offCtx = null, offK = 1;

    // финал
    let celebrate = -1;
    let hearts = 0;
    let completed = false;

    function hudRight() {
      const w = Math.max(G.font.measure(lv.title) + 14, 22 + G.font.measure('0/1') + 10);
      return 8 + w;
    }

    function layout() {
      stars = G.gfx.makeStars(40, G.W, 60, 23);
      const old = { w: paper.w, h: paper.h, set: paper.set };
      panel.w = PANEL_W; panel.h = 156;
      panel.x = G.W - 10 - panel.w; panel.y = 38;
      paper.x = 14; paper.y = 44;
      paper.w = panel.x - 8 - paper.x - 4;
      paper.h = G.H - 10 - paper.y;
      paper.set = true;
      // при изменении размера листа — вписываем рисунок пропорционально
      if (old.set && (old.w !== paper.w || old.h !== paper.h)) {
        const s = Math.min(paper.w / old.w, paper.h / old.h);
        const ox = (paper.w - old.w * s) / 2, oy = (paper.h - old.h * s) / 2;
        strokes.forEach((st) => {
          st.size *= s;
          st.pts.forEach((p) => { p.x = p.x * s + ox; p.y = p.y * s + oy; });
        });
      }
      // слоты палитры и кисти
      const ix = panel.x + 6, iw = panel.w - 12;
      const sw = Math.floor((iw - 3 * 2) / 4);
      colorSlots = COLORS.map((c, i) => ({ x: ix + (i % 4) * (sw + 2), y: panel.y + 6 + Math.floor(i / 4) * 20, w: sw, h: 18, i }));
      const bw = Math.floor((iw - 2 * 3) / 3);
      sizeSlots = SIZES.map((s, i) => ({ x: ix + i * (bw + 3), y: panel.y + 50, w: bw, h: 18, i }));
      const hw = Math.floor((iw - 4) / 2);
      buttons = [
        G.ui.button({ x: ix, y: panel.y + 75, w: hw, h: 18, style: 'small', icon: 'l5_eraser',
          onClick: () => { eraser = !eraser; } }),
        G.ui.button({ x: ix + hw + 4, y: panel.y + 75, w: hw, h: 18, style: 'small', icon: 'l5_undo',
          enabled: () => strokes.length > 0, onClick: undo }),
        G.ui.button({ x: ix, y: panel.y + 99, w: iw, h: 18, style: 'small', icon: 'l5_trash', text: 'Очистить',
          enabled: () => strokes.length > 0, onClick: () => { confirmOpen = true; confirmT = 0; } }),
        G.ui.button({ x: ix - 1, y: panel.y + 124, w: iw + 2, h: 24, style: 'primary', text: 'Готово!', onClick: finish })
      ];
      const cw = 190, cx = Math.round(G.W / 2 - cw / 2), cy = Math.round(G.H / 2 - 35);
      confirmButtons = [
        G.ui.button({ x: cx + 14, y: cy + 42, w: 76, h: 22, style: 'secondary', text: 'Очистить', onClick: () => { clearAll(); confirmOpen = false; } }),
        G.ui.button({ x: cx + cw - 14 - 76, y: cy + 42, w: 76, h: 22, style: 'primary', text: 'Оставить', onClick: () => { confirmOpen = false; } })
      ];
      ensureOff(true);
    }

    // пересоздать оффскрин под реальные пиксели экрана
    function ensureOff(force) {
      const dev = (G.view && G.view.dev) || 1;
      const W = Math.max(1, Math.round(paper.w * dev)), H = Math.max(1, Math.round(paper.h * dev));
      if (!off || force || off.width !== W || off.height !== H) {
        if (!off) off = document.createElement('canvas');
        off.width = W; off.height = H;
        offCtx = off.getContext('2d');
        offK = W / paper.w;
        redraw();
      }
    }
    function redraw() {
      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#ffffff';
      offCtx.fillRect(0, 0, off.width, off.height);
      strokes.forEach((s) => drawStroke(offCtx, s, offK, 0, 0, s.done));
    }

    function hasInk() { return strokes.some((s) => !s.erase); }

    function clearAll() {
      strokes = []; cur = null; drawId = null;
      if (offCtx) redraw();
      G.audio.sfx('whoosh');
    }
    function undo() {
      if (cur) return;
      strokes.pop();
      redraw();
    }

    // ---------- штрихи ----------
    function startStroke(p) {
      const s = { color: COLORS[colorI].c, size: SIZES[sizeI] * (eraser ? ERASER_K : 1), erase: eraser,
        pts: [{ x: p.x - paper.x, y: p.y - paper.y }], done: false };
      strokes.push(s);
      if (strokes.length > 600) { strokes.shift(); } // защита памяти (очень длинные сеансы)
      cur = s; drawId = p.id;
      drawDot(offCtx, s, offK, 0, 0);
    }
    function addPoint(p) {
      if (!cur) return;
      const q = { x: p.x - paper.x, y: p.y - paper.y };
      const last = cur.pts[cur.pts.length - 1];
      if (Math.hypot(q.x - last.x, q.y - last.y) < 0.6) return;
      cur.pts.push(q);
      drawSeg(offCtx, cur, cur.pts.length - 1, offK, 0, 0);
    }
    function endStroke() {
      if (!cur) { drawId = null; return; }
      drawTail(offCtx, cur, offK, 0, 0);
      cur.done = true;
      cur = null; drawId = null;
    }

    // ---------- «Готово!» ----------
    function exportPNG() {
      // рамка вокруг нарисованного (+поля), пропорция 4:3 — красиво смотрится в рамке финала
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      strokes.forEach((s) => {
        if (s.erase) return;
        const r = s.size / 2;
        s.pts.forEach((p) => {
          x0 = Math.min(x0, p.x - r); y0 = Math.min(y0, p.y - r);
          x1 = Math.max(x1, p.x + r); y1 = Math.max(y1, p.y + r);
        });
      });
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(paper.w, x1); y1 = Math.min(paper.h, y1);
      if (!(x1 > x0 && y1 > y0)) { x0 = 0; y0 = 0; x1 = paper.w; y1 = paper.h; }
      let w = x1 - x0, h = y1 - y0;
      const pad = Math.max(8, Math.max(w, h) * 0.14);
      w += pad * 2; h += pad * 2;
      h = Math.max(h, paper.h * 0.4);
      const A = 4 / 3;
      if (w / h < A) w = h * A; else h = w / A;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const rx = cx - w / 2, ry = cy - h / 2;
      const OW = 800, OH = 600, k = OW / w;
      const c = document.createElement('canvas');
      c.width = OW; c.height = OH;
      const x = c.getContext('2d');
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, OW, OH);
      x.save();
      x.beginPath();
      x.rect((0 - rx) * k, (0 - ry) * k, paper.w * k, paper.h * k);
      x.clip();
      strokes.forEach((s) => drawStroke(x, s, k, rx, ry, true));
      x.restore();
      return c.toDataURL('image/png');
    }

    function finish() {
      if (celebrate >= 0 || completed) return;
      if (cur) endStroke();
      if (!hasInk()) { G.level.toast('Нарисуй хотя бы немного ♥', 2.2); return; }
      try {
        G.save.data.drawing = exportPNG();
        G.save.write();
      } catch (e) { console.warn('[level5] не удалось сохранить рисунок', e); }
      celebrate = 0;
      hearts = 1;
      G.audio.sfx('match');
      G.fx.burst(paper.x + paper.w / 2, paper.y + 20, { kind: 'confetti', count: 60 });
    }

    // ---------- сцена ----------
    const scene = {
      // тосты — по центру листа, чтобы не наезжать на панель инструментов при узком экране
      toastX: () => Math.round(paper.x + paper.w / 2),
      enter() {
        layout();
        G.level.begin(scene, IDX);
        G.audio.music('calm');
      },
      resize() { layout(); },
      restart() {
        strokes = []; cur = null; drawId = null; eraser = false;
        confirmOpen = false; celebrate = -1; hearts = 0; completed = false;
        G.fx.clear();
        redraw();
      },
      update(dt) {
        if (G.level.paused) return;
        t += dt;
        snow.update(dt);
        G.fx.update(dt);
        ensureOff(false);
        buttons[0].style = eraser ? 'gold' : 'small';
        G.ui.updateButtons(buttons, dt);
        G.ui.updateButtons(confirmButtons, dt);
        if (confirmOpen) confirmT += dt;
        if (celebrate >= 0 && !completed) {
          const prev = celebrate;
          celebrate += dt;
          const per = [0.35, 0.8, 1.25];
          per.forEach((m) => {
            if (prev < m && celebrate >= m) {
              const side = Math.random() < 0.5;
              G.fx.burst(side ? paper.x + 10 : paper.x + paper.w - 10, paper.y + U.rand(10, paper.h - 10), { kind: 'hearts', count: 10, radial: true });
              G.fx.burst(paper.x + U.rand(20, paper.w - 20), paper.y + 4, { kind: 'confetti', count: 30 });
              G.audio.sfx('pop');
            }
          });
          // искорки по рамке
          if (Math.random() < 0.5) {
            const e = Math.random() * 2 * (paper.w + paper.h);
            let sx, sy;
            if (e < paper.w) { sx = paper.x + e; sy = paper.y - 4; }
            else if (e < paper.w + paper.h) { sx = paper.x + paper.w + 4; sy = paper.y + e - paper.w; }
            else if (e < paper.w * 2 + paper.h) { sx = paper.x + e - paper.w - paper.h; sy = paper.y + paper.h + 4; }
            else { sx = paper.x - 4; sy = paper.y + e - paper.w * 2 - paper.h; }
            G.fx.burst(sx, sy, { kind: 'sparkle', count: 1, speed: 0.4 });
          }
          if (celebrate >= 2.6) { completed = true; G.level.complete(IDX, 1); }
        }
      },

      draw(ctx) {
        G.gfx.sky(ctx, ['#0b0820', '#22164a', '#3a2470'], G.W, G.H, 12);
        G.gfx.drawStars(ctx, stars, G.time);
        snow.draw(ctx);
        if (celebrate < 0) drawTask(ctx);
        if (celebrate >= 0) G.gfx.glow(ctx, paper.x + paper.w / 2, paper.y + paper.h / 2, Math.round(Math.max(paper.w, paper.h) * 0.62), '#ffd56b', 0.3 + 0.08 * Math.sin(G.time * 4));
        drawPaper(ctx);
        drawPanel(ctx);
        if (celebrate >= 0) drawCelebrate(ctx);
        G.fx.draw(ctx);
        G.ui.hud(ctx, { title: lv.title, hearts, target: lv.target });
        if (confirmOpen) drawConfirm(ctx);
      },

      pointerDown(p) {
        if (G.level.paused || celebrate >= 0) return;
        if (confirmOpen) { G.ui.handleDown(confirmButtons, p); return; }
        if (drawId !== null) return; // уже рисует другой палец — остальные игнорируем
        if (G.ui.handleDown(buttons, p)) return;
        for (const s of colorSlots) {
          if (U.inRect(p, s, 1)) { colorI = s.i; eraser = false; G.audio.sfx('pop'); return; }
        }
        for (const s of sizeSlots) {
          if (U.inRect(p, s, 1)) { sizeI = s.i; G.audio.sfx('click'); return; }
        }
        if (U.inRect(p, paper, 0)) startStroke(p);
      },
      pointerMove(p) {
        if (p.id === drawId) { addPoint(p); return; }
        if (confirmOpen) G.ui.handleMove(confirmButtons, p);
        else G.ui.handleMove(buttons, p);
      },
      pointerUp(p) {
        if (p.id === drawId) {
          if (!p.cancelled) addPoint(p);
          endStroke();
          return;
        }
        if (G.ui.handleUp(confirmButtons, p)) return;
        G.ui.handleUp(buttons, p);
      }
    };

    // ---------- отрисовка ----------
    function drawTask(ctx) {
      const x0 = hudRight() + 6, x1 = G.W - 44;
      const w = x1 - x0;
      if (w < 60) return;
      const text = 'Нарисуй самое милое и красивое сердечко ♥';
      const cx = (x0 + x1) / 2;
      const lines = G.font.wrap(text, w, 1).length;
      const y = lines > 2 ? 4 : (lines === 2 ? 9 : 15);
      G.font.draw(ctx, text, cx, y, { align: 'center', color: '#ffd1e3', shadow: '#140d2b', maxWidth: w, lineHeight: 10, heartColor: '#ff6b9d' });
    }

    function drawPaper(ctx) {
      const x = paper.x, y = paper.y, w = paper.w, h = paper.h;
      // рамка
      G.gfx.panel(ctx, x - 5, y - 5, w + 10, h + 10, { outer: '#2a1220', border: '#c98a5a', fill: '#8a5a3a', hi: '#e0aa78', lo: '#5e3a24', shadow: 'rgba(0,0,0,0.4)' });
      ctx.fillStyle = '#4a2a1a';
      ctx.fillRect(Math.round(x - 1), Math.round(y - 1), Math.round(w + 2), Math.round(h + 2));
      // сам рисунок (высокое разрешение — со сглаживанием)
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, x, y, w, h);
      ctx.imageSmoothingEnabled = false;
      // ленточки-скотч по углам
      tape(ctx, x - 4, y - 3, 1);
      tape(ctx, x + w - 10, y - 3, -1);
      if (!strokes.length && celebrate < 0) {
        const a = 0.55 + 0.25 * Math.sin(G.time * 2.5);
        const pa = ctx.globalAlpha;
        ctx.globalAlpha = pa * a;
        G.gfx.draw(ctx, 'heart_empty', x + w / 2, y + h / 2 - 12, { anchor: 'center', scale: 3 });
        G.font.draw(ctx, 'Рисуй здесь пальцем ♥', x + w / 2, y + h / 2 + 8, { align: 'center', color: '#b9a9cf', heartColor: '#ff9ec4' });
        ctx.globalAlpha = pa;
      }
    }
    function tape(ctx, x, y, dir) {
      ctx.save();
      ctx.translate(Math.round(x + 7), Math.round(y + 3));
      ctx.rotate(dir * -0.5);
      ctx.globalAlpha *= 0.85;
      ctx.fillStyle = '#ff9ec4';
      ctx.fillRect(-7, -3, 14, 6);
      ctx.fillStyle = '#ffd1e3';
      ctx.fillRect(-7, -3, 14, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -1, 2, 2); ctx.fillRect(2, 0, 2, 2);
      ctx.restore();
    }

    function slotBox(ctx, s, sel) {
      const pa = ctx.globalAlpha;
      G.gfx.panel(ctx, s.x, s.y, s.w, s.h, sel
        ? { outer: '#0d0820', border: '#ffd56b', fill: '#4b3585', hi: '#6a55b8', lo: null, shadow: null }
        : { outer: '#0d0820', border: '#3c2c78', fill: '#2a1f56', hi: null, lo: null, shadow: null });
      ctx.globalAlpha = pa;
    }

    function drawPanel(ctx) {
      G.gfx.panel(ctx, panel.x, panel.y, panel.w, panel.h, 'dialog');
      // цвета
      for (const s of colorSlots) {
        const sel = !eraser && s.i === colorI;
        slotBox(ctx, s, sel);
        if (sel) G.gfx.glow(ctx, s.x + s.w / 2, s.y + s.h / 2, 11, COLORS[s.i].c, 0.45);
        const bob = sel ? Math.round(Math.sin(G.time * 5) * 1) : 0;
        G.gfx.draw(ctx, 'l5_drop' + s.i, Math.round(s.x + s.w / 2 - 5), Math.round(s.y + 3 + bob));
      }
      // разделитель
      ctx.fillStyle = '#3c2c78';
      ctx.fillRect(panel.x + 8, panel.y + 47, panel.w - 16, 1);
      // толщины
      const col = eraser ? '#ffffff' : COLORS[colorI].c;
      for (const s of sizeSlots) {
        const sel = s.i === sizeI;
        slotBox(ctx, s, sel);
        const r = [1, 2, 4][s.i];
        const cx = Math.round(s.x + s.w / 2), cy = Math.round(s.y + s.h / 2);
        G.gfx.circle(ctx, cx, cy, r + 1, '#0d0820');
        G.gfx.circle(ctx, cx, cy, r, col);
      }
      G.ui.drawButtons(ctx, buttons);
    }

    function drawCelebrate(ctx) {
      const k = U.clamp(celebrate / 0.5, 0, 1);
      const x = paper.x, y = paper.y, w = paper.w, h = paper.h;
      // золотая рамка «картины»
      const pa = ctx.globalAlpha;
      ctx.globalAlpha = pa * k;
      const m = 7 - 2 * U.easeOutBack(k);
      ctx.fillStyle = '#3d2410';
      ctx.fillRect(Math.round(x - m - 1), Math.round(y - m - 1), Math.round(w + 2 * m + 2), 5);
      ctx.fillRect(Math.round(x - m - 1), Math.round(y + h + m - 4), Math.round(w + 2 * m + 2), 5);
      ctx.fillRect(Math.round(x - m - 1), Math.round(y - m - 1), 5, Math.round(h + 2 * m + 2));
      ctx.fillRect(Math.round(x + w + m - 4), Math.round(y - m - 1), 5, Math.round(h + 2 * m + 2));
      ctx.fillStyle = '#ffd56b';
      ctx.fillRect(Math.round(x - m), Math.round(y - m), Math.round(w + 2 * m), 3);
      ctx.fillRect(Math.round(x - m), Math.round(y + h + m - 3), Math.round(w + 2 * m), 3);
      ctx.fillRect(Math.round(x - m), Math.round(y - m), 3, Math.round(h + 2 * m));
      ctx.fillRect(Math.round(x + w + m - 3), Math.round(y - m), 3, Math.round(h + 2 * m));
      ctx.fillStyle = '#fff3c0';
      ctx.fillRect(Math.round(x - m), Math.round(y - m), Math.round(w + 2 * m), 1);
      // звёздочки по углам
      [[x - m + 1, y - m + 1], [x + w + m - 2, y - m + 1], [x - m + 1, y + h + m - 2], [x + w + m - 2, y + h + m - 2]].forEach(([sx, sy], i) => {
        G.gfx.draw(ctx, 'star', sx, sy, { anchor: 'center', frame: Math.floor(G.time * 4 + i) % 2 });
      });
      ctx.globalAlpha = pa;
      // надпись
      const kt = U.clamp((celebrate - 0.2) / 0.45, 0, 1);
      if (kt > 0) {
        // плашка сверху между HUD и паузой — не закрывает рисунок
        const ax0 = hudRight() + 4, ax1 = G.W - 42;
        const sc = G.font.measure('Шедевр!', 3) + 26 <= ax1 - ax0 ? 3 : 2;
        const tw = G.font.measure('Шедевр!', sc), pw = tw + 26, ph = 7 * sc + 14;
        const cx = (ax0 + ax1) / 2, cy = 20;
        const pop = 0.4 + 0.6 * U.easeOutBack(kt);
        ctx.save();
        ctx.globalAlpha = pa * kt;
        ctx.translate(cx, cy); ctx.scale(pop, pop); ctx.translate(-cx, -cy);
        G.gfx.panel(ctx, cx - pw / 2, cy - ph / 2, pw, ph, 'dialog');
        G.font.draw(ctx, 'Шедевр!', cx, cy, { align: 'center', valign: 'middle', scale: sc, color: '#ffd56b', outline: '#3d2410', wave: true });
        ctx.restore();
      }
    }

    function drawConfirm(ctx) {
      const k = U.clamp(confirmT / 0.2, 0, 1);
      ctx.fillStyle = 'rgba(8,4,20,' + (0.5 * k) + ')';
      ctx.fillRect(0, 0, G.W, G.H);
      const cw = 190, ch = 74, cx = Math.round(G.W / 2 - cw / 2), cy = Math.round(G.H / 2 - 35);
      ctx.save();
      const s = 0.85 + 0.15 * U.easeOutBack(k);
      ctx.translate(G.W / 2, G.H / 2); ctx.scale(s, s); ctx.translate(-G.W / 2, -G.H / 2);
      G.gfx.panel(ctx, cx, cy, cw, ch, 'dialog');
      G.font.draw(ctx, 'Очистить весь рисунок?', cx + cw / 2, cy + 10, { align: 'center', color: '#ffffff', shadow: '#a8305c' });
      G.font.draw(ctx, 'Его нельзя будет вернуть', cx + cw / 2, cy + 24, { align: 'center', color: '#c8c3e6' });
      G.ui.drawButtons(ctx, confirmButtons);
      ctx.restore();
    }

    return scene;
  });
})();
