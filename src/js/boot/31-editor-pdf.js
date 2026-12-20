/* ======================================================================
   Inicialização — Editor de PDF
   (instruções executadas na ordem original do script)
   ====================================================================== */

window.addEventListener('resize', function () { try { pdfEdEscala(); } catch (e) {} });

/* ===== QR Code próprio (padrão ISO/IEC 18004, versões 1 a 40, modo byte, funciona sem internet) ===== */
var QRNY = (function () {
  'use strict';
  var ECC_PER_BLOCK = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  ];
  var NUM_BLOCKS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  ];
  var ECL = { L: { ord: 0, fmt: 1 }, M: { ord: 1, fmt: 0 }, Q: { ord: 2, fmt: 3 }, H: { ord: 3, fmt: 2 } };

  function getBit(x, i) { return ((x >>> i) & 1) !== 0; }
  function pushBits(arr, val, len) { for (var i = len - 1; i >= 0; i--) arr.push((val >>> i) & 1); }

  function utf8Bytes(str) {
    var enc = encodeURIComponent(String(str)), out = [], i;
    for (i = 0; i < enc.length; i++) {
      if (enc.charAt(i) === '%') { out.push(parseInt(enc.substr(i + 1, 2), 16)); i += 2; }
      else out.push(enc.charCodeAt(i));
    }
    return out;
  }

  function rawModules(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var na = Math.floor(ver / 7) + 2;
      r -= (25 * na - 10) * na - 55;
      if (ver >= 7) r -= 36;
    }
    return r;
  }
  function numData(ver, ecl) {
    return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ecl.ord][ver] * NUM_BLOCKS[ecl.ord][ver];
  }

  function rsMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z;
  }
  function rsDivisor(deg) {
    var res = [], i, j;
    for (i = 0; i < deg - 1; i++) res.push(0);
    res.push(1);
    var root = 1;
    for (i = 0; i < deg; i++) {
      for (j = 0; j < res.length; j++) {
        res[j] = rsMul(res[j], root);
        if (j + 1 < res.length) res[j] ^= res[j + 1];
      }
      root = rsMul(root, 0x02);
    }
    return res;
  }
  function rsRemainder(data, div) {
    var res = div.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ res.shift();
      res.push(0);
      div.forEach(function (coef, i) { res[i] ^= rsMul(coef, factor); });
    });
    return res;
  }

  function alignPos(ver, size) {
    if (ver === 1) return [];
    var n = Math.floor(ver / 7) + 2;
    var step = (ver === 32) ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
    var res = [6];
    for (var pos = size - 7; res.length < n; pos -= step) res.splice(1, 0, pos);
    return res;
  }
  function formatBitsValue(ecl, mask) {
    var data = (ecl.fmt << 3) | mask, rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }
  function versionBitsValue(ver) {
    var rem = ver;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    return (ver << 12) | rem;
  }
  function drawFormat(g, ecl, mask) {
    var bits = formatBitsValue(ecl, mask), i, size = g.size;
    for (i = 0; i <= 5; i++) g.setFn(8, i, getBit(bits, i));
    g.setFn(8, 7, getBit(bits, 6));
    g.setFn(8, 8, getBit(bits, 7));
    g.setFn(7, 8, getBit(bits, 8));
    for (i = 9; i < 15; i++) g.setFn(14 - i, 8, getBit(bits, i));
    for (i = 0; i < 8; i++) g.setFn(size - 1 - i, 8, getBit(bits, i));
    for (i = 8; i < 15; i++) g.setFn(8, size - 15 + i, getBit(bits, i));
    g.setFn(8, size - 8, true);
  }
  function makeGrid(ver) {
    var size = ver * 4 + 17, m = [], f = [], y, i, j;
    for (y = 0; y < size; y++) { m.push(new Array(size).fill(false)); f.push(new Array(size).fill(false)); }
    var g = { size: size, m: m, f: f, setFn: function (x, yy, dark) { m[yy][x] = dark; f[yy][x] = true; } };
    for (i = 0; i < size; i++) { g.setFn(6, i, i % 2 === 0); g.setFn(i, 6, i % 2 === 0); }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) g.setFn(xx, yy, dist !== 2 && dist !== 4);
      }
    }
    function align(cx, cy) {
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) g.setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var al = alignPos(ver, size), n = al.length;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      if (!((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))) align(al[i], al[j]);
    }
    drawFormat(g, ECL.L, 0);
    if (ver >= 7) {
      var vb = versionBitsValue(ver);
      for (i = 0; i < 18; i++) {
        var c = getBit(vb, i), a = size - 11 + i % 3, b = Math.floor(i / 3);
        g.setFn(a, b, c); g.setFn(b, a, c);
      }
    }
    return g;
  }

  function addEccAndInterleave(data, ver, ecl) {
    var nb = NUM_BLOCKS[ecl.ord][ver], el = ECC_PER_BLOCK[ecl.ord][ver];
    var rawCw = Math.floor(rawModules(ver) / 8), nShort = nb - rawCw % nb, shortLen = Math.floor(rawCw / nb);
    var blocks = [], div = rsDivisor(el), k = 0, i;
    for (i = 0; i < nb; i++) {
      var dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1));
      k += dat.length;
      var ecc = rsRemainder(dat, div);
      if (i < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var res = [];
    for (i = 0; i < blocks[0].length; i++) {
      for (var j = 0; j < blocks.length; j++) {
        if (i !== shortLen - el || j >= nShort) res.push(blocks[j][i]);
      }
    }
    return res;
  }

  function drawCodewords(g, data) {
    var size = g.size, i = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? size - 1 - vert : vert;
          if (!g.f[y][x] && i < data.length * 8) { g.m[y][x] = getBit(data[i >>> 3], 7 - (i & 7)); i++; }
        }
      }
    }
  }

  function maskInv(mk, x, y) {
    switch (mk) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return x * y % 2 + x * y % 3 === 0;
      case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
      default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
    }
  }
  function applyMask(g, mk) {
    for (var y = 0; y < g.size; y++) for (var x = 0; x < g.size; x++) {
      if (!g.f[y][x] && maskInv(mk, x, y)) g.m[y][x] = !g.m[y][x];
    }
  }
  function penalty(m, size) {
    var res = 0, lines = [], dark = 0, x, y, s;
    for (y = 0; y < size; y++) {
      s = '';
      for (x = 0; x < size; x++) { s += m[y][x] ? '1' : '0'; if (m[y][x]) dark++; }
      lines.push(s);
    }
    for (x = 0; x < size; x++) {
      s = '';
      for (y = 0; y < size; y++) s += m[y][x] ? '1' : '0';
      lines.push(s);
    }
    lines.forEach(function (ln) {
      var run = 1, k;
      for (k = 1; k < size; k++) {
        if (ln.charAt(k) === ln.charAt(k - 1)) { run++; if (run === 5) res += 3; else if (run > 5) res++; }
        else run = 1;
      }
      for (k = 0; k + 11 <= size; k++) {
        var sub = ln.substr(k, 11);
        if (sub === '10111010000' || sub === '00001011101') res += 40;
      }
    });
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
      var c = m[y][x];
      if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) res += 3;
    }
    var total = size * size, k2 = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    res += Math.max(0, k2) * 10;
    return res;
  }

  function criar(texto, nomeEcl, minVer) {
    var ecl = ECL[nomeEcl || 'M'];
    if (!ecl) throw new Error('nível de correção inválido');
    var data = utf8Bytes(texto), ver, i;
    for (ver = minVer || 1; ; ver++) {
      if (ver > 40) throw new Error('texto grande demais para um QR Code');
      if (4 + (ver <= 9 ? 8 : 16) + data.length * 8 <= numData(ver, ecl) * 8) break;
    }
    var bits = [];
    pushBits(bits, 4, 4);
    pushBits(bits, data.length, ver <= 9 ? 8 : 16);
    data.forEach(function (b) { pushBits(bits, b, 8); });
    var cap = numData(ver, ecl) * 8;
    pushBits(bits, 0, Math.min(4, cap - bits.length));
    pushBits(bits, 0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) pushBits(bits, pad, 8);
    var dcw = [];
    for (i = 0; i * 8 < bits.length; i++) dcw.push(0);
    bits.forEach(function (b, k) { dcw[k >>> 3] |= b << (7 - (k & 7)); });
    var all = addEccAndInterleave(dcw, ver, ecl);
    var g = makeGrid(ver);
    drawCodewords(g, all);
    var best = 0, bestP = Infinity;
    for (var mk = 0; mk < 8; mk++) {
      applyMask(g, mk);
      drawFormat(g, ecl, mk);
      var p = penalty(g.m, g.size);
      if (p < bestP) { bestP = p; best = mk; }
      applyMask(g, mk);
    }
    applyMask(g, best);
    drawFormat(g, ecl, best);
    return { versao: ver, tamanho: g.size, modulos: g.m, mascara: best, ecl: nomeEcl || 'M' };
  }

  function dataURL(texto, opt) {
    opt = opt || {};
    var q = criar(texto, opt.ecl || 'M'), n = q.tamanho, quiet = opt.quiet == null ? 4 : opt.quiet;
    var px = opt.px || Math.max(4, Math.floor(520 / (n + quiet * 2)));
    var dim = (n + quiet * 2) * px;
    var cv = document.createElement('canvas');
    cv.width = dim; cv.height = dim;
    var c2 = cv.getContext('2d');
    c2.fillStyle = '#ffffff'; c2.fillRect(0, 0, dim, dim);
    c2.fillStyle = '#000000';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (q.modulos[y][x]) c2.fillRect((x + quiet) * px, (y + quiet) * px, px, px);
    }
    return cv.toDataURL('image/png');
  }

  return {
    criar: criar,
    dataURL: dataURL,
    _t: { ECL: ECL, rawModules: rawModules, numData: numData, rsDivisor: rsDivisor, rsRemainder: rsRemainder, formatBitsValue: formatBitsValue, versionBitsValue: versionBitsValue, makeGrid: makeGrid, utf8Bytes: utf8Bytes, maskInv: maskInv, tab: [ECC_PER_BLOCK, NUM_BLOCKS] }
  };
})();

window.QRNY = QRNY;

