// Карта: зимняя тропинка через 5 уровней + финал
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  // Маленький чёрный диванчик у финальной ёлки (наш диванчик из общаги)
  G.gfx.defineSprite('sofa_mini', { palette: { x: '#07060c', b: '#1d1a26', m: '#2c2838', h: '#4e4862', w: '#8a84a6', p: '#ff6b9d', P: '#ffb3cf', y: '#c9a25a' }, frames: [[
    '...xxxxxxxxxxxx...',
    '..xmwhhhhxhhhhmx..',
    '..xmhmmmmxmmmmbx..',
    '.xxxbmmmmxmPPmbxx.',
    'xwhxbmmmmxmppmxhwx',
    'xhmxxxxxxxxxxxxmbx',
    'xmbxwhhhhxhhhhxbbx',
    'xmbxmmmmmmmmmmxbbx',
    'xbbxxxxxxxxxxxxbbx',
    'xbbbbbbbbbbbbbbbbx',
    '.xxxxxxxxxxxxxxxx.',
    '..xy..........yx..'
  ]] });

  G.registerScene('map', function () {
    let nodes = [];        // {x, y, i, high, shake, pop}
    let path = [];         // точки кривой тропинки
    let segStart = [];     // индекс точки path для каждого узла
    let stars = [];
    let buttons = [];
    const snow = G.fx.snowLayer({ count: 60, wind: 4 });
    const fx = G.fx.create();
    let t = 0;
    const together = U.togetherLabel();   // «Вместе уже 159 дней ♥»

    // Маркер принцессы
    const hero = { node: 0, x: 0, y: 0, walking: false, from: 0, to: 0, k: 0, frame: 0, flip: false, stepAcc: 0 };
    // Сценарий анимации после прохождения уровня
    let anim = null;       // {phase:'wait'|'unlock'|'walk', t, target}
    // Какие узлы визуально ещё «заперты» (до анимации открытия)
    const visLocked = {};

    function N() { return G.LEVELS.length + 1; } // 5 уровней + финал
    function unlocked(i) { return G.save.isUnlocked(i) && !visLocked[i]; }
    function done(i) { return i < G.LEVELS.length ? G.save.isDone(i) : G.save.data.finaleSeen; }

    function layout() {
      stars = G.gfx.makeStars(50, G.W, 70, 5);
      const n = N();
      const m = 30;
      const sp = (G.W - m * 2) / (n - 1);
      nodes = [];
      for (let i = 0; i < n; i++) {
        const high = i % 2 === 1;
        nodes.push({ i, x: Math.round(m + i * sp), y: high ? 88 : 136, high, shake: 0, pop: 0 });
      }
      // кривая Катмулла-Рома через узлы (+ хвосты за краями)
      const pts = [{ x: -20, y: 150 }].concat(nodes.map((nd) => ({ x: nd.x, y: nd.y }))).concat([{ x: G.W + 20, y: 100 }]);
      path = []; segStart = [];
      for (let s = 0; s < pts.length - 1; s++) {
        const p0 = pts[Math.max(0, s - 1)], p1 = pts[s], p2 = pts[s + 1], p3 = pts[Math.min(pts.length - 1, s + 2)];
        if (s >= 1 && s <= n) segStart[s - 1] = path.length;
        const steps = 40;
        for (let k = 0; k < steps; k++) {
          const u = k / steps, u2 = u * u, u3 = u2 * u;
          path.push({
            x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * u + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3),
            y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * u + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3)
          });
        }
      }
      path.push(pts[pts.length - 1]);
      buttons = [
        G.ui.button({ x: 10, y: 8, w: 24, h: 20, style: 'small', icon: 'home', onClick: () => G.go('title') }),
        G.ui.button({ x: G.W - 34, y: 8, w: 24, h: 20, style: 'small', icon: () => (G.audio.muted ? 'sound_off' : 'sound_on'), onClick: () => G.audio.toggleMute() })
      ];
      placeHero();
    }

    // у финальной точки Принцесса стоит левее, чтобы не заслонять ёлку
    function heroOff(i) { return i === G.LEVELS.length ? 26 : 15; }
    function heroPos(i) { const nd = nodes[i]; return { x: nd.x - heroOff(i), y: nd.y + 3 }; }
    function placeHero() {
      if (hero.walking || !nodes[hero.node]) return;
      const p = heroPos(hero.node);
      hero.x = p.x; hero.y = p.y;
    }

    // Текущий узел: первый открытый непройденный (или финал)
    function currentNode() {
      for (let i = 0; i < G.LEVELS.length; i++) if (!G.save.isDone(i)) return G.save.isUnlocked(i) ? i : 0;
      return G.LEVELS.length;
    }

    function startWalk(to) {
      hero.walking = true; hero.from = hero.node; hero.to = to; hero.k = 0;
    }

    // точки пути между узлами a → b (для ходьбы)
    function pathBetween(a, b) {
      const s = segStart[Math.min(a, b)], e = segStart[Math.max(a, b)];
      const seg = path.slice(s, e + 1);
      return a <= b ? seg : seg.reverse();
    }

    function tapNode(nd) {
      if (anim) return;
      const i = nd.i;
      if (!unlocked(i)) {
        nd.shake = 0.4;
        G.audio.sfx('mismatch');
        G.level.toast(i === G.LEVELS.length ? 'Финал откроется, когда пройдёшь все уровни ♥' : 'Сначала пройди предыдущий уровень ♥', 2);
        return;
      }
      nd.pop = 1;
      G.audio.sfx('pop');
      fx.burst(nd.x, nd.y, { kind: 'sparkle', count: 10 });
      const scene = i < G.LEVELS.length ? G.LEVELS[i].scene : 'final';
      G.go(scene);
    }

    const scene = {
      enter(params) {
        hero.node = currentNode();
        if (params && params.completed != null) {
          const c = params.completed;
          const next = c + 1;
          hero.node = c;
          // анимация открытия следующей точки, если она только что открылась
          if (next <= G.LEVELS.length && G.save.isUnlocked(next)) {
            const nextDone = next < G.LEVELS.length ? G.save.isDone(next) : G.save.data.finaleSeen;
            if (!nextDone) {
              visLocked[next] = true;
              anim = { phase: 'wait', t: 0, target: next };
            }
          }
        }
        layout();
        G.audio.music('map');
      },
      resize() { layout(); },
      update(dt) {
        t += dt;
        snow.update(dt);
        fx.update(dt);
        G.ui.updateButtons(buttons, dt);
        nodes.forEach((nd) => { nd.shake = Math.max(0, nd.shake - dt); nd.pop = Math.max(0, nd.pop - dt * 2.5); });

        if (anim) {
          anim.t += dt;
          const nd = nodes[anim.target];
          if (anim.phase === 'wait' && anim.t > 0.7) { anim.phase = 'unlock'; anim.t = 0; nd.shake = 0.5; G.audio.sfx('flip'); }
          else if (anim.phase === 'unlock' && anim.t > 0.55) {
            delete visLocked[anim.target];
            nd.pop = 1;
            G.audio.sfx('unlock');
            fx.burst(nd.x, nd.y, { kind: 'sparkle', count: 24, speed: 1.3 });
            fx.burst(nd.x, nd.y, { kind: 'hearts', count: 10, radial: true });
            if (anim.target === G.LEVELS.length) {
              fx.burst(nd.x, nd.y - 10, { kind: 'confetti', count: 40 });
              G.level.toast('Финал открыт! Тебя ждёт сюрприз ♥', 3);
            }
            anim.phase = 'walk'; anim.t = 0;
          } else if (anim.phase === 'walk' && anim.t > 0.5 && !hero.walking) {
            startWalk(anim.target);
            anim.phase = 'walking';
          }
        }

        if (hero.walking) {
          const pts = pathBetween(hero.from, hero.to);
          hero.k += dt * 0.75;
          const k = U.easeInOutQuad(Math.min(1, hero.k));
          const idx = Math.min(pts.length - 1, Math.floor(k * (pts.length - 1)));
          const p = pts[idx];
          const prevX = hero.x;
          hero.x = p.x - U.lerp(heroOff(hero.from), heroOff(hero.to), k); hero.y = p.y + 3;
          hero.flip = hero.x < prevX - 0.01;
          hero.stepAcc += dt;
          if (hero.stepAcc > 0.13) {
            hero.stepAcc = 0; hero.frame = (hero.frame + 1) % 4;
            if (hero.frame % 2 === 0) G.audio.sfx('step');
          }
          if (hero.k >= 1) {
            hero.walking = false; hero.node = hero.to; hero.frame = 0; hero.flip = false;
            placeHero();
            if (anim) anim = null;
            const nd = nodes[hero.node];
            fx.burst(nd.x, nd.y - 10, { kind: 'hearts', count: 6 });
          }
        }
      },
      draw(ctx) {
        const W = G.W, H = G.H;
        G.gfx.sky(ctx, ['#070514', '#170f33', '#2c1d5e'], W, H, 12);
        G.gfx.drawStars(ctx, stars, t);
        // луна правее таблички «Вместе уже…», чтобы не перекрывались
        G.gfx.moon(ctx, Math.round(Math.max(W * 0.72, W / 2 + G.font.measure(together) / 2 + 24)), 44, 8);
        // горы
        G.gfx.hills(ctx, 60, 12, 0.025, 0.7, '#2a1f58', W, H);
        G.gfx.hills(ctx, 66, 6, 0.06, 2.1, '#e8e4f7', W, H); // снежные шапки
        G.gfx.hills(ctx, 70, 8, 0.03, 2.0, '#3a2d74', W, H);
        // снежное поле
        G.gfx.hills(ctx, 74, 3, 0.04, 0.2, '#5d52a3', W, H);
        G.gfx.hills(ctx, 78, 2, 0.07, 1.4, '#6c61b3', W, H);
        // ёлочки по полю
        const trees = [[0.08, 100], [0.24, 168], [0.4, 110], [0.58, 170], [0.75, 108], [0.92, 160], [0.5, 84], [0.17, 84]];
        trees.forEach(([fx0, y], i) => {
          G.gfx.draw(ctx, 'tree', W * fx0, y, { anchor: 'bottom', scale: 0.6, frame: Math.floor(t * 2 + i) % 3, alpha: 0.9 });
        });
        // тропинка
        for (let i = 0; i < path.length; i += 1) {
          const p = path[i];
          ctx.fillStyle = '#3b3080'; ctx.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 2, 7, 6);
        }
        for (let i = 0; i < path.length; i += 1) {
          const p = path[i];
          ctx.fillStyle = '#d9d3f2'; ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 5, 4);
        }
        // следы на пройденной части
        const cur = currentNode();
        for (let i = 0; i < path.length; i += 6) {
          const p = path[i];
          const reached = segStart[cur] != null ? i < segStart[cur] : true;
          if (!reached || p.x < 0) continue;
          ctx.fillStyle = '#9a90cf';
          ctx.fillRect(Math.round(p.x) - ((i / 6) % 2 ? 1 : -1), Math.round(p.y) - 1, 1, 2);
        }

        // узлы
        nodes.forEach((nd) => drawNode(ctx, nd));

        // принцесса-маркер
        const f = hero.walking ? G.gfx.PRINCESS_FRAMES.walk[hero.frame] : (Math.sin(t * 1.3) > 0.97 ? 1 : 0);
        ctx.fillStyle = 'rgba(30,20,60,0.35)'; ctx.fillRect(Math.round(hero.x) - 6, Math.round(hero.y), 12, 2);
        G.gfx.draw(ctx, 'princess', hero.x, hero.y + 1, { anchor: 'bottom', frame: f, flip: hero.flip });

        // верхняя панель прогресса
        drawTopBar(ctx);
        G.ui.drawButtons(ctx, buttons);
        fx.draw(ctx);
        snow.draw(ctx);
      },
      pointerDown(p) {
        if (G.ui.handleDown(buttons, p)) return;
        for (const nd of nodes) {
          if (U.dist(p.x, p.y, nd.x, nd.y) < 18) { nd.pressed = p.id; return; }
        }
      },
      pointerMove(p) { G.ui.handleMove(buttons, p); },
      pointerUp(p) {
        if (G.ui.handleUp(buttons, p)) return;
        for (const nd of nodes) {
          if (nd.pressed === p.id) {
            nd.pressed = null;
            if (!p.cancelled && U.dist(p.x, p.y, nd.x, nd.y) < 24) tapNode(nd);
          }
        }
      }
    };

    function drawTopBar(ctx) {
      const W = G.W;
      const doneN = G.save.doneCount();
      const total = G.LEVELS.length;
      const bw = Math.min(200, W - 100);
      const x = Math.round(W / 2 - bw / 2);
      G.gfx.panel(ctx, x, 5, bw, 26, 'dark');
      G.font.draw(ctx, 'Пройдено ' + doneN + '/' + total, x + 8, 9, { color: '#ffd1e3' });
      G.font.draw(ctx, '♥ ' + G.save.totalHearts() + '/' + G.save.maxHearts(), x + bw - 8, 9, { align: 'right', color: '#ffffff' });
      // полоска
      const px = x + 8, pw = bw - 16, py = 21;
      ctx.fillStyle = '#140d2b'; ctx.fillRect(px, py, pw, 5);
      const fw = Math.round((pw - 2) * doneN / total);
      ctx.fillStyle = '#e63950'; ctx.fillRect(px + 1, py + 1, fw, 3);
      ctx.fillStyle = '#ff9ec4'; ctx.fillRect(px + 1, py + 1, fw, 1);
      for (let i = 1; i < total; i++) { ctx.fillStyle = '#2a1d5e'; ctx.fillRect(px + Math.round(pw * i / total), py + 1, 1, 3); }
      drawTogether(ctx, W / 2, 31);
    }

    // Табличка «Вместе уже N дней ♥», подвешенная под панелью прогресса на двух ниточках
    function drawTogether(ctx, cx, top) {
      const txt = together;
      const w = Math.round(G.font.measure(txt) + 14);
      const x = Math.round(cx - w / 2), y = top + 4, h = 14;
      ctx.fillStyle = '#8a6fb0';
      ctx.fillRect(x + 8, top, 1, 4); ctx.fillRect(x + w - 9, top, 1, 4);
      G.gfx.glow(ctx, cx, y + h / 2, w / 2, '#ff6b9d', 0.12 + 0.04 * Math.sin(t * 2));
      G.gfx.panel(ctx, x, y, w, h, { outer: '#2a0f2a', border: '#ff9ec4', fill: '#5a1f45', hi: '#8a3a68', lo: '#43173a', shadow: 'rgba(0,0,0,0.3)' });
      // сердечко-«гвоздик» пульсирует
      G.font.draw(ctx, txt, cx, y + 4, { align: 'center', color: '#ffe6f0', heartColor: Math.sin(t * 4) > -0.2 ? '#ff6b9d' : '#ffb3cf' });
    }

    function drawNode(ctx, nd) {
      const i = nd.i;
      const isFinal = i === G.LEVELS.length;
      const un = unlocked(i);
      const dn = done(i);
      const isCur = un && !dn && !anim;
      let x = nd.x, y = nd.y;
      if (nd.shake > 0) x += Math.sin(nd.shake * 50) * 2;
      const s = 1 + U.easeOutCubic(nd.pop) * 0.3;

      // свечение
      if (isCur) G.gfx.glow(ctx, x, y, 22 + Math.sin(t * 3) * 2, isFinal ? '#ffd56b' : '#ff6b9d', 0.55);
      else if (dn) G.gfx.glow(ctx, x, y, 16, '#ffd56b', 0.25);

      if (isFinal) {
        // ёлка, рядом наш маленький чёрный диванчик и подарок
        const a = un ? 1 : 0.55;
        if (un) G.gfx.glow(ctx, x + 14, y + 4, 12, '#ffb347', 0.35);
        G.gfx.draw(ctx, 'sofa_mini', x + 15, y + 9, { anchor: 'bottom', scale: s, alpha: a });
        G.gfx.draw(ctx, 'tree', x - 2, y + 8, { anchor: 'bottom', frame: un ? Math.floor(t * 3) % 3 : 0, alpha: a, scale: s });
        G.gfx.draw(ctx, 'gift', x - 11, y + 9, { anchor: 'bottom', scale: 0.55 * s, alpha: a });
        if (!un) G.gfx.draw(ctx, 'lock', x, y - 2, { anchor: 'center' });
        if (un && !dn) {
          G.gfx.draw(ctx, 'arrow_down', x, y - 34 + Math.sin(t * 5) * 2, { anchor: 'center' });
        }
        drawLabel(ctx, nd, 'Финал', null, un);
        return;
      }

      // основа-кружок
      const r = 10 * s;
      G.gfx.circle(ctx, x, y + 2, r, '#140d2b');
      G.gfx.circle(ctx, x, y, r + 1, '#140d2b');
      let fill, rim, hi;
      if (!un) { fill = '#3a3358'; rim = '#5d547f'; hi = '#4a426e'; }
      else if (dn) { fill = '#ffc94d'; rim = '#fff0b0'; hi = '#ffe08a'; }
      else { fill = '#ff6b9d'; rim = '#ffd1e3'; hi = '#ff9ec4'; }
      G.gfx.circle(ctx, x, y, r, rim);
      G.gfx.circle(ctx, x, y, r - 1, fill);
      G.gfx.circle(ctx, x - 2, y - 2, Math.max(1, r - 5), hi);
      if (!un) {
        G.gfx.draw(ctx, 'lock', x, y, { anchor: 'center' });
      } else {
        G.font.draw(ctx, String(i + 1), x + 0.5, y, { align: 'center', valign: 'middle', color: dn ? '#6a3a08' : '#ffffff', shadow: dn ? '#ffe9a8' : '#a8305c', scale: 1 });
        if (dn) {
          G.gfx.circle(ctx, x + 9, y - 8, 5, '#140d2b');
          G.gfx.circle(ctx, x + 9, y - 8, 4, '#2c7d5c');
          G.gfx.draw(ctx, 'check', x + 9, y - 8, { anchor: 'center', silhouette: '#ffffff' });
        }
      }
      const L0 = G.LEVELS[i];
      const h = Math.min(G.save.data.levels[i].hearts, L0.target);
      drawLabel(ctx, nd, L0.title, '♥ ' + h + '/' + L0.target, un);
    }

    function drawLabel(ctx, nd, title, hearts, un) {
      const col = un ? '#ffffff' : '#a7a0c8';
      const sp = Math.min(Math.max(60, (G.W - 60) / 5 * 1.7), Math.min(nd.x, G.W - nd.x) * 2 - 6);
      const lines = G.font.wrap(title, sp, 1);
      if (nd.high && nd.i < G.LEVELS.length) {
        const top = nd.y - 16 - lines.length * 10;
        lines.forEach((ln, k) => G.font.draw(ctx, ln, nd.x, top + k * 10, { align: 'center', color: col, outline: '#140d2b' }));
        if (hearts) G.font.draw(ctx, hearts, nd.x, nd.y + 14, { align: 'center', color: un ? '#ff9ec4' : '#7a719e', outline: '#140d2b' });
      } else {
        let yy = nd.y + 14;
        if (hearts) { G.font.draw(ctx, hearts, nd.x, yy, { align: 'center', color: un ? '#ff9ec4' : '#7a719e', outline: '#140d2b' }); yy += 11; }
        else yy += 4;
        lines.forEach((ln, k) => G.font.draw(ctx, ln, nd.x, yy + k * 10, { align: 'center', color: col, outline: '#140d2b' }));
      }
    }

    return scene;
  });
})();
