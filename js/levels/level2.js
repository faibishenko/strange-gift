// Уровень 2 «Полёт над морем» — flappy-подобный полёт Принцессы на воздушном шарике-сердце
// над ночным зимним морем. Тап/пробел — мягкий подлёт. Столкновение — не проигрыш:
// мягкий возврат к последнему чекпоинту (каждое пройденное препятствие), сердечки сохраняются.
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;
  const IDX = 1;

  // ---------- Спрайты уровня ----------
  // Воздушный шарик-сердце 13×13 (последняя строка — узелок)
  G.gfx.defineSprite('l2_balloon', {
    palette: { x: '#7a1033', r: '#ff5c8a', R: '#d63a68', w: '#ffffff', p: '#ffb3cf', k: '#b02a50' },
    frames: [[
      '..xxx...xxx..',
      '.xrrrx.xrrrx.',
      'xrwwrrxrrrrRx',
      'xrwprrrrrrrRx',
      'xrprrrrrrrrRx',
      'xrrrrrrrrrrRx',
      '.xrrrrrrrrRx.',
      '..xrrrrrrRx..',
      '...xrrrrRx...',
      '....xrrRx....',
      '.....xRx.....',
      '......x......',
      '.....xkx.....'
    ], [
      '..xxx...xxx..',
      '.xrrrx.xrrrx.',
      'xrpwrrxrrrrRx',
      'xrwwrrrrrrrRx',
      'xrprrrrrrrrRx',
      'xrrrrrrrrrrRx',
      '.xrrrrrrrrRx.',
      '..xrrrrrrRx..',
      '...xrrrrRx...',
      '....xrrRx....',
      '.....xRx.....',
      '......x......',
      '.....xkx.....'
    ]]
  });

  // ---------- Константы ----------
  const SPEED = 50;        // скорость полёта, вирт. px/с
  const GRAV = 230;        // мягкая гравитация
  const FLAP = -88;        // скорость после тапа
  const MAX_FALL = 100;    // ограничение скорости падения
  const HZ = 124;          // линия горизонта
  const BASE = 189;        // где препятствия «стоят» в воде
  const DECK = 171;        // настил пирса
  const KILL_LOW = 194;    // ниже — «плюх» в море
  const N_OBS = 18;
  const OBS_X0 = 450;      // первое препятствие (мир. x)
  const OBS_STEP = 140;
  const HEART_OBS = [2, 5, 9, 12, 15];
  const LAST_X = OBS_X0 + (N_OBS - 1) * OBS_STEP;
  const HIM_X = LAST_X + 520; // где стоит «он» на пирсе
  const B_LEN = 21;        // длина ниточки шарика

  // Препятствия генерируются детерминированно (одинаково при каждом запуске)
  function buildCourse() {
    const r = U.seeded(2025);
    const obs = [];
    let gy = 100;
    for (let i = 0; i < N_OBS; i++) {
      const k = i / (N_OBS - 1);
      if (i > 0) {
        const step = i < 3 ? 12 : 20; // плавные небольшие перепады
        gy = U.clamp(gy + (r() * 2 - 1) * step, 68, 122);
      }
      const gh = Math.round(U.lerp(96, 82, k));
      let bottom = i % 3 === 2 ? 'light' : 'berg';
      if (bottom === 'light' && BASE - (gy + gh / 2) < 30) bottom = 'berg';
      obs.push({
        i, x: OBS_X0 + i * OBS_STEP, gy: Math.round(gy), gh, bottom,
        tw: 22, bw: bottom === 'light' ? 18 : 34, seed: Math.floor(r() * 1000), passed: false
      });
    }
    return obs;
  }

  G.registerScene('level2', function () {
    const lv = G.LEVELS[IDX];
    const snow = G.fx.snowLayer({ count: 55, wind: -16 });
    let stars = [];
    let farLights = [];
    let obs = [];
    let hearts = [];   // {x, y, taken, final, ph, magnet, mx, my}
    let flyers = [];   // сердечки, летящие в HUD
    let t = 0;         // общее время сцены
    let S = null;      // состояние полёта
    let collected = 0; // собрано (логика)
    let shown = 0;     // показано в HUD (после прилёта)
    let prevKey = false;
    let firstHitTold = false;

    function PX() { return Math.round(Math.min(G.W * 0.3, 120)); }
    function camEnd() { return HIM_X - Math.round(G.W * 0.66); }
    function cam() { return S.phase === 'finish' ? camEnd() : S.dist - PX(); }

    function layout() {
      stars = G.gfx.makeStars(70, G.W, HZ - 14, 23);
    }

    function reset() {
      obs = buildCourse();
      hearts = HEART_OBS.map((oi) => ({ x: obs[oi].x, y: obs[oi].gy + 6, taken: false, final: false, ph: oi }));
      flyers = [];
      collected = 0; shown = 0;
      S = {
        phase: 'ready', pt: 0, dist: 0, py: 100, vy: 0, rot: 0, invul: 0, flapT: 1,
        bx: 0, by: 0, bvx: 0, bvy: 0,
        cpIdx: -1, cpDist: 0, cpY: 100, fails: 0, assist: false, assistTold: false,
        rw: null, finalSpawned: false, fin: null, splash: false, hitCount: 0
      };
      S.bx = S.dist + 7; S.by = S.py - B_LEN;
      firstHitTold = false;
      G.fx.clear();
    }

    // Сколько ещё нужно, чтобы было 5
    function missing() { return lv.target - collected; }

    // ---------- Управление ----------
    function flap() {
      if (S.phase === 'ready') {
        S.phase = 'fly'; S.pt = 0;
        G.audio.sfx('whoosh');
      }
      if (S.phase !== 'fly') return;
      S.vy = FLAP;
      S.flapT = 0;
      G.audio.sfx('flap');
      G.fx.burst(PX() - 1, S.py + 11, { kind: 'sparkle', count: 4, colors: ['#ffffff', '#c8ecff', '#ffd1e3'], speed: 0.5 });
    }

    // ---------- Хитбоксы ----------
    function obsRects(o) {
      const top = o.gy - o.gh / 2, gb = o.gy + o.gh / 2;
      const rs = [{ x: o.x - o.tw / 2 + 2, y: -60, w: o.tw - 4, h: top - 3 + 60 }];
      if (o.bottom === 'berg') {
        rs.push({ x: o.x - 4, y: gb + 2, w: 8, h: 5 });
        rs.push({ x: o.x - 9, y: gb + 7, w: 18, h: 6 });
        rs.push({ x: o.x - 14, y: gb + 13, w: 28, h: 200 });
      } else {
        rs.push({ x: o.x - 5, y: gb + 2, w: 10, h: 200 });
      }
      return rs;
    }
    function rectHit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
    function circleRect(cx, cy, r, b) {
      const nx = U.clamp(cx, b.x, b.x + b.w), ny = U.clamp(cy, b.y, b.y + b.h);
      return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
    }
    function bodyRect() { return { x: S.dist - 5, y: S.py - 9, w: 10, h: 19 }; }

    // Ближайшее препятствие впереди
    function nextObs() {
      for (const o of obs) if (o.x + o.tw / 2 > S.dist - 6) return o;
      return null;
    }

    // ---------- Удар / возврат ----------
    function hit(kind) {
      S.phase = 'hit'; S.pt = 0;
      S.fails++; S.hitCount++;
      G.audio.sfx('bad');
      G.fx.shake(2.5, 0.35);
      if (kind === 'sea') {
        S.vy = -30;
        G.fx.burst(PX(), KILL_LOW - 4, { kind: 'snow', count: 14, colors: ['#ffffff', '#c8ecff', '#8ad3ff'], speed: 1.3 });
      } else {
        S.vy = -55;
        G.fx.burst(PX(), S.py - 6, { kind: 'sparkle', count: 8, colors: ['#ffffff', '#8ad3ff', '#c8ecff'] });
      }
      if (!firstHitTold) { firstHitTold = true; G.level.toast('Ничего страшного! Летим ещё раз ♥', 2.2); }
    }

    function startRewind() {
      S.phase = 'rewind'; S.pt = 0;
      S.rw = { d0: S.dist, d1: S.cpDist, y0: U.clamp(S.py, -20, 210), y1: S.cpY };
    }

    function passObstacle(o) {
      o.passed = true;
      S.cpIdx = o.i;
      S.cpDist = o.x + o.tw / 2 + 26;
      const nx = obs[o.i + 1];
      S.cpY = nx ? nx.gy + 8 : 104;
      S.fails = 0;
      S.assist = false;
      // после последнего «сердечного» препятствия — докладываем недостающие на финальный отрезок
      if (!S.finalSpawned && o.i >= HEART_OBS[HEART_OBS.length - 1]) spawnFinalHearts();
    }

    function spawnFinalHearts() {
      S.finalSpawned = true;
      const n = missing();
      for (let i = 0; i < n; i++) {
        hearts.push({ x: LAST_X + 90 + i * 44, y: 100 + Math.sin(i * 1.4) * 10, taken: false, final: true, ph: i * 2.1, born: t });
      }
    }

    function collect(h, sx, sy) {
      h.taken = true;
      collected++;
      G.audio.sfx('heart');
      G.fx.burst(sx, sy, { kind: 'hearts', count: 10 });
      G.fx.burst(sx, sy, { kind: 'sparkle', count: 6 });
      G.fx.text(sx, sy - 10, '+1', { color: '#ffd56b' });
      // мимолётные отсылки к нашей поездке
      const ref = collected === 2 ? '10000 литров пива' : collected === 4 ? 'Шашлыки ♥' : null;
      if (ref) G.fx.text(U.clamp(sx + 10, 40, G.W - 40), U.clamp(sy - 26, 48, 150), ref, { color: '#ffd1e3', outline: '#5a1030', life: 1.8, rise: 10 });
      flyers.push({ x0: sx, y0: sy, t: 0 });
      if (collected === lv.target) G.level.toast('Все сердечки собраны ♥', 2);
    }

    // ---------- Обновление ----------
    function updateBalloon(dt, anchorX, anchorY) {
      // шарик на пружинке тянется над рукой, покачивается
      const tx = anchorX + 2 + Math.sin(t * 1.7) * 1.8;
      const ty = anchorY - B_LEN + Math.sin(t * 2.3) * 0.8;
      const k = 90, c = 11;
      S.bvx += ((tx - S.bx) * k - S.bvx * c) * dt;
      S.bvy += ((ty - S.by) * k - S.bvy * c) * dt;
      S.bx += S.bvx * dt; S.by += S.bvy * dt;
      // ниточка не растягивается
      const dx = S.bx - anchorX, dy = S.by - anchorY;
      const d = Math.hypot(dx, dy);
      if (d > B_LEN + 3) { S.bx = anchorX + dx / d * (B_LEN + 3); S.by = anchorY + dy / d * (B_LEN + 3); }
      if (S.by > anchorY - 8) S.by = anchorY - 8;
    }

    function update(dt) {
      t += dt;
      S.pt += dt;
      S.flapT += dt;
      snow.update(dt);
      G.fx.update(dt);

      // клавиатура: пробел / стрелка вверх (по фронту)
      const k = G.input.keys.has('Space') || G.input.keys.has('ArrowUp') || G.input.keys.has('KeyW');
      if (k && !prevKey) flap();
      prevKey = k;

      const ph = S.phase;
      if (ph === 'ready') {
        S.py = 100 + Math.sin(t * 2.2) * 4;
        S.vy = Math.cos(t * 2.2) * 9;
      } else if (ph === 'fly') {
        // помощь после двух неудач подряд на одном отрезке — шарик сам держит высоту
        if (S.assist) {
          const o = nextObs();
          const ty = o ? o.gy + 8 : 104;
          if (S.py > ty && S.vy > -10) flap();
        }
        const g = S.invul > 0.9 ? GRAV * 0.5 : GRAV;
        S.vy = Math.min(S.vy + g * dt, MAX_FALL);
        S.py += S.vy * dt;
        S.dist += SPEED * dt;
        S.invul = Math.max(0, S.invul - dt);

        // пройденные препятствия → чекпоинты
        for (const o of obs) if (!o.passed && S.dist - 6 > o.x + o.tw / 2) passObstacle(o);

        // столкновения
        if (S.py + 11 > KILL_LOW) hit('sea');
        else if (S.by - 5 < -6) hit('sky');
        else if (S.invul <= 0) {
          const br = bodyRect();
          for (const o of obs) {
            if (Math.abs(o.x - S.dist) > 40) continue;
            const rs = obsRects(o);
            if (rs.some((r) => rectHit(br, r) || circleRect(S.bx, S.by - 1, 4, r))) { hit('obs'); break; }
          }
        }
        // финиш: камера доехала до берега
        if (S.phase === 'fly' && S.dist - PX() >= camEnd()) startFinish();
      } else if (ph === 'hit') {
        S.vy = Math.min(S.vy + GRAV * 0.6 * dt, MAX_FALL);
        S.py += S.vy * dt;
        if (S.pt > 0.5) startRewind();
      } else if (ph === 'rewind') {
        const kk = U.easeInOutQuad(U.clamp(S.pt / 0.9, 0, 1));
        S.dist = U.lerp(S.rw.d0, S.rw.d1, kk);
        S.py = U.lerp(S.rw.y0, S.rw.y1, kk);
        S.vy = 0;
        if (S.pt >= 0.9) {
          S.phase = 'fly'; S.pt = 0;
          S.invul = 1.5; S.vy = -40;
          // сбрасываем «пройденность» препятствий впереди чекпоинта
          for (const o of obs) if (o.i > S.cpIdx) o.passed = false;
          if (S.fails >= 2) {
            S.assist = true;
            if (!S.assistTold) { S.assistTold = true; G.level.toast('Я помогу, держись ♥', 2); }
          }
        }
      } else if (ph === 'finish') {
        updateFinish(dt);
      }

      // наклон по скорости
      const targetRot = ph === 'ready' ? Math.sin(t * 1.6) * 0.05
        : ph === 'hit' ? Math.sin(S.pt * 30) * 0.25
          : (S.phase === 'finish' && S.fin && S.fin.landed) ? 0 : U.clamp(S.vy / 260, -0.28, 0.32);
      S.rot = U.lerp(S.rot, targetRot, Math.min(1, dt * 10));

      // шарик
      const hp = handPoint();
      updateBalloon(dt, hp.x, hp.y);

      // сердечки
      const cx = cam();
      for (const h of hearts) {
        if (h.taken) continue;
        const hy = h.y + Math.sin(t * 3 + h.ph) * 2;
        if (h.magnet) {
          // финал: недособранные сердечки сами летят к Принцессе
          h.x = U.lerp(h.x, S.dist, Math.min(1, dt * 5));
          h.y = U.lerp(h.y, S.py - 4, Math.min(1, dt * 5));
        }
        const canTake = S.phase === 'fly' || S.phase === 'finish';
        if (canTake && (circleRect(h.x, hy, 8, bodyRect()) || U.dist(h.x, hy, S.bx, S.by) < 11)) {
          collect(h, h.x - cx, hy);
        }
      }
      // летящие в HUD
      for (let i = flyers.length - 1; i >= 0; i--) {
        const f = flyers[i];
        f.t += dt;
        if (f.t >= 0.65) { flyers.splice(i, 1); shown = Math.min(lv.target, shown + 1); }
      }
    }

    // Точка руки, держащей ниточку (мир. координаты), с учётом наклона
    function handPoint() {
      const fr = princessFrame();
      const lx = fr === G.gfx.PRINCESS_FRAMES.jump || fr === G.gfx.PRINCESS_FRAMES.happy ? 6.5 : 5.5;
      const ly = fr === G.gfx.PRINCESS_FRAMES.jump || fr === G.gfx.PRINCESS_FRAMES.happy ? -1.5 : 6.5; // ладошка в спрайте 18×24
      const c = Math.cos(S.rot), s = Math.sin(S.rot);
      return { x: S.dist + lx * c - ly * s, y: S.py + lx * s + ly * c };
    }

    function princessFrame() {
      const F = G.gfx.PRINCESS_FRAMES;
      if (S.phase === 'finish' && S.fin) {
        if (S.fin.stage >= 2) return F.happy;
        if (S.fin.landed) return (t % 3.2 < 0.12) ? F.idle[1] : F.idle[0];
      }
      if (S.phase === 'hit') return F.fall;
      if (S.phase === 'ready') return (t % 3 < 0.12) ? F.idle[1] : F.idle[0];
      if (S.vy < -10 || S.flapT < 0.25) return F.jump;
      return F.idle[(t % 3.4 < 0.12) ? 1 : 0];
    }

    // ---------- Финиш ----------
    function startFinish() {
      S.phase = 'finish'; S.pt = 0;
      // экранная позиция сохраняется: dist сейчас = camEnd + PX
      S.fin = { x0: S.dist, y0: S.py, landed: false, stage: 0, st: 0, heartK: 0, done: false };
      S.invul = 0;
      // гарантия: все недостающие сердечки прилетают к ней
      if (!S.finalSpawned) spawnFinalHearts();
      for (const h of hearts) if (!h.taken && h.final) h.magnet = true;
    }

    function updateFinish(dt) {
      const f = S.fin;
      f.st += dt;
      const D = 2.4;
      if (!f.landed) {
        const k = U.clamp(S.pt / D, 0, 1);
        const e = U.easeInOutQuad(k);
        const tx = HIM_X - 17, ty = DECK - 12;
        S.dist = U.lerp(f.x0, tx, e);
        S.py = U.lerp(f.y0, ty, e) - Math.sin(Math.PI * k) * 14;
        S.vy = (k < 0.5 ? -30 : 30) * (1 - k);
        if (k >= 1) {
          f.landed = true; f.stage = 1; f.st = 0;
          S.vy = 0;
          G.audio.sfx('land');
          G.fx.burst(HIM_X - 17 - camEnd(), DECK, { kind: 'snow', count: 8, speed: 0.6 });
        }
      } else if (f.stage === 1 && f.st > 0.6) {
        f.stage = 2; f.st = 0;
        G.audio.sfx('pop');
      } else if (f.stage === 2) {
        f.heartK = Math.min(1, f.st / 0.6);
        if (f.st > 0.15 && !f.burst) {
          f.burst = true;
          const sx = HIM_X - 8 - camEnd();
          G.fx.burst(sx, DECK - 44, { kind: 'hearts', count: 18, radial: true, speed: 1.2 });
          G.fx.burst(sx, DECK - 44, { kind: 'sparkle', count: 12 });
        }
        if (f.st > 2.0 && !f.done) {
          // подстраховка: сердечек точно 5
          if (collected < lv.target) { collected = lv.target; }
          if (flyers.length === 0) {
            f.done = true;
            shown = collected;
            G.level.complete(IDX, collected);
          }
        }
      }
    }

    // ---------- Отрисовка ----------
    const SKY = ['#090619', '#150e33', '#271a55', '#3f2c78'];
    const SEA = ['#2b1f61', '#1d1548', '#130d31', '#0c0822'];

    function drawSky(ctx) {
      G.gfx.sky(ctx, SKY, G.W, HZ + 2, 14);
      G.gfx.drawStars(ctx, stars, t);
      const mx = Math.round(G.W * 0.72), my = 36;
      G.gfx.glow(ctx, mx, my, 46, '#8f7fd8', 0.18);
      G.gfx.moon(ctx, mx, my, 11);
      // тонкие облака у луны (очень медленный параллакс)
      const c = cam();
      ctx.fillStyle = 'rgba(58,42,110,0.55)';
      for (let i = 0; i < 4; i++) {
        const w = 60 + i * 17;
        const x = ((i * 157 - c * 0.03 - t * 1.5) % (G.W + 140) + G.W + 140) % (G.W + 140) - 70;
        const y = 22 + i * 15 + (i % 2) * 6;
        ctx.fillRect(Math.round(x), y, w, 2);
        ctx.fillRect(Math.round(x + 8), y - 1, w - 22, 1);
        ctx.fillRect(Math.round(x + 14), y + 2, w - 30, 1);
      }
    }

    // Горы вокруг Капчагая: острые пики (сумма «треугольных» волн) — дальний хребет
    function tri(x, p) { const u = ((x / p) % 1 + 1) % 1; return 1 - Math.abs(u * 2 - 1); }
    function ridgeH(x) {
      return 7 + 24 * Math.pow(tri(x + 40, 270), 1.5) + 12 * Math.pow(tri(x + 10, 113), 1.3) + 4 * tri(x, 47);
    }
    // ближние предгорья — округлые холмы
    function hillsH(x) { return 4 + 5 * Math.pow(tri(x + 70, 160), 1.3) + 3 * tri(x + 20, 63) + 1.5 * Math.sin(x * 0.11); }

    function drawMountains(ctx) {
      const offR = cam() * 0.035;
      const offH = cam() * 0.07;
      // дальний хребет: силуэт, снежные шапки, освещённые луной склоны
      for (let x = 0; x < G.W; x++) {
        const wx = x + offR;
        const h = Math.round(ridgeH(wx));
        const top = HZ - h;
        const lit = ridgeH(wx + 2) < ridgeH(wx - 2); // склон к луне (вправо) светлее
        ctx.fillStyle = lit ? '#261d5c' : '#1b1446';
        ctx.fillRect(x, top, 1, h);
        if (h > 17) {
          // снежная шапка только у вершин, с рваным нижним краем
          const jag = Math.sin(wx * 0.9) * 1.2 + Math.sin(wx * 0.31 + 1);
          const cap = Math.max(1, Math.round((h - 17) * 0.7 + jag));
          ctx.fillStyle = lit ? '#d6d0f2' : '#8a81c0';
          ctx.fillRect(x, top, 1, cap);
          ctx.fillStyle = lit ? '#9d95d2' : '#5c539c';
          ctx.fillRect(x, top + cap, 1, 1);
        }
        ctx.fillStyle = lit ? '#efeaff' : '#b3abe0';
        ctx.fillRect(x, top, 1, 1);
      }
      // ближние заснеженные холмы
      for (let x = 0; x < G.W; x += 2) {
        const h = Math.round(hillsH(x + offH));
        ctx.fillStyle = '#17102f';
        ctx.fillRect(x, HZ - h, 2, h + 1);
        ctx.fillStyle = '#5d5394';
        ctx.fillRect(x, HZ - h, 2, 1);
        if (((Math.floor((x + offH) / 2) * 5) % 7) < 2) { ctx.fillStyle = '#3a3170'; ctx.fillRect(x, HZ - h + 1, 2, 1); }
      }
      // отражение хребта в воде водохранилища — тусклые штрихи
      const pa = ctx.globalAlpha;
      for (let k = 1; k < 9; k += 2) {
        ctx.globalAlpha = pa * (0.16 - k * 0.014);
        ctx.fillStyle = '#8f86c4';
        for (let x = 0; x < G.W; x += 3) {
          const h = ridgeH(x + offR);
          if (h > 18 + k * 1.5) ctx.fillRect(x + Math.round(Math.sin(t * 1.5 + k + x * 0.2)), HZ + 1 + k, 2, 1);
        }
      }
      ctx.globalAlpha = pa;
    }

    function drawFarShore(ctx) {
      drawMountains(ctx);
      const off = cam() * 0.07;
      // огоньки далёкого берега
      const P = 700;
      for (const L of farLights) {
        let x = ((L.x - off) % P + P) % P;
        if (x > G.W + 2) continue;
        x = Math.round(x);
        const y = HZ - 1 - Math.round(L.h * Math.max(1, hillsH(x + off) - 2));
        const on = 0.55 + 0.45 * Math.sin(t * L.s + L.p);
        const pa = ctx.globalAlpha;
        ctx.globalAlpha = pa * on;
        G.gfx.glow(ctx, x, y, 3, L.c, 0.5);
        ctx.fillStyle = L.c;
        ctx.fillRect(x, y, 1, 1);
        // отражение огонька — штрих в воде
        ctx.globalAlpha = pa * on * 0.45;
        ctx.fillRect(x - 1 + Math.round(Math.sin(t * 2 + L.p)), HZ + 2 + (L.p > 3 ? 1 : 0), 3, 1);
        ctx.globalAlpha = pa;
      }
    }

    function drawSea(ctx) {
      ctx.save();
      ctx.translate(0, HZ);
      G.gfx.sky(ctx, SEA, G.W, G.H - HZ, 9);
      ctx.restore();
      // свечение у горизонта
      ctx.fillStyle = 'rgba(150,130,230,0.35)';
      ctx.fillRect(0, HZ, G.W, 1);
      const c = cam();
      // лунная дорожка: рваные блики, шире к зрителю
      const mx = Math.round(G.W * 0.72);
      for (let y = HZ + 2; y < G.H; y += 2) {
        const f = (y - HZ) / (G.H - HZ);
        const w = 3 + f * 26;
        const a = 0.55 - f * 0.25;
        const segs = 3;
        for (let s = 0; s < segs; s++) {
          const n = Math.sin(y * 0.9 + s * 2.1 + t * (1.4 + s * 0.3));
          if (n < -0.1) continue;
          const sw = Math.max(1, Math.round(w / segs * (0.5 + n * 0.6)));
          const sx = Math.round(mx - w / 2 + (s + 0.5) * w / segs - sw / 2 + Math.sin(t * 1.7 + y * 0.5) * (1 + f * 2));
          ctx.fillStyle = n > 0.6 ? 'rgba(255,246,220,' + a + ')' : 'rgba(220,210,255,' + (a * 0.6) + ')';
          ctx.fillRect(sx, y, sw, 1);
        }
      }
      // волны: несколько слоёв параллакса (дальние — медленнее и мельче)
      let row = 0;
      for (let y = HZ + 3; y < G.H - 6; row++) {
        const f = (y - HZ) / (G.H - HZ);
        const par = 0.12 + f * 0.95;
        const sp = 16 + f * 34;
        const len = 2 + Math.round(f * 7);
        const off = ((row * 37.3 + c * par + t * (3 + f * 6)) % sp + sp) % sp;
        ctx.fillStyle = f < 0.35 ? 'rgba(120,100,200,0.45)' : f < 0.7 ? 'rgba(130,112,215,0.4)' : 'rgba(150,135,230,0.38)';
        let i = 0;
        for (let x = -off; x < G.W; x += sp, i++) {
          const hsh = ((i + Math.floor((c * par + t * (3 + f * 6)) / sp)) * 7 + row * 13) % 5;
          if (hsh === 0) continue;
          const ll = len + (hsh === 3 ? 2 : 0);
          const bob = Math.round(Math.sin(t * 2 + x * 0.05 + row) * 0.6);
          ctx.fillRect(Math.round(x), y + bob, ll, 1);
          if (f > 0.5 && hsh === 2) ctx.fillRect(Math.round(x) + 1, y + bob - 1, ll - 2, 1);
        }
        y += 2 + Math.round(f * 5);
      }
    }

    // Средний план: далёкие льдины и айсберги (параллакс 0.25–0.45), покачиваются на волнах
    const FLOES = [
      { x: 40, y: 134, w: 14, h: 3, par: 0.25 }, { x: 230, y: 131, w: 22, h: 9, par: 0.22, peak: true },
      { x: 390, y: 140, w: 18, h: 3, par: 0.32 }, { x: 520, y: 136, w: 12, h: 2, par: 0.28 },
      { x: 640, y: 147, w: 26, h: 4, par: 0.42 }, { x: 760, y: 133, w: 30, h: 12, par: 0.24, peak: true }
    ];
    function drawFloes(ctx) {
      const c = cam();
      const P = 860;
      for (const f of FLOES) {
        const x = Math.round(((f.x - c * f.par) % P + P) % P - 40);
        if (x > G.W + 4 || x + f.w < -4) continue;
        const y = f.y + Math.round(Math.sin(t * 1.3 + f.x) * 0.6);
        if (f.peak) {
          for (let k = 0; k < f.h; k++) {
            const hw = Math.round((f.w / 2) * (k + 1) / f.h);
            const cx = x + Math.round(f.w / 2) + (k < f.h / 2 ? 2 : 0);
            ctx.fillStyle = '#5b5194'; ctx.fillRect(cx - hw, y - f.h + k, hw * 2, 1);
            ctx.fillStyle = '#8f86c8'; ctx.fillRect(cx - hw, y - f.h + k, hw, 1);
          }
        } else {
          ctx.fillStyle = '#5b5194'; ctx.fillRect(x, y - f.h, f.w, f.h);
          ctx.fillStyle = '#9d95d6'; ctx.fillRect(x + 1, y - f.h, f.w - 2, 1);
        }
        ctx.fillStyle = 'rgba(91,81,148,0.35)';
        ctx.fillRect(x + 1 + Math.round(Math.sin(t * 2 + f.x)), y + 1, f.w - 2, 1);
        ctx.fillRect(x + 3, y + 3, f.w - 6, 1);
      }
    }

    // Передний план: гребни волн с пеной
    function drawForeWaves(ctx) {
      const c = cam();
      const off = c * 1.15 + t * 8;
      for (let x = 0; x < G.W; x += 2) {
        const wx = x + off;
        const h = Math.round(192 + Math.sin(wx * 0.07 + t * 1.6) * 1.6 + Math.sin(wx * 0.023 - t) * 1.4);
        ctx.fillStyle = '#100a2a';
        ctx.fillRect(x, h, 2, G.H - h);
        ctx.fillStyle = (Math.sin(wx * 0.07 + t * 1.6) > 0.3) ? '#c8c3e6' : '#5c4aa0';
        ctx.fillRect(x, h, 2, 1);
      }
    }

    // --- Препятствия ---
    const ICE = { o: '#23366e', d: '#4a8fd6', m: '#8ad3ff', l: '#c8ecff', w: '#ffffff' };

    function drawTop(ctx, o, sx) {
      const top = Math.round(o.gy - o.gh / 2);
      const x0 = Math.round(sx - o.tw / 2);
      const w = o.tw;
      const end = top - 9; // низ основной колонны
      G.gfx.glow(ctx, sx, top - 4, 16, '#8ad3ff', 0.16);
      ctx.fillStyle = ICE.o; ctx.fillRect(x0, -2, w, end + 3);
      ctx.fillStyle = ICE.m; ctx.fillRect(x0 + 1, -2, w - 2, end + 2);
      ctx.fillStyle = ICE.l; ctx.fillRect(x0 + 2, -2, 5, end + 2);
      ctx.fillStyle = ICE.w; ctx.fillRect(x0 + 3, -2, 1, end + 1);
      ctx.fillStyle = ICE.d; ctx.fillRect(x0 + w - 6, -2, 5, end + 2);
      // трещинки
      const r = U.seeded(o.seed + 1);
      ctx.fillStyle = ICE.l;
      for (let y = 8 + Math.floor(r() * 10); y < end - 4; y += 12 + Math.floor(r() * 10)) {
        const cx = x0 + 8 + Math.floor(r() * 6);
        ctx.fillRect(cx, y, 3, 1); ctx.fillRect(cx + 2, y + 1, 2, 1); ctx.fillRect(cx + 3, y + 2, 1, 1);
      }
      // сосульки-острия, самое длинное достаёт до края прохода
      const tips = [[1, 5, 6], [6, 6, 9], [12, 5, 5], [16, 5, 8]];
      for (const [tx, tw, tl] of tips) {
        for (let k = 0; k < tl; k++) {
          const ww = Math.max(1, Math.round(tw * (1 - k / tl)));
          const xx = x0 + tx + Math.floor((tw - ww) / 2);
          const y = end + 1 + k;
          ctx.fillStyle = ICE.o; ctx.fillRect(xx - (k > 0 ? 0 : 0), y, ww, 1);
          if (ww > 2) { ctx.fillStyle = ICE.m; ctx.fillRect(xx + 1, y, ww - 2, 1); }
          if (ww > 3) { ctx.fillStyle = ICE.l; ctx.fillRect(xx + 1, y, 1, 1); }
        }
      }
      // блик-капелька
      const drip = (t * 0.6 + o.seed * 0.01) % 1;
      if (drip < 0.15) { ctx.fillStyle = ICE.w; ctx.fillRect(x0 + 9, end + 9, 1, 1); }
      ctx.fillStyle = ICE.w; ctx.fillRect(x0 + 8, end + 3, 1, 1);
    }

    function bergHW(d, o) {
      return Math.min(o.bw / 2, 2 + d * 1.05) + Math.round(Math.sin(d * 0.9 + o.seed) * 0.8);
    }

    function drawBerg(ctx, o, sx) {
      const gb = Math.round(o.gy + o.gh / 2);
      const cx = Math.round(sx);
      // отражение в воде
      const pa = ctx.globalAlpha;
      for (let k = 0; k < 12; k++) {
        const hw = bergHW(BASE - gb - k * 1.6, o) * (1 - k * 0.03);
        ctx.globalAlpha = pa * (0.3 - k * 0.022);
        ctx.fillStyle = k % 2 ? '#4a8fd6' : '#8ad3ff';
        ctx.fillRect(Math.round(cx - hw + Math.sin(t * 3 + k) * 1.2), BASE + 1 + k, Math.round(hw * 2), 1);
      }
      ctx.globalAlpha = pa;
      for (let y = gb; y <= BASE; y++) {
        const d = y - gb;
        const hw = bergHW(d, o);
        const l = cx - hw, w = hw * 2;
        const split = cx + 1 + Math.round(Math.sin(d * 0.35 + o.seed) * 2);
        ctx.fillStyle = ICE.o; ctx.fillRect(l, y, w, 1);
        if (w > 2) {
          ctx.fillStyle = d < 4 ? ICE.w : '#e8f6ff'; ctx.fillRect(l + 1, y, Math.max(0, split - l - 1), 1);
          ctx.fillStyle = d < 3 ? ICE.l : ICE.m; ctx.fillRect(split, y, Math.max(0, l + w - 1 - split), 1);
          if (w > 10 && d >= 3) { ctx.fillStyle = ICE.d; ctx.fillRect(l + w - 4, y, 3, 1); }
        }
      }
      // снежная шапка и грани
      ctx.fillStyle = ICE.w;
      ctx.fillRect(cx - 1, gb, 2, 1);
      ctx.fillStyle = ICE.l;
      for (let d = 6; d < BASE - gb - 2; d += 7) ctx.fillRect(cx - 4 + (d % 3), gb + d, 3, 1);
      // пена у основания
      ctx.fillStyle = 'rgba(244,240,255,0.7)';
      const hwB = bergHW(BASE - gb, o);
      const fw = Math.round(Math.sin(t * 3 + o.seed) * 1.5);
      ctx.fillRect(cx - hwB - 2 + fw, BASE, hwB * 2 + 4, 1);
    }

    function drawLighthouse(ctx, o, sx) {
      const gb = Math.round(o.gy + o.gh / 2);
      const cx = Math.round(sx);
      const pa = ctx.globalAlpha;
      const lampY = gb + 7;
      // луч прожектора (мягкий, медленно поворачивается)
      const a = t * 1.1 + o.seed;
      const reach = Math.cos(a) * 110;
      ctx.globalAlpha = pa * 0.11 * (0.4 + 0.6 * Math.abs(Math.cos(a)));
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(cx, lampY);
      ctx.lineTo(cx + reach, lampY - 9);
      ctx.lineTo(cx + reach, lampY + 9);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = pa;
      // отражение (золотые штрихи)
      for (let k = 0; k < 10; k++) {
        ctx.globalAlpha = pa * (0.45 - k * 0.04);
        ctx.fillStyle = k % 3 === 0 ? '#ffd56b' : '#e63950';
        ctx.fillRect(Math.round(cx - 5 + Math.sin(t * 3 + k * 0.8) * 1.5), BASE + 2 + k, 10 - k % 4, 1);
      }
      ctx.globalAlpha = pa;
      G.gfx.glow(ctx, cx, lampY, 20 + Math.round(Math.sin(t * 3) * 2), '#ffd56b', 0.4);
      // крыша
      ctx.fillStyle = '#ffd56b'; ctx.fillRect(cx - 1, gb, 2, 1);
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = '#2a1838'; ctx.fillRect(cx - 2 - k, gb + 1 + k, 4 + k * 2, 1);
        ctx.fillStyle = '#e63950'; ctx.fillRect(cx - 1 - k, gb + 1 + k, 2 + k * 2 - 1, 1);
      }
      // фонарь
      ctx.fillStyle = '#2a1838'; ctx.fillRect(cx - 5, gb + 4, 10, 7);
      ctx.fillStyle = '#ffd56b'; ctx.fillRect(cx - 4, gb + 4, 8, 6);
      ctx.fillStyle = '#fff3c0'; ctx.fillRect(cx - 2, gb + 5, 3, 4);
      ctx.fillStyle = '#c78a1c'; ctx.fillRect(cx - 1, gb + 4, 1, 6);
      // галерея
      ctx.fillStyle = '#2a1838'; ctx.fillRect(cx - 7, gb + 10, 14, 2);
      ctx.fillStyle = '#5a4a7a'; ctx.fillRect(cx - 6, gb + 10, 12, 1);
      // башня в полоску
      const top = gb + 12, bot = BASE - 5;
      for (let y = top; y <= bot; y++) {
        const k = (y - top) / Math.max(1, bot - top);
        const hw = Math.round(5 + k * 3);
        const red = Math.floor((y - top) / 7) % 2 === 0;
        ctx.fillStyle = '#2a1838'; ctx.fillRect(cx - hw, y, hw * 2, 1);
        ctx.fillStyle = red ? '#e63950' : '#fff3e0'; ctx.fillRect(cx - hw + 1, y, hw * 2 - 2, 1);
        ctx.fillStyle = red ? '#a8243a' : '#cfc0ae'; ctx.fillRect(cx + hw - 3, y, 2, 1);
        ctx.fillStyle = red ? '#ff6b80' : '#ffffff'; ctx.fillRect(cx - hw + 1, y, 1, 1);
      }
      // окошко
      for (let y = top + 10; y < bot - 6; y += 18) {
        ctx.fillStyle = '#2a1838'; ctx.fillRect(cx - 1, y, 3, 4);
        ctx.fillStyle = '#ffd56b'; ctx.fillRect(cx, y + 1, 1, 2);
      }
      // скала со снегом
      ctx.fillStyle = '#2a2442'; ctx.fillRect(cx - 12, bot + 1, 24, BASE - bot);
      ctx.fillRect(cx - 10, bot - 1, 20, 2);
      ctx.fillStyle = '#4a4068'; ctx.fillRect(cx - 9, bot + 2, 6, 2);
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(cx - 10, bot - 1, 6, 1); ctx.fillRect(cx + 4, bot - 1, 6, 1); ctx.fillRect(cx - 12, bot + 1, 3, 1);
      ctx.fillStyle = 'rgba(244,240,255,0.7)';
      ctx.fillRect(cx - 14 + Math.round(Math.sin(t * 3 + o.seed) * 1.5), BASE, 28, 1);
    }

    // Деревянная табличка «Капчагай» на пирсе (снег сверху, тёплая подсветка от фонаря)
    const SIGN = 'Капчагай';
    function drawSign(ctx, cx) {
      const tw = G.font.measure(SIGN);
      const w = tw + 10, h = 13;
      const x0 = Math.round(cx - w / 2), y0 = DECK - 27;
      // столбики
      for (const sx of [x0 + 4, x0 + w - 6]) {
        ctx.fillStyle = '#24182e'; ctx.fillRect(sx, y0 + h - 1, 2, DECK - (y0 + h - 1));
        ctx.fillStyle = '#7a5236'; ctx.fillRect(sx, y0 + h, 1, DECK - (y0 + h));
      }
      G.gfx.glow(ctx, cx, y0 + h / 2, Math.round(w * 0.6), '#ffd56b', 0.16 + Math.sin(t * 2) * 0.03);
      // доска
      ctx.fillStyle = '#2a1828'; ctx.fillRect(x0, y0, w, h);
      ctx.fillStyle = '#8a5a36'; ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
      ctx.fillStyle = '#a8703f'; ctx.fillRect(x0 + 1, y0 + 1, w - 2, 1);
      ctx.fillStyle = '#6b4226'; ctx.fillRect(x0 + 1, y0 + h - 2, w - 2, 1);
      ctx.fillStyle = '#7a4e2e'; ctx.fillRect(x0 + 1, y0 + 6, w - 2, 1); // стык досок
      // гвоздики
      ctx.fillStyle = '#d8c8b0'; ctx.fillRect(x0 + 2, y0 + 2, 1, 1); ctx.fillRect(x0 + w - 3, y0 + 2, 1, 1);
      // надпись
      G.font.draw(ctx, SIGN, Math.round(cx), y0 + 3, { align: 'center', color: '#fff3e0', shadow: '#3d2410' });
      // снежная шапка
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(x0, y0 - 1, w, 2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 2, y0 - 2, w - 9, 1);
      ctx.fillStyle = '#c8c3e6'; ctx.fillRect(x0 + 3, y0 + 1, 3, 1); ctx.fillRect(x0 + w - 8, y0 + 1, 2, 1);
    }

    // --- Берег с пирсом, домиком и ёлкой ---
    function drawShore(ctx) {
      const c = cam();
      const hx = Math.round(HIM_X - c);
      if (hx < -200 || hx - 110 > G.W) return;
      // берег (справа от пирса)
      const sx0 = hx + 24;
      if (sx0 < G.W) {
        for (let x = Math.max(0, sx0); x < G.W; x += 2) {
          const d = x - sx0;
          const gy = Math.round(DECK - 4 - Math.min(8, d * 0.25) + Math.sin(d * 0.08) * 1.5);
          ctx.fillStyle = '#1c1438'; ctx.fillRect(x, gy, 2, G.H - gy);
          ctx.fillStyle = '#f4f0ff'; ctx.fillRect(x, gy, 2, 2);
          ctx.fillStyle = '#c8c3e6'; ctx.fillRect(x, gy + 2, 2, 1);
        }
        // домик с тёплым окошком
        const dx = hx + 70, dy = DECK - 12;
        G.gfx.glow(ctx, dx + 14, dy - 10, 26, '#ffb347', 0.28 + Math.sin(t * 2) * 0.04);
        ctx.fillStyle = '#3a2440'; ctx.fillRect(dx, dy - 22, 30, 22);
        ctx.fillStyle = '#4e3050'; ctx.fillRect(dx + 1, dy - 21, 28, 21);
        for (let k = 0; k < 11; k++) { // крыша со снегом
          ctx.fillStyle = '#2a1838'; ctx.fillRect(dx - 3 + k, dy - 23 - k, 36 - k * 2, 1);
          ctx.fillStyle = k < 2 ? '#c8c3e6' : '#f4f0ff'; ctx.fillRect(dx - 2 + k, dy - 23 - k, 34 - k * 2, 1);
        }
        ctx.fillStyle = '#2a1838'; ctx.fillRect(dx + 6, dy - 15, 8, 8);
        ctx.fillStyle = '#ffd56b'; ctx.fillRect(dx + 7, dy - 14, 6, 6);
        ctx.fillStyle = '#ffb347'; ctx.fillRect(dx + 9, dy - 14, 1, 6); ctx.fillRect(dx + 7, dy - 12, 6, 1);
        ctx.fillStyle = '#2a1838'; ctx.fillRect(dx + 19, dy - 12, 7, 12);
        ctx.fillStyle = '#6b4226'; ctx.fillRect(dx + 20, dy - 11, 5, 11);
        ctx.fillStyle = '#ffd56b'; ctx.fillRect(dx + 23, dy - 6, 1, 1);
        // труба с дымком
        ctx.fillStyle = '#2a1838'; ctx.fillRect(dx + 22, dy - 34, 5, 8);
        ctx.fillStyle = '#f4f0ff'; ctx.fillRect(dx + 22, dy - 35, 5, 1);
        for (let k = 0; k < 4; k++) {
          const ph = (t * 0.5 + k / 4) % 1;
          ctx.fillStyle = 'rgba(200,195,230,' + (0.4 * (1 - ph)) + ')';
          ctx.fillRect(Math.round(dx + 24 + Math.sin(ph * 6 + k) * 2 - ph * 6), Math.round(dy - 38 - ph * 18), 2 + Math.round(ph * 2), 2);
        }
        // ёлка у дома
        G.gfx.draw(ctx, 'tree', hx + 48, DECK - 5, { anchor: 'bottom', frame: Math.floor(t * 2) % 3 });
        // гирлянда от фонаря к дому
        G.gfx.garland(ctx, hx - 36, dx + 4, DECK - 33, 8, t, { step: 11 });
      }
      // пирс: сваи и настил
      const p0 = hx - 106, p1 = hx + 30;
      for (let x = p0 + 4; x < p1; x += 16) {
        ctx.fillStyle = '#24182e'; ctx.fillRect(x, DECK + 3, 3, KILL_LOW - DECK);
        ctx.fillStyle = '#4a3040'; ctx.fillRect(x, DECK + 3, 1, KILL_LOW - DECK);
      }
      ctx.fillStyle = '#2a1828'; ctx.fillRect(p0, DECK, p1 - p0, 4);
      ctx.fillStyle = '#7a5236'; ctx.fillRect(p0 + 1, DECK, p1 - p0 - 2, 2);
      for (let x = p0 + 6; x < p1; x += 7) { ctx.fillStyle = '#5a3a24'; ctx.fillRect(x, DECK, 1, 2); }
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(p0 + 1, DECK - 1, p1 - p0 - 2, 1); // снежок на досках
      drawSign(ctx, hx - 74);
      // фонарь на пирсе
      const lx = hx - 36;
      ctx.fillStyle = '#2a1838'; ctx.fillRect(lx, DECK - 30, 2, 30);
      ctx.fillRect(lx - 2, DECK - 34, 6, 5);
      G.gfx.glow(ctx, lx + 1, DECK - 32, 14, '#ffd56b', 0.5);
      ctx.fillStyle = '#ffd56b'; ctx.fillRect(lx - 1, DECK - 33, 4, 3);
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(lx - 2, DECK - 35, 6, 1);
      // «он» на пирсе
      const F = G.gfx.HIM_FRAMES;
      const near = S.phase === 'finish';
      let fr = (t % 3.6 < 0.12) ? F.idle[1] : F.idle[0];
      if (near || (HIM_X - S.dist) < 160) fr = F.wave[Math.floor(t * 4) % 2];
      if (S.fin && S.fin.stage >= 2) fr = F.wave[Math.floor(t * 5) % 2];
      G.gfx.glow(ctx, hx, DECK - 14, 20, '#ff9ec4', 0.18);
      G.gfx.draw(ctx, 'santa', hx, DECK, { anchor: 'bottom', frame: fr });
    }

    function drawHearts(ctx) {
      const c = cam();
      for (const h of hearts) {
        if (h.taken) continue;
        const x = h.x - c;
        if (x < -10 || x > G.W + 10) continue;
        const y = h.y + Math.sin(t * 3 + h.ph) * 2;
        const born = h.born != null ? U.clamp((t - h.born) / 0.5, 0, 1) : 1;
        G.gfx.glow(ctx, x, y, 11, '#ff6b9d', 0.35 + Math.sin(t * 4 + h.ph) * 0.08);
        G.gfx.draw(ctx, 'heart', x, y, { anchor: 'center', scale: 1.5 * U.easeOutBack(born), frame: Math.floor(t * 5 + h.ph) % 4 });
      }
    }

    function drawPlayer(ctx) {
      const c = cam();
      const x = S.dist - c, y = S.py;
      const blink = S.invul > 0 && Math.floor(S.invul * 12) % 2 === 0;
      const hitFlash = S.phase === 'hit' && Math.floor(S.pt * 16) % 2 === 0;
      const alpha = S.phase === 'rewind' ? 0.55 + 0.45 * Math.abs(Math.sin(S.pt * 10)) : blink ? 0.4 : 1;
      const pa = ctx.globalAlpha;
      ctx.globalAlpha = pa * alpha;
      // ниточка: плавная кривая от руки к узелку
      const hp = handPoint();
      const ax = hp.x - c, ay = hp.y;
      const bx = S.bx - c, by = S.by + 6;
      ctx.fillStyle = 'rgba(244,240,255,0.85)';
      const n = 16;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const sag = Math.sin(k * Math.PI) * (1.5 + Math.sin(t * 3) * 0.8);
        ctx.fillRect(Math.round(U.lerp(ax, bx, k) + sag), Math.round(U.lerp(ay, by, k)), 1, 1);
      }
      // шарик (лёгкий наклон по горизонтальному смещению)
      G.gfx.glow(ctx, bx, by - 6, 12, '#ff6b9d', 0.22);
      const brot = U.clamp((S.bx - hp.x - 2) * 0.05, -0.3, 0.3);
      G.gfx.draw(ctx, 'l2_balloon', bx, by + 1, { anchor: 'bottom', rot: brot, frame: Math.floor(t * 1.5) % 2 });
      // Принцесса
      G.gfx.draw(ctx, 'princess', x, y, { anchor: 'center', rot: S.rot, frame: princessFrame(), silhouette: hitFlash ? '#ffffff' : null });
      ctx.globalAlpha = pa;
    }

    function drawProgress(ctx) {
      const hudW = Math.max(G.font.measure(lv.title) + 14, 22 + G.font.measure(lv.target + '/' + lv.target) + 10);
      const x0 = 8 + hudW + 10, x1 = G.W - 48;
      const w = x1 - x0;
      if (w < 40) return;
      const y = 13;
      G.gfx.panel(ctx, x0, y, w, 10, 'dark');
      const p = U.clamp(S.dist / (HIM_X - 17), 0, 1);
      const iw = w - 6;
      ctx.fillStyle = '#1a1138'; ctx.fillRect(x0 + 3, y + 3, iw, 4);
      ctx.fillStyle = '#ff6b9d'; ctx.fillRect(x0 + 3, y + 3, Math.round(iw * p), 4);
      ctx.fillStyle = '#ffb3cf'; ctx.fillRect(x0 + 3, y + 3, Math.round(iw * p), 1);
      // отметки сердечек на трассе
      for (const h of hearts) {
        if (h.final) continue;
        const hx = x0 + 3 + Math.round(iw * U.clamp(h.x / (HIM_X - 17), 0, 1));
        ctx.fillStyle = h.taken ? '#ffd56b' : '#8f87b8';
        ctx.fillRect(hx, y + 7, 1, 1);
      }
      // финиш — сердечко, маркер — шарик
      G.gfx.draw(ctx, 'heart', x0 + w - 1, y + 5, { anchor: 'center', frame: Math.floor(t * 4) % 4 });
      G.gfx.draw(ctx, 'l2_balloon', x0 + 3 + iw * p, y + 9, { anchor: 'bottom', scale: 0.7 });
    }

    function drawFlyers(ctx) {
      const H = G.ui.HUD_HEART;
      for (const f of flyers) {
        const k = U.easeInOutQuad(U.clamp(f.t / 0.65, 0, 1));
        const x = U.lerp(f.x0, H.x, k);
        const y = U.lerp(f.y0, H.y, k) - Math.sin(k * Math.PI) * 30;
        G.gfx.glow(ctx, x, y, 8, '#ff9ec4', 0.4);
        G.gfx.draw(ctx, 'heart', x, y, { anchor: 'center', scale: 1.6 - k * 0.6, frame: Math.floor(t * 8) % 4 });
      }
    }

    function draw(ctx) {
      const c = cam();
      drawSky(ctx);
      drawSea(ctx);
      drawFarShore(ctx);
      drawFloes(ctx);
      // нижние препятствия, берег
      for (const o of obs) {
        const sx = o.x - c;
        if (sx < -40 || sx > G.W + 40) continue;
        if (o.bottom === 'light') drawLighthouse(ctx, o, sx); else drawBerg(ctx, o, sx);
      }
      drawShore(ctx);
      drawHearts(ctx);
      for (const o of obs) {
        const sx = o.x - c;
        if (sx < -30 || sx > G.W + 30) continue;
        drawTop(ctx, o, sx);
      }
      drawPlayer(ctx);
      // большое сердце встречи
      if (S.fin && S.fin.stage >= 2) {
        const k = U.easeOutBack(S.fin.heartK);
        const hx = HIM_X - 8 - c, hy = DECK - 44 - Math.sin(t * 2.5) * 2;
        G.gfx.glow(ctx, hx, hy, 26, '#ff9ec4', 0.45 * S.fin.heartK);
        G.gfx.draw(ctx, 'heart_big', hx, hy, { anchor: 'center', scale: k * 1.2, frame: Math.floor(t * 3) % 2 });
      }
      drawForeWaves(ctx);
      snow.draw(ctx);
      G.fx.draw(ctx);
      // подсказка до первого тапа
      if (S.phase === 'ready' && !G.level.mode) {
        const a = 0.75 + 0.25 * Math.sin(t * 4);
        const ty = 140;
        G.font.draw(ctx, 'Нажми, чтобы взлететь', G.W / 2, ty, { align: 'center', color: '#ffffff', outline: '#3b0f2a', wave: true, alpha: a });
        const ay = ty - 12 - Math.abs(Math.sin(t * 4)) * 3;
        ctx.fillStyle = '#ffd56b';
        const ax = Math.round(G.W / 2);
        ctx.fillRect(ax, Math.round(ay), 1, 1); ctx.fillRect(ax - 1, Math.round(ay) + 1, 3, 1); ctx.fillRect(ax - 2, Math.round(ay) + 2, 5, 1);
        ctx.fillRect(ax - 1, Math.round(ay) + 3, 3, 2);
      }
      G.ui.hud(ctx, { title: lv.title, hearts: shown, target: lv.target });
      drawProgress(ctx);
      drawFlyers(ctx);
    }

    // ---------- Сцена ----------
    const scene = {
      enter() {
        reset();
        layout();
        const r = U.seeded(77);
        const cols = ['#ffd56b', '#ffb347', '#ff9ec4', '#fff3c0', '#8ad3ff'];
        farLights = [];
        for (let i = 0; i < 26; i++) farLights.push({ x: Math.floor(r() * 700), h: r() * 0.8, c: cols[Math.floor(r() * cols.length)], s: 1 + r() * 2.5, p: r() * 6.28 });
        G.level.begin(scene, IDX);
        G.audio.music('level');
      },
      resize() { layout(); },
      restart() { reset(); prevKey = true; },
      update,
      // под карточкой-интро и паузой — море продолжает жить
      updatePaused(dt) {
        t += dt;
        snow.update(dt);
        if (S.phase === 'ready') S.py = 100 + Math.sin(t * 2.2) * 4;
        const hp = handPoint();
        updateBalloon(dt, hp.x, hp.y);
      },
      draw,
      pointerDown(p) {
        if (G.level.paused) return;
        if (p.x > G.W - 40 && p.y < 32) return; // зона кнопки паузы
        flap();
      },
      // для автотестов из консоли
      _dbg() {
        const o = nextObs();
        return { phase: S.phase, dist: S.dist, py: S.py, vy: S.vy, collected, shown, cpIdx: S.cpIdx, hits: S.hitCount,
          assist: S.assist, nextGy: o ? o.gy : null, nextX: o ? o.x : null, himX: HIM_X };
      }
    };
    return scene;
  });
})();
