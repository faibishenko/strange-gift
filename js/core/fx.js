// Эффекты: частицы, всплывающий текст, снег, тряска, вспышка
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  const DEFAULT_COLORS = {
    hearts: ['#ff6b9d', '#ff9ec4', '#e63950', '#ffd1e3'],
    sparkle: ['#ffffff', '#ffd56b', '#ffe9a8', '#ff9ec4'],
    confetti: ['#ff6b9d', '#ffd56b', '#7fe3c4', '#8ad3ff', '#ff9ec4', '#c9a8ff', '#ffffff'],
    snow: ['#ffffff', '#f4f0ff', '#c8c3e6']
  };

  // маленькое пиксельное сердечко 5×4 (кэш по цвету)
  const heartCache = {};
  const HEART = ['##.##', '#####', '.###.', '..#..'];
  function heartImg(color) {
    let c = heartCache[color];
    if (!c) {
      c = G.gfx.makeCanvas(5, 4);
      const cx = c.getContext('2d');
      cx.fillStyle = color;
      HEART.forEach((r, y) => { for (let x = 0; x < 5; x++) if (r[x] === '#') cx.fillRect(x, y, 1, 1); });
      heartCache[color] = c;
    }
    return c;
  }

  // Экземпляр системы частиц
  function create() {
    const parts = [];
    const texts = [];

    /*
     * burst(x, y, {kind, count, colors, speed, spread, gravity, life, radial, size})
     * kind: 'hearts' | 'sparkle' | 'confetti' | 'snow'
     */
    function burst(x, y, o) {
      o = o || {};
      const kind = o.kind || 'sparkle';
      const count = o.count == null ? 12 : o.count;
      const colors = o.colors || DEFAULT_COLORS[kind] || DEFAULT_COLORS.sparkle;
      const sp = o.speed == null ? 1 : o.speed;
      for (let i = 0; i < count; i++) {
        const p = { x, y, kind, color: U.choice(colors), t: 0, rot: U.rand(0, 6.28), vr: U.rand(-8, 8), ph: U.rand(0, 6.28), size: o.size || 1 };
        if (o.radial || kind === 'sparkle') {
          const a = U.rand(0, Math.PI * 2);
          const v = U.rand(20, 70) * sp;
          p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
          p.g = o.gravity == null ? (kind === 'sparkle' ? 0 : 30) : o.gravity;
          p.drag = kind === 'sparkle' ? 2.5 : 1.2;
          p.life = o.life || U.rand(0.5, 0.95);
        } else if (kind === 'hearts') {
          p.vx = U.rand(-40, 40) * sp; p.vy = U.rand(-75, -25) * sp;
          p.g = o.gravity == null ? 45 : o.gravity; p.drag = 0.8;
          p.life = o.life || U.rand(0.8, 1.4);
        } else if (kind === 'confetti') {
          p.vx = U.rand(-90, 90) * sp; p.vy = U.rand(-150, -50) * sp;
          p.g = o.gravity == null ? 130 : o.gravity; p.drag = 1.6;
          p.life = o.life || U.rand(1.2, 2.2);
          p.w = U.randInt(2, 3); p.h = U.randInt(1, 2);
        } else { // snow
          p.vx = U.rand(-25, 25) * sp; p.vy = U.rand(-35, 5) * sp;
          p.g = o.gravity == null ? 25 : o.gravity; p.drag = 1.5;
          p.life = o.life || U.rand(0.9, 1.6);
        }
        if (o.spread) { p.x += U.rand(-o.spread, o.spread); p.y += U.rand(-o.spread, o.spread); }
        parts.push(p);
      }
    }

    // Всплывающий текст («+1» и т.п.): text(x, y, str, {color, scale, life, rise, outline})
    function text(x, y, str, o) {
      o = o || {};
      texts.push({ x, y, str, t: 0, life: o.life || 1.0, rise: o.rise == null ? 22 : o.rise,
        color: o.color || '#ffd56b', scale: o.scale || 1, outline: o.outline || '#2a0f2a' });
    }

    function update(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t += dt;
        if (p.t >= p.life) { parts.splice(i, 1); continue; }
        const d = Math.max(0, 1 - p.drag * dt);
        p.vx *= d; p.vy *= d;
        p.vy += p.g * dt;
        if (p.kind === 'confetti' || p.kind === 'snow') p.vx += Math.sin(p.t * 6 + p.ph) * 30 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.t += dt;
        if (t.t >= t.life) texts.splice(i, 1);
      }
    }

    function draw(ctx) {
      const pa = ctx.globalAlpha;
      for (const p of parts) {
        const k = p.t / p.life;
        const a = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        ctx.globalAlpha = pa * a;
        if (p.kind === 'hearts') {
          const img = heartImg(p.color);
          const s = p.size * (k < 0.15 ? k / 0.15 : 1);
          ctx.drawImage(img, Math.round(p.x - 2.5 * s), Math.round(p.y - 2 * s), 5 * s, 4 * s);
        } else if (p.kind === 'sparkle') {
          ctx.fillStyle = p.color;
          const x = Math.round(p.x), y = Math.round(p.y);
          ctx.fillRect(x, y, 1, 1);
          if (Math.sin(p.t * 20 + p.ph) > -0.2 && k < 0.6) {
            ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
          }
        } else if (p.kind === 'confetti') {
          ctx.fillStyle = p.color;
          const flip = Math.abs(Math.cos(p.rot));
          ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.max(1, Math.round(p.w * flip)), p.h);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
      }
      ctx.globalAlpha = pa;
      for (const t of texts) {
        const k = t.t / t.life;
        const a = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
        const pop = k < 0.15 ? U.easeOutBack(k / 0.15) : 1;
        G.font.draw(ctx, t.str, t.x, t.y - U.easeOutCubic(k) * t.rise, {
          align: 'center', valign: 'middle', color: t.color, outline: t.outline,
          scale: t.scale * Math.max(0.3, pop), alpha: a
        });
      }
    }

    function clear() { parts.length = 0; texts.length = 0; }

    return { burst, text, update, draw, clear, parts, count: () => parts.length };
  }

  /*
   * Снег на весь экран, 3 слоя параллакса.
   * opts: {count=70, wind=6, color, w, h (числа или функции), speed=1}
   */
  function snowLayer(opts) {
    opts = opts || {};
    const W = () => U.val(opts.w, null) || G.W;
    const H = () => U.val(opts.h, null) || G.H;
    const flakes = [];
    const count = opts.count == null ? 70 : opts.count;
    for (let i = 0; i < count; i++) {
      const layer = i % 3;
      flakes.push({ x: U.rand(0, 480), y: U.rand(0, 220), layer, ph: U.rand(0, 6.28),
        v: (8 + layer * 9 + U.rand(0, 5)) * (opts.speed || 1), s: layer === 2 ? 2 : 1 });
    }
    let t = 0;
    return {
      flakes,
      update(dt) {
        t += dt;
        const w = W(), h = H();
        const wind = opts.wind == null ? 6 : opts.wind;
        for (const f of flakes) {
          f.y += f.v * dt;
          f.x += (wind * (0.5 + f.layer * 0.4) + Math.sin(t * 1.3 + f.ph) * (4 + f.layer * 3)) * dt;
          if (f.y > h + 2) { f.y = -2; f.x = U.rand(-10, w); }
          if (f.x > w + 3) f.x = -3; else if (f.x < -3) f.x = w + 3;
        }
      },
      draw(ctx) {
        const pa = ctx.globalAlpha;
        ctx.fillStyle = opts.color || '#f4f0ff';
        for (const f of flakes) {
          if (f.x > W() + 3) continue;
          ctx.globalAlpha = pa * (0.35 + f.layer * 0.28);
          ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
        }
        ctx.globalAlpha = pa;
      }
    };
  }

  // Глобальные тряска и вспышка (применяются ядром)
  const shakeState = { i: 0, t: 0, d: 0, x: 0, y: 0 };
  const flashState = { color: '#fff', t: 0, d: 0 };
  function shake(intensity, duration) {
    if (intensity >= shakeState.i * (1 - shakeState.t / (shakeState.d || 1))) {
      shakeState.i = intensity == null ? 3 : intensity;
      shakeState.d = duration == null ? 0.3 : duration;
      shakeState.t = 0;
    }
  }
  function flash(color, duration) {
    flashState.color = color || '#ffffff';
    flashState.d = duration == null ? 0.25 : duration;
    flashState.t = 0;
  }
  function coreUpdate(dt) {
    if (shakeState.t < shakeState.d) {
      shakeState.t += dt;
      const k = 1 - shakeState.t / shakeState.d;
      shakeState.x = (Math.random() * 2 - 1) * shakeState.i * k;
      shakeState.y = (Math.random() * 2 - 1) * shakeState.i * k;
    } else { shakeState.x = 0; shakeState.y = 0; shakeState.i = 0; }
    if (flashState.t < flashState.d) flashState.t += dt;
  }
  function coreDrawFlash(ctx) {
    if (flashState.t < flashState.d) {
      const pa = ctx.globalAlpha;
      ctx.globalAlpha = pa * 0.75 * (1 - flashState.t / flashState.d);
      ctx.fillStyle = flashState.color;
      ctx.fillRect(-10, -10, G.W + 20, G.H + 20);
      ctx.globalAlpha = pa;
    }
  }

  const main = create();
  G.fx = Object.assign(main, {
    create, snowLayer, shake, flash, heartImg,
    _shake: shakeState, _coreUpdate: coreUpdate, _coreDrawFlash: coreDrawFlash
  });
})();
