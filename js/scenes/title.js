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

    function layout() {
      stars = G.gfx.makeStars(70, G.W, 120, 11);
      const has = G.save.hasProgress();
      const label = has ? 'Продолжить ♥' : 'Начать приключение';
      const bw = Math.round(G.font.measure(label) + 30);
      buttons = [
        G.ui.button({ x: Math.round(G.W / 2 - bw / 2), y: G.W < 350 ? 120 : 128, w: bw, h: 26, text: label, style: 'primary', onClick: start }),
        G.ui.button({ x: G.W - 34, y: 8, w: 24, h: 20, style: 'small',
          icon: () => (G.audio.muted ? 'sound_off' : 'sound_on'), onClick: () => G.audio.toggleMute() })
      ];
    }

    function start() {
      if (started) return;
      started = true;
      G.requestFullscreen();
      fx.burst(G.W / 2, 140, { kind: 'hearts', count: 16, radial: true, speed: 1.3 });
      G.go('map');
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

    const scene = {
      enter() {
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
      },
      draw(ctx) {
        const W = G.W, H = G.H;
        G.gfx.sky(ctx, ['#070514', '#140d2b', '#2a1a5a', '#4b2f7a'], W, H, 16);
        G.gfx.drawStars(ctx, stars, t);
        G.gfx.moon(ctx, W - 46, 36, 12);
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
        drawTitle(ctx, 'Странный', cx, 24);
        drawTitle(ctx, 'подарок', cx, 52);
        G.font.draw(ctx, 'Привет, Принцесса! Для тебя приготовлено одно маленькое приключение…', cx, 86, {
          align: 'center', color: '#ffd1e3', shadow: '#140d2b', maxWidth: Math.min(W - 60, 260), lineHeight: 11
        });
        if (G.save.hasProgress()) {
          G.font.draw(ctx, '♥ ' + G.save.totalHearts() + '/' + G.save.maxHearts(), cx, 160, { align: 'center', color: '#ffffff', shadow: '#140d2b' });
        }
        G.ui.drawButtons(ctx, buttons);
        fx.draw(ctx);
        snow.draw(ctx);
      },
      pointerDown(p) { G.ui.handleDown(buttons, p); },
      pointerMove(p) { G.ui.handleMove(buttons, p); },
      pointerUp(p) { G.ui.handleUp(buttons, p); }
    };

    // Крупный волнистый заголовок с блеском
    function drawTitle(ctx, text, cx, y) {
      const sc = 3;
      const o = { align: 'center', scale: sc, wave: true };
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
