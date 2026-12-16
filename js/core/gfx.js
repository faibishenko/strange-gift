// Графика: спрайты из строк-масок, панели, декор (небо, звёзды, луна, гирлянды, свечение)
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;
  const sprites = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  // Определить спрайт: {palette:{'a':'#hex'}, frames:[[ '....', ...], ...]}; '.' и ' ' — прозрачно
  function defineSprite(name, def) {
    const pal = def.palette || {};
    let w = 0, h = 0;
    const frames = def.frames.map((rows, fi) => {
      let fw = 0;
      rows.forEach((r) => { fw = Math.max(fw, r.length); });
      if (rows.some((r) => r.length !== fw)) {
        console.warn('[gfx] спрайт "' + name + '", кадр ' + fi + ': строки разной длины', rows.map((r) => r.length).join(','));
      }
      const c = makeCanvas(fw, rows.length);
      const cx = c.getContext('2d');
      for (let y = 0; y < rows.length; y++) {
        const row = rows[y];
        for (let x = 0; x < row.length; x++) {
          const ch = row[x];
          if (ch === '.' || ch === ' ') continue;
          const col = pal[ch];
          if (!col) { console.warn('[gfx] спрайт "' + name + '": нет цвета для "' + ch + '"'); continue; }
          cx.fillStyle = col;
          cx.fillRect(x, y, 1, 1);
        }
      }
      w = Math.max(w, fw); h = Math.max(h, rows.length);
      return c;
    });
    sprites[name] = { frames, w, h, flipped: [], sil: {} };
    return sprites[name];
  }

  // Спрайт из готовых канвасов (уровни могут рисовать кодом)
  function defineCanvasSprite(name, canvases) {
    const frames = Array.isArray(canvases) ? canvases : [canvases];
    let w = 0, h = 0;
    frames.forEach((c) => { w = Math.max(w, c.width); h = Math.max(h, c.height); });
    sprites[name] = { frames, w, h, flipped: [], sil: {} };
    return sprites[name];
  }

  function getFlipped(s, f) {
    if (!s.flipped[f]) {
      const src = s.frames[f];
      const c = makeCanvas(src.width, src.height);
      const cx = c.getContext('2d');
      cx.translate(src.width, 0); cx.scale(-1, 1);
      cx.drawImage(src, 0, 0);
      s.flipped[f] = c;
    }
    return s.flipped[f];
  }

  // Силуэт одного цвета (для мигания при уроне и т.п.)
  function getSilhouette(s, f, flip, color) {
    const key = f + '|' + (flip ? 1 : 0) + '|' + color;
    if (!s.sil[key]) {
      const src = flip ? getFlipped(s, f) : s.frames[f];
      const c = makeCanvas(src.width, src.height);
      const cx = c.getContext('2d');
      cx.drawImage(src, 0, 0);
      cx.globalCompositeOperation = 'source-in';
      cx.fillStyle = color;
      cx.fillRect(0, 0, c.width, c.height);
      s.sil[key] = c;
    }
    return s.sil[key];
  }

  // Рисовать спрайт. opts: frame, flip, scale, alpha, anchor('tl'|'center'|'bottom'),
  // + расширения: sx, sy (доп. масштаб по осям), rot (радианы, вокруг якоря), silhouette (цвет)
  function draw(ctx, name, x, y, o) {
    const s = sprites[name];
    if (!s) return;
    o = o || {};
    const n = s.frames.length;
    const f = (((o.frame | 0) % n) + n) % n;
    let img = o.flip ? getFlipped(s, f) : s.frames[f];
    if (o.silhouette) img = getSilhouette(s, f, !!o.flip, o.silhouette);
    const sc = o.scale == null ? 1 : o.scale;
    const w = img.width * sc * (o.sx == null ? 1 : o.sx);
    const h = img.height * sc * (o.sy == null ? 1 : o.sy);
    const a = o.anchor || 'tl';
    let ax = 0, ay = 0; // смещение якоря от левого верхнего угла
    if (a === 'center') { ax = w / 2; ay = h / 2; } else if (a === 'bottom') { ax = w / 2; ay = h; }
    const alpha = o.alpha == null ? 1 : o.alpha;
    if (alpha <= 0) return;
    const prevA = ctx.globalAlpha;
    if (alpha !== 1) ctx.globalAlpha = prevA * alpha;
    if (o.rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(o.rot);
      ctx.drawImage(img, -ax, -ay, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, x - ax, y - ay, w, h);
    }
    if (alpha !== 1) ctx.globalAlpha = prevA;
  }

  function spriteSize(name) {
    const s = sprites[name];
    return s ? { w: s.w, h: s.h, frames: s.frames.length } : { w: 0, h: 0, frames: 0 };
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  // Пиксельная панель. style: 'dialog' | 'card' | 'dark' | 'gold' | {outer,border,fill,hi,lo,shadow}
  const PANEL = {
    dialog: { outer: '#0d0820', border: '#ff6b9d', fill: '#22164a', hi: '#34226b', lo: '#1a1138', shadow: 'rgba(0,0,0,0.35)' },
    card: { outer: '#4a2340', border: '#ffb3cf', fill: '#fff3e0', hi: '#ffffff', lo: '#f1dcc6', shadow: 'rgba(0,0,0,0.35)' },
    dark: { outer: 'rgba(8,5,20,0.75)', border: 'rgba(120,96,190,0.9)', fill: 'rgba(20,13,43,0.78)', hi: 'rgba(80,60,140,0.6)', lo: null, shadow: null },
    gold: { outer: '#3d2410', border: '#ffd56b', fill: '#7a4a1c', hi: '#ffe9a8', lo: '#5a3412', shadow: 'rgba(0,0,0,0.35)' }
  };
  function panel(ctx, x, y, w, h, style) {
    const st = typeof style === 'object' && style ? style : (PANEL[style] || PANEL.dialog);
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (st.shadow) {
      ctx.fillStyle = st.shadow;
      ctx.fillRect(x + 2, y + 3, w, h);
    }
    ctx.fillStyle = st.outer;
    ctx.fillRect(x + 2, y, w - 4, h);
    ctx.fillRect(x, y + 2, w, h - 4);
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = st.border;
    ctx.fillRect(x + 2, y + 1, w - 4, h - 2);
    ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
    ctx.fillStyle = st.fill;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    if (st.hi) { ctx.fillStyle = st.hi; ctx.fillRect(x + 3, y + 2, w - 6, 1); }
    if (st.lo) { ctx.fillStyle = st.lo; ctx.fillRect(x + 3, y + h - 3, w - 6, 1); }
  }

  // ---------- Декор ----------

  // Пиксельный залитый круг
  function circle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    const rr = (r + 0.5) * (r + 0.5); // +0.5 — без «пупырышков» сверху и снизу
    for (let dy = -Math.floor(r); dy <= Math.floor(r); dy++) {
      const dx = Math.floor(Math.sqrt(Math.max(0, rr - dy * dy)));
      ctx.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
    }
  }

  // Мягкое свечение: ступенчатые полупрозрачные круги (кэшируются)
  const glowCache = {};
  function glow(ctx, x, y, r, color, alpha) {
    r = Math.max(2, Math.round(r));
    const key = color + '|' + r;
    let c = glowCache[key];
    if (!c) {
      c = makeCanvas(r * 2 + 1, r * 2 + 1);
      const cx = c.getContext('2d');
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const rr = r * (1 - i / steps);
        cx.globalAlpha = 0.22;
        circle(cx, r, r, rr, color);
      }
      glowCache[key] = c;
    }
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * (alpha == null ? 1 : alpha);
    ctx.drawImage(c, Math.round(x - r), Math.round(y - r));
    ctx.globalAlpha = pa;
  }

  // Ступенчатый (пиксельный) градиент неба, кэш по размеру и цветам
  const skyCache = {};
  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function sky(ctx, colors, w, h, bands) {
    w = Math.ceil(w || G.W); h = Math.ceil(h || G.H);
    colors = colors || ['#0b0820', '#1a1040', '#34226b'];
    bands = bands || 14;
    const key = colors.join(',') + '|' + w + 'x' + h + '|' + bands;
    let c = skyCache[key];
    if (!c) {
      c = makeCanvas(w, h);
      const cx = c.getContext('2d');
      const rgb = colors.map(hexToRgb);
      const bh = h / bands;
      for (let i = 0; i < bands; i++) {
        const t = i / (bands - 1);
        const seg = t * (rgb.length - 1);
        const k = Math.min(rgb.length - 2, Math.floor(seg));
        const f = seg - k;
        const col = rgb[k].map((v, j) => Math.round(v + (rgb[k + 1][j] - v) * f));
        cx.fillStyle = 'rgb(' + col.join(',') + ')';
        const y0 = Math.floor(i * bh);
        cx.fillRect(0, y0, w, Math.ceil(bh) + 1);
        // дизеринг на стыке полос
        if (i > 0) {
          for (let x = (i % 2); x < w; x += 2) cx.fillRect(x, y0 - 1, 1, 1);
        }
      }
      skyCache[key] = c;
    }
    ctx.drawImage(c, 0, 0);
  }

  // Звёзды: makeStars → массив, drawStars → мерцание
  function makeStars(count, w, h, seed) {
    const r = U.seeded(seed || 7);
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({ x: Math.floor(r() * w), y: Math.floor(r() * h), p: r() * 6.28, s: 0.6 + r() * 2.2, big: r() < 0.12 });
    }
    return arr;
  }
  function drawStars(ctx, stars, t, color) {
    const pa = ctx.globalAlpha;
    for (const s of stars) {
      const a = 0.45 + 0.55 * Math.sin(t * s.s + s.p);
      ctx.globalAlpha = pa * Math.max(0.15, a);
      ctx.fillStyle = color || '#f4f0ff';
      ctx.fillRect(s.x, s.y, 1, 1);
      if (s.big && a > 0.6) {
        ctx.globalAlpha = pa * (a - 0.5);
        ctx.fillRect(s.x - 1, s.y, 1, 1); ctx.fillRect(s.x + 1, s.y, 1, 1);
        ctx.fillRect(s.x, s.y - 1, 1, 1); ctx.fillRect(s.x, s.y + 1, 1, 1);
      }
    }
    ctx.globalAlpha = pa;
  }

  // Луна с кратерами и свечением
  function moon(ctx, x, y, r) {
    glow(ctx, x, y, r * 2.6, '#c8c3e6', 0.35);
    circle(ctx, x, y, r, '#fff6dc');
    circle(ctx, x + r * 0.25, y + r * 0.15, r * 0.82, '#fff6dc');
    ctx.fillStyle = '#efe2c0';
    circle(ctx, x - r * 0.35, y - r * 0.2, r * 0.22, '#efe2c0');
    circle(ctx, x + r * 0.3, y + r * 0.35, r * 0.16, '#efe2c0');
    circle(ctx, x + r * 0.15, y - r * 0.45, r * 0.1, '#efe2c0');
  }

  // Гирлянда: провод-провисание от x0 до x1 на высоте y, лампочки мигают волнами
  const GARLAND_COLORS = ['#ff6b9d', '#ffd56b', '#7fe3c4', '#8ad3ff', '#ff9ec4', '#ffb347'];
  function garland(ctx, x0, x1, y, sag, t, o) {
    o = o || {};
    const step = o.step || 14;
    const colors = o.colors || GARLAND_COLORS;
    const len = x1 - x0;
    const yAt = (x) => { const u = (x - x0) / len; return y + sag * 4 * u * (1 - u); };
    // провод
    ctx.fillStyle = o.wire || '#1d3b2f';
    for (let x = x0; x <= x1; x += 1) ctx.fillRect(Math.round(x), Math.round(yAt(x)), 1, 1);
    // лампочки
    let i = 0;
    for (let x = x0 + step / 2; x < x1; x += step, i++) {
      const by = Math.round(yAt(x)) + 1;
      const bx = Math.round(x);
      const col = colors[i % colors.length];
      const on = Math.sin(t * 2.2 - i * 0.9 + (o.phase || 0)) > -0.35;
      ctx.fillStyle = '#3a4a3a';
      ctx.fillRect(bx, by, 1, 1);
      if (on) glow(ctx, bx + 0.5, by + 3, 6, col, 0.55);
      ctx.fillStyle = on ? col : '#3b3352';
      ctx.fillRect(bx - 1, by + 1, 3, 3);
      ctx.fillRect(bx, by + 4, 1, 1);
      if (on) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(bx - 1, by + 1, 1, 1); }
    }
  }

  // Заснеженные холмы (силуэт) — синусоидальная линия от y, залито до низа
  function hills(ctx, y, amp, freq, phase, color, w, h) {
    w = w || G.W; h = h || G.H;
    ctx.fillStyle = color;
    for (let x = 0; x < w; x += 2) {
      const yy = Math.round(y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.35);
      ctx.fillRect(x, yy, 2, h - yy);
    }
  }

  G.gfx = {
    sprites, defineSprite, defineCanvasSprite, draw, spriteSize, makeCanvas,
    rect, panel, PANEL, circle, glow, sky, makeStars, drawStars, moon, garland, hills,
    GARLAND_COLORS
  };
})();
