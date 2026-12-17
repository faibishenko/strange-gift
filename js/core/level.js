// Жизненный цикл уровня: карточка-интро, пауза, «Уровень пройден!», тосты
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  const PRAISE = ['Умница! ♥', 'Ты лучшая!', 'Как красиво получилось!', 'Я тобой горжусь ♥', 'Шедеврально!'];

  const L = G.level = {
    active: null,     // объект сцены уровня (после begin)
    index: -1,
    paused: false,
    mode: null,       // null | 'intro' | 'pause' | 'complete'
    fx: null          // частицы поверх всего (конфетти)
  };

  let t = 0;          // время текущего оверлея
  let page = 0;       // страница реплик в интро
  let typed = 0;      // напечатано символов
  let typeAcc = 0;
  let buttons = [];
  let complete = null; // {hearts, target, shown, acc}
  const toasts = [];

  const pauseBtn = G.ui.button({ w: 22, h: 20, style: 'small', icon: 'pause', onClick: () => L.openPause() });

  function lv() { return (G.LEVELS && G.LEVELS[L.index]) || { title: '', goal: '', controls: '', target: 0, intro: [''] }; }

  // ---------- Публичное API ----------
  L.begin = function (sceneObj, levelIndex) {
    L.active = sceneObj;
    L.index = levelIndex;
    L.paused = true;
    L.mode = 'intro';
    L.dropT = G.time + 0.25;
    t = 0; page = 0; typed = 0; typeAcc = 0;
    G.ui.hudReset();
    buildIntro();
  };

  L.complete = function (levelIndex, hearts) {
    if (L.mode === 'complete') return;
    if (levelIndex == null) levelIndex = L.index;
    G.save.completeLevel(levelIndex, hearts);
    L.index = levelIndex;
    G.input.releaseScenePointers();
    L.mode = 'complete';
    L.paused = true;
    t = 0;
    const target = (G.LEVELS[levelIndex] || {}).target || hearts;
    complete = { hearts: Math.min(hearts, Math.max(target, hearts)), target, shown: 0, acc: 0 };
    G.audio.sfx('win');
    L.fx.burst(G.W / 2, G.H * 0.35, { kind: 'confetti', count: 70 });
    L.fx.burst(G.W / 2, G.H * 0.35, { kind: 'hearts', count: 14, radial: true, speed: 1.4 });
    buttons = [
      G.ui.button({ text: 'Дальше ▶', w: 110, h: 24, style: 'primary', onClick: () => {
        G.go('map', { completed: levelIndex });
      } })
    ];
    layout();
  };

  L.toast = function (text, seconds) {
    // одинаковый тост не дублируем — продлеваем
    const same = toasts.find((x) => x.text === text);
    if (same) { same.life = Math.max(same.life, same.t + (seconds || 2)); return; }
    toasts.push({ text, t: 0, life: seconds || 2 });
    if (toasts.length > 3) toasts.shift();
  };

  L.openPause = function () {
    if (!L.active || L.mode) return;
    G.input.releaseScenePointers();
    L.mode = 'pause';
    L.paused = true;
    t = 0;
    buttons = [
      G.ui.button({ text: 'Продолжить', w: 130, h: 22, style: 'primary', onClick: () => L.closePause() }),
      G.ui.button({ text: 'Начать заново', w: 130, h: 22, style: 'secondary', onClick: () => {
        L.closePause();
        if (L.active && L.active.restart) L.active.restart();
      } }),
      G.ui.button({ text: 'На карту', w: 130, h: 22, style: 'secondary', onClick: () => G.go('map') }),
      G.ui.button({ text: () => (G.audio.muted ? 'Звук: выкл' : 'Звук: вкл'),
        icon: () => (G.audio.muted ? 'sound_off' : 'sound_on'),
        w: 130, h: 22, style: 'small', onClick: () => G.audio.toggleMute() })
    ];
    layout();
  };
  L.closePause = function () {
    if (L.mode !== 'pause') return;
    L.mode = null;
    L.paused = false;
    buttons = [];
  };
  L.togglePause = function () {
    if (L.mode === 'pause') L.closePause();
    else if (!L.mode) L.openPause();
  };
  // Авто-пауза (сворачивание, поворот в портрет)
  L.autoPause = function () { if (L.active && !L.mode) L.openPause(); };

  // Сброс при смене сцены (вызывает ядро)
  L._reset = function () {
    L.active = null; L.index = -1; L.paused = false; L.mode = null;
    buttons = []; complete = null;
    G.ui.resetButtons([pauseBtn]);
  };

  // ---------- Интро ----------
  function introLines() { const a = lv().intro; return Array.isArray(a) ? a : [a || '']; }
  function buildIntro() {
    const lines = introLines();
    const last = page >= lines.length - 1;
    buttons = [
      G.ui.button({ text: last ? 'Поехали!' : 'Дальше ▶', w: 104, h: 24, style: 'primary', onClick: () => {
        const ls = introLines();
        if (typed < ls[page].length) { typed = ls[page].length; return; }
        if (page < ls.length - 1) { page++; typed = 0; buildIntro(); return; }
        L.mode = null; L.paused = false; buttons = [];
        G.audio.sfx('whoosh');
      } })
    ];
    layout();
  }

  // геометрия карточки интро
  function introRect() {
    const w = Math.min(G.W - 20, 340);
    const L0 = lv();
    const ts = G.font.measure(L0.title, 2) <= w - 40 ? 2 : 1;
    const gh = G.font.height('Цель: ' + L0.goal, { maxWidth: w - 36, lineHeight: 11 });
    const ch = L0.controls ? G.font.height(L0.controls, { maxWidth: w - 36, lineHeight: 11 }) : 0;
    const h = Math.min(G.H - 10, 36 + 62 + 7 + gh + ch + 6 + 24 + 9);
    return { x: Math.round((G.W - w) / 2), y: Math.round((G.H - h) / 2) + 3, w, h, ts };
  }
  function pauseRect() { const w = 170, h = 150; return { x: Math.round((G.W - w) / 2), y: Math.round((G.H - h) / 2), w, h }; }
  function completeRect() { const w = Math.min(G.W - 30, 260), h = 140; return { x: Math.round((G.W - w) / 2), y: Math.round((G.H - h) / 2), w, h }; }

  function layout() {
    pauseBtn.x = G.W - 10 - pauseBtn.w; pauseBtn.y = 8;
    if (L.mode === 'intro' && buttons[0]) {
      const r = introRect();
      buttons[0].x = Math.round(r.x + r.w / 2 - buttons[0].w / 2);
      buttons[0].y = r.y + r.h - 31;
    } else if (L.mode === 'pause') {
      const r = pauseRect();
      buttons.forEach((b, i) => { b.x = Math.round(r.x + (r.w - b.w) / 2); b.y = r.y + 30 + i * 28; });
    } else if (L.mode === 'complete' && buttons[0]) {
      const r = completeRect();
      buttons[0].x = Math.round(r.x + r.w / 2 - buttons[0].w / 2);
      buttons[0].y = r.y + r.h - 34;
    }
  }

  // ---------- Ввод ----------
  L.handlePointer = function (type, p) {
    if (type === 'down') {
      if (L.mode) {
        if (!G.ui.handleDown(buttons, p) && L.mode === 'intro') {
          // тап по карточке — допечатать текст
          const ls = introLines();
          if (typed < ls[page].length) typed = ls[page].length;
        }
        return true; // модальный оверлей съедает всё
      }
      if (L.active && G.ui.handleDown([pauseBtn], p)) return true;
      return false;
    }
    if (type === 'move') {
      G.ui.handleMove(buttons, p) || G.ui.handleMove([pauseBtn], p);
      return true;
    }
    if (type === 'up') {
      G.ui.handleUp(buttons, p) || G.ui.handleUp([pauseBtn], p);
      return true;
    }
    return false;
  };

  // ---------- Обновление ----------
  L.update = function (dt) {
    t += dt;
    layout();
    G.ui.updateButtons(buttons, dt);
    G.ui.updateButtons([pauseBtn], dt);
    L.fx.update(dt);
    if (L.mode === 'intro') {
      const text = introLines()[page] || '';
      if (t > 0.35 && typed < text.length) {
        typeAcc += dt * 45;
        while (typeAcc >= 1 && typed < text.length) {
          typeAcc -= 1; typed++;
          if (typed % 3 === 0 && text[typed - 1] !== ' ') G.audio.sfx('type');
        }
      }
    }
    if (L.mode === 'complete' && complete) {
      complete.acc += dt;
      const showN = Math.min(complete.target, complete.hearts);
      if (t > 0.5 && complete.shown < showN && complete.acc > 0.12) {
        complete.acc = 0;
        complete.shown++;
        G.audio.sfx('pop');
      }
    }
    for (let i = toasts.length - 1; i >= 0; i--) {
      toasts[i].t += dt;
      if (toasts[i].t >= toasts[i].life) toasts.splice(i, 1);
    }
  };

  // ---------- Отрисовка ----------
  function dim(ctx, a) {
    ctx.fillStyle = 'rgba(8,4,20,' + a + ')';
    ctx.fillRect(-20, -20, G.W + 40, G.H + 40);
  }

  function drawIntro(ctx) {
    const k = U.clamp(t / 0.45, 0, 1);
    dim(ctx, 0.55 * k);
    const r = introRect();
    const oy = (1 - U.easeOutBack(k)) * 60;
    ctx.save();
    ctx.translate(0, oy);
    const L0 = lv();
    G.gfx.panel(ctx, r.x, r.y, r.w, r.h, 'card');
    // заголовок-лента
    const n = L.index + 1;
    G.gfx.panel(ctx, r.x + 10, r.y - 7, r.w - 20, r.ts === 2 ? 37 : 30, 'dialog');
    G.font.draw(ctx, 'Уровень ' + n, r.x + r.w / 2, r.y - 1, { align: 'center', color: '#ff9ec4' });
    G.font.draw(ctx, L0.title, r.x + r.w / 2, r.y + 10, { align: 'center', color: '#ffffff', shadow: '#a8305c', drop: L.dropT, scale: r.ts });

    // портрет «его»
    const px = r.x + 10, py = r.y + 36;
    G.gfx.panel(ctx, px, py, 42, 62, { outer: '#4a2340', border: '#e8a0b8', fill: '#2c1f5c', hi: '#3c2c78', lo: null, shadow: null });
    G.gfx.glow(ctx, px + 21, py + 30, 22, '#ff9ec4', 0.25);
    const waveF = Math.floor(G.time * 3) % 2;
    G.gfx.draw(ctx, 'santa', px + 21, py + 59, { anchor: 'bottom', scale: 2, frame: (G.time % 4 < 1.6) ? 2 + waveF : (G.time % 4 < 3.85 ? 0 : 1), sx: 1 });

    // облачко реплики
    const bx = px + 50, by = py, bw = r.x + r.w - 10 - bx, bh = 62;
    G.gfx.panel(ctx, bx, by, bw, bh, { outer: '#4a2340', border: '#ffb3cf', fill: '#ffffff', hi: null, lo: '#f3e6ee', shadow: null });
    // хвостик облачка
    ctx.fillStyle = '#4a2340'; ctx.fillRect(bx - 4, by + 14, 5, 5);
    ctx.fillStyle = '#ffb3cf'; ctx.fillRect(bx - 3, by + 15, 4, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 1, by + 16, 3, 1);
    const text = introLines()[page] || '';
    G.font.draw(ctx, text, bx + 6, by + 6, { color: '#3a1f4a', maxWidth: bw - 12, maxChars: typed, lineHeight: 11 });
    if (introLines().length > 1) {
      G.font.draw(ctx, (page + 1) + '/' + introLines().length, bx + bw - 6, by + bh - 11, { align: 'right', color: '#c08aa8' });
    }

    // цель и управление
    let yy = py + 68;
    G.gfx.draw(ctx, 'heart', r.x + 14, yy + 1, { frame: Math.floor(G.time * 4) % 4 });
    yy += G.font.draw(ctx, 'Цель: ' + L0.goal, r.x + 26, yy, { color: '#7a2350', maxWidth: r.w - 36, lineHeight: 11 });
    if (L0.controls) {
      G.font.draw(ctx, L0.controls, r.x + 26, yy + 1, { color: '#8a7090', maxWidth: r.w - 36, lineHeight: 11 });
    }
    ctx.restore();
    ctx.save(); ctx.translate(0, oy);
    G.ui.drawButtons(ctx, buttons);
    ctx.restore();
  }

  function drawPause(ctx) {
    const k = U.clamp(t / 0.25, 0, 1);
    dim(ctx, 0.6 * k);
    const r = pauseRect();
    const s = 0.8 + 0.2 * U.easeOutBack(k);
    ctx.save();
    ctx.translate(G.W / 2, G.H / 2); ctx.scale(s, s); ctx.translate(-G.W / 2, -G.H / 2);
    G.gfx.panel(ctx, r.x, r.y, r.w, r.h, 'dialog');
    G.font.draw(ctx, 'Пауза', r.x + r.w / 2, r.y + 10, { align: 'center', color: '#ffd1e3', shadow: '#a8305c', scale: 1 });
    G.gfx.draw(ctx, 'heart', r.x + r.w / 2 - 28, r.y + 14, { anchor: 'center', frame: Math.floor(G.time * 4) % 4 });
    G.gfx.draw(ctx, 'heart', r.x + r.w / 2 + 28, r.y + 14, { anchor: 'center', frame: Math.floor(G.time * 4 + 2) % 4 });
    G.ui.drawButtons(ctx, buttons);
    ctx.restore();
  }

  function drawComplete(ctx) {
    const k = U.clamp(t / 0.5, 0, 1);
    dim(ctx, 0.5 * k);
    const r = completeRect();
    const oy = (1 - U.easeOutBack(k)) * -80;
    ctx.save();
    ctx.translate(0, oy);
    G.gfx.glow(ctx, G.W / 2, r.y + 20, 70, '#ffd56b', 0.25 + 0.1 * Math.sin(G.time * 3));
    G.gfx.panel(ctx, r.x, r.y, r.w, r.h, 'dialog');
    G.font.draw(ctx, 'Уровень пройден!', r.x + r.w / 2, r.y + 10, { align: 'center', color: '#ffd56b', outline: '#3d2410', scale: 2, wave: true });
    // сердечки
    const c = complete || { target: 0, shown: 0, hearts: 0 };
    const n = c.target;
    const sp = n > 8 ? 12 : 16;
    const x0 = r.x + r.w / 2 - ((n - 1) * sp) / 2;
    for (let i = 0; i < n; i++) {
      const filled = i < c.shown;
      const pop = filled && i === c.shown - 1 ? 1 + 0.4 * Math.max(0, 1 - c.acc / 0.12) : 1;
      G.gfx.draw(ctx, filled ? 'heart' : 'heart_empty', x0 + i * sp, r.y + 48, { anchor: 'center', scale: (n > 8 ? 1 : 1.5) * pop, frame: Math.floor(G.time * 4 + i) % 4 });
    }
    G.font.draw(ctx, '♥ ' + c.hearts + ' / ' + c.target, r.x + r.w / 2, r.y + 62, { align: 'center', color: '#ffffff' });
    G.font.draw(ctx, PRAISE[Math.max(0, L.index) % PRAISE.length], r.x + r.w / 2, r.y + 78, { align: 'center', color: '#ff9ec4' });
    G.ui.drawButtons(ctx, buttons);
    ctx.restore();
  }

  function drawToasts(ctx) {
    // нижний край стопки и центр по X; сцена может переопределить (scene.toastY / scene.toastX),
    // например, чтобы поднять тост над своими кнопками
    const sy = G.scene && G.scene.toastY != null ? U.val(G.scene.toastY) : null;
    const sx = G.scene && G.scene.toastX != null ? U.val(G.scene.toastX) : null;
    let y = typeof sy === 'number' ? sy : G.H - 14;
    const cx = typeof sx === 'number' ? sx : G.W / 2;
    const maxW = Math.min(G.W - 20, 2 * Math.min(cx, G.W - cx) - 8);
    for (let i = toasts.length - 1; i >= 0; i--) {
      const ts = toasts[i];
      const kin = U.clamp(ts.t / 0.25, 0, 1);
      const kout = U.clamp((ts.life - ts.t) / 0.3, 0, 1);
      const a = Math.min(kin, kout);
      const w = Math.min(maxW, G.font.measure(ts.text) + 20);
      const lines = G.font.wrap(ts.text, w - 16, 1).length;
      const h = 8 + lines * 11;
      const yy = y - h + (1 - U.easeOutBack(kin)) * 16;
      const pa = ctx.globalAlpha;
      ctx.globalAlpha = pa * a;
      G.gfx.panel(ctx, Math.round(cx - w / 2), yy, w, h, 'dialog');
      G.font.draw(ctx, ts.text, Math.round(cx), yy + 5, { align: 'center', color: '#ffffff', maxWidth: w - 16, lineHeight: 11 });
      ctx.globalAlpha = pa;
      y = yy - 4;
    }
  }

  // Рисуется ядром поверх сцены
  L.draw = function (ctx) {
    if (L.active && !L.mode) G.ui.drawButton(ctx, pauseBtn);
    if (L.mode === 'intro') drawIntro(ctx);
    else if (L.mode === 'pause') drawPause(ctx);
    else if (L.mode === 'complete') drawComplete(ctx);
    drawToasts(ctx);
    L.fx.draw(ctx);
  };

  L.fx = G.fx.create();
})();
