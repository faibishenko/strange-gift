// Титульный экран «Странный подарок»
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  G.registerScene('title', function () {
    let buttons = [];
    let stars = [];
    const snow = G.fx.snowLayer({ count: 80, wind: 5 });
    const fx = G.fx.create();
    let t = 0;
    let blinkT = 2;
    let sparkT = 0;
    let smoke = [];
    let started = false;
    // Пасхалка: 5 тапов по луне → записка
    let moonTaps = 0, moonTapT = 0, moonPop = 0;
    let note = null;          // {k: 0..1 появление} — открыта записка
    let noteButtons = [];

    function layout() {
      stars = G.gfx.makeStars(70, G.W, 120, 11);
      const has = G.save.hasProgress();
      const label = has ? 'Продолжить ♥' : 'Начать приключение';
      const bw = Math.round(G.font.measure(label) + 30);
      buttons = [
        G.ui.button({ x: Math.round(G.W / 2 - bw / 2), y: G.W < 350 ? 123 : 128, w: bw, h: 26, text: label, style: 'primary', onClick: start }),
        G.ui.button({ x: G.W - 34, y: 8, w: 24, h: 20, style: 'small',
          icon: () => (G.audio.muted ? 'sound_off' : 'sound_on'), onClick: () => G.audio.toggleMute() })
      ];
      noteButtons = [
        G.ui.button({ x: Math.round(G.W / 2 - 40), y: 0, w: 80, h: 20, text: 'Закрыть', style: 'secondary', onClick: closeNote })
      ];
    }

    function start() {
      if (started) return;
      started = true;
      G.requestFullscreen();
      fx.burst(G.W / 2, 140, { kind: 'hearts', count: 16, radial: true, speed: 1.3 });
      G.go('map');
    }

    const MOON = { dx: 46, y: 36, r: 12 };
    const NOTE_TEXT = 'Луна красивая, как и ты. Но ты начни играть\u00A0)';
    function moonX() { return G.W - MOON.dx; }

    function tapMoon() {
      moonTaps++;
      moonTapT = 1.6;            // окно между тапами
      moonPop = 1;
      const mx = moonX();
      fx.burst(mx, MOON.y, { kind: 'sparkle', count: 6 + moonTaps * 2, speed: 0.6 + moonTaps * 0.12 });
      G.audio.sfx(moonTaps < 5 ? 'pop' : 'unlock');
      if (moonTaps >= 5) { moonTaps = 0; openNote(); }
    }
    function openNote() {
      note = { k: 0 };
      G.audio.sfx('heart');
      G.input.releaseScenePointers && G.input.releaseScenePointers();
      const mx = moonX();
      fx.burst(mx, MOON.y, { kind: 'hearts', count: 18, radial: true, speed: 1.2 });
      fx.burst(G.W / 2, 90, { kind: 'hearts', count: 14, radial: true, speed: 1 });
    }
    function closeNote() {
      if (!note) return;
      note = null;
      fx.burst(G.W / 2, 100, { kind: 'sparkle', count: 14 });
    }
    function noteRect() {
      const w = Math.min(G.W - 40, 236);
      const th = G.font.height(NOTE_TEXT, { maxWidth: w - 28, lineHeight: 11 });
      const h = Math.round(th + 62);
      return { x: Math.round(G.W / 2 - w / 2), y: Math.round(G.H / 2 - h / 2) - 4, w, h, th };
    }
    // Пиксельная записка: кремовый листок с «скрепкой»-сердечком, лёгкое покачивание
    function drawNote(ctx) {
      const k = U.easeOutBack(Math.min(1, note.k));
      ctx.save();
      ctx.globalAlpha = Math.min(1, note.k * 3) * 0.55;
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, G.W, G.H);
      ctx.restore();
      const r = noteRect();
      const oy = Math.round((1 - k) * 40);
      const nb = noteButtons[0];
      nb.x = Math.round(G.W / 2 - nb.w / 2); nb.y = r.y + r.h - 28 + oy;
      ctx.save();
      ctx.globalAlpha = Math.min(1, note.k * 2.5);
      G.gfx.glow(ctx, G.W / 2, r.y + r.h / 2 + oy, r.w * 0.62, '#ff9ec4', 0.22);
      G.gfx.panel(ctx, r.x, r.y + oy, r.w, r.h, 'card');
      // линовка листка
      ctx.fillStyle = '#f3dcd0';
      for (let yy = r.y + 26 + oy; yy < r.y + 26 + r.th + oy; yy += 11) ctx.fillRect(r.x + 10, yy + 8, r.w - 20, 1);
      // скрепка-сердечко сверху
      G.gfx.draw(ctx, 'heart_big', G.W / 2, r.y + oy + 1 + Math.sin(t * 3) * 1, { anchor: 'center', frame: Math.floor(t * 2) % 2 });
      G.font.draw(ctx, 'Записка', G.W / 2, r.y + 12 + oy, { align: 'center', color: '#a8305c' });
      G.font.draw(ctx, NOTE_TEXT, G.W / 2, r.y + 26 + oy, { align: 'center', color: '#4a2340', heartColor: '#e63950', maxWidth: r.w - 28, lineHeight: 11 });
      G.ui.drawButtons(ctx, noteButtons);
      ctx.restore();
    }

    // на узком экране домик сдвинут к краю, чтобы крыша не упиралась в кнопку
    function houseX() { return G.W - (G.W < 350 ? 62 : 84); }

    function drawHouse(ctx, x, y) {
      // x,y — левый нижний угол
      const w = 64, h = 34;
      // стены
      ctx.fillStyle = '#1b1236'; ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = '#241848'; ctx.fillRect(x + 2, y - h, w - 4, 2);
      // брёвна
      ctx.fillStyle = '#160e2c';
      for (let yy = y - h + 6; yy < y; yy += 6) ctx.fillRect(x, yy, w, 1);
      // труба
      ctx.fillStyle = '#1b1236'; ctx.fillRect(x + w - 18, y - h - 26, 8, 16);
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(x + w - 19, y - h - 27, 10, 2);
      // крыша
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = '#120a26';
        ctx.fillRect(x - 6 + i, y - h - i, w + 12 - i * 2, 1);
      }
      // снег на крыше
      ctx.fillStyle = '#e8e4f7';
      for (let i = 0; i < 22; i++) {
        ctx.fillRect(x - 7 + i, y - h - i - 1, 2, 2);
        ctx.fillRect(x + w + 5 - i, y - h - i - 1, 2, 2);
      }
      ctx.fillRect(x - 7, y - h, w + 14, 2);
      ctx.fillStyle = '#c8c3e6';
      for (let i = 0; i < w + 14; i += 5) ctx.fillRect(x - 7 + i, y - h + 2, 2, 1 + (i % 3));
      // окно с тёплым светом
      const wx = x + 12, wy = y - h + 10;
      const flick = 0.85 + Math.sin(t * 7) * 0.05 + Math.sin(t * 13) * 0.04;
      G.gfx.glow(ctx, wx + 8, wy + 7, 26, '#ffb347', 0.5 * flick);
      ctx.fillStyle = '#3d2410'; ctx.fillRect(wx - 1, wy - 1, 18, 16);
      ctx.fillStyle = '#ffd56b'; ctx.fillRect(wx, wy, 16, 14);
      ctx.fillStyle = '#ffe9a8'; ctx.fillRect(wx + 1, wy + 1, 6, 5);
      ctx.fillStyle = '#ffb347'; ctx.fillRect(wx + 9, wy + 8, 6, 5);
      ctx.fillStyle = '#3d2410'; ctx.fillRect(wx + 7, wy, 2, 14); ctx.fillRect(wx, wy + 6, 16, 2);
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(wx - 2, wy + 14, 20, 2);
      // дверь
      ctx.fillStyle = '#2d1d10'; ctx.fillRect(x + 40, y - 22, 12, 22);
      ctx.fillStyle = '#4a3018'; ctx.fillRect(x + 41, y - 21, 10, 21);
      ctx.fillStyle = '#ffd56b'; ctx.fillRect(x + 48, y - 11, 1, 2);
      // венок на двери
      G.gfx.circle(ctx, x + 46, y - 16, 3, '#3fa37a');
      G.gfx.circle(ctx, x + 46, y - 16, 1, '#4a3018');
      ctx.fillStyle = '#e63950'; ctx.fillRect(x + 45, y - 13, 3, 1);
      // гирлянда по крыше
      G.gfx.garland(ctx, x - 4, x + w + 4, y - h + 2, 4, t, { step: 9, phase: 1 });
      // дым
      for (const s of smoke) {
        ctx.globalAlpha = 0.25 * (1 - s.k);
        G.gfx.circle(ctx, s.x, s.y, 2 + s.k * 4, '#c8c3e6');
      }
      ctx.globalAlpha = 1;
    }

    let dropT = 0;   // старт анимации «буквы падают»
    const scene = {
      enter() {
        dropT = G.time + 0.3;
        layout();
        G.audio.music('title');
      },
      resize() { layout(); },
      update(dt) {
        t += dt;
        snow.update(dt);
        fx.update(dt);
        G.ui.updateButtons(buttons, dt);
        blinkT -= dt;
        if (blinkT < -0.14) blinkT = U.rand(2, 4.5);
        // искорки на заголовке
        sparkT -= dt;
        if (sparkT <= 0) {
          sparkT = U.rand(0.15, 0.45);
          fx.burst(G.W / 2 + U.rand(-80, 80), U.rand(24, 76), { kind: 'sparkle', count: 4, speed: 0.4 });
        }
        // дым из трубы
        const hx = houseX();
        if (Math.random() < dt * 3) smoke.push({ x: hx + 64 - 14, y: 176 - 34 - 28, k: 0 });
        for (const s of smoke) { s.k += dt * 0.35; s.y -= dt * 8; s.x += dt * 5 + Math.sin(t + s.k * 5) * 0.1; }
        smoke = smoke.filter((s) => s.k < 1);
        // пасхалка
        if (moonTapT > 0) { moonTapT -= dt; if (moonTapT <= 0) moonTaps = 0; }
        moonPop = Math.max(0, moonPop - dt * 4);
        if (note) { note.k = Math.min(1, note.k + dt * 2.2); G.ui.updateButtons(noteButtons, dt); }
      },
      draw(ctx) {
        const W = G.W, H = G.H;
        G.gfx.sky(ctx, ['#070514', '#140d2b', '#2a1a5a', '#4b2f7a'], W, H, 16);
        G.gfx.drawStars(ctx, stars, t);
        // луна (пасхалка: 5 тапов) — чуть «подпрыгивает» от каждого тапа
        G.gfx.moon(ctx, moonX(), MOON.y - Math.round(moonPop * 2), MOON.r + (moonPop > 0.5 ? 1 : 0));
        if (moonTaps > 0) G.gfx.glow(ctx, moonX(), MOON.y, 18 + moonTaps * 3, '#ffd1e3', 0.12 * moonTaps);
        // дальние горы и холмы
        G.gfx.hills(ctx, 150, 10, 0.02, 1.3, '#2b1f5c', W, H);
        G.gfx.hills(ctx, 162, 6, 0.035, 4.1, '#3a2d74', W, H);
        // ёлочки вдалеке
        for (let i = 0; i < 6; i++) {
          const x = (i * 71 + 23) % (W - 20) + 10;
          G.gfx.draw(ctx, 'tree', x, 168 - (i % 2) * 4, { anchor: 'bottom', scale: 0.5, frame: Math.floor(t * 2 + i) % 3, alpha: 0.6 });
        }
        // снежная земля
        G.gfx.hills(ctx, 174, 3, 0.05, 0.4, '#c8c3e6', W, H);
        G.gfx.hills(ctx, 177, 2, 0.08, 2.2, '#e8e4f7', W, H);
        // домик и ёлка
        const hx = houseX();
        drawHouse(ctx, hx, 177);
        G.gfx.draw(ctx, 'tree', hx - 20, 180, { anchor: 'bottom', frame: Math.floor(t * 2.5) % 3 });
        G.gfx.draw(ctx, 'gift', hx - 30, 182, { anchor: 'bottom', scale: 0.75 });
        // принцесса
        const px = Math.max(48, W * 0.15);
        G.gfx.glow(ctx, px, 160, 30, '#ff9ec4', 0.18);
        ctx.fillStyle = 'rgba(40,20,80,0.35)'; ctx.fillRect(px - 12, 179, 24, 2);
        const bob = Math.sin(t * 2) > 0.92 ? 1 : 0;
        G.gfx.draw(ctx, 'princess', px, 180 + bob, { anchor: 'bottom', scale: 2, frame: blinkT < 0 ? 1 : 0 });

        // гирлянды сверху
        G.gfx.garland(ctx, -6, W * 0.55, 1, 12, t, { step: 13 });
        G.gfx.garland(ctx, W * 0.45, W + 6, 1, 10, t, { step: 13, phase: 2.5 });

        // заголовок
        const cx = W / 2;
        G.gfx.glow(ctx, cx, 50, 70, '#ff6b9d', 0.12 + 0.04 * Math.sin(t * 2));
        drawTitle(ctx, 'Странный', cx, 24, dropT);
        drawTitle(ctx, 'подарок', cx, 52, dropT + 0.65);
        G.font.draw(ctx, 'Привет, Принцесса! В честь нашего первого Нового года вместе для тебя приготовлено маленькое приключение…', cx, 84, {
          align: 'center', color: '#ffd1e3', shadow: '#140d2b', maxWidth: Math.min(W - 60, 260), lineHeight: 11
        });
        if (G.save.hasProgress()) {
          G.font.draw(ctx, '♥ ' + G.save.totalHearts() + '/' + G.save.maxHearts(), cx, 160, { align: 'center', color: '#ffffff', shadow: '#140d2b' });
        }
        G.ui.drawButtons(ctx, buttons);
        snow.draw(ctx);
        if (note) drawNote(ctx);
        fx.draw(ctx);
      },
      pointerDown(p) {
        if (note) { if (!G.ui.handleDown(noteButtons, p) && note.k >= 1 && !U.inRect(p, noteRect())) closeNote(); return; }
        if (G.ui.handleDown(buttons, p)) return;
        if (U.dist(p.x, p.y, moonX(), MOON.y) < MOON.r + 6) tapMoon();
      },
      pointerMove(p) { G.ui.handleMove(note ? noteButtons : buttons, p); },
      pointerUp(p) { G.ui.handleUp(note ? noteButtons : buttons, p); }
    };

    // Крупный волнистый заголовок с блеском
    function drawTitle(ctx, text, cx, y, drop) {
      const sc = 3;
      const o = { align: 'center', scale: sc, drop };
      G.font.draw(ctx, text, cx, y + 2, Object.assign({ color: '#2a0f3a' }, o));
      G.font.draw(ctx, text, cx, y, Object.assign({ color: '#ff6b9d', outline: '#2a0f3a' }, o));
      // светлая верхняя половина букв
      ctx.save();
      ctx.beginPath(); ctx.rect(0, y - 6, G.W, 11); ctx.clip();
      G.font.draw(ctx, text, cx, y, Object.assign({ color: '#ffd1e3' }, o));
      ctx.restore();
      // бегущий блик
      const w = G.font.measure(text, sc);
      const bx = cx - w / 2 + ((t * 70) % (w + 120)) - 60;
      ctx.save();
      ctx.beginPath(); ctx.rect(bx, y - 6, 10, 30); ctx.clip();
      G.font.draw(ctx, text, cx, y, Object.assign({ color: '#ffffff' }, o));
      ctx.restore();
    }

    return scene;
  });
})();
