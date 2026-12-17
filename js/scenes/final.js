// Финал: ночной коридор общаги, наш чёрный диванчик, салют из сердечек за окнами,
// текст посимвольно и карточка с QR-кодом
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  // ================= СПРАЙТЫ «СИДЯ» (в стиле princess / him из sprites.js) =================
  // Принцесса 18×25: та же голова и худи, ноги согнуты — колени к нам, ботиночки свисают.
  const P_PAL = {
    x: '#1a1226', H: '#f2f0f7', h: '#d3cde0', d: '#a8a1bb', r: '#b9b2cb',
    k: '#ffe6d8', s: '#f4c4b0', c: '#ff9fbd', g: '#2a2038', G: '#5a4c70',
    e: '#41608f', w: '#ffffff', m: '#c0486c',
    y: '#ffd56b', Y: '#ffb347',
    o: '#55516a', O: '#3a3749', i: '#6e6985',
    p: '#ff6b9d', P: '#d93a62', q: '#ffa3c4',
    b: '#1e1c27', t: '#f4f0ff', T: '#c8c3e6'
  };
  function hr(l, f, r) { return '.x' + l + f + r + 'x.'; }
  const P_HEAD = [
    '......y.yy.y......',
    '....xxyYyyYyxx....',
    '...xrrrrrrrrrrx...',
    '..xrhhhhhhhhhhrx..',
    hr('rh', 'HHHHHHHHHh', 'hd'),
    hr('hH', 'HHHHHHHdkk', 'Hd'),
    hr('hH', 'HHHdkkkkkk', 'Hd'),
    hr('hH', 'dkkkkkkkkk', 'hd'),
    hr('hH', 'kwekkkkwek', 'hd'),
    hr('hH', 'geekkkkeeg', 'hd'),
    hr('hH', 'kkkkkkkkkk', 'hd'),
    hr('hH', 'cckkmmkkcc', 'hd'),
    hr('hH', 'hskkkkkksh', 'hd')
  ];
  const P_TORSO = [
    '.xhxqppppppppPxdx.',
    '..xdooPppppPoOdx..',
    '..xiOooooopPoOix..',
    '..xiOoooooPPoOix..',
    '..xiOooooooooOix..',
    '..xkxOOOOOOOOxkx..'
  ];
  const P_SIT_LEGS = [
    '..xxbbbbbbbbbbxx..', // колени (бёдра в ракурсе)
    '..xbbbbbbbbbbbbx..',
    '...xbbbx..xbbbx...', // голени
    '...xbbbx..xbbbx...',
    '...xtttx..xtttx...', // ботиночки
    '..xTTTTx..xTTTTx..'
  ];
  function rowsWith(rows, map) { return rows.map((s, i) => (map[i] != null ? map[i] : s)); }
  const pHeadBlink = rowsWith(P_HEAD, { 8: hr('hH', 'kkkkkkkkkk', 'hd'), 9: hr('hH', 'gggkkkkggg', 'hd') });
  const pHeadHappy = rowsWith(P_HEAD, { 8: hr('hH', 'keekkkkeek', 'hd'), 9: hr('hH', 'ekkekkekke', 'hd'),
    11: hr('hH', 'cckmmmmkcc', 'hd'), 12: hr('hH', 'hskkmmkksh', 'hd') });
  G.gfx.defineSprite('princess_sit', { palette: P_PAL, frames: [
    P_HEAD.concat(P_TORSO, P_SIT_LEGS), pHeadBlink.concat(P_TORSO, P_SIT_LEGS), pHeadHappy.concat(P_TORSO, P_SIT_LEGS)
  ] });

  // Он 20×27: лохматые каштановые волосы, куртка-колорблок, штаны в полоску — сидя.
  const H_PAL = {
    x: '#1a1226', a: '#7a5236', A: '#5a3a24', z: '#3d2616', L: '#9c6c48',
    k: '#ffdcc6', s: '#ecb89c', c: '#f6a5ad', e: '#2a1a10', w: '#ffffff', m: '#b0525f',
    j: '#3d3f4a', J: '#2a2b33', q: '#f1e6cf', Q: '#cfc0a2', W: '#dcdbe6', n: '#c9d1dc', N: '#8e99a8',
    b: '#18171d', l: '#c9c9d4', u: '#2e2c36', U: '#bdb8cc'
  };
  const H_TOP = [
    '.....xx..x.xx.....',
    '....xaax.xLxaax...',
    '...xaLaaxaLaaAax..',
    '..xaLaaaAaaLaaAax.',
    '.xaLaaaAaaaaAaaax.',
    '.xAaaLAaaaAaaaAax.',
    '.xzAaaAaaAaaAaaAx.',
    '.xzaAkaAkkAakAazx.',
    '.xzkAkkkkkkkAkkzx.',
    '.xzkkwekkkkwekkzx.',
    '.xzkkeekkkkeekkzx.',
    '.xzsckkkmmkkkcszx.',
    '..xzskkkkkkkkszx..',
    '...xxxxskksxxxx...',
    '..xjjjjnwwnjjjjx..',
    '.xjjjjjwnnwjjjjjx.',
    '.xqqQqqwwwwqqQqqx.',
    '.xqqQqqwWWwqqQqqx.',
    '.xjjJjjwwwwjjJjjx.',
    '.xjjJjjwWWwjjJjjx.',
    '.xkkxJJJJJJJJxkkx.'
  ];
  const H_SIT_LEGS = [
    '.xxblbblbblbblbxx.',
    '.xblbblbblbblbblx.',
    '..xblblx..xblblx..',
    '...xblbx..xblbx...',
    '...xuuux..xuuux...',
    '..xUUUUx..xUUUUx..'
  ];
  const pad = (rows) => rows.map((s) => '.' + s + '.');
  const hSit = H_TOP.concat(H_SIT_LEGS);
  const hBlink = rowsWith(hSit, { 9: '.xzkkkkkkkkkkkkzx.' });
  const hHappy = rowsWith(hSit, { 9: '.xzkkkkkkkkkkkkzx.', 11: '.xzsckkmmmmkkcszx.' });
  G.gfx.defineSprite('him_sit', { palette: H_PAL, frames: [pad(hSit), pad(hBlink), pad(hHappy)] });

  // ================= РАСКЛАДКА КОМНАТЫ (мировые координаты, cx = центр диванчика) =================
  const FLOOR_Y = 171;      // линия пола (низ плинтуса)
  const WALK_Y = 192;       // где стоят ноги при ходьбе (перед диванчиком)
  const SIT_BOTTOM = 174;   // низ спрайта сидя (колени на подушке сиденья)
  const SOFA_W = 128;
  const WIN = { w: 62, h: 74, y: 16, off: 72 }; // окна по бокам от рамки с рисунком

  G.registerScene('final', function () {
    const DAYS = U.daysTogether();
    const LINES = [
      'Помнишь эту фотку? Милая ♥',
      'Наш первый Новый год вместе… и уже ' + DAYS + ' ' + U.plural(DAYS, 'день', 'дня', 'дней') + ' рядом. Почти полтора года ♥',
      'Ты прошла все испытания ♥',
      'Но самое интересное только начинается…',
      'У меня для тебя есть кое-что особенное!'
    ];

    let t = 0;
    let phase = 'walk';      // walk → reveal (Дед Мороз снимает костюм) → sit → meet → text → card
    let pieces = [];         // слетевшие шапка и борода
    let poofed = false, revealHearts = false, bigHearts = false;
    let phaseT = 0;
    let line = 0, typed = 0, typeAcc = 0, holdT = 0;
    let cardK = 0;           // 0..1 выезд карточки
    let stars = [];
    let buttons = [];
    let cardButtons = [];
    const snow = G.fx.snowLayer({ count: 70, wind: 3 });
    const fx = G.fx.create();      // частицы в комнате (экранные координаты)
    const skyFx = G.fx.create();   // салют за окнами (мировые координаты)
    let rocketT = 0.8;
    const rockets = [];
    let qrCanvas = null, qrError = null, giftUrl = '';
    let drawingImg = null;
    let photoImg = null;     // наше фото в пиксель-арте (img/us.png)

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
    // центр левой части экрана, когда выехала карточка
    function leftCenter() { return (cardRect().x0 - 8) / 2 + 4; }
    // сдвиг «камеры»: комната уезжает влево, диванчик встаёт по центру левой части
    function camX() { return Math.round((G.W / 2 - leftCenter()) * U.easeInOutQuad(cardK)); }
    function CX() { return Math.round(G.W / 2); }
    function seatPr() { return CX() - 17; }
    function seatHm() { return CX() + 19; }
    function windows() {
      const cx = CX();
      return [cx - WIN.off - WIN.w / 2, cx + WIN.off - WIN.w / 2].map((x) => ({ x: Math.round(x), y: WIN.y, w: WIN.w, h: WIN.h }));
    }

    function layout() {
      stars = G.gfx.makeStars(70, G.W, 90, 21);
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
      sb.y = 81;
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

    // ракета салюта взлетает из-за подоконника одного из видимых окон
    function launchRocket() {
      const cam = camX();
      const limit = phase === 'card' ? cardRect().x0 : G.W;
      const vis = windows().filter((w) => w.x - cam + w.w > 6 && w.x - cam < limit - 6);
      if (!vis.length) return;
      const w = U.choice(vis);
      rockets.push({ x: U.rand(w.x + 10, w.x + w.w - 10), y: w.y + w.h + 4, vy: U.rand(-84, -66), trail: [] });
    }

    function startReveal() { phase = 'reveal'; phaseT = 0; pr.x = seatPr(); hm.x = seatHm(); }
    // Пуф! Костюм слетает — а под ним он
    function poof() {
      poofed = true;
      G.audio.sfx('whoosh'); G.audio.sfx('pop');
      G.fx.flash('#ffffff', 0.35);
      fx.burst(hm.x, WALK_Y - 28, { kind: 'snow', count: 40, radial: true, speed: 1.6 });
      fx.burst(hm.x, WALK_Y - 28, { kind: 'sparkle', count: 20, speed: 1.4 });
      pieces = [
        { spr: 'dm_hat', x: hm.x, y: WALK_Y - 46, vx: 70, vy: -170, rot: 0, vr: 7 },
        { spr: 'dm_beard', x: hm.x, y: WALK_Y - 26, vx: -40, vy: -120, rot: 0, vr: -5 }
      ];
    }
    function startSit() { phase = 'sit'; phaseT = 0; pr.x = seatPr(); hm.x = seatHm(); G.audio.sfx('jump'); }

    const scene = {
      // тосты («Рисунок сохранён») — слева, под кнопкой сохранения, не поверх карточки с QR
      toastX: () => (phase === 'card' ? Math.round(leftCenter()) : G.W / 2),
      toastY: () => (phase === 'card' ? 120 : G.H - 14),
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
        const ph = new Image();
        ph.onload = () => { photoImg = ph; };
        ph.src = 'img/us.png';
        pr.x = -20;
        hm.x = G.W + 20;
        layout();
        G.audio.music('finale');
      },
      resize() {
        layout();
        if (phase !== 'walk') { pr.x = seatPr(); hm.x = seatHm(); }
      },
      update(dt) {
        t += dt; phaseT += dt;
        snow.update(dt); fx.update(dt); skyFx.update(dt);
        G.ui.updateButtons(buttons, dt);
        G.ui.updateButtons(cardButtons, dt);

        if (phase === 'walk') {
          pr.x = U.approach(pr.x, seatPr(), dt * 40);
          hm.x = U.approach(hm.x, seatHm(), dt * 40);
          if (Math.floor(t * 7) !== Math.floor((t - dt) * 7) && Math.floor(t * 7) % 2 === 0) G.audio.sfx('step');
          if (pr.x === seatPr() && hm.x === seatHm()) startReveal();
        } else if (phase === 'reveal') {
          if (!poofed && phaseT >= 1.3) poof();
          if (!revealHearts && phaseT >= 1.9) {
            revealHearts = true;
            G.audio.sfx('heart');
            fx.burst(pr.x, WALK_Y - 40, { kind: 'hearts', count: 12, radial: true, speed: 1 });
          }
          for (const pc of pieces) { pc.vy += 260 * dt; pc.x += pc.vx * dt; pc.y += pc.vy * dt; pc.rot += pc.vr * dt; }
          if (!bigHearts && phaseT >= 4.8) { bigHearts = true; G.audio.sfx('heart'); fx.burst(hm.x, WALK_Y - 60, { kind: 'hearts', count: 16, radial: true, speed: 1.2 }); }
          if (phaseT > 7.2) startSit();
        } else if (phase === 'sit') {
          if (phaseT > 0.55) {
            phase = 'meet'; phaseT = 0;
            G.audio.sfx('land');
            G.audio.sfx('heart');
            fx.burst(CX() + 1, 140, { kind: 'hearts', count: 18, radial: true, speed: 1.2 });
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
            if (holdT > 1.6) nextLine();
          }
        } else if (phase === 'card') {
          cardK = Math.min(1, cardK + dt * 1.4);
          relayout();
        }

        // салют за окнами
        if (phase !== 'walk') {
          rocketT -= dt;
          if (rocketT <= 0) { rocketT = U.rand(0.6, 1.3); launchRocket(); }
        }
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 6) r.trail.shift();
          r.vy += 60 * dt;
          r.y += r.vy * dt;
          r.x += Math.sin(t * 8 + i) * 0.15;
          if (r.vy > -14) {
            const cols = U.choice([['#ff6b9d', '#ffd1e3'], ['#ffd56b', '#fff3c0'], ['#e63950', '#ff9ec4'], ['#8ad3ff', '#ffffff'], ['#7fe3c4', '#ffffff']]);
            skyFx.burst(r.x, r.y, { kind: 'hearts', count: 14, radial: true, speed: 0.9, gravity: 18, colors: cols, life: 1.4 });
            skyFx.burst(r.x, r.y, { kind: 'sparkle', count: 8, speed: 1, colors: cols });
            G.audio.sfx('pop');
            rockets.splice(i, 1);
          }
        }
      },
      draw(ctx) {
        const W = G.W, H = G.H;
        const cam = camX();
        ctx.fillStyle = '#140b1c'; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.translate(-cam, 0);
        drawRoom(ctx, cam);
        ctx.restore();

        // частицы в комнате и виньетка ночного коридора
        fx.draw(ctx);
        drawVignette(ctx);

        // текст
        if (phase === 'text') drawText(ctx);
        if (phase === 'card') { drawCaption(ctx); drawCard(ctx); }

        G.ui.drawButtons(ctx, buttons);
      },
      pointerDown(p) {
        if (G.ui.handleDown(buttons, p) || G.ui.handleDown(cardButtons, p)) return;
        if (phase === 'text') {
          const txt = LINES[line];
          if (typed < txt.length) typed = txt.length; else nextLine();
        } else if (phase === 'walk') {
          startReveal();            // ускорить: сразу к раскрытию
        } else if (phase === 'reveal') {
          if (phaseT < 1.3) phaseT = 1.3;
          else if (phaseT > 2.2 && phaseT < 3.4) phaseT = 3.4;
          else if (phaseT > 3.8 && phaseT < 4.8) phaseT = 4.8;
          else if (phaseT > 5.4) startSit();
        } else if (phase === 'sit') {
          phaseT = Math.max(phaseT, 0.5);
        } else if (phase === 'meet') {
          phaseT = Math.max(phaseT, 1.3);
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

    // ================= КОМНАТА =================
    function drawRoom(ctx, cam) {
      const W = G.W;
      const cx = CX();
      const x0 = -10 + cam, x1 = W + 10 + cam;   // видимая часть мира
      drawWall(ctx, x0, x1);
      windows().forEach((w, i) => drawWindow(ctx, w, i));
      drawDoor(ctx, cx - 172, '1412');
      drawDoor(ctx, cx + 172, '503');
      // гирлянда по стене (под потолком) и над окнами
      G.gfx.garland(ctx, x0 - 10, cx, 1, 9, t, { step: 12 });
      G.gfx.garland(ctx, cx, x1 + 10, 1, 9, t, { step: 12, phase: 3 });
      // рисунок в рамке (после печати текста)
      if (phase === 'card') {
        drawFrame(ctx, cx);
        drawPolaroid(ctx, Math.max(cx + 62, Math.min(cx + 68, cardRect().x0 - 31 + cam)), 50, 1, U.clamp(cardK * 1.5 - 0.3, 0, 1));
      }
      drawFloor(ctx, x0, x1);
      drawLamp(ctx, cx - 86);
      // ёлочка с подарком справа от диванчика
      G.gfx.glow(ctx, cx + 88, 168, 20, '#ffd56b', 0.18);
      ctx.fillStyle = 'rgba(10,5,20,0.4)'; ctx.fillRect(cx + 76, 187, 24, 3);
      G.gfx.draw(ctx, 'tree', cx + 88, 189, { anchor: 'bottom', frame: Math.floor(t * 3) % 3 });
      G.gfx.draw(ctx, 'gift', cx + 78, 191, { anchor: 'bottom', scale: 0.6 });
      drawSofa(ctx, cx);
      drawCharacters(ctx, cx);
      drawHeart(ctx, cx);
    }

    function drawWall(ctx, x0, x1) {
      const w = x1 - x0;
      // тёплые обои: полоски и мелкий узор-ромбик
      ctx.fillStyle = '#5a3550'; ctx.fillRect(x0, 0, w, 120);
      const s0 = Math.floor(x0 / 12) * 12;
      for (let x = s0; x < x1; x += 12) {
        ctx.fillStyle = '#623b58'; ctx.fillRect(x, 0, 4, 120);
        ctx.fillStyle = '#6c4462';
        for (let y = 8 + ((x / 12) % 2) * 8; y < 118; y += 16) {
          ctx.fillRect(x + 8, y, 1, 1); ctx.fillRect(x + 7, y + 1, 3, 1); ctx.fillRect(x + 8, y + 2, 1, 1);
        }
      }
      // карниз-бордюр под потолком
      ctx.fillStyle = '#3e2238'; ctx.fillRect(x0, 0, w, 3);
      ctx.fillStyle = '#7a5070'; ctx.fillRect(x0, 3, w, 1);
      // деревянный молдинг
      ctx.fillStyle = '#5a3424'; ctx.fillRect(x0, 118, w, 5);
      ctx.fillStyle = '#a87050'; ctx.fillRect(x0, 118, w, 1);
      ctx.fillStyle = '#3a1f18'; ctx.fillRect(x0, 123, w, 1);
      // нижние панели
      ctx.fillStyle = '#4a2a28'; ctx.fillRect(x0, 124, w, 43);
      const p0 = Math.floor(x0 / 34) * 34;
      for (let x = p0; x < x1; x += 34) {
        ctx.fillStyle = '#5c3832'; ctx.fillRect(x + 4, 129, 26, 1); ctx.fillRect(x + 4, 129, 1, 33);
        ctx.fillStyle = '#36201d'; ctx.fillRect(x + 4, 162, 27, 1); ctx.fillRect(x + 30, 129, 1, 33);
      }
      // плинтус
      ctx.fillStyle = '#2e1814'; ctx.fillRect(x0, 166, w, FLOOR_Y - 166);
      ctx.fillStyle = '#6a4030'; ctx.fillRect(x0, 166, w, 1);
    }

    function drawFloor(ctx, x0, x1) {
      const w = x1 - x0;
      ctx.fillStyle = '#3f2622'; ctx.fillRect(x0, FLOOR_Y, w, G.H - FLOOR_Y);
      ctx.fillStyle = '#2c1a1a'; ctx.fillRect(x0, FLOOR_Y, w, 2);
      // доски паркета
      for (let y = FLOOR_Y + 5, k = 0; y < G.H; y += 6, k++) {
        ctx.fillStyle = '#33201d'; ctx.fillRect(x0, y, w, 1);
        const sh = (k % 2) * 23;
        for (let x = Math.floor((x0 - sh) / 46) * 46 + sh; x < x1; x += 46) ctx.fillRect(x, y - 5, 1, 5);
      }
      ctx.fillStyle = '#4c2f29';
      for (let y = FLOOR_Y + 6; y < G.H; y += 6) ctx.fillRect(x0, y, w, 1);
    }

    // Окно: ночное небо, звёзды, луна, дом напротив, снег и салют из сердечек
    function drawWindow(ctx, win, idx) {
      const { x, y, w, h } = win;
      // тёплый отсвет на стене вокруг окна
      ctx.fillStyle = '#2a1426'; ctx.fillRect(x - 4, y - 3, w + 8, h + 5);
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      G.gfx.sky(ctx, ['#05030f', '#140d2b', '#2c1a5e', '#4a2c74'], G.W, 100, 12);
      G.gfx.drawStars(ctx, stars, t);
      if (idx === 0) G.gfx.moon(ctx, x + 17, y + 17, 7);
      // салют
      for (const r of rockets) {
        r.trail.forEach((p, k) => { ctx.globalAlpha = (k + 1) / r.trail.length * 0.8; ctx.fillStyle = '#ffd56b'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 2); });
        ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 2);
      }
      skyFx.draw(ctx);
      // дальние холмы и дом напротив с тёплыми окошками
      G.gfx.hills(ctx, y + h - 22, 4, 0.05, 1.2, '#2b1f5c', G.W, 200);
      const bx = x + (idx === 0 ? 34 : 8), by = y + h - 34;
      ctx.fillStyle = '#1c1340'; ctx.fillRect(bx, by, 40, 40);
      ctx.fillStyle = '#e8e4f7'; ctx.fillRect(bx - 1, by - 1, 42, 2);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
        const on = ((r * 7 + c * 3 + idx) % 5) !== 0;
        ctx.fillStyle = on ? ((r + c) % 3 === 0 ? '#ffb347' : '#ffd56b') : '#2a2050';
        ctx.fillRect(bx + 3 + c * 6, by + 4 + r * 7, 3, 3);
      }
      G.gfx.hills(ctx, y + h - 9, 2, 0.08, 0.4 + idx, '#c8c3e6', G.W, 200);
      G.gfx.hills(ctx, y + h - 6, 1, 0.1, 2 + idx, '#ece8fa', G.W, 200);
      snow.draw(ctx);
      // блики на стекле
      ctx.globalAlpha = 0.08; ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 18; k++) { ctx.fillRect(x + 6 + k, y + 30 - k, 1, 1); ctx.fillRect(x + 10 + k, y + 30 - k, 1, 1); }
      ctx.globalAlpha = 1;
      ctx.restore();
      // рама
      const F = '#d8c6d0', Fd = '#9c8494', Fs = '#6e5566';
      ctx.fillStyle = Fs; ctx.fillRect(x - 3, y - 3, w + 6, 3); ctx.fillRect(x - 3, y, 3, h); ctx.fillRect(x + w, y, 3, h);
      ctx.fillStyle = F; ctx.fillRect(x - 2, y - 2, w + 4, 2); ctx.fillRect(x - 2, y, 2, h); ctx.fillRect(x + w, y, 2, h);
      ctx.fillStyle = Fd; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h);
      // переплёт
      const mx = x + Math.floor(w / 2) - 1, my = y + 30;
      ctx.fillStyle = F; ctx.fillRect(mx, y, 2, h); ctx.fillRect(x, my, w, 2);
      ctx.fillStyle = Fd; ctx.fillRect(mx + 2, y, 1, h); ctx.fillRect(x, my + 2, w, 1);
      // иней по углам
      ctx.fillStyle = 'rgba(232,244,255,0.55)';
      [[x + 1, y + 1, 1, 1], [x + w - 2, y + 1, -1, 1], [x + 1, y + h - 2, 1, -1], [x + w - 2, y + h - 2, -1, -1]].forEach(([fx0, fy0, sx, sy]) => {
        for (let k = 0; k < 4; k++) { ctx.fillRect(fx0 + sx * k, fy0, 1, 1); ctx.fillRect(fx0, fy0 + sy * k, 1, 1); }
        ctx.fillRect(fx0 + sx, fy0 + sy, 1, 1);
      });
      // подоконник
      ctx.fillStyle = '#7a5f70'; ctx.fillRect(x - 6, y + h + 3, w + 12, 2);
      ctx.fillStyle = '#e8dbe2'; ctx.fillRect(x - 6, y + h, w + 12, 3);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 6, y + h, w + 12, 1);
    }

    function drawDoor(ctx, dx, num) {
      const w = 36, x = Math.round(dx - w / 2), y = 66;
      ctx.fillStyle = '#2a1612'; ctx.fillRect(x - 3, y - 3, w + 6, FLOOR_Y - y + 3);
      ctx.fillStyle = '#6e4430'; ctx.fillRect(x, y, w, FLOOR_Y - y);
      ctx.fillStyle = '#7e5238'; ctx.fillRect(x + 4, y + 5, w - 8, 40); ctx.fillRect(x + 4, y + 52, w - 8, 44);
      ctx.fillStyle = '#5a3424'; ctx.fillRect(x + 4, y + 45, w - 8, 1); ctx.fillRect(x + 4, y + 96, w - 8, 1);
      ctx.fillStyle = '#ffd56b'; ctx.fillRect(x + w - 7, y + 52, 3, 2);
      ctx.fillStyle = '#c9a25a'; ctx.fillRect(x + w - 7, y + 54, 1, 2);
      // табличка с номером
      const pw = Math.max(24, G.font.measure(num) + 8);
      G.gfx.panel(ctx, Math.round(x + w / 2 - pw / 2), y + 12, pw, 13, 'gold');
      G.font.draw(ctx, num, x + w / 2, y + 15, { align: 'center', color: '#ffe9a8' });
    }

    // Торшер с тёплым светом
    function drawLamp(ctx, lx) {
      const fl = 0.9 + Math.sin(t * 3.1) * 0.03 + Math.sin(t * 7.3) * 0.02;
      G.gfx.glow(ctx, lx, 128, 70, '#ffb347', 0.32 * fl);
      G.gfx.glow(ctx, lx, 128, 30, '#ffe9a8', 0.35 * fl);
      G.gfx.glow(ctx, lx + 6, 188, 34, '#ffb347', 0.16 * fl);
      ctx.fillStyle = 'rgba(10,5,20,0.4)'; ctx.fillRect(lx - 7, 188, 14, 2);
      ctx.fillStyle = '#3a2418'; ctx.fillRect(lx - 6, 186, 12, 2);
      ctx.fillStyle = '#c9a25a'; ctx.fillRect(lx - 5, 186, 10, 1); ctx.fillRect(lx, 130, 1, 56);
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(lx + 1, 130, 1, 56);
      // абажур-трапеция
      for (let i = 0; i < 13; i++) {
        const hw = 6 + Math.round(i * 0.45);
        ctx.fillStyle = i === 12 ? '#e09050' : (i % 4 === 1 ? '#ffc27a' : '#ffd99a');
        ctx.fillRect(lx - hw, 117 + i, hw * 2 + 1, 1);
      }
      ctx.fillStyle = '#fff1c8'; ctx.fillRect(lx - 4, 118, 3, 8);
      ctx.fillStyle = '#fff6dc'; ctx.fillRect(lx - 5, 130, 11, 1);
    }

    // ===== НАШ ЧЁРНЫЙ ДИВАНЧИК =====
    function drawSofa(ctx, cx) {
      const x0 = cx - SOFA_W / 2, W0 = SOFA_W;
      const K = '#07060c', B = '#15131c', M = '#221f2b', L = '#332e40', Hh = '#4f4864', S = '#8f88ad';
      const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
      // тень на полу
      R(x0 + 4, 185, W0 - 8, 4, 'rgba(8,4,16,0.5)');
      R(x0 + 10, 189, W0 - 20, 1, 'rgba(8,4,16,0.35)');
      // спинка: две подушки
      R(x0 + 7, 130, W0 - 14, 34, K);
      R(x0 + 6, 132, W0 - 12, 32, K);
      [[x0 + 8, cx - 1], [cx + 1, x0 + W0 - 8]].forEach(([a, b], k) => {
        const w = b - a;
        R(a + 1, 131, w - 2, 33, M);
        R(a, 132, w, 32, M);
        R(a + 1, 131, w - 2, 2, L);
        R(a + 2, 131, w - 6, 1, Hh);
        R(a + 3 + k, 131, 3, 1, S);
        R(a, 135, 1, 25, L);
        R(b - 2, 133, 2, 30, B);
        // каретная стяжка: пуговки и складочки
        for (let bx = a + 7; bx < b - 4; bx += 11) {
          for (const by of [140, 151]) {
            R(bx, by, 1, 1, K); R(bx - 1, by - 1, 1, 1, L); R(bx + 1, by + 1, 1, 1, B);
          }
        }
      });
      R(cx - 1, 131, 2, 33, K);
      // сиденье: две подушки
      [[x0 + 14, cx], [cx, x0 + W0 - 14]].forEach(([a, b]) => {
        const w = b - a;
        R(a, 159, w, 13, K);
        R(a + 1, 160, w - 2, 11, M);
        R(a + 1, 160, w - 2, 2, L);
        R(a + 2, 160, w - 8, 1, Hh);
        R(a + 3, 160, 4, 1, S);
        R(a + 1, 167, w - 2, 1, K);
        R(a + 1, 168, w - 2, 3, B);
        R(a + 2, 168, w - 6, 1, L);
      });
      // основание
      R(x0 + 12, 171, W0 - 24, 12, K);
      R(x0 + 13, 172, W0 - 26, 10, B);
      R(x0 + 13, 172, W0 - 26, 1, M);
      // подлокотники-валики
      [x0, x0 + W0 - 16].forEach((ax, k) => {
        R(ax + 1, 145, 14, 38, K);
        R(ax, 147, 16, 36, K);
        R(ax + 2, 146, 12, 36, M);
        R(ax + 1, 148, 14, 34, M);
        R(ax + 2, 147, 12, 2, L);
        R(ax + 3, 146, 9, 1, Hh);
        R(ax + (k ? 8 : 4), 146, 3, 1, S);
        R(ax + 1, 152, 14, 1, K);           // шов валика
        R(ax + 2, 153, 12, 1, B);
        R(ax + (k ? 13 : 1), 153, 2, 29, B); // боковая тень
        R(ax + (k ? 2 : 13), 154, 1, 27, L);
      });
      // ножки
      [x0 + 3, x0 + W0 - 7].forEach((lx) => {
        R(lx, 183, 4, 4, '#2a1c14');
        R(lx, 186, 4, 1, '#c9a25a');
      });
      // подушка-сердечко в левом углу
      G.gfx.draw(ctx, 'heart_big', x0 + 22, 153, { anchor: 'center', frame: 0 });
    }

    function drawCharacters(ctx, cx) {
      const cuddle = phase === 'card' ? 1 : 0;   // в конце прижимаются друг к другу
      const happy = phase === 'card' || (phase === 'meet' && phaseT > 0.3);
      if (phase === 'walk') {
        const wf = G.gfx.PRINCESS_FRAMES.walk[Math.floor(t * 7) % 4];
        ctx.fillStyle = 'rgba(10,5,20,0.4)';
        ctx.fillRect(Math.round(pr.x) - 12, WALK_Y - 1, 24, 3); ctx.fillRect(Math.round(hm.x) - 12, WALK_Y - 1, 24, 3);
        G.gfx.draw(ctx, 'princess', pr.x, WALK_Y, { anchor: 'bottom', scale: 2, frame: wf });
        const hb = Math.floor(t * 7) % 2;
        G.gfx.draw(ctx, 'santa', hm.x, WALK_Y - hb, { anchor: 'bottom', scale: 2, frame: 0, flip: true });
        return;
      }
      if (phase === 'reveal') {
        ctx.fillStyle = 'rgba(10,5,20,0.4)';
        ctx.fillRect(Math.round(pr.x) - 12, WALK_Y - 1, 24, 3); ctx.fillRect(Math.round(hm.x) - 12, WALK_Y - 1, 24, 3);
        const pf = phaseT >= 1.9 ? 8 : (Math.sin(t * 1.7) > 0.95 ? 1 : 0);
        G.gfx.draw(ctx, 'princess', pr.x, WALK_Y, { anchor: 'bottom', scale: 2, frame: pf });
        const wf = 2 + Math.floor(t * 4) % 2;
        if (!poofed) {
          const shake = Math.round(Math.sin(t * 18)) * (phaseT > 0.9 ? 1 : 0);
          G.gfx.draw(ctx, 'santa', hm.x + shake, WALK_Y, { anchor: 'bottom', scale: 2, frame: wf, flip: true });
        } else {
          const k = U.clamp((phaseT - 1.3) / 0.25, 0, 1);
          G.gfx.draw(ctx, 'him', hm.x, WALK_Y, { anchor: 'bottom', scale: 2, frame: wf, flip: true, sx: 0.6 + 0.4 * U.easeOutBack(k) });
          // облачко снега, рассеивается
          if (k < 1) {
            ctx.save(); ctx.globalAlpha = 1 - k;
            G.gfx.glow(ctx, hm.x, WALK_Y - 28, 34, '#ffffff', 0.9);
            ctx.restore();
          }
          for (const pc of pieces) G.gfx.draw(ctx, pc.spr, pc.x, pc.y, { anchor: 'center', scale: 2, rot: pc.rot, flip: true });
        }
        if (phaseT > 0.25 && phaseT < 1.2) drawBubble(ctx, hm.x, 'Хо-хо-хо!');
        if (phaseT > 1.6 && phaseT < 3.4) drawBubble(ctx, hm.x, 'Я рад быть в этот день дедом...');
        else if (phaseT >= 3.4 && phaseT < 4.8) drawBubble(ctx, hm.x, 'ДЕДОМ МОРОЗОМ.');
        else if (phaseT >= 4.8) drawBubble(ctx, hm.x, 'ТВОИМ ДЕДОМ МОРОЗОМ! ♥');
        return;
      }
      if (phase === 'sit') {
        // прыжок на диванчик: стоя → сидя
        const k = U.clamp(phaseT / 0.5, 0, 1);
        const hop = -Math.sin(Math.PI * k) * 10;
        if (k < 0.5) {
          const y = U.lerp(WALK_Y, SIT_BOTTOM + 4, k * 2) + hop;
          G.gfx.draw(ctx, 'princess', pr.x, y, { anchor: 'bottom', scale: 2, frame: 6 });
          G.gfx.draw(ctx, 'him', hm.x, y, { anchor: 'bottom', scale: 2, frame: 0, flip: true });
        } else {
          G.gfx.draw(ctx, 'princess_sit', pr.x, SIT_BOTTOM + hop, { anchor: 'bottom', scale: 2, frame: 0 });
          G.gfx.draw(ctx, 'him_sit', hm.x, SIT_BOTTOM + hop, { anchor: 'bottom', scale: 2, frame: 0, flip: true });
        }
        return;
      }
      const pf = happy && Math.sin(t * 2) > 0 ? 2 : (Math.sin(t * 1.7) > 0.95 ? 1 : 0);
      const hf = happy && Math.sin(t * 2 + 1.3) > 0.2 ? 2 : (Math.sin(t * 1.5) > 0.95 ? 1 : 0);
      // лёгкое «дыхание»: по очереди чуть приподнимаются
      const pb = Math.sin(t * 2.2) > 0.85 ? 1 : 0;
      const hb = Math.sin(t * 2.2 + 2) > 0.85 ? 1 : 0;
      G.gfx.draw(ctx, 'him_sit', hm.x - cuddle, SIT_BOTTOM - hb, { anchor: 'bottom', scale: 2, frame: hf, flip: true });
      G.gfx.draw(ctx, 'princess_sit', pr.x + cuddle * 2, SIT_BOTTOM - pb, { anchor: 'bottom', scale: 2, frame: pf });
    }

    // большое сердце над ними
    function drawHeart(ctx, cx) {
      if (phase === 'walk' || phase === 'reveal' || phase === 'sit') return;
      // пока печатается текст, над нами висит наше фото
      if (phase === 'text' && photoImg) {
        const k = U.clamp(phaseT / 0.45, 0, 1);
        drawPolaroid(ctx, cx + 1, 92 - Math.round(Math.sin(t * 2) * 1.5), U.easeOutBack(k), 1);
        return;
      }
      const k = phase === 'meet' ? U.clamp(phaseT / 0.6, 0, 1) : 1;
      const pulse = 1 + Math.sin(t * 5) * 0.06;
      const big = phase === 'card' ? U.lerp(1.5, 1.1, U.clamp(cardK * 1.5, 0, 1)) : 1.5;
      const hs = U.easeOutBack(k) * big * pulse;
      const hy = (phase === 'card' ? U.lerp(106, 110, cardK) : 106) - Math.sin(t * 2) * 2;
      G.gfx.glow(ctx, cx + 1, hy, 26, '#ff6b9d', 0.4 * k);
      G.gfx.draw(ctx, 'heart_big', cx + 1, hy, { anchor: 'center', scale: hs, frame: Math.floor(t * 2) % 2 });
    }

    // облачко реплики над головой
    function drawBubble(ctx, x, txt) {
      const w = G.font.measure(txt) + 14;
      const bx = Math.round(U.clamp(x - w / 2, 6, G.W - w - 6)), by = WALK_Y - 76;
      G.gfx.panel(ctx, bx, by, w, 15, { outer: '#4a2340', border: '#ffb3cf', fill: '#ffffff', hi: null, lo: '#f3e6ee', shadow: null });
      ctx.fillStyle = '#4a2340'; ctx.fillRect(Math.round(x) - 2, by + 15, 5, 3);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 1, by + 14, 3, 2);
      G.font.draw(ctx, txt, bx + w / 2, by + 4, { align: 'center', color: '#3a1f4a', heartColor: '#e63950' });
    }

    // Полароид с нашим фото: белая рамка, скотч сверху, подпись снизу
    function drawPolaroid(ctx, x, y, sc, a) {
      if (!photoImg || sc <= 0 || a <= 0) return;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(Math.round(x), Math.round(y));
      if (sc !== 1) ctx.scale(sc, sc);
      G.gfx.glow(ctx, 0, 0, 40, '#ffd56b', 0.16);
      ctx.fillStyle = 'rgba(10,5,20,0.45)'; ctx.fillRect(-24, -28, 52, 60);
      ctx.fillStyle = '#4a2340'; ctx.fillRect(-27, -31, 54, 62);
      ctx.fillStyle = '#fffaf2'; ctx.fillRect(-26, -30, 52, 60);
      ctx.fillStyle = '#efe4dc'; ctx.fillRect(-26, 29, 52, 1);
      ctx.drawImage(photoImg, -22, -26, 44, 44);
      ctx.fillStyle = 'rgba(255,230,200,0.75)'; ctx.fillRect(-9, -34, 18, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-9, -34, 18, 1);
      G.font.draw(ctx, 'Мы ♥', 0, 20, { align: 'center', color: '#a8305c', heartColor: '#e63950' });
      ctx.restore();
    }

    function drawVignette(ctx) {
      const W = G.W, H = G.H;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(8,4,18,0.13)';
        const e = 6 + i * 9;
        ctx.fillRect(0, 0, e, H); ctx.fillRect(W - e, 0, e, H);
      }
      ctx.fillStyle = 'rgba(8,4,18,0.18)'; ctx.fillRect(0, 0, W, 2);
    }

    function drawText(ctx) {
      const W = G.W;
      const w = Math.min(W - 40, 300);
      const x = Math.round(W / 2 - w / 2), y = 24;
      G.gfx.panel(ctx, x, y, w, 36, 'dialog');
      const txt = LINES[line];
      G.font.draw(ctx, txt, W / 2, y + 18, { align: 'center', valign: 'middle', color: '#ffffff', maxChars: typed, maxWidth: w - 20, lineHeight: 11 });
      if (typed >= txt.length && Math.sin(t * 6) > 0) {
        G.gfx.draw(ctx, 'heart', x + w - 10, y + 28, { anchor: 'center', scale: 0.75 });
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
      const y = 184;
      ctx.save();
      ctx.globalAlpha = a;
      G.gfx.panel(ctx, Math.round(cx - w / 2), y, w, 15, 'dialog');
      G.font.draw(ctx, txt, cx, y + 4, { align: 'center', color: '#ffffff', heartColor: '#ff9ec4' });
      ctx.restore();
    }

    // Её рисунок в золотой рамке на стене над диванчиком
    function drawFrame(ctx, cx) {
      const fw = 66, fh = 46;
      const fx0 = Math.round(cx - fw / 2), fy0 = 30;
      const a = U.clamp(cardK * 1.5 - 0.3, 0, 1);
      if (a <= 0) return;
      ctx.save();
      ctx.globalAlpha = a;
      G.gfx.glow(ctx, cx, fy0 + fh / 2, 44, '#ffd56b', 0.14);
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
