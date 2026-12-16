// Общие спрайты ядра (пиксель-арт строками). Уровни могут добавлять свои через G.gfx.defineSprite.
(function () {
  'use strict';
  const G = window.G;
  const D = G.gfx.defineSprite;

  // Вспомогательное: заменить пиксели в копии кадра. edits: [[x, y, 'c'], ...]
  function edit(rows, edits) {
    const r = rows.map((s) => s.split(''));
    for (const [x, y, c] of edits) { if (r[y] && x >= 0 && x < r[y].length) r[y][x] = c; }
    return r.map((a) => a.join(''));
  }
  // Заменить строки целиком: {номер: 'строка'}
  function rowsWith(rows, map) { return rows.map((s, i) => (map[i] != null ? map[i] : s)); }

  // ================= ПРИНЦЕССА (18×24) =================
  // Чиби: голова ~половина роста. Платиновые волосы (темнее у корней), косая чёлка,
  // без очков, щёчки, диадема; розовый шарф, графитовая худи с рукавами,
  // чёрные штаны, светлые ботиночки. Кадр собирается из головы, торса и ног.
  const P_PAL = {
    x: '#1a1226', H: '#f2f0f7', h: '#d3cde0', d: '#a8a1bb', r: '#b9b2cb',
    k: '#ffe6d8', s: '#f4c4b0', c: '#ff9fbd', g: '#2a2038', G: '#5a4c70',
    e: '#41608f', w: '#ffffff', m: '#c0486c',
    y: '#ffd56b', Y: '#ffb347',
    o: '#55516a', O: '#3a3749', i: '#6e6985',
    p: '#ff6b9d', P: '#d93a62', q: '#ffa3c4',
    b: '#1e1c27', t: '#f4f0ff', T: '#c8c3e6'
  };
  // строка головы: 2 px пряди слева + 10 px лица + 2 px пряди справа, в контуре
  function hr(l, f, r) { return '.x' + l + f + r + 'x.'; }
  const P_HEAD = [
    '......y.yy.y......', // 0  диадема
    '....xxyYyyYyxx....', // 1
    '...xrrrrrrrrrrx...', // 2  корни чуть темнее
    '..xrhhhhhhhhhhrx..', // 3
    hr('rh', 'HHHHHHHHHh', 'hd'), // 4
    hr('hH', 'HHHHHHHdkk', 'Hd'), // 5  косая чёлка (лоб открыт справа)
    hr('hH', 'HHHdkkkkkk', 'Hd'), // 6
    hr('hH', 'dkkkkkkkkk', 'hd'), // 7
    hr('hH', 'kwekkkkwek', 'hd'), // 8  глаза (без очков)
    hr('hH', 'geekkkkeeg', 'hd'), // 9  реснички по краям
    hr('hH', 'kkkkkkkkkk', 'hd'), // 10
    hr('hH', 'cckkmmkkcc', 'hd'), // 11 щёчки, улыбка
    hr('hH', 'hskkkkkksh', 'hd')  // 12 подбородок
  ];
  const P_TORSO = [
    '.xhxqppppppppPxdx.', // 13 шарф, кончики волос на плечах
    '..xdooPppppPoOdx..', // 14
    '..xiOooooopPoOix..', // 15 кончик шарфа, рукава
    '..xiOoooooPPoOix..', // 16
    '..xiOooooooooOix..', // 17
    '..xkxOOOOOOOOxkx..'  // 18 ладошки, низ худи
  ];
  const P_LEGS = {
    n: ['...xxbbbbbbbbxx...', '....xbbbxxbbbx....', '....xbbbxxbbbx....', '....xtttxxtttx....', '...xTTTTxxTTTTx...'],
    // проходная фаза шага: одна нога поднята
    liftR: ['...xxbbbbbbbbxx...', '....xbbbxxbbbx....', '....xbbbxxtttx....', '....xtttxxTTTx....', '...xTTTTx.........'],
    liftL: ['...xxbbbbbbbbxx...', '....xbbbxxbbbx....', '....xtttxxbbbx....', '....xTTTxxtttx....', '.........xTTTTx...'],
    // опорная фаза (4 строки — корпус опущен на 1 px): ноги врозь
    step: ['...xxbbbbbbbbxx...', '...xbbbx..xbbbx...', '...xtttx..xtttx...', '..xTTTTx..xTTTTx..'],
    tuck: ['....xbbbbbbbbx....', '....xbbbxxbbbx....', '....xtttxxtttx....', '....xTTTxxTTTx....', '..................'],
    dangle: ['...xxbbbbbbbbxx...', '...xbbbx..xbbbx...', '...xbbbx..xbbbx...', '...xtttx..xtttx...', '...xTTTx..xTTTx...']
  };
  const P_BLANK = '..................';
  function pFrame(head, torso, legs, drop) {
    return drop ? [P_BLANK].concat(head, torso, legs) : head.concat(torso, legs);
  }
  const pHeadBlink = rowsWith(P_HEAD, { 8: hr('hH', 'kkkkkkkkkk', 'hd'), 9: hr('hH', 'gggkkkkggg', 'hd') });
  // радость: глаза-дуги, ротик шире
  const pHeadHappy = rowsWith(P_HEAD, { 8: hr('hH', 'keekkkkeek', 'hd'), 9: hr('hH', 'ekkekkekke', 'hd'),
    11: hr('hH', 'cckmmmmkcc', 'hd'), 12: hr('hH', 'hskkmmkksh', 'hd') });
  // руки вверх: рукава по диагонали от плеч, ладошки возле щёк
  const ARM_UP = [[1, 9, 'x'], [2, 9, 'x'],
    [0, 10, 'x'], [1, 10, 'k'], [2, 10, 'k'], [3, 10, 'x'],
    [0, 11, 'x'], [1, 11, 'k'], [2, 11, 'k'], [3, 11, 'x'],
    [0, 12, 'x'], [1, 12, 'i'], [2, 12, 'i'], [3, 12, 'x'],
    [1, 13, 'x'], [2, 13, 'i'], [3, 13, 'i'], [4, 13, 'x'],
    [2, 14, 'x'], [3, 14, 'i']];
  function mirror(list) { const out = []; for (const [x, y, c] of list) { out.push([x, y, c], [17 - x, y, c]); } return out; }
  const P_TORSO_UP = [
    '..xxqppppppppPxx..',
    '..xdooPppppPoOdx..',
    '...xoooooopPoox...',
    '...xooooooPPoox...',
    '...xoooooooooox...',
    '...xOOOOOOOOOOx...'
  ];
  function pArmsUp(rows) { return edit(rows, mirror(ARM_UP)); }
  // в шаге ладошки качаются: одна чуть выше
  const pTorsoSwingL = rowsWith(P_TORSO, { 17: '..xkOooooooooOix..', 18: '..xxxOOOOOOOOxkx..' });
  const pTorsoSwingR = rowsWith(P_TORSO, { 17: '..xiOooooooooOkx..', 18: '..xkxOOOOOOOOxxx..' });
  // падение: волосы развеваются вверх, ротик «о», ноги болтаются
  const pHeadFall = rowsWith(edit(P_HEAD, mirror([[0, 9, 'x'], [0, 10, 'h'], [0, 11, 'x'], [1, 11, 'd'], [1, 12, 'x'], [1, 13, '.']])),
    { 11: hr('hH', 'cckkmmkkcc', 'hd'), 12: hr('hH', 'hskkmmkksh', 'hd') });
  const pTorsoFall = rowsWith(P_TORSO, { 13: '..xxqppppppppPxx..', 14: '...xooPppppPoOx...' });

  const pIdle0 = pFrame(P_HEAD, P_TORSO, P_LEGS.n);
  const pIdle1 = pFrame(pHeadBlink, P_TORSO, P_LEGS.n);
  const pWalk0 = pFrame(P_HEAD, P_TORSO, P_LEGS.step, true);
  const pWalk1 = pFrame(P_HEAD, pTorsoSwingL, P_LEGS.liftR);
  const pWalk2 = pFrame(P_HEAD, pTorsoSwingR, P_LEGS.step, true);
  const pWalk3 = pFrame(P_HEAD, pTorsoSwingR, P_LEGS.liftL);
  const pJump = pArmsUp(pFrame(P_HEAD, P_TORSO_UP, P_LEGS.tuck));
  const pFall = pFrame(pHeadFall, pTorsoFall, P_LEGS.dangle);
  const pHappy = pArmsUp(pFrame(pHeadHappy, P_TORSO_UP, P_LEGS.n));
  D('princess', { palette: P_PAL, frames: [pIdle0, pIdle1, pWalk0, pWalk1, pWalk2, pWalk3, pJump, pFall, pHappy] });
  G.gfx.PRINCESS_FRAMES = { idle: [0, 1], walk: [2, 3, 4, 5], jump: 6, fall: 7, happy: 8 };

  // ================= ОН (20×26) =================
  // Лохматые каштановые волосы с чёлкой, серебряная цепочка, флисовая куртка-колорблок
  // (графит + кремовая полоса через грудь и рукава) поверх белой футболки, штаны в полоску.
  const H_PAL = {
    x: '#1a1226', a: '#7a5236', A: '#5a3a24', z: '#3d2616', L: '#9c6c48',
    k: '#ffdcc6', s: '#ecb89c', c: '#f6a5ad', e: '#2a1a10', w: '#ffffff', m: '#b0525f',
    j: '#3d3f4a', J: '#2a2b33', q: '#f1e6cf', Q: '#cfc0a2', W: '#dcdbe6', n: '#c9d1dc', N: '#8e99a8',
    b: '#18171d', l: '#c9c9d4', u: '#2e2c36', U: '#bdb8cc'
  };
  const H_ROWS = [
    '.....xx..x.xx.....', // 0  вихры
    '....xaax.xLxaax...', // 1
    '...xaLaaxaLaaAax..', // 2
    '..xaLaaaAaaLaaAax.', // 3
    '.xaLaaaAaaaaAaaax.', // 4
    '.xAaaLAaaaAaaaAax.', // 5
    '.xzAaaAaaAaaAaaAx.', // 6
    '.xzaAkaAkkAakAazx.', // 7  чёлка прядями на лоб
    '.xzkAkkkkkkkAkkzx.', // 8
    '.xzkkwekkkkwekkzx.', // 9  глаза
    '.xzkkeekkkkeekkzx.', // 10
    '.xzsckkkmmkkkcszx.', // 11 щёчки, улыбка
    '..xzskkkkkkkkszx..', // 12
    '...xxxxskksxxxx...', // 13 шея
    '..xjjjjnwwnjjjjx..', // 14 ворот + цепочка
    '.xjjjjjwnnwjjjjjx.', // 15
    '.xqqQqqwwwwqqQqqx.', // 16 кремовая полоса (грудь и рукава)
    '.xqqQqqwWWwqqQqqx.', // 17
    '.xjjJjjwwwwjjJjjx.', // 18 графит
    '.xjjJjjwWWwjjJjjx.', // 19
    '.xkkxJJJJJJJJxkkx.', // 20 ладони, низ куртки
    '..xxxblbblbblxxx..', // 21 штаны в полоску
    '....xblbxxblbx....', // 22
    '....xblbxxblbx....', // 23
    '....xuuuxxuuux....', // 24 обувь
    '...xUUUUxxUUUUx...'  // 25
  ];
  const H_BASE = H_ROWS.map((s) => '.' + s + '.');
  const hBlink = rowsWith(H_BASE, { 9: '..xzkkkkkkkkkkkkzx..', 10: '..xzkkeekkkkeekkzx..' });
  // машет правой рукой (справа на картинке): wave0 — ладонь выше, wave1 — наклонена наружу
  function hWave(up) {
    const e = [];
    // убрать опущенную правую руку
    for (let y = 16; y <= 19; y++) { e.push([15, y, 'x'], [16, y, '.'], [17, y, '.']); }
    e.push([15, 20, 'x'], [16, 20, '.'], [17, 20, '.'], [15, 21, '.'], [16, 21, '.']);
    e.push([14, 21, 'x']);
    // поднятая рука от плеча (рукав 2 px, кремовая манжета, ладонь)
    e.push([16, 15, 'j'], [17, 15, 'x'], [16, 14, 'j'], [17, 14, 'j'], [18, 14, 'x'],
      [16, 13, 'j'], [17, 13, 'j'], [18, 13, 'J'], [19, 13, 'x'],
      [16, 12, 'x'], [17, 12, 'j'], [18, 12, 'J'], [19, 12, 'x'],
      [16, 11, 'x'], [17, 11, 'j'], [18, 11, 'j'], [19, 11, 'x']);
    // ладонь качается: wave0 — снаружи, wave1 — ближе к голове
    const hx = up ? 17 : 16;
    e.push([hx - 1, 10, 'x'], [hx, 10, 'q'], [hx + 1, 10, 'Q'], [hx + 2, 10, 'x'],
      [hx - 1, 9, 'x'], [hx, 9, 'k'], [hx + 1, 9, 'k'], [hx + 2, 9, 'x'],
      [hx - 1, 8, 'x'], [hx, 8, 'k'], [hx + 1, 8, 's'], [hx + 2, 8, 'x'],
      [hx, 7, 'x'], [hx + 1, 7, 'x']);
    if (!up) e.push([19, 10, '.'], [19, 9, '.'], [19, 8, '.'], [18, 10, 'x']);
    // улыбка шире
    return edit(rowsWith(H_BASE, { 11: '..xzsckkmmmmkkcszx..' }), e);
  }
  D('him', { palette: H_PAL, frames: [H_BASE, hBlink, hWave(true), hWave(false)] });
  G.gfx.HIM_FRAMES = { idle: [0, 1], wave: [2, 3] };

  // ================= ДЕД МОРОЗ (20×26) — это «он» в костюме =================
  // Красная шуба с белой опушкой, круглая шапка, длинная белая борода, золотой пояс.
  // Кадры как у «него»: idle [0, 1], wave [2, 3] — можно подставлять вместо 'him'.
  const DM_PAL = {
    x: '#1a1226', R: '#d8283c', r: '#a01a34', F: '#ffffff', f: '#d8dcef',
    k: '#ffdcc6', c: '#f6a5ad', s: '#ecb89c', e: '#2a1a10',
    B: '#f6f6fc', b: '#c9cce0', y: '#ffd56b', Y: '#e0a83a', u: '#3a2030'
  };
  const DM_ROWS = [
    '.......xxxxxx.......', // 0  шапка
    '.....xxRRRRRRxx.....', // 1
    '....xRRRRRRRRRRx....', // 2
    '...xRRRRRyyRRRRrx...', // 3  снежинка-брошь
    '..xFFFFFFFFFFFFFFx..', // 4  меховая опушка
    '..xfFFFFFFFFFFFFfx..', // 5
    '...xkBBkkkkkkBBkx...', // 6  белые брови
    '...xkkekkkkkkekkx...', // 7  глаза
    '...xckkkkcckkkkcx...', // 8  румянец и нос
    '..xbBBBBBbbBBBBBbx..', // 9  усы
    '..xBBBBBBBBBBBBBBx..', // 10 борода
    '.xRxBBBBBBBBBBBBxRx.', // 11
    '.xRRxBBBBBBBBBBxRRx.', // 12
    '.xRRRxbBBBBBBbxRRRx.', // 13
    '.xRRRRxbBBBBbxRRRRx.', // 14
    '.xRRRRRxbbbbxRRRRRx.', // 15
    '.xRRRRRRRFFRRRRRRrx.', // 16
    '.xFFRRRRRFFRRRRRFFx.', // 17 опушка рукавов
    '.xrrxRRRRFFRRRRxrrx.', // 18 варежки
    '...xYYYYYyyYYYYYx...', // 19 пояс
    '...xRRRRRFFRRRRRx...', // 20
    '...xRRRRRFFRRRRRx...', // 21
    '..xRRRRRRFFRRRRRRx..', // 22
    '..xFFFFFFFFFFFFFFx..', // 23 опушка подола
    '....xuuux..xuuux....', // 24 валенки
    '...xuuuux..xuuuux...'  // 25
  ];
  const dmBlink = edit(DM_ROWS, [[6, 7, 's'], [13, 7, 's']]);
  // поднятая правая рука (справа на картинке), варежка машет
  function dmWave(up) {
    const e = [[16, 17, 'R'], [17, 17, 'x'], [15, 18, 'R'], [16, 18, 'R'], [17, 18, 'x'], [18, 18, '.'],
      [17, 16, 'x'], [18, 16, '.'], [18, 17, '.'], [18, 15, '.'], [18, 14, '.'], [18, 13, '.'], [18, 12, '.'],
      [17, 15, 'x'], [17, 14, 'x'], [17, 13, 'x'], [17, 12, 'x'], [17, 11, 'x'],
      [18, 11, 'x'], [18, 10, 'R'], [19, 10, 'x'], [18, 9, 'R'], [19, 9, 'x'], [17, 8, 'x'], [18, 8, 'R'], [19, 8, 'x'],
      [17, 7, 'x'], [18, 7, 'F'], [19, 7, 'x']];
    if (up) e.push([17, 6, 'x'], [18, 6, 'r'], [19, 6, 'x'], [18, 5, 'r'], [19, 5, 'x'], [18, 4, 'x']);
    else e.push([17, 6, 'x'], [18, 6, 'r'], [19, 6, 'r'], [19, 5, 'x'], [18, 5, 'x']);
    return edit(DM_ROWS, e);
  }
  D('santa', { palette: DM_PAL, frames: [DM_ROWS, dmBlink, dmWave(true), dmWave(false)] });
  // кусочки костюма, которые слетают в финале
  D('dm_hat', { palette: DM_PAL, frames: [DM_ROWS.slice(0, 6).map((s) => s.slice(2, 18))] });
  D('dm_beard', { palette: DM_PAL, frames: [[
    'xbBBBBBbbBBBBBbx',
    'xBBBBBBBBBBBBBBx',
    '.xBBBBBBBBBBBBx.',
    '..xBBBBBBBBBBx..',
    '...xbBBBBBBbx...',
    '....xbBBBBbx....',
    '.....xbbbbx.....',
    '......xxxx......'
  ]] });

  // ================= СЕРДЕЧКИ =================
  const HEART_PAL = { x: '#5a0f2e', r: '#ff4f7b', R: '#c42550', w: '#ffffff', p: '#ffb3cf' };
  const H0 = [
    '.xx..xx.',
    'xprxxrrx',
    'xprrrrRx',
    'xrrrrrRx',
    '.xrrrRx.',
    '..xrRx..',
    '...xx...',
    '........'
  ];
  const H1 = edit(H0, [[1, 1, 'w'], [1, 2, 'p']]);
  const H2 = rowsWith(H0, { 1: 'xwpxxprx', 2: 'xpprrppx', 3: 'xprrrrpx' });
  D('heart', { palette: HEART_PAL, frames: [H0, H1, H2, H1] });

  D('heart_empty', { palette: { x: '#8a6fb0', d: '#2e2152' }, frames: [[
    '.xx..xx.',
    'xddxxddx',
    'xddddddx',
    'xddddddx',
    '.xddddx.',
    '..xddx..',
    '...xx...',
    '........'
  ]] });

  const HB0 = [
    '................',
    '..xxxx....xxxx..',
    '.xrrrrx..xrrrrx.',
    'xrwwrrrxxrrrrrRx',
    'xrwprrrrrrrrrrRx',
    'xrprrrrrrrrrrrRx',
    'xrrrrrrrrrrrrrRx',
    '.xrrrrrrrrrrrRx.',
    '..xrrrrrrrrrRx..',
    '...xrrrrrrrRx...',
    '....xrrrrrRx....',
    '.....xrrrRx.....',
    '......xrRx......',
    '.......xx.......',
    '................',
    '................'
  ];
  const HB1 = edit(HB0, [[11, 3, 'p'], [12, 4, 'p'], [12, 3, 'w']]);
  D('heart_big', { palette: HEART_PAL, frames: [HB0, HB1] });

  // ================= МЕЛОЧИ =================
  D('snowflake', { palette: { w: '#ffffff', W: '#c8e8ff' }, frames: [[
    '...w...',
    '.w.w.w.',
    '..wWw..',
    'wwWWWww',
    '..wWw..',
    '.w.w.w.',
    '...w...'
  ]] });

  D('star', { palette: { y: '#ffd56b', Y: '#fff3c0' }, frames: [
    ['..y..', '..y..', 'yyYyy', '..y..', '..y..'],
    ['.....', '..y..', '.yYy.', '..y..', '.....']
  ] });

  D('gift', { palette: { x: '#2a0f1f', r: '#e63950', R: '#ff6b9d', y: '#ffd56b', Y: '#ffb347', s: '#b02a40' }, frames: [[
    '.....xx..xx.....',
    '....xyyxxyyx....',
    '....xyYyyYyx....',
    '.....xxyyxx.....',
    '.xxxxxxyyxxxxxx.',
    '.xRRRRRyyRRRRRx.',
    '.xrrrrryyrrrrrx.',
    '.xxxxxxyyxxxxxx.',
    '..xRrrryyrrrRx..',
    '..xrrrryyrrrsx..',
    '..xrrrryyrrrsx..',
    '..xrrrryyrrrsx..',
    '..xrrrryyrrrsx..',
    '..xssssyyssssx..',
    '..xxxxxxxxxxxx..',
    '................'
  ]] });

  // Ёлка 24×32 — генерируется: ярусы, снег на ветках, огоньки (3 кадра мигания)
  (function makeTree() {
    const W = 24, H = 32;
    const grid = [];
    for (let y = 0; y < H; y++) grid.push(new Array(W).fill('.'));
    const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = c; };
    const cx = 11.5;
    // ярусы: [верх, низ, полуширина внизу]
    const tiers = [[4, 12, 5], [9, 20, 8], [15, 28, 11]];
    for (const [t0, t1, hw] of tiers) {
      for (let y = t0; y <= t1; y++) {
        const k = (y - t0) / (t1 - t0);
        const half = 1 + k * (hw - 1);
        for (let x = 0; x < W; x++) {
          const dx = x + 0.5 - cx;
          if (Math.abs(dx) <= half) set(x, y, dx > half - 2.2 ? 'G' : 'g');
        }
        // контур
        for (let x = 0; x < W; x++) {
          const dx = x + 0.5 - cx;
          if (Math.abs(dx) <= half && Math.abs(dx) > half - 1) set(x, y, 'x');
        }
      }
      // снег на нижней кромке яруса
      for (let x = 0; x < W; x++) {
        const dx = x + 0.5 - cx;
        if (Math.abs(dx) <= hw - 0.5) { set(x, t1, (x % 3 === 0) ? 'S' : 's'); if (x % 4 === 1) set(x, t1 - 1, 's'); }
      }
    }
    // ствол
    for (let y = 29; y < 32; y++) for (let x = 10; x < 14; x++) set(x, y, x === 10 || x === 13 ? 'x' : 'b');
    // звезда
    [[11, 0], [12, 0], [10, 1], [11, 1], [12, 1], [13, 1], [11, 2], [12, 2], [10, 3], [13, 3]].forEach(([x, y]) => set(x, y, 'Y'));
    set(11, 1, 'W'); set(12, 1, 'W');
    // огоньки (буквы 1,2,3 — группы)
    const lights = [[10, 7, 1], [13, 9, 2], [11, 11, 3], [8, 13, 2], [14, 14, 1], [11, 16, 3], [7, 18, 1], [15, 18, 3], [10, 19, 2],
      [5, 22, 3], [12, 22, 1], [17, 23, 2], [8, 25, 2], [14, 26, 3], [4, 27, 1], [19, 27, 1], [11, 27, 2]];
    lights.forEach(([x, y, g]) => set(x, y, String(g)));
    const base = grid.map((r) => r.join(''));
    // кадры: группы огоньков меняют цвет по кругу
    const order = ['A', 'B', 'C'];
    const frames = [0, 1, 2].map((f) => base.map((row) => row.replace(/[123]/g, (m) => order[(parseInt(m, 10) + f) % 3])));
    D('tree', { palette: {
      x: '#0f3b2c', g: '#3fa37a', G: '#2c7d5c', s: '#f4f0ff', S: '#c8c3e6', b: '#6b4226', Y: '#ffd56b', W: '#fff6c8',
      A: '#ff6b9d', B: '#ffd56b', C: '#8ad3ff'
    }, frames });
  })();

  D('lock', { palette: { s: '#c8c3e6', S: '#8f87b8', x: '#3d2410', y: '#ffd56b', Y: '#e0a030', k: '#3d2410' }, frames: [[
    '..ssss..',
    '.sS..Ss.',
    '.s....s.',
    'xxxxxxxx',
    'xyyyyyyx',
    'xyyxxyyx',
    'xyyxxyyx',
    'xyyykyyx',
    'xYYYYYYx',
    'xxxxxxxx'
  ]] });

  D('check', { palette: { g: '#7fe3c4', G: '#1f5e4a' }, frames: [[
    '.......GG',
    '......GgG',
    'GG...GgG.',
    'GgG.GgG..',
    '.GgGgG...',
    '..GgG....',
    '...G.....'
  ]] });

  const SPK = { w: '#ffe6f0', r: '#ff6b9d' };
  D('sound_on', { palette: SPK, frames: [[
    '...ww.....',
    '..www...w.',
    'wwwww.w..w',
    'wwwww..w.w',
    'wwwww..w.w',
    'wwwww.w..w',
    '..www...w.',
    '...ww.....'
  ]] });
  D('sound_off', { palette: SPK, frames: [[
    '...ww.....',
    '..www.....',
    'wwwww.r..r',
    'wwwww..rr.',
    'wwwww..rr.',
    'wwwww.r..r',
    '..www.....',
    '...ww.....'
  ]] });
  D('pause', { palette: { w: '#ffe6f0' }, frames: [[
    'ww..ww',
    'ww..ww',
    'ww..ww',
    'ww..ww',
    'ww..ww',
    'ww..ww',
    'ww..ww'
  ]] });
  D('back', { palette: { w: '#ffe6f0' }, frames: [[
    '...w....',
    '..ww....',
    '.wwwwwww',
    'wwwwwwww',
    '.wwwwwww',
    '..ww....',
    '...w....'
  ]] });
  D('home', { palette: { w: '#ffe6f0', d: '#3a2a78' }, frames: [[
    '....ww....',
    '...wwww...',
    '..wwwwww..',
    '.wwwwwwww.',
    'wwwwwwwwww',
    '.ww....ww.',
    '.ww.dd.ww.',
    '.ww.dd.ww.',
    '.wwwddwww.'
  ]] });
  D('arrow_down', { palette: { y: '#ffd56b', x: '#3d2410' }, frames: [[
    '..xxxx..',
    '..xyyx..',
    '..xyyx..',
    'xxxyyxxx',
    '.xyyyyx.',
    '..xyyx..',
    '...xx...'
  ]] });
})();
