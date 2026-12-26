/* ===== Carro 3D: desmontagem, suporte, amassados e parafusos (salvo neste aparelho) ===== */
let carBanco = null, car = null, carSel = null, carGiro = 35, carInc = 0.45, carZoom = 1, carMarcar = false, carFaces = [];
function carNovoDado(nome) { return { nome: nome, cor: '#c8102e', est: {}, paraf: {}, am: [] }; }
function carSalvar() { try { localStorage.setItem('carro3d_' + usuarioAtualId, JSON.stringify(carBanco)); } catch (e) { mostrarToast('Não foi possível salvar neste aparelho.'); } }
function abrirCarro3D() {
 try { carBanco = JSON.parse(localStorage.getItem('carro3d_' + usuarioAtualId)); } catch (e) { carBanco = null; }
 if (!carBanco) carBanco = { atual: 0, lista: [carNovoDado('Carro 1')] };
 car = carBanco.lista[carBanco.atual]; carSel = null; carDesenhar();
}
function carEstado(k) { return car.est[k] || 0; } /* 0 no carro, 1 aberta, 2 no suporte */

const CAR_PECAS = { /* nome, parafusos, tipo de abertura */
 pcd: ['Para-choque dianteiro', 8], grade: ['Grade dianteira', 4], pct: ['Para-choque traseiro', 8], capo: ['Capô', 4, 'capo'], tampa: ['Tampa traseira', 4, 'tampa'],
 pbr: ['Para-brisa', 0], vtr: ['Vidro traseiro', 0], teto: ['Teto', 12], ple: ['Para-lama esquerdo', 7], pld: ['Para-lama direito', 7],
 pde: ['Porta dianteira esquerda', 6, 'porta'], pdd: ['Porta dianteira direita', 6, 'porta'], pte: ['Porta traseira esquerda', 6, 'porta'], ptd: ['Porta traseira direita', 6, 'porta'],
 lte2: ['Lateral traseira esquerda', 10], ltd2: ['Lateral traseira direita', 10], fde: ['Farol dianteiro esquerdo', 3], fdd: ['Farol dianteiro direito', 3],
 lte: ['Lanterna traseira esquerda', 3], ltd: ['Lanterna traseira direita', 3], rete: ['Retrovisor esquerdo', 3], retd: ['Retrovisor direito', 3],
 rde: ['Roda dianteira esquerda', 5], rdd: ['Roda dianteira direita', 5], rte: ['Roda traseira esquerda', 5], rtd: ['Roda traseira direita', 5]
};
let carGeo = null, carRaioX = false;
function carGeometria() {
 if (carGeo) return carGeo;
 const G = [], face = function(k, q, tipo) { G.push({ k: k, q: q, tipo: tipo || '' }); };
 /* seções da carroceria: x, meia largura, linha de cintura, topo, meia largura do topo */
 const chave = [[0, .7, .78, .8, .55], [.2, .86, .9, .94, .66], [1.35, .93, 1.05, 1.1, .74], [2.05, .94, 1.08, 1.68, .66], [3.4, .94, 1.1, 1.7, .66], [4.1, .91, 1.12, 1.62, .64], [4.45, .82, 1.05, 1.1, .62]];
 const xs = [0, .08, .2, .45, .55, .7, .85, 1, 1.15, 1.25, 1.35, 1.6, 1.85, 2.05, 2.42, 2.75, 3.05, 3.2, 3.35, 3.5, 3.65, 3.8, 3.95, 4.1, 4.25, 4.45];
 const secao = function(x) {
  let i = 0; while (i < chave.length - 2 && x > chave[i + 1][0]) i++;
  const a = chave[i], b = chave[i + 1], t = (x - a[0]) / (b[0] - a[0]), v = [1, 2, 3, 4].map(function(j) { return a[j] + (b[j] - a[j]) * t; });
  let zb = .32; [.85, 3.65].forEach(function(c) { const d = Math.abs(x - c); if (d < .45) zb = Math.max(zb, .36 + Math.sqrt(.45 * .45 - d * d)); });
  const w = v[0], zc = v[1], zt = v[2], wt = v[3], meio = Math.max(zb + .03, .68);
  return [[w * .96, zb], [w, meio], [w * .98, Math.max(meio + .03, (meio + zc) / 2 + .08)], [w * .95, zc], [(w * .95 + wt) / 2 + .02, (zc + zt) / 2], [wt, zt], [wt * .55, zt + .05], [0, zt + .07]];
 };
 for (let i = 0; i < xs.length - 1; i++) {
  const x1 = xs[i], x2 = xs[i + 1], m = (x1 + x2) / 2, A = secao(x1), B = secao(x2);
  [-1, 1].forEach(function(s) {
   const E = s < 0, lado = function(e, d) { return E ? e : d; };
   for (let j = 0; j < 7; j++) {
    let k, tipo = '';
    if (m < .2) k = j === 2 ? lado('fde', 'fdd') : 'pcd';
    else if (j >= 5) { k = m < 1.35 ? 'capo' : m < 2.05 ? 'pbr' : m < 4.1 ? 'teto' : 'vtr'; if (k === 'pbr' || k === 'vtr') tipo = 'vidro'; }
    else if (m < 1.35) k = lado('ple', 'pld');
    else if (m < 3.2) { k = m < 2.42 ? lado('pde', 'pdd') : lado('pte', 'ptd'); if (j >= 3 && m > 1.6) tipo = 'vidro'; }
    else if (m < 4.1) { k = lado('lte2', 'ltd2'); if (j >= 3 && m < 3.95) tipo = 'vidro'; }
    else k = j < 2 ? 'pct' : j < 4 ? lado('lte', 'ltd') : 'tampa';
    if (k[0] === 'f') tipo = 'farol'; if (k === 'lte' || k === 'ltd') tipo = 'lanterna';
    face(k, [[x1, s * A[j][0], A[j][1]], [x2, s * B[j][0], B[j][1]], [x2, s * B[j + 1][0], B[j + 1][1]], [x1, s * A[j + 1][0], A[j + 1][1]]], tipo);
   }
  });
 }
 /* frente e traseira fechadas em faixas */
 [[0, 'pcd', 'grade'], [4.45, 'pct', 'tampa']].forEach(function(f) {
  const A = secao(f[0]);
  for (let j = 0; j < 7; j++) { const k = j >= 1 && j < 5 ? f[2] : j < 1 ? f[1] : f[0] ? 'tampa' : 'capo';
   face(k, [[f[0], -A[j][0], A[j][1]], [f[0], A[j][0], A[j][1]], [f[0], A[j + 1][0], A[j + 1][1]], [f[0], -A[j + 1][0], A[j + 1][1]]], k === 'grade' ? 'grade' : ''); }
 });
 const caixa = function(k, b, tipo) {
  const c = []; [b[4], b[5]].forEach(function(z) { c.push([b[0], b[2], z], [b[1], b[2], z], [b[1], b[3], z], [b[0], b[3], z]); });
  [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]].forEach(function(l) { face(k, l.map(function(i) { return c[i]; }), tipo); });
 };
 caixa('rete', [1.45, 1.62, -1.14, -.95, 1.05, 1.22]); caixa('retd', [1.45, 1.62, .95, 1.14, 1.05, 1.22]);
 caixa('', [.3, 4.3, -.72, .72, .32, .4], 'int'); caixa('', [.45, 1.15, -.42, .42, .45, .82], 'motor');
 [[1.9, -.4], [1.9, .4], [2.9, -.4], [2.9, .4]].forEach(function(p) { caixa('', [p[0], p[0] + .45, p[1] - .24, p[1] + .24, .42, .68], 'banco'); caixa('', [p[0] + .36, p[0] + .5, p[1] - .24, p[1] + .24, .68, 1.25], 'banco'); });
 [['rde', .85, -1], ['rdd', .85, 1], ['rte', 3.65, -1], ['rtd', 3.65, 1]].forEach(function(r) {
  for (let i = 0; i < 16; i++) {
   const p = function(raio, y, n) { const t = n * Math.PI / 8; return [r[1] + raio * Math.cos(t), r[2] * y, .39 + raio * Math.sin(t)]; };
   face(r[0], [p(.39, .76, i), p(.39, .98, i), p(.39, .98, i + 1), p(.39, .76, i + 1)], 'pneu');
   face(r[0], [p(.39, .98, i), p(.25, .99, i), p(.25, .99, i + 1), p(.39, .98, i + 1)], 'pneu');
   face(r[0], [p(.25, .99, i), p(.07, 1, i), p(.07, 1, i + 1), p(.25, .99, i + 1)], i % 3 ? 'aro' : 'pneu');
  }
 });
 return (carGeo = G);
}

/* aberturas e suporte */
function carTransformacoes() {
 const T = {}, G = carGeometria(); let cx = 0, linha = 0, fundo = 0;
 Object.keys(CAR_PECAS).forEach(function(k) {
  const e = carEstado(k), tipo = CAR_PECAS[k][2];
  if (e === 1 && tipo) {
   const esq = k === 'pde' || k === 'pte', ang = tipo === 'porta' ? (esq ? -1 : 1) * 1 : tipo === 'capo' ? .9 : 1.1;
   const hx = k[1] === 'd' ? 1.35 : 2.42, hy = esq ? -.93 : .93;
   T[k] = function(v) {
    const c = Math.cos(ang), s = Math.sin(ang);
    if (tipo === 'porta') { const x = v[0] - hx, y = v[1] - hy; return [hx + x * c - y * s, hy + x * s + y * c, v[2]]; }
    const ex = tipo === 'capo' ? 1.35 : 4.1, ez = tipo === 'capo' ? 1.12 : 1.65, x = v[0] - ex, z = v[2] - ez, sn = tipo === 'capo' ? s : -s;
    return [ex + x * c - z * sn, v[1], ez + x * sn + z * c];
   };
  }
  if (e === 2) {
   const min = [99, 99, 99], max = [-99, -99, -99];
   G.forEach(function(f) { if (f.k === k) f.q.forEach(function(v) { v.forEach(function(n, j) { min[j] = Math.min(min[j], n); max[j] = Math.max(max[j], n); }); }); });
   const gira = max[1] - min[1] > max[0] - min[0], lx = gira ? max[1] - min[1] : max[0] - min[0], ly = gira ? max[0] - min[0] : max[1] - min[1];
   if (cx + lx > 5) { cx = 0; linha += fundo + .3; fundo = 0; }
   const px = cx, py = 1.8 + linha; cx += lx + .3; fundo = Math.max(fundo, ly);
   T[k] = function(v) { return [px + (gira ? v[1] - min[1] : v[0] - min[0]), py + (gira ? v[0] - min[0] : v[1] - min[1]), v[2] - min[2] + .05]; };
  }
 });
 return { T: T, fim: 1.8 + linha + fundo };
}

function carSvg() {
 const a = carGiro * Math.PI / 180, s = Math.sqrt(1 - carInc * carInc), tr = carTransformacoes();
 const R = function(v) { const x = v[0] - 2.25, y = v[1]; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), v[2]]; };
 const cores = { vidro: '#9fd3ee', farol: '#fef3c7', lanterna: '#b91c1c', grade: '#111827', int: '#374151', motor: '#6b7280', banco: '#3f2a2a', pneu: '#111827', aro: '#d1d5db' };
 carFaces = carGeometria().map(function(f) {
  const m = tr.T[f.k] ? f.q.map(tr.T[f.k]) : f.q, r = m.map(R);
  const u = [0, 1, 2].map(function(j) { return r[2][j] - r[0][j]; }), w = [0, 1, 2].map(function(j) { return r[3][j] - r[1][j]; });
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(n[0], n[1], n[2]) || 1;
  return { k: f.k, tipo: f.tipo, base: f.q, cor: cores[f.tipo] || car.cor, luz: .45 * (1 - Math.abs(n[2] * .8 + n[1] * .5 - n[0] * .2) / L),
   d: r.reduce(function(t, v) { return t + v[1] * s + v[2] * carInc; }, 0) / 4, p: r.map(function(v) { return [v[0], v[1] * carInc - v[2] * s]; }) };
 }).sort(function(p, q) { return p.d - q.d; });
 const todos = [].concat(...carFaces.map(function(f) { return f.p; }));
 const lim = function(j, fn) { return fn.apply(null, todos.map(function(p) { return p[j]; })); };
 const x1 = lim(0, Math.min), x2 = lim(0, Math.max), y1 = lim(1, Math.min), y2 = lim(1, Math.max);
 const w = (x2 - x1 + .3) / carZoom, h = (y2 - y1 + .3) / carZoom;
 const pts = function(p) { return p.map(function(q) { return q[0].toFixed(3) + ',' + q[1].toFixed(3); }).join(' '); };
 const g = carFaces.map(function(f, i) {
  const sel = f.k && f.k === carSel;
  const estilo = carRaioX ? 'fill="' + (sel ? '#facc15' : '#f97316') + '" fill-opacity="' + (sel ? .35 : .05) + '" stroke="' + (f.tipo === 'int' || f.tipo === 'banco' || f.tipo === 'motor' ? '#ef4444' : '#fbbf24') + '" stroke-width=".006"'
   : 'fill="' + f.cor + '" stroke="' + (sel ? '#facc15' : f.cor) + '" stroke-width="' + (sel ? .018 : .006) + '"';
  return '<polygon data-f="' + i + '" points="' + pts(f.p) + '" ' + estilo + '/>'
   + (carRaioX ? '' : '<polygon points="' + pts(f.p) + '" fill="#000" opacity="' + Math.max(0, f.luz).toFixed(2) + '" pointer-events="none"/>')
   + car.am.map(function(m, n) {
    if (m.k !== f.k || f.base.map(String).join() !== m.face) return '';
    const q = [0, 1].map(function(j) { return m.w.reduce(function(t, v, c) { return t + v * f.p[c][j]; }, 0); });
    return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r=".07" fill="#facc15" stroke="#111827" stroke-width=".015"/><text x="' + q[0] + '" y="' + (q[1] + .035) + '" font-size=".09" text-anchor="middle">' + (n + 1) + '</text>';
   }).join('');
 }).join('');
 return '<svg id="carSvg" style="background:' + (carRaioX ? '#000' : 'var(--bg-2)') + '" viewBox="' + [(x1 + x2 - w) / 2, (y1 + y2 - h) / 2, w, h].join(' ') + '" role="img" aria-label="Carro em 3D">' + g + '</svg>';
}
function carAtualizar() { document.getElementById('carBox').innerHTML = carSvg(); }

/* peso de cada canto no ponto tocado (face dividida em dois triângulos) */
function carPesos(p, x, y) {
 for (const t of [[0, 1, 2], [0, 2, 3]]) {
  const A = p[t[0]], B = p[t[1]], C = p[t[2]], d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
  if (!d) continue;
  const u = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d, v = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d;
  if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) { const w = [0, 0, 0, 0]; w[t[0]] = u; w[t[1]] = v; w[t[2]] = 1 - u - v; return w; }
 }
 return [0.25, 0.25, 0.25, 0.25];
}
function carArrasta(ev) {
 ev.preventDefault();
 const alvo = ev.target.dataset.f, x0 = ev.clientX, y0 = ev.clientY, g0 = carGiro, i0 = carInc;
 let andou = false;
 const mover = function(e) {
  if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6) andou = true;
  if (andou) { carGiro = g0 + (e.clientX - x0) * 0.5; carInc = Math.min(0.98, Math.max(0.15, i0 + (e.clientY - y0) * 0.004)); carAtualizar(); }
 };
 const fim = function(e) {
  window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fim); window.removeEventListener('pointercancel', fim);
  const f = carFaces[alvo];
  if (andou || e.type !== 'pointerup' || !f || !f.k) return;
  carSel = f.k;
  if (carMarcar) {
   const svg = document.getElementById('carSvg'), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
   const q = pt.matrixTransform(svg.getScreenCTM().inverse());
   car.am.push({ k: f.k, face: f.base.map(String).join(), w: carPesos(f.p, q.x, q.y), nome: 'Amassado ' + (car.am.length + 1), g: 'Leve' });
   carSalvar();
  }
  carDesenhar();
 };
 window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fim); window.addEventListener('pointercancel', fim);
}
function carPor(k, e) {
 car.est[k] = e;
 if (e === 2) { if (car.paraf[k] === undefined) car.paraf[k] = CAR_PECAS[k][1]; } else delete car.paraf[k];
 carSalvar(); carDesenhar();
}
function carMontar() { abrirConfirmacao('Montar o carro inteiro? Os parafusos saem da caixa.', function() { car.est = {}; car.paraf = {}; carSalvar(); carDesenhar(); }); }
function carDesmontar() { Object.keys(CAR_PECAS).forEach(function(k) { if (CAR_PECAS[k][1]) { car.est[k] = 2; if (car.paraf[k] === undefined) car.paraf[k] = CAR_PECAS[k][1]; } }); carSalvar(); carDesenhar(); }
function carCampo(k, v) { car[k] = v; carSalvar(); carDesenhar(); }
function carParaf(k, v) { car.paraf[k] = Math.max(0, Number(v) || 0); carSalvar(); carDesenhar(); }
function carAm(i, k, v) { car.am[i][k] = v; carSalvar(); }
function carAmTirar(i) { car.am.splice(i, 1); carSalvar(); carDesenhar(); }
function carTrocar(i) { carBanco.atual = Number(i); car = carBanco.lista[i]; carSel = null; carSalvar(); carDesenhar(); }
function carNovo() { carBanco.lista.push(carNovoDado('Carro ' + (carBanco.lista.length + 1))); carTrocar(carBanco.lista.length - 1); }

function carDesenhar() {
 const bt = function(a, t, on) { return '<button type="button" class="el-btn' + (on ? ' on' : '') + '" onclick="' + a + '">' + t + '</button>'; };
 const op = function(v, t, at) { return '<option value="' + v + '"' + (String(v) === String(at) ? ' selected' : '') + '>' + lojaEsc(t) + '</option>'; };
 const p = CAR_PECAS[carSel];
 let h = '<div class="page-head"><div class="page-head-text"><h2>Carro 3D</h2></div>' + bt('carNovo()', '＋ Carro') + '</div>'
  + '<div class="el-grid"><div><div class="el-card"><div class="el-3"><label>Veículo<select onchange="carTrocar(this.value)">' + carBanco.lista.map(function(c, i) { return op(i, c.nome, carBanco.atual); }).join('') + '</select></label>'
  + '<label>Nome ou placa<input value="' + lojaEsc(car.nome) + '" onchange="carCampo(\'nome\',this.value)"></label><label>Cor<input type="color" value="' + car.cor + '" onchange="carCampo(\'cor\',this.value)"></label></div>'
  + '<div class="el-chips">' + bt('carMarcar=!carMarcar;carDesenhar()', '📍 Marcar amassado', carMarcar) + bt('carZoom=Math.min(3,carZoom*1.25);carAtualizar()', '＋') + bt('carZoom=Math.max(0.6,carZoom/1.25);carAtualizar()', '−') + bt('carRaioX=!carRaioX;carDesenhar()', 'Raio-X (malha)', carRaioX) + bt('carDesmontar()', 'Desmontar tudo') + bt('carMontar()', 'Montar tudo') + '</div>'
  + '<div id="carBox" onpointerdown="carArrasta(event)">' + carSvg() + '</div><p class="el-dica">' + (carMarcar ? 'Toque no local do amassado.' : 'Arraste para girar. Toque numa peça.') + '</p>'
  + '<label>Peça<select onchange="carSel=this.value;carDesenhar()">' + op('', 'Escolha', carSel || '') + Object.keys(CAR_PECAS).map(function(k) { return op(k, CAR_PECAS[k][0], carSel); }).join('') + '</select></label>'
  + (p && p[1] ? '<div class="el-chips">' + (p[2] ? bt('carPor(\'' + carSel + '\',1)', 'Abrir', carEstado(carSel) === 1) : '') + bt('carPor(\'' + carSel + '\',2)', 'Tirar e pôr no suporte', carEstado(carSel) === 2) + bt('carPor(\'' + carSel + '\',0)', p[2] ? 'Fechar / recolocar' : 'Recolocar') + '</div>' : '') + '</div></div><div>';
 const caixa = Object.keys(car.paraf);
 h += '<div class="el-card"><h3>Caixa de parafusos (' + caixa.reduce(function(t, k) { return t + car.paraf[k]; }, 0) + ')</h3>' + (caixa.map(function(k) {
  return '<div class="el-item"><label>' + CAR_PECAS[k][0] + '<input type="number" min="0" value="' + car.paraf[k] + '" onchange="carParaf(\'' + k + '\',this.value)"></label></div>';
 }).join('') || '<small>Vazia. Tire uma peça para guardar os parafusos aqui.</small>') + '</div>';
 h += '<div class="el-card"><h3>Amassados (' + car.am.length + ')</h3>' + (car.am.map(function(m, i) {
  return '<div class="el-item"><label>' + (i + 1) + ' · ' + CAR_PECAS[m.k][0] + '<input value="' + lojaEsc(m.nome) + '" onchange="carAm(' + i + ',\'nome\',this.value)"></label><select onchange="carAm(' + i + ',\'g\',this.value)">' + ['Leve', 'Médio', 'Grave'].map(function(g) { return op(g, g, m.g); }).join('') + '</select>' + bt('carAmTirar(' + i + ')', 'Excluir') + '</div>';
 }).join('') || '<small>Nenhum marcado.</small>') + '</div></div></div>';
 document.getElementById('carConteudo').innerHTML = h;
}
