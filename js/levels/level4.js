// Уровень 4 «Наши воспоминания» — memory: 8 пар карточек (16 штук), без таймера и штрафов
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;
  const IDX = 3;

  // ================= Картинки воспоминаний 16×16 =================
  const K = '#3a1f3a'; // общий тёмный контур

  // Меч и щит (просто игровой символ, без логотипов)
  const SWORD = ['...k...', '..ksk..', '.kwsSk.', '.kwsSk.', '.kwsSk.', '.kwsSk.', '.kwsSk.', '.kwsSk.',
    '.kwsSk.', '.kwsSk.', 'kkkkkkk', 'kgggggk', 'kkkbkkk', '..kbk..', '..kgk..', '...k...'];
  const SHIELD = ['.........', '.........', '.........', 'kkkkkkkkk', 'kwwrgrrRk', 'kwrrgrrRk', 'kgggggggk',
    'krrrgrrRk', 'krrrgrrRk', 'krrrgrrRk', '.krrgrRk.', '.krrgRRk.', '..krgRk..', '...kRk...', '....k....', '.........'];

  // caption — крупная подпись при совпадении, sub — тёплая вторая строчка
  const PICS = [
    { id: 'sword', caption: 'Наши катки', sub: 'Не поднимай звёзды больше, чем у меня...', pal: { k: K, w: '#ffffff', s: '#dfe6f2', S: '#8f9bb8', g: '#f5b324', b: '#7a4a1c', r: '#e63950', R: '#a8203a' },
      rows: SWORD.map((s, i) => s + SHIELD[i]) },
    { id: 'gym', caption: 'Качалка вместе', sub: '«Я не хочу делать болгарские!!»', pal: { k: K, w: '#ff9ec4', D: '#d9477e', s: '#e6ebf3', S: '#9aa3b8' },
      rows: ['................', '................', '................', '..kkkk....kkkk..', '..kwDk....kwDk..', '..kwDk....kwDk..',
        'kkkwDkkkkkkwDkkk', 'kskwDksssskwDksk', 'kSkwDkSSSSkwDkSk', 'kkkwDkkkkkkwDkkk', '..kwDk....kwDk..', '..kwDk....kwDk..',
        '..kkkk....kkkk..', '................', '................', '................'] },
    // Капчагай: заснеженные горы, солнце, вода водохранилища с солнечной дорожкой
    { id: 'sea', caption: 'Капчагай', sub: 'Шашлыки, море, пивасик, кайф', pal: { k: '#1f3b6b', b: '#9fdcff', B: '#c8ecff', c: '#ffffff', y: '#ffd56b', Y: '#fff3c0',
      m: '#a99ee6', M: '#7468bc', h: '#34507f', w: '#4a8fd6', l: '#bfe6ff', o: '#ffd56b' },
      rows: [
        '.kkkkkkkkkkkkkk.',
        'kbbbbbbbbbbbbbbk',
        'kbbyybbbbbbbbbbk',
        'kbyYYybbbbcbbbbk',
        'kbyYyybbbcccbbbk',
        'kbbyybbbcccccbbk',
        'kbbbcbbmmccMcMbk',
        'kBBcccmcmmmMMMMk',
        'kBmccMmmMmmMMMMk',
        'kmmmmmmmMMmMMMMk',
        'khhchhhcchhchhhk',
        'kwoooowwwwwlwwwk',
        'kwwoowwwllwwwwwk',
        'kwwwowwwwwwwllwk',
        'kwwwwwlwwwwwwwwk',
        '.kkkkkkkkkkkkkk.'] },
    // Наш чёрный диванчик с подушкой-сердечком
    { id: 'sofa', caption: 'Диванчики на 9 этаже', sub: 'Помнишь, что было на диванчиках? ♥', pal: { k: '#0c0814', a: '#2a2438', A: '#1a1524', h: '#4a4262', H: '#8a82a8',
      r: '#ff4f7e', R: '#c8284f', w: '#ffffff', p: '#ffb3cf', l: '#7a4a1c' },
      rows: [
        '................',
        '................',
        '................',
        '...kkkkkkkkkk...',
        '..kHHhhhhhhhhk..',
        '..kharparraaak..',
        '..khrwrrrrRAak..',
        '.kkharrrrRaaakk.',
        'kHakkkrrRkkkkHak',
        'khaHhhhRAhhhhhak',
        'khaaaaaaAaaaahak',
        'khaAAAAAAAAAAhak',
        'kkkkkkkkkkkkkkkk',
        '..l..........l..',
        '................',
        '................'] },
    { id: 'home', caption: 'Ты у меня в гостях', sub: 'Алматушечка в сердце ♥', pal: { k: K, w: '#ffffff', r: '#e63950', c: '#b0553a', f: '#e8a66a', y: '#ffd56b', Y: '#fff3c0', d: '#7a4a1c', g: '#ffd56b' },
      rows: ['................', '................', '.......kk..kkk..', '......kwwk.kck..', '.....kwwwwkkck..', '....kwwrrwwkck..',
        '...kwrrrrrrwk...', '..kwrrrrrrrrwk..', '.kwrrrrrrrrrrwk.', 'kkkkkkkkkkkkkkkk', '.kfkkkkfffffffk.', '.kfkyykfkkkkffk.',
        '.kfkyYkfkddkffk.', '.kfkkkkfkdgkffk.', '.kffffffkddkffk.', '.kkkkkkkkkkkkkk.'] },
    // Кино под пивасик: экран с сердечком и кружка пива
    { id: 'movie', caption: 'Фильмы под пивасик', sub: 'Наши самые уютные вечера ♥', pal: { k: '#2a1830', S: '#8fb8ff', s: '#3d5a9e', r: '#ff4f7e',
      b: '#6a5a7a', Y: '#fff3e0', y: '#f5b324', G: '#ffe066' },
      rows: [
        '................',
        '................',
        'kkkkkkkkkk......',
        'kSSSSSSSSk......',
        'kssrsrsssk..YYY.',
        'ksrrrrrssk.YYYYY',
        'kssrrrsssk.kYYYk',
        'ksssrssssk.kyGyk',
        'ksssssSSsk.kyyyk',
        'kkkkkkkkkk.kyGyk',
        '...kbbk....kyyyk',
        '..kkkkkk...kkkkk',
        '................',
        '................',
        '................',
        '................'] },
    // Египет: пирамиды (у большой — золотая верхушка), солнце, песок
    { id: 'egypt', caption: 'Египет', sub: 'Чё, в Египет когда?', pal: { k: '#6b3a10', b: '#8fd3ff', y: '#ffd56b', Y: '#fff3c0', g: '#ffe066',
      p: '#ffdc8f', P: '#c98a36', q: '#f0c878', Q: '#a86e26', s: '#f5c66b', S: '#dca04a' },
      rows: [
        '.kkkkkkkkkkkkkk.',
        'kbbbbbbbbbbbbbbk',
        'kbbbbbbbbbbyybbk',
        'kbbbbbbbbbyYYybk',
        'kbbbbgbbbbyYyybk',
        'kbbbqpQbbbbyybbk',
        'kbbqppPQbbbbbbbk',
        'kbqpppPPQbbgbbbk',
        'kqppppPPPQqpQbbk',
        'kpppppPPPqppPQbk',
        'kpppppPPqpppPPQk',
        'kpppppPqppppPPPk',
        'kSSSSSSSSSSSSSSk',
        'ksssSSSssssssssk',
        'ksssssssssSSSssk',
        '.kkkkkkkkkkkkkk.'] },
    // Парк аттракционов: колесо обозрения с цветными кабинками
    { id: 'park', caption: 'Парк аттракционов', sub: 'Голова кружится… от тебя ♥', pal: { k: K, w: '#b79acb', r: '#e63950', y: '#f5b324', b: '#4a8fd6', p: '#ff6b9d', G: '#3fa37a' },
      rows: [
        '.......rr.......',
        '..yy.kkrrkk.bb..',
        '..yykw.ww.wkbb..',
        '...kw..ww..wk...',
        '...k.w.ww.w.k...',
        '..k...wwww...k..',
        '.ppwwwwkkwwwwGG.',
        '.ppwwwwkkwwwwGG.',
        '..k...wwww...k..',
        '...k.w.ww.w.k...',
        '...kw.kwwk.wk...',
        '..bbkwkwwkwkyy..',
        '..bb.kkrrkk.yy..',
        '.....k.rr.k.....',
        '....kk....kk....',
        '..kkkkkkkkkkkk..'] }
  ];
  PICS.forEach((p) => G.gfx.defineSprite('mem_' + p.id, { palette: p.pal, frames: [p.rows] }));

  // ================= Рубашка и лицевая сторона (рисуются под размер карты) =================
  const R = 2; // карты рисуются в 2× разрешении виртуальных пикселей (картинка может быть ×1.5, ×2.5)

  function buildBack(cw, ch) {
    const c = G.gfx.makeCanvas(cw * R, ch * R);
    const x = c.getContext('2d');
    x.scale(R, R);
    G.gfx.panel(x, 0, 0, cw, ch, { outer: '#1a0d2e', border: '#ffd56b', fill: '#9c2f62', hi: '#ffe9a8', lo: '#c78a1c', shadow: null });
    // ромбическая решётка
    for (let yy = 3; yy < ch - 3; yy++) {
      for (let xx = 3; xx < cw - 3; xx++) {
        const a = (xx + yy) % 6, b = (xx - yy + 600) % 6;
        if (a === 0 || b === 0) { x.fillStyle = '#b8407a'; x.fillRect(xx, yy, 1, 1); }
        else if (a === 3 && b === 3) { x.fillStyle = '#ff9ec4'; x.fillRect(xx, yy, 1, 1); }
      }
    }
    // внутренняя рамка
    x.fillStyle = '#ffb3cf';
    x.fillRect(4, 4, cw - 8, 1); x.fillRect(4, ch - 5, cw - 8, 1);
    x.fillRect(4, 4, 1, ch - 8); x.fillRect(cw - 5, 4, 1, ch - 8);
    // уголки-снежинки
    const flake = (fx, fy) => {
      x.fillStyle = '#ffffff';
      x.fillRect(fx - 1, fy, 3, 1); x.fillRect(fx, fy - 1, 1, 3);
      x.fillStyle = '#ffd1e3';
      x.fillRect(fx - 1, fy - 1, 1, 1); x.fillRect(fx + 1, fy + 1, 1, 1);
      x.fillRect(fx + 1, fy - 1, 1, 1); x.fillRect(fx - 1, fy + 1, 1, 1);
    };
    flake(8, 8); flake(cw - 9, 8); flake(8, ch - 9); flake(cw - 9, ch - 9);
    // медальон с сердцем
    const r = Math.max(6, Math.floor(Math.min(cw, ch) * 0.3));
    const mx = Math.floor(cw / 2), my = Math.floor(ch / 2);
    G.gfx.circle(x, mx, my, r + 1, '#1a0d2e');
    G.gfx.circle(x, mx, my, r, '#ffd56b');
    G.gfx.circle(x, mx, my, r - 1, '#fff3e0');
    G.gfx.circle(x, mx, my, r - 3, '#ffd1e3');
    const hs = r >= 12 ? 1.5 : 1;
    G.gfx.draw(x, 'heart_big', mx, my + 0.5, { anchor: 'center', scale: hs * (r >= 9 ? 1 : 0.75) });
    return c;
  }

  function buildFace(cw, ch, pic) {
    const c = G.gfx.makeCanvas(cw * R, ch * R);
    const x = c.getContext('2d');
    x.save();
    x.scale(R, R);
    G.gfx.panel(x, 0, 0, cw, ch, { outer: '#4a2340', border: '#ffb3cf', fill: '#fff3e0', hi: '#ffffff', lo: '#f1dcc6', shadow: null });
    // нежный круг под картинкой
    const mx = Math.floor(cw / 2), my = Math.floor(ch / 2) - 1;
    const rr = Math.floor(Math.min(cw - 8, ch - 12) / 2);
    G.gfx.circle(x, mx, my, rr, '#ffe6ee');
    // сердечки в уголках
    const tiny = (hx, hy) => {
      x.fillStyle = '#ff9ec4';
      x.fillRect(hx, hy, 1, 1); x.fillRect(hx + 2, hy, 1, 1); x.fillRect(hx, hy + 1, 3, 1); x.fillRect(hx + 1, hy + 2, 1, 1);
    };
    tiny(4, 4); tiny(cw - 7, 4); tiny(4, ch - 7); tiny(cw - 7, ch - 7);
    x.restore();
    // картинка — целое число пикселей канваса на пиксель арта
    const ps = Math.max(1, Math.floor(Math.min((cw - 8) * R, (ch - 14) * R) / 16));
    const sz = 16 * ps;
    x.imageSmoothingEnabled = false;
    G.gfx.draw(x, 'mem_' + pic.id, Math.round(cw * R / 2 - sz / 2), Math.round((ch / 2 - 1) * R - sz / 2), { scale: ps });
    return c;
  }

  const CAP_LIFE = 2.7; // сколько держится подпись-воспоминание

  // ================= Сцена =================
  G.registerScene('level4', function () {
    const lv = G.LEVELS[IDX];
    const snow = G.fx.snowLayer({ count: 45, wind: 4 });
    let stars = [];
    let t = 0;

    let cards = [];        // {pic, x, y, f, target, state:'down'|'up'|'matched', shake, bounce, glow}
    let open = [];         // открытые несовпавшие карты (до 2)
    let checkT = 0;        // ожидание конца переворота второй карты
    let pending = null;    // {cards, t} — несовпавшая пара ждёт переворота обратно
    let found = 0;         // найдено пар
    let hearts = 0;        // долетевших до HUD сердечек
    let flying = [];       // летящие сердечки
    let caption = null;    // {pic, text, t}
    let dealT = 0;         // анимация раздачи
    let finT = -1;         // финальная «волна»
    let completed = false;

    // геометрия сетки (ряды могут быть разной длины: 8+8, 4×4 или 5+6+5)
    let rowsDef = [8, 8], cw = 40, ch = 54, gap = 4, bx = 0, by = 0, bw = 0, bh = 0;
    let builtKey = '';

    function layout() {
      stars = G.gfx.makeStars(40, G.W, 60, 11);
      const top = 40, bottom = G.H - 6, side = 10;
      const availW = G.W - side * 2, availH = bottom - top;
      // выбираем раскладку с самыми крупными картами (при W 300..460 обычно 8×2, на узких — 5+6+5)
      let best = null;
      [[8, 8], [4, 4, 4, 4], [5, 6, 5]].forEach((def) => {
        const c = Math.max.apply(null, def), r = def.length;
        const g = G.W < 340 ? 3 : 4;
        let w = Math.floor((availW - (c - 1) * g) / c);
        let h = Math.floor((availH - (r - 1) * g) / r);
        // пропорция карты ~ 3:4
        if (h > w * 1.38) h = Math.floor(w * 1.38);
        if (w > h * 0.8) w = Math.floor(h * 0.8);
        if (!best || w * h > best.w * best.h) best = { def, c, r, w, h, g };
      });
      rowsDef = best.def; cw = best.w; ch = best.h; gap = best.g;
      bw = best.c * cw + (best.c - 1) * gap; bh = best.r * ch + (best.r - 1) * gap;
      bx = Math.round((G.W - bw) / 2); by = Math.round(top + (availH - bh) / 2);
      let i = 0;
      rowsDef.forEach((n, row) => {
        const rx = Math.round((G.W - (n * cw + (n - 1) * gap)) / 2);
        for (let col = 0; col < n; col++, i++) {
          const c = cards[i];
          if (!c) continue;
          c.x = rx + col * (cw + gap) + cw / 2;
          c.y = by + row * (ch + gap) + ch / 2;
          c.col = col; c.row = row;
        }
      });
      const key = cw + 'x' + ch;
      if (key !== builtKey) {
        builtKey = key;
        G.gfx.defineCanvasSprite('l4_back', buildBack(cw, ch));
        PICS.forEach((p) => G.gfx.defineCanvasSprite('l4_face_' + p.id, buildFace(cw, ch, p)));
      }
    }

    function deal() {
      const deck = [];
      PICS.forEach((p) => { deck.push(p); deck.push(p); });
      U.shuffle(deck);
      cards = deck.map((pic) => ({ pic, x: 0, y: 0, f: 0, target: 0, state: 'down', shake: 0, bounce: 0, glow: 0, col: 0, row: 0 }));
      open = []; checkT = 0; pending = null; found = 0; hearts = 0; flying = []; caption = null;
      dealT = 0; finT = -1; completed = false;
      layout();
    }

    const dealDur = () => 16 * 0.045 + 0.35;

    function cardAt(p) {
      for (const c of cards) {
        if (Math.abs(p.x - c.x) <= cw / 2 + 1 && Math.abs(p.y - c.y) <= ch / 2 + 1) return c;
      }
      return null;
    }

    function flipBackPending() {
      if (!pending) return;
      pending.cards.forEach((c) => { c.target = 0; c.state = 'down'; });
      G.audio.sfx('flip');
      pending = null;
    }

    function tapCard(c) {
      if (!c || completed || finT >= 0 || dealT < dealDur()) return;
      if (checkT > 0) return;                 // идёт проверка пары
      if (c.state !== 'down' || c.target !== 0) return;
      if (pending) flipBackPending();         // не ждём — сразу прячем прошлую пару
      c.target = 1; c.state = 'up';
      open.push(c);
      G.audio.sfx('flip');
      if (open.length === 2) checkT = 0.32;
    }

    function checkPair() {
      const [a, b] = open;
      open = [];
      if (a.pic === b.pic) {
        a.state = b.state = 'matched';
        a.bounce = b.bounce = 1; a.glow = b.glow = 1;
        found++;
        G.audio.sfx('match');
        G.fx.burst(a.x, a.y, { kind: 'sparkle', count: 14 });
        G.fx.burst(b.x, b.y, { kind: 'sparkle', count: 14 });
        caption = { pic: a.pic, text: a.pic.sub ? a.pic.caption : a.pic.caption + ' ♥', sub: a.pic.sub || null, t: 0 };
        flying.push({ x0: (a.x + b.x) / 2, y0: (a.y + b.y) / 2 - 6, t: -0.15 });
      } else {
        a.shake = b.shake = 1;
        G.audio.sfx('mismatch');
        pending = { cards: [a, b], t: 0.8 };
      }
    }

    const scene = {
      enter() {
        deal();
        G.level.begin(scene, IDX);
        G.audio.music('calm');
      },
      resize() { layout(); },
      restart() { G.fx.clear(); deal(); },
      update(dt) {
        if (G.level.paused) return;
        t += dt;
        dealT += dt;
        snow.update(dt);
        G.fx.update(dt);

        for (const c of cards) {
          c.f = U.approach(c.f, c.target, dt / 0.3);
          c.shake = Math.max(0, c.shake - dt * 2);
          c.bounce = Math.max(0, c.bounce - dt * 1.8);
          c.glow = Math.max(0, c.glow - dt * 1.1);
        }
        if (checkT > 0) { checkT -= dt; if (checkT <= 0) { checkT = 0; checkPair(); } }
        if (pending) { pending.t -= dt; if (pending.t <= 0) flipBackPending(); }

        // летящие сердечки → HUD
        for (let i = flying.length - 1; i >= 0; i--) {
          const h = flying[i];
          h.t += dt;
          if (h.t >= 0.8) {
            flying.splice(i, 1);
            hearts++;
            G.audio.sfx('heart');
            G.fx.burst(G.ui.HUD_HEART.x, G.ui.HUD_HEART.y, { kind: 'sparkle', count: 8 });
          } else if (h.t > 0 && Math.random() < 0.5) {
            const p = flyPos(h);
            G.fx.burst(p.x, p.y, { kind: 'sparkle', count: 1, speed: 0.2 });
          }
        }
        if (caption) { caption.t += dt; if (caption.t > CAP_LIFE) caption = null; }

        // все пары найдены → волна, конфетти, победа
        if (found === PICS.length && !flying.length && finT < 0 && checkT === 0) {
          finT = 0;
          if (caption) caption.t = Math.max(caption.t, CAP_LIFE - 0.35);
          G.level.toast('Все воспоминания собраны ♥', 2);
        }
        if (finT >= 0 && !completed) {
          const prev = finT;
          finT += dt;
          if (prev < 0.15 && finT >= 0.15) {
            for (let i = 0; i < 4; i++) G.fx.burst(G.W * (0.15 + i * 0.23), 30, { kind: 'confetti', count: 22 });
            G.audio.sfx('pop');
          }
          if (prev < 0.9 && finT >= 0.9) {
            G.fx.burst(G.W / 2, G.H / 2, { kind: 'hearts', count: 16, radial: true, speed: 1.3 });
            G.audio.sfx('unlock');
          }
          if (finT >= 2.0) { completed = true; G.level.complete(IDX, PICS.length); }
        }
      },

      draw(ctx) {
        // фон
        G.gfx.sky(ctx, ['#0b0820', '#22164a', '#3a2470'], G.W, G.H, 12);
        G.gfx.drawStars(ctx, stars, G.time);
        snow.draw(ctx);
        G.gfx.garland(ctx, -4, G.W + 4, 1, 5, G.time, { step: 18 });
        // «скатерть» под картами
        const pad = 5;
        const pa = ctx.globalAlpha;
        ctx.globalAlpha = pa * 0.55;
        G.gfx.panel(ctx, bx - pad, by - pad, bw + pad * 2, bh + pad * 2, 'dark');
        ctx.globalAlpha = pa;

        // карты: сначала лежащие, потом поднятые (чтобы поднятая была сверху)
        const order = cards.map((c, i) => i).sort((i, j) => lifted(cards[i]) - lifted(cards[j]));
        for (const i of order) drawCard(ctx, cards[i], i);

        drawCaption(ctx);
        for (const h of flying) drawFlying(ctx, h);
        G.fx.draw(ctx);
        G.ui.hud(ctx, { title: lv.title, hearts, target: lv.target });
      },

      pointerDown(p) {
        if (G.level.paused) return;
        tapCard(cardAt(p));
      },
      // для отладки из консоли
      _debug() { return { cards, found, hearts }; }
    };

    function lifted(c) { return Math.sin(Math.PI * U.easeInOutQuad(c.f)) + c.bounce; }

    function flyPos(h) {
      const k = U.easeInOutQuad(U.clamp(h.t / 0.8, 0, 1));
      const x1 = G.ui.HUD_HEART.x, y1 = G.ui.HUD_HEART.y;
      const cx = (h.x0 + x1) / 2, cy = Math.min(h.y0, y1) - 40;
      const a = 1 - k;
      return { x: a * a * h.x0 + 2 * a * k * cx + k * k * x1, y: a * a * h.y0 + 2 * a * k * cy + k * k * y1, k };
    }

    function drawFlying(ctx, h) {
      if (h.t < 0) {
        const s = U.easeOutBack(U.clamp((h.t + 0.15) / 0.15, 0, 1));
        G.gfx.draw(ctx, 'heart_big', h.x0, h.y0, { anchor: 'center', scale: s, frame: 1 });
        return;
      }
      const p = flyPos(h);
      G.gfx.glow(ctx, p.x, p.y, 10, '#ff9ec4', 0.5);
      G.gfx.draw(ctx, 'heart_big', p.x, p.y, { anchor: 'center', scale: 1 - p.k * 0.5, frame: Math.floor(G.time * 6) % 2 });
    }

    function drawCard(ctx, c, i) {
      // раздача: карты «выпрыгивают» по очереди
      const d = U.clamp((dealT - i * 0.045) / 0.35, 0, 1);
      if (d <= 0) return;
      const ds = U.easeOutBack(d);
      const e = U.easeInOutQuad(c.f);
      const face = e >= 0.5;
      const sx = Math.max(0.06, Math.abs(Math.cos(Math.PI * e)));
      const flipLift = Math.sin(Math.PI * e);
      let lift = flipLift * 5;
      // подпрыгивание при совпадении
      if (c.bounce > 0) lift += Math.abs(Math.sin((1 - c.bounce) * Math.PI * 2)) * 7 * c.bounce;
      // финальная волна
      if (finT >= 0) {
        const w = (finT - (c.col + c.row * 2) * 0.07);
        if (w > 0 && w < 1.2) lift += Math.sin(w / 1.2 * Math.PI * 2) * 6 * (w < 0.6 ? 1 : 0.6);
      }
      let x = c.x + Math.sin(t * 38) * 2.2 * c.shake;
      const y = c.y - lift + (1 - ds) * 14;
      const sc = ds * (1 + flipLift * 0.06 + c.bounce * 0.05);
      const pa = ctx.globalAlpha;
      // тень
      const w = cw * sc * sx, h = ch * sc;
      ctx.globalAlpha = pa * (0.32 + Math.min(0.15, lift * 0.02)) * d;
      ctx.fillStyle = '#05020f';
      ctx.fillRect(Math.round(x - w / 2 + 1 + lift * 0.3), Math.round(c.y - h / 2 + 2 + lift * 0.5), Math.round(w), Math.round(h));
      ctx.globalAlpha = pa;
      // свечение совпавших
      if (c.state === 'matched') {
        const ga = 0.2 + 0.08 * Math.sin(G.time * 3 + i) + c.glow * 0.6;
        G.gfx.glow(ctx, x, y, Math.round(Math.max(cw, ch) * 0.62), '#ffd56b', ga);
      }
      G.gfx.draw(ctx, face ? 'l4_face_' + c.pic.id : 'l4_back', x, y, { anchor: 'center', scale: sc / R, sx });
      // значок-сердечко на найденной паре
      if (c.state === 'matched' && c.f >= 1) {
        G.gfx.draw(ctx, 'heart', Math.round(x + cw / 2 - 6), Math.round(y + ch / 2 - 6), { anchor: 'center', frame: Math.floor(G.time * 4 + i) % 4 });
      }
    }

    function drawCaption(ctx) {
      if (!caption) return;
      const k = caption.t;
      const kin = U.clamp(k / 0.3, 0, 1);
      const kout = U.clamp((CAP_LIFE - k) / 0.35, 0, 1);
      const a = Math.min(kin, kout);
      if (a <= 0) return;
      // картинка ×2 слева, справа заголовок (×2, если влезает) и тёплая вторая строчка
      const maxW = G.W - 20, padL = 48, padR = 10;
      const subW = caption.sub ? G.font.measure(caption.sub) : 0;
      const s = padL + Math.max(G.font.measure(caption.text, 2), subW) + padR <= maxW ? 2 : 1;
      const tw = Math.max(G.font.measure(caption.text, s), subW);
      const w = Math.min(maxW, padL + tw + padR), h = 42;
      const cx = Math.round(G.W / 2), cy = Math.round(by + bh / 2);
      const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
      const sc = 0.6 + 0.4 * U.easeOutBack(kin);
      const pa = ctx.globalAlpha;
      ctx.save();
      ctx.globalAlpha = pa * a;
      ctx.translate(cx, cy - (1 - kout) * 8); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
      G.gfx.glow(ctx, cx, cy, Math.round(Math.min(w * 0.45, 80)), '#ff9ec4', 0.22);
      G.gfx.panel(ctx, x0, y0, w, h, 'dialog');
      // «окошко» под картинкой
      G.gfx.rect(ctx, x0 + 6, cy - 18, 36, 36, '#fff3e0');
      G.gfx.rect(ctx, x0 + 6, cy - 18, 36, 1, '#ffffff');
      G.gfx.draw(ctx, 'mem_' + caption.pic.id, x0 + 8, cy - 16, { scale: 2 });
      const th = 7 * s, gap = caption.sub ? 5 : 0, blockH = th + (caption.sub ? gap + 7 : 0);
      const ty = Math.round(cy - blockH / 2);
      G.font.draw(ctx, caption.text, x0 + padL, ty, { color: '#ffffff', shadow: '#a8305c', scale: s });
      if (caption.sub) G.font.draw(ctx, caption.sub, x0 + padL, ty + th + gap, { color: '#ffd1e3', shadow: '#140d2b' });
      ctx.restore();
      ctx.globalAlpha = pa;
    }

    return scene;
  });
})();
