// UI: пиксельные кнопки и HUD уровня
(function () {
  'use strict';
  const G = window.G;
  const U = G.util;

  const STYLES = {
    primary: { outline: '#3b0f2a', top: '#ffa3c4', fill: '#ff6b9d', edge: '#b8396a', text: '#ffffff', shadow: '#a8305c' },
    secondary: { outline: '#0d0820', top: '#6a55b8', fill: '#47358f', edge: '#2a1d5e', text: '#ffe6f0', shadow: '#1d1240' },
    small: { outline: '#0d0820', top: '#5a48a0', fill: '#3a2a78', edge: '#22164e', text: '#ffe6f0', shadow: '#140d2b' },
    gold: { outline: '#3d2410', top: '#ffe9a8', fill: '#ffc94d', edge: '#c78a1c', text: '#4a2a08', shadow: '#ffe9a8' }
  };

  /*
   * G.ui.button({x,y,w,h,text,icon,onClick,style,visible,enabled})
   * text/icon/visible/enabled могут быть функциями (вычисляются каждый кадр).
   * Расширения: style 'gold'; iconScale; textScale; breathe (bool, по умолчанию у primary).
   */
  function button(o) {
    return Object.assign({
      x: 0, y: 0, w: 80, h: 22, text: '', icon: null, style: 'primary', visible: true, enabled: true,
      onClick: null, pressed: false, _pid: null, t: Math.random() * 6, press: 0, textScale: 1, iconScale: 1
    }, o);
  }

  function isVisible(b) { return !!U.val(b.visible, b); }
  function isEnabled(b) { return !!U.val(b.enabled, b); }

  function updateButtons(list, dt) {
    for (const b of list) {
      if (!b) continue;
      b.t += dt;
      b.press = U.approach(b.press, b.pressed ? 1 : 0, dt * 14);
    }
  }

  function drawButton(ctx, b) {
    if (!isVisible(b)) return;
    const st = STYLES[b.style] || STYLES.primary;
    const enabled = isEnabled(b);
    const pa = ctx.globalAlpha;
    if (!enabled) ctx.globalAlpha = pa * 0.45;
    const x = Math.round(b.x), w = Math.round(b.w), h = Math.round(b.h);
    const off = Math.round(b.press * 2);
    const y = Math.round(b.y) + off;
    const breathe = b.breathe != null ? b.breathe : b.style === 'primary';
    ctx.save();
    if (breathe && enabled && !b.pressed) {
      const s = 1 + Math.sin(b.t * 2.6) * 0.03;
      const cx = x + w / 2, cy = b.y + h / 2;
      ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
    }
    const eh = 2 - off; // высота «торца» снизу
    // контур со срезанными углами
    ctx.fillStyle = st.outline;
    ctx.fillRect(x + 1, y - 1, w - 2, h - off + 2);
    ctx.fillRect(x - 1, y + 1, w + 2, h - off - 2);
    ctx.fillRect(x, y, w, h - off);
    // торец
    ctx.fillStyle = st.edge;
    ctx.fillRect(x + 1, y + 1, w - 2, h - off - 2);
    // лицевая часть
    ctx.fillStyle = st.fill;
    ctx.fillRect(x + 1, y + 1, w - 2, h - off - 2 - eh);
    ctx.fillStyle = st.top;
    ctx.fillRect(x + 2, y + 1, w - 4, 1);
    ctx.fillRect(x + 1, y + 2, 1, Math.max(0, h - off - 4 - eh));
    // содержимое
    const text = U.val(b.text, b);
    const icon = U.val(b.icon, b);
    const faceH = h - off - eh;
    const cy = y + faceH / 2 + 0.5;
    const ts = b.textScale || 1;
    let iw = 0, ih = 0;
    if (icon) { const sz = G.gfx.spriteSize(icon); iw = sz.w * b.iconScale; ih = sz.h * b.iconScale; }
    const tw = text ? G.font.measure(text, ts) : 0;
    const gap = icon && text ? 4 : 0;
    let cx = x + w / 2 - (iw + gap + tw) / 2;
    if (icon) {
      G.gfx.draw(ctx, icon, Math.round(cx), Math.round(cy - ih / 2), { scale: b.iconScale });
      cx += iw + gap;
    }
    if (text) {
      G.font.draw(ctx, text, Math.round(cx), cy, { color: st.text, shadow: st.shadow, scale: ts, valign: 'middle', heartColor: st.text === '#ffffff' ? '#ffffff' : undefined });
    }
    ctx.restore();
    ctx.globalAlpha = pa;
  }

  function drawButtons(ctx, list) { for (const b of list) if (b) drawButton(ctx, b); }

  function hit(b, p, m) {
    return p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m;
  }

  // Возвращает true, если нажатие пришлось на кнопку
  function handleDown(list, p) {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (!b || !isVisible(b) || !isEnabled(b)) continue;
      if (hit(b, p, 4)) { b.pressed = true; b._pid = p.id; return true; }
    }
    return false;
  }
  function handleMove(list, p) {
    for (const b of list) {
      if (b && b._pid === p.id) { b.pressed = hit(b, p, 10); return true; }
    }
    return false;
  }
  function handleUp(list, p) {
    for (const b of list) {
      if (!b || b._pid !== p.id) continue;
      b.pressed = false; b._pid = null;
      if (!p.cancelled && isVisible(b) && isEnabled(b) && hit(b, p, 10)) {
        if (G.audio) G.audio.sfx('click');
        if (b.onClick) b.onClick(b);
      }
      return true;
    }
    return false;
  }
  function resetButtons(list) { for (const b of list) if (b) { b.pressed = false; b._pid = null; } }

  // ---------- HUD ----------
  const hudState = { hearts: -1, pulse: 0, lastT: 0 };
  // Позиция иконки сердечка в HUD (для «летящих» сердечек)
  const HUD_HEART = { x: 18, y: 26 };

  function hud(ctx, o) {
    o = o || {};
    const title = o.title || '';
    const hearts = o.hearts || 0;
    const target = o.target || 0;
    // пульс при увеличении
    const now = G.time;
    if (hudState.hearts >= 0 && hearts > hudState.hearts) hudState.pulse = 1;
    if (hearts !== hudState.hearts) hudState.hearts = hearts;
    hudState.pulse = Math.max(0, hudState.pulse - (now - hudState.lastT) * 3);
    hudState.lastT = now;

    const countText = hearts + '/' + target;
    const w = Math.max(G.font.measure(title) + 14, 22 + G.font.measure(countText) + 10);
    const x = 8, y = 6;
    G.gfx.panel(ctx, x, y, w, 30, 'dark');
    G.font.draw(ctx, title, x + 7, y + 4, { color: '#ffd1e3', shadow: '#140d2b' });
    const s = 1 + U.easeOutCubic(hudState.pulse) * 0.6;
    const done = target && hearts >= target;
    G.gfx.draw(ctx, 'heart', HUD_HEART.x, HUD_HEART.y, { anchor: 'center', scale: s, frame: Math.floor(now * 4) % 4 });
    G.font.draw(ctx, countText, x + 19, y + 17, { color: done ? '#ffd56b' : '#ffffff', shadow: '#140d2b' });
  }
  function hudReset() { hudState.hearts = -1; hudState.pulse = 0; }

  G.ui = { button, updateButtons, drawButtons, drawButton, handleDown, handleMove, handleUp, resetButtons, hud, hudReset, HUD_HEART, STYLES };
})();
