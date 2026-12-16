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

  // Мандарин рисуем процедурно (круг с бликом) + листик
  function tangerineRows() {
    const rows = [];
    for (let y = 0; y < 16; y++) {
      let r = '';
      for (let x = 0; x < 16; x++) {
        const dx = (x - 7.5) / 7.2, dy = (y - 9.3) / 6.4;
        const d = Math.sqrt(dx * dx + dy * dy);
        let ch = '.';
        if (d <= 1) {
          if (d > 0.84) ch = 'k';
          else if ((x === 5 && y === 6) || (x === 4 && (y === 7 || y === 8)) || (x === 6 && y === 5)) ch = 'w';
          else if (dx * 0.6 + dy * 0.8 > 0.42) ch = 'O';
          else if ((x * 7 + y * 3) % 11 === 0 && x > 6) ch = 'd';
          else ch = 'o';
        }
        r += ch;
      }
      rows.push(r);
    }
    const set = (x, y, c) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
    set(7, 1, 'b'); set(7, 2, 'b'); set(8, 3, 'b');
    [[8, 0], [9, 0], [10, 0], [8, 1], [9, 1], [10, 1], [11, 1], [9, 2], [10, 2]].forEach(([x, y]) => set(x, y, 'l'));
    [[11, 0], [12, 1], [11, 2]].forEach(([x, y]) => set(x, y, 'L'));
    return rows;
  }

  const PICS = [
    { id: 'sword', caption: 'Наши катки', pal: { k: K, w: '#ffffff', s: '#dfe6f2', S: '#8f9bb8', g: '#f5b324', b: '#7a4a1c', r: '#e63950', R: '#a8203a' },
      rows: SWORD.map((s, i) => s + SHIELD[i]) },
    { id: 'gym', caption: 'Качалка вместе', pal: { k: K, w: '#ff9ec4', D: '#d9477e', s: '#e6ebf3', S: '#9aa3b8' },
      rows: ['................', '................', '................', '..kkkk....kkkk..', '..kwDk....kwDk..', '..kwDk....kwDk..',
        'kkkwDkkkkkkwDkkk', 'kskwDksssskwDksk', 'kSkwDkSSSSkwDkSk', 'kkkwDkkkkkkwDkkk', '..kwDk....kwDk..', '..kwDk....kwDk..',
        '..kkkk....kkkk..', '................', '................', '................'] },
    { id: 'sea', caption: 'Наше море', pal: { k: '#1f3b6b', b: '#9fdcff', c: '#ffffff', y: '#ffd56b', Y: '#fff3c0', D: '#2f6fbf', w: '#4a8fd6', o: '#ffb347' },
      rows: ['.kkkkkkkkkkkkkk.', 'kbbbbbbbbbbbbbbk', 'kbbbccbbbbbbbbbk', 'kbcccckbkbbbbbbk', 'kbbbbbbkbbbbbbbk', 'kbbbbbbbbyyybbbk', 'kbbbbbbbyYyyybbk', 'kbbbbbbyYyyyyybk', 'kbbbbbbyyyyyyybk', 'kDDDDDDDDDDDDDDk', 'kwwwwwwooooooowk', 'kwcwwwwwwooowwwk', 'kwwwwwwwwwowwcwk', 'kwwwcwwwwwwwwwwk', 'kwwwwwwwcwwwwwwk', '.kkkkkkkkkkkkkk.'] },
    { id: 'home', caption: 'Ты у меня в гостях', pal: { k: K, w: '#ffffff', r: '#e63950', c: '#b0553a', f: '#e8a66a', y: '#ffd56b', Y: '#fff3c0', d: '#7a4a1c', g: '#ffd56b' },
      rows: ['................', '................', '.......kk..kkk..', '......kwwk.kck..', '.....kwwwwkkck..', '....kwwrrwwkck..',
        '...kwrrrrrrwk...', '..kwrrrrrrrrwk..', '.kwrrrrrrrrrrwk.', 'kkkkkkkkkkkkkkkk', '.kfkkkkfffffffk.', '.kfkyykfkkkkffk.',
        '.kfkyYkfkddkffk.', '.kfkkkkfkdgkffk.', '.kffffffkddkffk.', '.kkkkkkkkkkkkkk.'] },
    { id: 'crown', caption: 'Моя Принцесса', pal: { k: '#6b3a10', g: '#ffd56b', G: '#e09a2a', p: '#ff9ec4', r: '#e63950', R: '#a8203a' },
      rows: ['................', '................', '................', '.pp....pp....pp.', '.kk....kk....kk.', '.kgk..kggk..kgk.',
        '.kgk..kggk..kgk.', '.kggkkggggkkggk.', '.kggggggggggggk.', '.kgggpgrrgpgggk.', '.kgggggrRgggggk.', '.kGGGGGGGGGGGGk.',
        '.kkkkkkkkkkkkkk.', '................', '................', '................'] },
    { id: 'mandarin', caption: 'Мандарины!', pal: { k: '#7a3410', o: '#ff9a2e', O: '#e0701a', d: '#ffb85c', w: '#fff1c8', b: '#6b4020', l: '#4fbf6a', L: '#2e8a4a' },
      rows: tangerineRows() },
    { id: 'tree', caption: 'Новый год вместе', pal: { k: '#123a2c', g: '#3fa37a', G: '#1f5e4a', y: '#ffd56b', Y: '#fff3c0', r: '#e63950', b: '#8ad3ff', p: '#ff9ec4', t: '#7a4a1c' },
      rows: ['.......y........', '......yYy.......', '......kgk.......', '.....kgggk......', '....kgggGgk.....', '...kgrggggGk....',
        '.....kggGk......', '....kgggyGk.....', '...kgbggggGk....', '..kgggrggggGk...', '....kgggpGk.....', '...kgyggbgGk....',
        '..kgggrgggyGk...', '.kggggggggggGk..', '.kkkkkktkkkkkk..', '......ktk.......'] },
    { id: 'cocoa', caption: 'Тёплые вечера', pal: { k: '#4a2340', s: '#c8c3e6', m: '#ffffff', c: '#8a5232', r: '#ff6b9d', R: '#c8457a', w: '#ffd1e3', p: '#ffffff' },
      rows: ['.....s...s......', '....s...s.......', '.....s...s......', '................', '.kkkkkkkkkkk....', '.kmcmmcccmck....',
        '.krrrrrrrrrkkkk.', '.krwrrrrrrRk.rk.', '.krwrprprrRk.rk.', '.krrrppprrRk.rk.', '.krrrrprrrRkkkk.', '.krrrrrrrrRk....',
        '..kRRRRRRRk.....', '...kkkkkkk......', 'kwwwwwwwwwwwk...', '.kkkkkkkkkkk....'] }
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
        caption = { pic: a.pic, text: a.pic.caption + ' ♥', t: 0 };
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
        if (caption) { caption.t += dt; if (caption.t > 2.1) caption = null; }

        // все пары найдены → волна, конфетти, победа
        if (found === PICS.length && !flying.length && finT < 0 && checkT === 0) {
          finT = 0;
          if (caption) caption.t = Math.max(caption.t, 1.75);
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
      const kout = U.clamp((2.1 - k) / 0.35, 0, 1);
      const a = Math.min(kin, kout);
      if (a <= 0) return;
      const s = G.font.measure(caption.text, 2) + 52 <= G.W - 20 ? 2 : 1;
      const tw = G.font.measure(caption.text, s);
      const w = Math.min(G.W - 20, tw + 52), h = 32;
      const cx = G.W / 2, cy = by + bh / 2;
      const sc = 0.6 + 0.4 * U.easeOutBack(kin);
      const pa = ctx.globalAlpha;
      ctx.save();
      ctx.globalAlpha = pa * a;
      ctx.translate(cx, cy - (1 - kout) * 8); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
      G.gfx.glow(ctx, cx, cy, Math.round(Math.min(w * 0.45, 70)), '#ff9ec4', 0.22);
      G.gfx.panel(ctx, cx - w / 2, cy - h / 2, w, h, 'dialog');
      G.gfx.draw(ctx, 'mem_' + caption.pic.id, Math.round(cx - w / 2 + 8), Math.round(cy - 8));
      G.font.draw(ctx, caption.text, Math.round(cx - w / 2 + 30), cy, { valign: 'middle', color: '#ffffff', shadow: '#a8305c', scale: s });
      ctx.restore();
      ctx.globalAlpha = pa;
    }

    return scene;
  });
})();
