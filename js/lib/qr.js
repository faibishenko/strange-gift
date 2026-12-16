// Генератор QR-кода: byte mode (UTF-8), уровень коррекции M, версии 1–10,
// все 8 масок с выбором по штрафу (ISO/IEC 18004). Без зависимостей.
(function () {
  'use strict';
  const G = window.G = window.G || {};

  // Уровень M: [EC-кодслов на блок, блоков группы 1, данных в блоке гр.1, блоков группы 2, данных в блоке гр.2]
  const EC_M = [
    null,
    [10, 1, 16, 0, 0],   // 1
    [16, 1, 28, 0, 0],   // 2
    [26, 1, 44, 0, 0],   // 3
    [18, 2, 32, 0, 0],   // 4
    [24, 2, 43, 0, 0],   // 5
    [16, 4, 27, 0, 0],   // 6
    [18, 4, 31, 0, 0],   // 7
    [22, 2, 38, 2, 39],  // 8
    [22, 3, 36, 2, 37],  // 9
    [26, 4, 43, 1, 44]   // 10
  ];
  // Центры выравнивающих узоров
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const MAX_VERSION = 10;
  const ECL_M_BITS = 0; // L=1, M=0, Q=3, H=2

  function dataCapacity(v) { const e = EC_M[v]; return e[1] * e[2] + e[3] * e[4]; }

  // ---------- GF(256), полином 0x11D ----------
  function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xFF;
  }
  // Порождающий многочлен степени n (без старшего коэффициента 1)
  function rsDivisor(degree) {
    const result = new Array(degree).fill(0);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < result.length; j++) {
        result[j] = gfMul(result[j], root);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      root = gfMul(root, 0x02);
    }
    return result;
  }
  function rsRemainder(data, divisor) {
    const result = new Array(divisor.length).fill(0);
    for (const b of data) {
      const factor = b ^ result.shift();
      result.push(0);
      for (let i = 0; i < divisor.length; i++) result[i] ^= gfMul(divisor[i], factor);
    }
    return result;
  }

  // ---------- Кодирование данных ----------
  function utf8(str) {
    if (window.TextEncoder) return Array.from(new TextEncoder().encode(str));
    const s = unescape(encodeURIComponent(str));
    const out = [];
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function makeCodewords(bytes, version) {
    const ccBits = version <= 9 ? 8 : 16;
    const cap = dataCapacity(version);
    const bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(0b0100, 4);
    put(bytes.length, ccBits);
    for (const b of bytes) put(b, 8);
    const capBits = cap * 8;
    put(0, Math.min(4, capBits - bits.length));        // терминатор
    while (bits.length % 8) bits.push(0);              // до границы байта
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      data.push(v);
    }
    for (let pad = 0xEC; data.length < cap; pad ^= 0xEC ^ 0x11) data.push(pad); // 0xEC, 0x11, ...
    return data;
  }

  // Разбиение на блоки, RS, чередование
  function addEcAndInterleave(data, version) {
    const [ecLen, n1, d1, n2, d2] = EC_M[version];
    const div = rsDivisor(ecLen);
    const blocks = [];
    let k = 0;
    for (let i = 0; i < n1 + n2; i++) {
      const len = i < n1 ? d1 : d2;
      const dat = data.slice(k, k + len);
      k += len;
      blocks.push({ dat, ec: rsRemainder(dat, div) });
    }
    const out = [];
    const maxD = Math.max(d1, d2);
    for (let i = 0; i < maxD; i++) for (const b of blocks) if (i < b.dat.length) out.push(b.dat[i]);
    for (let i = 0; i < ecLen; i++) for (const b of blocks) out.push(b.ec[i]);
    return out;
  }

  // ---------- Матрица ----------
  function Matrix(version) {
    const size = version * 4 + 17;
    this.size = size;
    this.version = version;
    this.mod = [];
    this.fn = [];
    for (let i = 0; i < size; i++) { this.mod.push(new Array(size).fill(false)); this.fn.push(new Array(size).fill(false)); }
  }
  // x — столбец, y — строка
  Matrix.prototype.setFn = function (x, y, dark) { this.mod[y][x] = !!dark; this.fn[y][x] = true; };

  function drawFunctionPatterns(m) {
    const size = m.size;
    // синхронизирующие линии
    for (let i = 0; i < size; i++) { m.setFn(6, i, i % 2 === 0); m.setFn(i, 6, i % 2 === 0); }
    // поисковые узоры (с разделителями)
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          const x = cx + dx, y = cy + dy;
          if (x >= 0 && x < size && y >= 0 && y < size) m.setFn(x, y, d !== 2 && d !== 4);
        }
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // выравнивающие узоры
    const al = ALIGN[m.version];
    const n = al.length;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
        const cx = al[i], cy = al[j];
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          m.setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
    // резерв под формат (заполнится позже) + тёмный модуль
    drawFormatBits(m, 0);
    drawVersion(m);
  }

  function formatBits(mask) {
    const data = (ECL_M_BITS << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  function drawFormatBits(m, mask) {
    const bits = formatBits(mask);
    const bit = (i) => ((bits >>> i) & 1) !== 0;
    const size = m.size;
    // первая копия (вокруг левого верхнего поискового узора)
    for (let i = 0; i <= 5; i++) m.setFn(8, i, bit(i));
    m.setFn(8, 7, bit(6));
    m.setFn(8, 8, bit(7));
    m.setFn(7, 8, bit(8));
    for (let i = 9; i < 15; i++) m.setFn(14 - i, 8, bit(i));
    // вторая копия
    for (let i = 0; i < 8; i++) m.setFn(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) m.setFn(8, size - 15 + i, bit(i));
    m.setFn(8, size - 8, true); // всегда тёмный модуль
  }

  function versionBits(v) {
    let rem = v;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    return (v << 12) | rem;
  }
  function drawVersion(m) {
    if (m.version < 7) return;
    const bits = versionBits(m.version);
    for (let i = 0; i < 18; i++) {
      const b = ((bits >>> i) & 1) !== 0;
      const a = m.size - 11 + (i % 3);
      const c = Math.floor(i / 3);
      m.setFn(a, c, b);
      m.setFn(c, a, b);
    }
  }

  // Размещение данных зигзагом
  function drawCodewords(m, cw) {
    const size = m.size;
    let i = 0;
    const total = cw.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!m.fn[y][x] && i < total) {
            m.mod[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            i++;
          }
        }
      }
    }
  }

  function maskFn(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    }
    return false;
  }
  function applyMask(m, mask) {
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) {
      if (!m.fn[y][x] && maskFn(mask, x, y)) m.mod[y][x] = !m.mod[y][x];
    }
  }

  // Штраф (правила 1–4)
  function penalty(m) {
    const size = m.size, a = m.mod;
    let score = 0;
    // 1: серии из ≥5 одинаковых в строках и столбцах
    for (let y = 0; y < size; y++) {
      let run = 1;
      for (let x = 1; x < size; x++) {
        if (a[y][x] === a[y][x - 1]) { run++; if (run === 5) score += 3; else if (run > 5) score++; } else run = 1;
      }
    }
    for (let x = 0; x < size; x++) {
      let run = 1;
      for (let y = 1; y < size; y++) {
        if (a[y][x] === a[y - 1][x]) { run++; if (run === 5) score += 3; else if (run > 5) score++; } else run = 1;
      }
    }
    // 2: блоки 2×2
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
      const c = a[y][x];
      if (c === a[y][x + 1] && c === a[y + 1][x] && c === a[y + 1][x + 1]) score += 3;
    }
    // 3: узоры, похожие на поисковые (1011101 + 4 светлых с одной из сторон)
    const P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], P2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    const at = (x, y) => (a[y][x] ? 1 : 0);
    for (let y = 0; y < size; y++) for (let x = 0; x + 11 <= size; x++) {
      let m1 = true, m2 = true;
      for (let k = 0; k < 11; k++) { const v = at(x + k, y); if (v !== P1[k]) m1 = false; if (v !== P2[k]) m2 = false; }
      if (m1) score += 40; if (m2) score += 40;
    }
    for (let x = 0; x < size; x++) for (let y = 0; y + 11 <= size; y++) {
      let m1 = true, m2 = true;
      for (let k = 0; k < 11; k++) { const v = at(x, y + k); if (v !== P1[k]) m1 = false; if (v !== P2[k]) m2 = false; }
      if (m1) score += 40; if (m2) score += 40;
    }
    // 4: баланс тёмных
    let dark = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (a[y][x]) dark++;
    const total = size * size;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    score += Math.max(0, k) * 10;
    return score;
  }

  function cloneMatrix(m) {
    const c = new Matrix(m.version);
    for (let y = 0; y < m.size; y++) { c.mod[y] = m.mod[y].slice(); c.fn[y] = m.fn[y].slice(); }
    return c;
  }

  /*
   * G.qr.encode(text, {mask}) → {version, size, mask, modules: boolean[y][x]}
   * Бросает ошибку, если текст не помещается в версию 10.
   */
  function encode(text, opts) {
    opts = opts || {};
    const bytes = utf8(String(text));
    let version = 0;
    for (let v = 1; v <= MAX_VERSION; v++) {
      const ccBits = v <= 9 ? 8 : 16;
      if (4 + ccBits + bytes.length * 8 <= dataCapacity(v) * 8) { version = v; break; }
    }
    if (!version) throw new Error('QR: текст слишком длинный (' + bytes.length + ' байт)');
    const data = makeCodewords(bytes, version);
    const cw = addEcAndInterleave(data, version);
    const base = new Matrix(version);
    drawFunctionPatterns(base);
    drawCodewords(base, cw);

    let best = null, bestMask = 0, bestScore = Infinity;
    const masks = opts.mask != null ? [opts.mask] : [0, 1, 2, 3, 4, 5, 6, 7];
    for (const mask of masks) {
      const m = cloneMatrix(base);
      applyMask(m, mask);
      drawFormatBits(m, mask);
      const s = penalty(m);
      if (s < bestScore) { bestScore = s; best = m; bestMask = mask; }
    }
    return { version, size: best.size, mask: bestMask, modules: best.mod, bytes: bytes.length };
  }

  /*
   * Отрисовать QR в отдельный канвас: 1 модуль = 1 px, с белыми полями (quiet zone) 4 модуля.
   * Масштабировать при выводе drawImage с выключенным сглаживанием.
   */
  function toCanvas(qr, opts) {
    opts = opts || {};
    const quiet = opts.quiet == null ? 4 : opts.quiet;
    const n = qr.size + quiet * 2;
    const c = document.createElement('canvas');
    c.width = n; c.height = n;
    const cx = c.getContext('2d');
    cx.fillStyle = opts.light || '#ffffff';
    cx.fillRect(0, 0, n, n);
    cx.fillStyle = opts.dark || '#000000';
    for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) {
      if (qr.modules[y][x]) cx.fillRect(x + quiet, y + quiet, 1, 1);
    }
    return c;
  }

  // ---------- Самопроверка (G.qr.selfTest() в консоли) ----------
  function selfTest() {
    const res = [];
    const ok = (name, cond) => { res.push((cond ? 'OK   ' : 'FAIL ') + name); return cond; };
    // 1) RS: классический пример «HELLO WORLD» 1-M
    const d = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    const ec = rsRemainder(d, rsDivisor(10));
    ok('RS 1-M HELLO WORLD', ec.join(',') === '196,35,39,119,235,215,231,226,93,23');
    // 2) Строки формата для M
    const expectF = ['101010000010010', '101000100100101', '101111001111100', '101101101001011',
      '100010111111001', '100000011001110', '100111110010111', '100101010100000'];
    let fOk = true;
    for (let k = 0; k < 8; k++) if (formatBits(k).toString(2).padStart(15, '0') !== expectF[k]) fOk = false;
    ok('Format info (M, маски 0–7)', fOk);
    // 3) Информация о версии 7
    ok('Version info v7', versionBits(7).toString(2).padStart(18, '0') === '000111110010010100');
    // 4) Обратное чтение: снять маску, прочитать кодовые слова, проверить RS-синдромы и данные
    const samples = ['https://example.github.io/newyear/gift/x7q2m9vk.html', 'Привет, Принцесса ♥', 'a',
      'https://example.com/' + 'x'.repeat(180)];
    for (const s of samples) {
      const q = encode(s);
      ok('Обратное чтение v' + q.version + ' mask ' + q.mask + ' (' + q.bytes + ' б)', roundTrip(q, s));
    }
    console.log(res.join('\n'));
    return res.every((r) => r.indexOf('OK') === 0);
  }

  function roundTrip(q, text) {
    const v = q.version;
    const m = new Matrix(v);
    drawFunctionPatterns(m);
    // прочитать формат и сверить маску
    const fm = new Matrix(v); drawFunctionPatterns(fm); drawFormatBits(fm, q.mask);
    for (let i = 0; i <= 5; i++) if (q.modules[i][8] !== fm.mod[i][8]) return false;
    // данные
    const mods = q.modules.map((r) => r.slice());
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (!m.fn[y][x] && maskFn(q.mask, x, y)) mods[y][x] = !mods[y][x];
    const bits = [];
    for (let right = m.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < m.size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j; const up = ((right + 1) & 2) === 0; const y = up ? m.size - 1 - vert : vert;
        if (!m.fn[y][x]) bits.push(mods[y][x] ? 1 : 0);
      }
    }
    const [ecLen, n1, d1, n2, d2] = EC_M[v];
    const totalCw = dataCapacity(v) + ecLen * (n1 + n2);
    const cw = [];
    for (let i = 0; i < totalCw; i++) { let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k]; cw.push(b); }
    // деинтерлив
    const nb = n1 + n2;
    const blocks = [];
    for (let i = 0; i < nb; i++) blocks.push({ dat: [], ec: [] });
    let p = 0;
    const maxD = Math.max(d1, d2);
    for (let i = 0; i < maxD; i++) for (let b = 0; b < nb; b++) if (i < (b < n1 ? d1 : d2)) blocks[b].dat.push(cw[p++]);
    for (let i = 0; i < ecLen; i++) for (let b = 0; b < nb; b++) blocks[b].ec.push(cw[p++]);
    // синдромы: полное слово должно делиться на g(x) → вычисляем значения в α^i
    for (const b of blocks) {
      const all = b.dat.concat(b.ec);
      let a = 1;
      for (let i = 0; i < ecLen; i++) {
        let s = 0;
        for (const c of all) s = gfMul(s, a) ^ c;
        if (s !== 0) return false;
        a = gfMul(a, 2);
      }
    }
    // разбор данных
    const data = [];
    blocks.forEach((b) => data.push.apply(data, b.dat));
    const dbits = [];
    data.forEach((b) => { for (let k = 7; k >= 0; k--) dbits.push((b >>> k) & 1); });
    let pos = 0;
    const rd = (n) => { let v2 = 0; for (let k = 0; k < n; k++) v2 = (v2 << 1) | dbits[pos++]; return v2; };
    if (rd(4) !== 4) return false;
    const len = rd(v <= 9 ? 8 : 16);
    const out = [];
    for (let i = 0; i < len; i++) out.push(rd(8));
    const expect = utf8(text);
    return out.length === expect.length && out.every((b, i) => b === expect[i]);
  }

  G.qr = { encode, toCanvas, selfTest, _verify: roundTrip, _rsDivisor: rsDivisor, _rsRemainder: rsRemainder };
})();
