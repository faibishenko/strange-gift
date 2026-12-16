// Ввод: Pointer Events (мультитач), клавиатура, защита от прокрутки/зума/меню
(function () {
  'use strict';
  const G = window.G;

  const I = G.input = {
    pointers: new Map(),   // id → {id, x, y, startX, startY, t0}
    keys: new Set(),       // KeyboardEvent.code нажатых клавиш (для отладки на ПК)
    _core: new Set(),      // указатели, захваченные оверлеями ядра
    _ignored: new Set()    // указатели, которые игнорируются (переход, поворот)
  };

  function toVirtual(e) {
    const v = G.view;
    if (!v) return { x: 0, y: 0 };
    return { x: (e.clientX - v.ox) / v.scale, y: (e.clientY - v.oy) / v.scale };
  }
  I.toVirtual = toVirtual;

  function sceneCall(method, p) {
    const s = G.scene;
    if (s && typeof s[method] === 'function') {
      try { s[method](p); } catch (err) { console.error(err); }
    }
  }

  function onDown(e) {
    e.preventDefault();
    if (G.audio) G.audio.unlock();
    try { e.target.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const v = toVirtual(e);
    const p = { id: e.pointerId, x: v.x, y: v.y, startX: v.x, startY: v.y, t0: G.time };
    I.pointers.set(p.id, p);
    if (G.isBlocked && G.isBlocked()) { I._ignored.add(p.id); return; }
    if (G.level && G.level.handlePointer('down', p)) { I._core.add(p.id); return; }
    sceneCall('pointerDown', p);
  }
  function onMove(e) {
    const p = I.pointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    const v = toVirtual(e);
    p.x = v.x; p.y = v.y;
    if (I._ignored.has(p.id)) return;
    if (I._core.has(p.id)) { G.level.handlePointer('move', p); return; }
    sceneCall('pointerMove', p);
  }
  function onUp(e) {
    const p = I.pointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    const v = toVirtual(e);
    p.x = v.x; p.y = v.y;
    if (e.type === 'pointercancel') p.cancelled = true;
    I.pointers.delete(p.id);
    if (I._ignored.delete(p.id)) return;
    if (I._core.delete(p.id)) { G.level.handlePointer('up', p); return; }
    sceneCall('pointerUp', p);
  }

  // Отпустить все указатели сцены (при открытии модального оверлея/переходе):
  // сцена получает pointerUp с флагом cancelled, дальнейшие события указателя игнорируются.
  I.releaseScenePointers = function () {
    I.pointers.forEach((p) => {
      if (I._core.has(p.id) || I._ignored.has(p.id)) return;
      p.cancelled = true;
      sceneCall('pointerUp', p);
      I._ignored.add(p.id);
    });
  };
  I.releaseAll = function () {
    I.releaseScenePointers();
    I._core.forEach((id) => I._ignored.add(id));
    I._core.clear();
  };

  I.attach = function (canvas) {
    canvas.addEventListener('pointerdown', onDown, { passive: false });
    canvas.addEventListener('pointermove', onMove, { passive: false });
    canvas.addEventListener('pointerup', onUp, { passive: false });
    canvas.addEventListener('pointercancel', onUp, { passive: false });
    canvas.addEventListener('lostpointercapture', (e) => { if (I.pointers.has(e.pointerId)) onUp(e); });

    const stop = (e) => { e.preventDefault(); };
    document.addEventListener('touchmove', stop, { passive: false });
    document.addEventListener('touchstart', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', stop);
    document.addEventListener('gesturestart', stop);
    document.addEventListener('gesturechange', stop);
    document.addEventListener('dblclick', stop);
    document.addEventListener('selectstart', stop);
    window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (G.audio) G.audio.unlock();
      if (e.code === 'Escape' && G.level) G.level.togglePause();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
      I.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => { I.keys.delete(e.code); });
    window.addEventListener('blur', () => { I.keys.clear(); });
  };
})();
