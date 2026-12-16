// Главный цикл: сцены, переходы, ресайз/letterbox, поворот, авто-пауза, отладка, PWA
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  G.canvas = canvas;
  G.ctx = ctx;

  // ---------- Экран ----------
  const view = G.view = { cssW: 1, cssH: 1, dpr: 1, scale: 1, ox: 0, oy: 0, portrait: false, dev: 1 };

  function resize() {
    const cssW = window.innerWidth || document.documentElement.clientWidth || 1;
    const cssH = window.innerHeight || document.documentElement.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    view.cssW = cssW; view.cssH = cssH; view.dpr = dpr;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const wasPortrait = view.portrait;
    view.portrait = cssH > cssW * 1.05;
    if (!view.portrait) {
      // масштаб в физических пикселях; если целый масштаб теряет мало места — берём целый (чёткие пиксели)
      let dev = (cssH * dpr) / G.H;
      const devW = (cssW * dpr) / 300;
      dev = Math.min(dev, devW);
      const fl = Math.floor(dev);
      if (fl >= 2 && (dev - fl) / dev < 0.09) dev = fl;
      view.dev = dev;
      G.W = Math.round(U.clamp((cssW * dpr) / dev, 300, 460));
      view.scale = dev / dpr;
      view.ox = (cssW - G.W * view.scale) / 2;
      view.oy = (cssH - G.H * view.scale) / 2;
    }
    if (view.portrait && !wasPortrait) {
      G.level.autoPause();
      G.input.releaseAll();
    }
    if (G.scene && G.scene.resize) {
      try { G.scene.resize(); } catch (e) { console.error(e); }
    }
  }

  // Страховка от «пропущенного» resize (бывает при повороте/смене окна/зуме):
  // каждый кадр сверяем размеры окна и DPR с последними применёнными.
  function checkResize() {
    const cssW = window.innerWidth || document.documentElement.clientWidth || 1;
    const cssH = window.innerHeight || document.documentElement.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (cssW !== view.cssW || cssH !== view.cssH || dpr !== view.dpr ||
        canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      resize();
    }
  }

  // ---------- Сцены ----------
  const scenes = G.scenes; // реестр — в util.js (сцены регистрируются раньше main.js)
  G.scene = null;
  G.sceneName = null;

  function switchScene(name, params) {
    if (G.scene && G.scene.exit) { try { G.scene.exit(); } catch (e) { console.error(e); } }
    G.level._reset();
    G.fx.clear();
    G.input.releaseAll();
    const inst = scenes[name]();
    G.scene = inst;
    G.sceneName = name;
    if (inst.enter) { try { inst.enter(params || {}); } catch (e) { console.error(e); } }
  }

  // ---------- Переход «шторка из сердечек» ----------
  const T_OUT = 0.45, T_IN = 0.45;
  let trans = null; // {phase:'out'|'in', t, name, params}

  G.go = function (name, params) {
    if (!scenes[name]) { console.error('[main] нет сцены', name); return; }
    if (trans && trans.phase === 'out') { trans.name = name; trans.params = params; return; }
    trans = { phase: 'out', t: 0, name, params };
    G.input.releaseAll();
    G.audio.sfx('whoosh');
  };
  G.isTransitioning = () => !!trans;
  G.isBlocked = () => !!trans || view.portrait;

  const heartMask = ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'];
  function heartCanvas(color) {
    const c = G.gfx.makeCanvas(7, 7);
    const cx = c.getContext('2d');
    cx.fillStyle = color;
    heartMask.forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] === '#') cx.fillRect(x, y, 1, 1); });
    return c;
  }
  const hDark = heartCanvas('#140d2b');
  const hPink = heartCanvas('#ff6b9d');

  function drawTransition(ctx) {
    if (!trans) return;
    const cell = 20;
    const cols = Math.ceil(G.W / cell) + 1, rows = Math.ceil(G.H / cell) + 1;
    const dur = trans.phase === 'out' ? T_OUT : T_IN;
    const k = trans.t / dur;
    // два прохода: сначала розовые «каёмки», потом тёмные сердца — граница получается чистой
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const d = ((i / cols) * 0.7 + (j / rows) * 0.3) * 0.55;
          let p = U.clamp((k - d) / 0.45, 0, 1);
          if (trans.phase === 'in') p = 1 - p;
          if (p <= 0) continue;
          const cx = i * cell + cell / 2, cy = j * cell + cell / 2;
          if (p >= 1) {
            if (pass === 1) { ctx.fillStyle = '#140d2b'; ctx.fillRect(i * cell - 1, j * cell - 1, cell + 2, cell + 2); }
            continue;
          }
          const s = Math.round(U.easeInOutQuad(p) * cell * 1.9 / 7) * 7;
          if (s <= 0) continue;
          if (pass === 0) {
            const ps = s + 7;
            ctx.drawImage(hPink, Math.round(cx - ps / 2), Math.round(cy - ps / 2), ps, ps);
          } else {
            ctx.drawImage(hDark, Math.round(cx - s / 2), Math.round(cy - s / 2), s, s);
          }
        }
      }
    }
  }

  function updateTransition(dt) {
    if (!trans) return;
    trans.t += dt;
    if (trans.phase === 'out' && trans.t >= T_OUT) {
      switchScene(trans.name, trans.params);
      trans = { phase: 'in', t: 0 };
    } else if (trans.phase === 'in' && trans.t >= T_IN) {
      trans = null;
    }
  }

  // ---------- Оверлей «Поверни телефон» ----------
  let rotT = 0;
  function drawRotate() {
    const v = view;
    const s = Math.max(1, Math.min(v.cssW / 170, v.cssH / 260)) * v.dpr;
    const vw = canvas.width / s, vh = canvas.height / s;
    rotSize.w = vw; rotSize.h = vh;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;
    G.gfx.sky(ctx, ['#0b0820', '#1a1040', '#34226b'], Math.ceil(vw), Math.ceil(vh), 10);
    rotSnow.draw(ctx);
    const cx = vw / 2, cy = vh / 2 - 24;
    // телефон поворачивается: держим → поворот → держим
    const cyc = rotT % 3;
    let a = 0;
    if (cyc < 0.8) a = 0; else if (cyc < 1.6) a = U.easeInOutQuad((cyc - 0.8) / 0.8); else if (cyc < 2.6) a = 1; else a = 1 - (cyc - 2.6) / 0.4;
    G.gfx.glow(ctx, cx, cy, 44, '#ff9ec4', 0.25);
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(-a * Math.PI / 2);
    ctx.fillStyle = '#0d0820'; ctx.fillRect(-15, -26, 30, 52);
    ctx.fillStyle = '#ff6b9d'; ctx.fillRect(-14, -25, 28, 50);
    ctx.fillStyle = '#22164a'; ctx.fillRect(-12, -21, 24, 40);
    ctx.fillStyle = '#ffd1e3'; ctx.fillRect(-3, 21, 6, 2);
    ctx.restore();
    G.gfx.draw(ctx, 'heart', cx, cy, { anchor: 'center', frame: Math.floor(rotT * 4) % 4 });
    // стрелка поворота
    ctx.fillStyle = '#ffd56b';
    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI * 0.15 - i * 0.12;
      ctx.fillRect(Math.round(cx + Math.cos(ang) * 38), Math.round(cy + Math.sin(ang) * 38), 2, 2);
    }
    ctx.fillRect(Math.round(cx + Math.cos(-0.15 * Math.PI) * 38) - 2, Math.round(cy + Math.sin(-0.15 * Math.PI) * 38) - 1, 2, 2);
    G.font.draw(ctx, 'Поверни телефон', cx, cy + 46, { align: 'center', scale: 1.5, color: '#ffd1e3', shadow: '#a8305c' });
    G.font.draw(ctx, 'так будет удобнее играть ♥', cx, cy + 66, { align: 'center', color: '#c8c3e6' });
  }
  const rotSize = { w: 170, h: 300 };
  const rotSnow = G.fx.snowLayer({ count: 45, w: () => rotSize.w, h: () => rotSize.h });

  // ---------- Полноэкранный режим ----------
  // Игрок однажды попросил полный экран — значит, возвращаем его, если браузер
  // сам из него вышел (например, после скачивания рисунка).
  let wantFullscreen = false;
  const isAppMode = () => {
    try { return matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; }
  };
  // pointerup у касаний — «пользовательский жест», в нём браузер разрешает requestFullscreen
  window.addEventListener('pointerup', () => {
    if (wantFullscreen && !document.fullscreenElement && !isAppMode()) G.requestFullscreen();
  }, true);

  G.requestFullscreen = function () {
    wantFullscreen = true;
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        const pr = el.requestFullscreen({ navigationUI: 'hide' });
        if (pr && pr.then) {
          pr.then(() => {
            try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* ignore */ }
          }).catch(() => {});
        }
      } else if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (e) { /* опционально */ }
  };

  // ---------- Цикл ----------
  const STEP = 1 / 60;
  let acc = 0;
  let last = performance.now();
  const errSeen = {};
  function logOnce(e) {
    const k = String(e && e.message);
    if (!errSeen[k]) { errSeen[k] = 1; console.error(e); }
  }

  function update(dt) {
    G.time += dt;
    G.fx._coreUpdate(dt);
    updateTransition(dt);
    if (view.portrait) { rotT += dt; rotSnow.update(dt); return; }
    G.level.update(dt);
    const s = G.scene;
    if (!s) return;
    try {
      if (G.level.active === s && G.level.paused) {
        if (s.updatePaused) s.updatePaused(dt);
      } else if (s.update) {
        s.update(dt);
      }
    } catch (e) { logOnce(e); }
  }

  function render() {
    checkResize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (view.portrait) { drawRotate(); return; }
    ctx.fillStyle = '#0b0718';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const d = view.dpr * view.scale;
    ctx.setTransform(d, 0, 0, d, view.ox * view.dpr, view.oy * view.dpr);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, G.W, G.H); ctx.clip();
    ctx.save();
    ctx.translate(G.fx._shake.x, G.fx._shake.y);
    try { if (G.scene && G.scene.draw) G.scene.draw(ctx); } catch (e) { logOnce(e); }
    ctx.restore();
    ctx.globalAlpha = 1;
    try { G.level.draw(ctx); } catch (e) { logOnce(e); }
    G.fx._coreDrawFlash(ctx);
    drawTransition(ctx);
    ctx.restore();
  }

  // Отладка: прокрутить симуляцию на sec секунд (для автотестов в консоли)
  G.debug.advance = function (sec) {
    const n = Math.round((sec || 1) / STEP);
    for (let i = 0; i < n; i++) update(STEP);
    render();
  };

  function frame(now) {
    let el = (now - last) / 1000;
    last = now;
    if (el > 0.25) el = 0.25;
    acc += el;
    let steps = 0;
    while (acc >= STEP && steps < 5) { update(STEP); acc -= STEP; steps++; }
    if (steps >= 5) acc = 0;
    render();
    requestAnimationFrame(frame);
  }

  // ---------- Авто-пауза ----------
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      G.level.autoPause();
      G.input.releaseAll();
      G.audio.suspend();
    } else {
      G.audio.resume();
      last = performance.now();
    }
  });
  window.addEventListener('pagehide', () => { G.save.write(); });

  // ---------- Service Worker (только http/https; на localhost — выключен, чтобы не мешать разработке) ----------
  function setupSW(params) {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    if (local && !params.has('sw')) {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
      return;
    }
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[sw]', e));
    });
  }

  // ---------- Старт ----------
  function start() {
    let params;
    try { params = new URLSearchParams(location.search); } catch (e) { params = new Map(); }
    G.save.load();
    if (params.has('reset')) { G.save.reset(); console.info('[debug] прогресс сброшен'); }
    if (params.has('unlock')) { G.debug.unlock = true; console.info('[debug] все уровни открыты'); }
    G.audio.muted = G.save.data.sound === false;

    G.input.attach(canvas);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 120));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
    resize();
    setupSW(params);

    let first = 'title', fp = {};
    const lvl = parseInt(params.get && params.get('level'), 10);
    if (lvl >= 1 && lvl <= 5 && G.LEVELS[lvl - 1] && scenes[G.LEVELS[lvl - 1].scene]) first = G.LEVELS[lvl - 1].scene;
    else if (params.has('final')) first = 'final';
    switchScene(first, fp);
    trans = { phase: 'in', t: 0 };
    requestAnimationFrame((t) => { last = t; frame(t); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
