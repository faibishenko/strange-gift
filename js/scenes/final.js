// Финал: встреча, салют из сердечек, текст посимвольно, карточка с QR-кодом
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  const LINES = [
    'Ты прошла все испытания ♥',
    'Но самое интересное только начинается…',
    'У меня для тебя есть кое-что особенное!'
  ];

  G.registerScene('final', function () {
    let t = 0;
    let phase = 'walk';      // walk → meet → text → card
    let phaseT = 0;
    let line = 0, typed = 0, typeAcc = 0, holdT = 0;
    let cardK = 0;           // 0..1 выезд карточки
    let stars = [];
    let buttons = [];
    let cardButtons = [];
    const snow = G.fx.snowLayer({ count: 70, wind: 3 });
    const fx = G.fx.create();
    let rocketT = 1.2;
    const rockets = [];
    let qrCanvas = null, qrError = null, giftUrl = '';
    let drawingImg = null;

    const pr = { x: -20 }, hm = { x: 0 };

    function cfgUrl() {
      const c = window.GIFT_CONFIG || {};
      const raw = (c.giftUrl || '').trim();
      if (!raw) return '';
      try { return new URL(raw, location.href).href; } catch (e) { return raw; }
    }

    function cardRect() {
      const w = Math.round(U.clamp(G.W * 0.45, 140, 176));
      const h = 186;
      const x0 = G.W - w - 8;
      const x = Math.round(x0 + (1 - U.easeOutBack(cardK)) * (w + 30));
      return { x, y: 7, w, h, x0 };
    }

    function layout() {
      stars = G.gfx.makeStars(80, G.W, 110, 21);
      buttons = [
        G.ui.button({ x: 10, y: 8, w: 76, h: 20, style: 'small', icon: 'back', text: 'На карту', onClick: () => G.go('map'),
          visible: () => phase === 'card' }),
        G.ui.button({ x: 0, y: 0, w: 120, h: 20, style: 'secondary', text: 'Сохранить рисунок', onClick: saveDrawing,
          visible: () => phase === 'card' && !!drawingImg })
      ];
      cardButtons = [
        G.ui.button({ x: 0, y: 0, w: 120, h: 24, style: 'primary', text: 'Открыть подсказку', onClick: openGift,
          visible: () => phase === 'card' && cardK > 0.9 && !!qrCanvas })
      ];
      relayout();
    }
    function relayout() {
      const r = cardRect();
      const leftW = r.x0 - 8;
      // кнопка сохранения рисунка — под рамкой
      const sb = buttons[1];
      sb.w = Math.min(124, leftW - 16);
      sb.textScale = 1;
      sb.x = Math.round(leftW / 2 - sb.w / 2 + 4);
      sb.y = 86;
      const ob = cardButtons[0];
      ob.w = r.w - 16;
      ob.x = r.x + 8;
      ob.y = r.y + r.h - 32;
    }

    function openGift() {
      if (!giftUrl) return;
      let w = null;
      try { w = window.open(giftUrl, '_blank'); if (w) w.opener = null; } catch (e) { w = null; }
      if (!w) location.href = giftUrl;
    }

    function saveDrawing() {
      const d = G.save.data.drawing;
      if (!d) return;
      try {
        const a = document.createElement('a');
        a.href = d;
        a.download = 'moy-risunok-serdechko.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        G.level.toast('Рисунок сохранён ♥', 2);
      } catch (e) {
        G.level.toast('Не получилось сохранить :(', 2);
      }
    }

    function charTargets() {
      // где стоят персонажи: в центре, а при карточке — левее
      const r = cardRect();
      const centerFull = G.W / 2;
      const centerLeft = (r.x0 - 8) / 2 + 4;
      const c = U.lerp(centerFull, centerLeft, U.easeInOutQuad(cardK));
      return { c, pr: c - 26, hm: c + 26 };
    }

    function launchRocket() {
      const r = cardRect();
      const maxX = phase === 'card' ? r.x0 - 10 : G.W - 20;
      rockets.push({ x: U.rand(20, Math.max(40, maxX)), y: G.H - 30, vy: U.rand(-120, -95), tx: 0, trail: [] });
    }

    const scene = {
      // тосты («Рисунок сохранён») — слева над персонажами, не поверх карточки с QR
      toastX: () => (phase === 'card' ? Math.round((cardRect().x0 - 8) / 2 + 4) : G.W / 2),
      toastY: () => (phase === 'card' ? 124 : G.H - 14),
      enter() {
        giftUrl = cfgUrl();
        if (giftUrl) {
          try { qrCanvas = G.qr.toCanvas(G.qr.encode(giftUrl)); } catch (e) { qrError = e.message; console.warn(e); }
        }
        if (G.save.data.drawing) {
          const img = new Image();
          img.onload = () => { drawingImg = img; };
          img.src = G.save.data.drawing;
        }
        hm.x = G.W + 20;
        layout();
        G.audio.music('finale');
      },
      resize() { layout(); },
      update(dt) {
        t += dt; phaseT += dt;
        snow.update(dt); fx.update(dt);
        G.ui.updateButtons(buttons, dt);
        G.ui.updateButtons(cardButtons, dt);
        const tg = charTargets();

        if (phase === 'walk') {
          pr.x = U.approach(pr.x, tg.pr, dt * 34);
          hm.x = U.approach(hm.x, tg.hm, dt * 34);
          if (Math.floor(t * 7) !== Math.floor((t - dt) * 7) && Math.floor(t * 7) % 2 === 0) G.audio.sfx('step');
          if (Math.abs(pr.x - tg.pr) < 0.5 && Math.abs(hm.x - tg.hm) < 0.5) {
            phase = 'meet'; phaseT = 0;
            G.audio.sfx('heart');
            fx.burst(tg.c, 150, { kind: 'hearts', count: 18, radial: true, speed: 1.2 });
          }
        } else if (phase === 'meet') {
          if (phaseT > 1.4) { phase = 'text'; phaseT = 0; line = 0; typed = 0; holdT = 0; }
        } else if (phase === 'text') {
          const txt = LINES[line];
          if (typed < txt.length) {
            typeAcc += dt * 24;
            while (typeAcc >= 1 && typed < txt.length) {
              typeAcc -= 1; typed++;
              if (typed % 2 === 0 && txt[typed - 1] !== ' ') G.audio.sfx('type');
            }
          } else {
            holdT += dt;
            if (holdT > 1.5) nextLine();
          }
        } else if (phase === 'card') {
          cardK = Math.min(1, cardK + dt * 1.4);
          pr.x = tg.pr; hm.x = tg.hm;
          relayout();
        }

        // салют
        if (phase !== 'walk') {
          rocketT -= dt;
          if (rocketT <= 0) { rocketT = U.rand(0.7, 1.5); launchRocket(); }
        }
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 6) r.trail.shift();
          r.vy += 60 * dt;
          r.y += r.vy * dt;
          r.x += Math.sin(t * 8 + i) * 0.2;
          if (r.vy > -15) {
            const cols = U.choice([['#ff6b9d', '#ffd1e3'], ['#ffd56b', '#fff3c0'], ['#e63950', '#ff9ec4'], ['#8ad3ff', '#ffffff'], ['#7fe3c4', '#ffffff']]);
            fx.burst(r.x, r.y, { kind: 'hearts', count: 16, radial: true, speed: 1.1, gravity: 22, colors: cols, life: 1.4 });
            fx.burst(r.x, r.y, { kind: 'sparkle', count: 10, speed: 1.2, colors: cols });
            G.audio.sfx('pop');
            rockets.splice(i, 1);
          }
        }
      },
      draw(ctx) {
        const W = G.W, H = G.H;
        G.gfx.sky(ctx, ['#05030f', '#140d2b', '#2c1a5e', '#5a2f7a'], W, H, 16);
        G.gfx.drawStars(ctx, stars, t);
        G.gfx.moon(ctx, 40, 40, 10);
        // ракеты
        for (const r of rockets) {
          r.trail.forEach((p, k) => { ctx.globalAlpha = (k + 1) / r.trail.length * 0.8; ctx.fillStyle = '#ffd56b'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 2); });
          ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 2);
        }
        fx.draw(ctx);
        // холмы и земля
        G.gfx.hills(ctx, 150, 8, 0.025, 2.4, '#2b1f5c', W, H);
        G.gfx.hills(ctx, 160, 5, 0.04, 0.9, '#3a2d74', W, H);
        G.gfx.hills(ctx, 172, 2, 0.05, 0.4, '#c8c3e6', W, H);
        G.gfx.hills(ctx, 175, 2, 0.08, 1.1, '#ece8fa', W, H);
        // ёлки по краям
        G.gfx.draw(ctx, 'tree', 16, 178, { anchor: 'bottom', frame: Math.floor(t * 3) % 3 });
        G.gfx.draw(ctx, 'tree', W - 16, 178, { anchor: 'bottom', frame: Math.floor(t * 3 + 1) % 3, alpha: 1 - cardK });
        // гирлянды
        G.gfx.garland(ctx, -6, W * 0.5, 1, 10, t, { step: 12 });
        G.gfx.garland(ctx, W * 0.5, W + 6, 1, 10, t, { step: 12, phase: 3 });

        // рисунок в рамке
        if (phase === 'card') drawFrame(ctx);

        // персонажи
        const tg = charTargets();
        const walking = phase === 'walk';
        const wf = G.gfx.PRINCESS_FRAMES.walk[Math.floor(t * 7) % 4];
        const happy = phase === 'card' || (phase === 'meet' && phaseT > 0.3);
        ctx.fillStyle = 'rgba(30,20,60,0.35)';
        ctx.fillRect(Math.round(pr.x) - 14, 177, 28, 3); ctx.fillRect(Math.round(hm.x) - 14, 177, 28, 3);
        G.gfx.draw(ctx, 'princess', pr.x, 179, { anchor: 'bottom', scale: 2, frame: walking ? wf : happy && Math.sin(t * 2) > 0 ? 8 : (Math.sin(t * 1.7) > 0.95 ? 1 : 0) });
        const hb = walking ? (Math.floor(t * 7) % 2) : 0;
        const hf = walking ? 0 : (happy ? 2 + (Math.floor(t * 3) % 2) : (Math.sin(t * 1.5) > 0.95 ? 1 : 0));
        G.gfx.draw(ctx, 'him', hm.x, 179 - hb, { anchor: 'bottom', scale: 2, frame: hf, flip: true });

        // большое сердце между ними
        if (phase !== 'walk') {
          const k = phase === 'meet' ? U.clamp(phaseT / 0.6, 0, 1) : 1;
          const pulse = 1 + Math.sin(t * 5) * 0.06;
          const hs = U.easeOutBack(k) * 1.5 * pulse;
          G.gfx.glow(ctx, tg.c, 114, 28, '#ff6b9d', 0.45 * k);
          G.gfx.draw(ctx, 'heart_big', tg.c, 115 - Math.sin(t * 2) * 2, { anchor: 'center', scale: hs, frame: Math.floor(t * 2) % 2 });
        }

        // текст
        if (phase === 'text') drawText(ctx);
        if (phase === 'card') { drawCaption(ctx); drawCard(ctx); }

        G.ui.drawButtons(ctx, buttons);
        snow.draw(ctx);
      },
      pointerDown(p) {
        if (G.ui.handleDown(buttons, p) || G.ui.handleDown(cardButtons, p)) return;
        if (phase === 'text') {
          const txt = LINES[line];
          if (typed < txt.length) typed = txt.length; else nextLine();
        } else if (phase === 'walk' || phase === 'meet') {
          // ускорить
          if (phase === 'walk') { const tg = charTargets(); pr.x = tg.pr; hm.x = tg.hm; }
          else phaseT = Math.max(phaseT, 1.3);
        }
      },
      pointerMove(p) { G.ui.handleMove(buttons, p); G.ui.handleMove(cardButtons, p); },
      pointerUp(p) { G.ui.handleUp(buttons, p) || G.ui.handleUp(cardButtons, p); }
    };

    function nextLine() {
      if (line < LINES.length - 1) { line++; typed = 0; holdT = 0; return; }
      phase = 'card'; phaseT = 0;
      G.audio.sfx('finale');
      G.fx.flash('#fff3e0', 0.4);
      fx.burst(G.W * 0.7, 60, { kind: 'confetti', count: 60 });
      if (!G.save.data.finaleSeen) { G.save.data.finaleSeen = true; G.save.write(); }
    }

    function drawText(ctx) {
      const W = G.W;
      const w = Math.min(W - 40, 300);
      const x = Math.round(W / 2 - w / 2), y = 26;
      G.gfx.panel(ctx, x, y, w, 34, 'dialog');
      const txt = LINES[line];
      G.font.draw(ctx, txt, W / 2, y + 17, { align: 'center', valign: 'middle', color: '#ffffff', maxChars: typed, maxWidth: w - 16, lineHeight: 11 });
      if (typed >= txt.length && Math.sin(t * 6) > 0) {
        G.gfx.draw(ctx, 'heart', x + w - 12, y + 24, { anchor: 'center', scale: 0.75 });
      }
    }

    // Подпись под персонажами после печати текста — чтобы сцена не пустела.
    // Берём самую длинную фразу, которая помещается слева от карточки.
    const CAPTIONS = [LINES[LINES.length - 1], 'Кое-что особенное — для тебя ♥', 'Это для тебя ♥', 'Для тебя ♥'];
    function drawCaption(ctx) {
      const r = cardRect();
      const leftW = r.x0 - 8;
      const a = U.clamp(cardK * 2 - 0.6, 0, 1);
      if (a <= 0) return;
      const txt = CAPTIONS.find((c) => G.font.measure(c) + 18 <= leftW - 6) || CAPTIONS[CAPTIONS.length - 1];
      const w = G.font.measure(txt) + 16;
      const cx = Math.round(leftW / 2 + 4);
      const y = 183;
      ctx.save();
      ctx.globalAlpha = a;
      G.gfx.panel(ctx, Math.round(cx - w / 2), y, w, 15, 'dialog');
      G.font.draw(ctx, txt, cx, y + 4, { align: 'center', color: '#ffffff', heartColor: '#ff9ec4' });
      ctx.restore();
    }

    function drawFrame(ctx) {
      const r = cardRect();
      const leftW = r.x0 - 8;
      const fw = 66, fh = 50;
      const fx0 = Math.round(leftW / 2 - fw / 2 + 4), fy0 = 30;
      const a = U.clamp(cardK * 1.5 - 0.3, 0, 1);
      if (a <= 0) return;
      ctx.save();
      ctx.globalAlpha = a;
      // гвоздик и верёвочка
      ctx.fillStyle = '#c8c3e6';
      ctx.fillRect(fx0 + fw / 2, fy0 - 10, 1, 1);
      for (let i = 0; i < 10; i++) {
        ctx.fillRect(Math.round(fx0 + fw / 2 - i * 1.8), fy0 - 10 + i, 1, 1);
        ctx.fillRect(Math.round(fx0 + fw / 2 + i * 1.8), fy0 - 10 + i, 1, 1);
      }
      G.gfx.panel(ctx, fx0, fy0, fw, fh, 'gold');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx0 + 4, fy0 + 4, fw - 8, fh - 8);
      if (drawingImg) {
        const iw = fw - 8, ih = fh - 8;
        const s = Math.min(iw / drawingImg.width, ih / drawingImg.height);
        const dw = drawingImg.width * s, dh = drawingImg.height * s;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(drawingImg, fx0 + 4 + (iw - dw) / 2, fy0 + 4 + (ih - dh) / 2, dw, dh);
        ctx.imageSmoothingEnabled = false;
      } else {
        G.gfx.draw(ctx, 'heart_big', fx0 + fw / 2, fy0 + fh / 2, { anchor: 'center', scale: 1.5 });
      }
      if (!drawingImg) {
        G.font.draw(ctx, 'Твоё сердечко ♥', fx0 + fw / 2, fy0 + fh + 4, { align: 'center', color: '#ffd1e3', outline: '#140d2b' });
      }
      ctx.restore();
    }

    function drawCard(ctx) {
      const r = cardRect();
      G.gfx.glow(ctx, r.x + r.w / 2, r.y + 80, 90, '#ffd56b', 0.18 + 0.05 * Math.sin(t * 2));
      G.gfx.panel(ctx, r.x, r.y, r.w, r.h, 'card');
      const cx = r.x + r.w / 2;
      if (qrCanvas) {
        G.font.draw(ctx, 'Для тебя ♥', cx, r.y + 8, { align: 'center', color: '#a8305c', heartColor: '#e63950' });
        const maxS = Math.min(r.w - 18, r.h - 84);
        const s = maxS / qrCanvas.width;
        const qs = Math.floor(qrCanvas.width * s);
        const qx = Math.round(cx - qs / 2), qy = r.y + 22;
        ctx.fillStyle = '#4a2340'; ctx.fillRect(qx - 1, qy - 1, qs + 2, qs + 2);
        ctx.drawImage(qrCanvas, qx, qy, qs, qs);
        G.font.draw(ctx, 'Отсканируй или нажми кнопку', cx, qy + qs + 5, { align: 'center', color: '#7a4a6a', maxWidth: r.w - 14, lineHeight: 10 });
        G.ui.drawButtons(ctx, cardButtons);
      } else {
        // заглушка
        G.font.draw(ctx, qrError ? 'Ссылка слишком длинная для QR' : 'QR-код ещё не настроен', cx, r.y + 10, {
          align: 'center', color: '#a8305c', maxWidth: r.w - 16, lineHeight: 11 });
        const bs = Math.min(r.w - 50, 80);
        const bx = Math.round(cx - bs / 2), by = r.y + 38;
        ctx.fillStyle = '#f1dcc6'; ctx.fillRect(bx, by, bs, bs);
        ctx.fillStyle = '#c99aa8';
        for (let i = 0; i < bs; i += 4) {
          ctx.fillRect(bx + i, by, 2, 1); ctx.fillRect(bx + i, by + bs - 1, 2, 1);
          ctx.fillRect(bx, by + i, 1, 2); ctx.fillRect(bx + bs - 1, by + i, 1, 2);
        }
        G.font.draw(ctx, '?', cx + 1, by + bs / 2, { align: 'center', valign: 'middle', scale: 4, color: '#c99aa8' });
        G.font.draw(ctx, 'Открой config.js и впиши адрес страницы с подсказкой в giftUrl', cx, by + bs + 8, {
          align: 'center', color: '#5a3a5a', maxWidth: r.w - 16, lineHeight: 11 });
      }
    }

    return scene;
  });
})();
