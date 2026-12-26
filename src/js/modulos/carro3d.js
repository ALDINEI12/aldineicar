/* ===== Carro 3D: desmontagem, suporte, amassados e parafusos (salvo neste aparelho) ===== */
let carBanco = null, car = null, carSel = null, carGiro = 35, carInc = 0.45, carZoom = 1, carMarcar = false, carFaces = [];
/* caixa: [x1,x2,y1,y2,z1,z2,recuo da frente no topo,recuo atrás no topo,vidro] */
const CAR_PECAS = {
 pcd: ['Para-choque dianteiro', 8, [[-0.2, 0.15, -0.9, 0.9, 0.3, 0.68]]],
 pct: ['Para-choque traseiro', 8, [[4.25, 4.6, -0.9, 0.9, 0.3, 0.72]]],
 capo: ['Capô', 4, [[0.17, 1.33, -0.82, 0.82, 0.88, 0.96]], 'capo'],
 tampa: ['Tampa traseira', 4, [[3.57, 4.23, -0.82, 0.82, 0.93, 1.01]], 'tampa'],
 pde: ['Porta dianteira esquerda', 6, [[1.37, 2.38, -0.92, -0.84, 0.4, 0.95], [1.4, 2.35, -0.9, -0.86, 0.95, 1.42, 0.45, 0, 1]], 'porta'],
 pdd: ['Porta dianteira direita', 6, [[1.37, 2.38, 0.84, 0.92, 0.4, 0.95], [1.4, 2.35, 0.86, 0.9, 0.95, 1.42, 0.45, 0, 1]], 'porta'],
 pte: ['Porta traseira esquerda', 6, [[2.41, 3.4, -0.92, -0.84, 0.4, 0.95], [2.43, 3.38, -0.9, -0.86, 0.95, 1.42, 0, 0.35, 1]], 'porta'],
 ptd: ['Porta traseira direita', 6, [[2.41, 3.4, 0.84, 0.92, 0.4, 0.95], [2.43, 3.38, 0.86, 0.9, 0.95, 1.42, 0, 0.35, 1]], 'porta'],
 fde: ['Farol dianteiro esquerdo', 3, [[0.05, 0.17, -0.82, -0.45, 0.68, 0.87]], '', '#fde68a'],
 fdd: ['Farol dianteiro direito', 3, [[0.05, 0.17, 0.45, 0.82, 0.68, 0.87]], '', '#fde68a'],
 lte: ['Lanterna traseira esquerda', 3, [[4.23, 4.34, -0.84, -0.5, 0.73, 0.95]], '', '#b91c1c'],
 ltd: ['Lanterna traseira direita', 3, [[4.23, 4.34, 0.5, 0.84, 0.73, 0.95]], '', '#b91c1c'],
 ple: ['Para-lama esquerdo', 7, [[0.17, 1.34, -0.9, -0.83, 0.62, 0.88]]],
 pld: ['Para-lama direito', 7, [[0.17, 1.34, 0.83, 0.9, 0.62, 0.88]]],
 teto: ['Teto', 0, [[1.9, 3.05, -0.84, 0.84, 1.43, 1.5]]],
 lte2: ['Lateral traseira esquerda', 0, [[3.43, 4.22, -0.9, -0.83, 0.62, 0.93]]],
 ltd2: ['Lateral traseira direita', 0, [[3.43, 4.22, 0.83, 0.9, 0.62, 0.93]]]
};
function carNovoDado(nome) { return { nome: nome, cor: '#c8102e', est: {}, paraf: {}, am: [] }; }
function carSalvar() { try { localStorage.setItem('carro3d_' + usuarioAtualId, JSON.stringify(carBanco)); } catch (e) { mostrarToast('Não foi possível salvar neste aparelho.'); } }
function abrirCarro3D() {
 try { carBanco = JSON.parse(localStorage.getItem('carro3d_' + usuarioAtualId)); } catch (e) { carBanco = null; }
 if (!carBanco) carBanco = { atual: 0, lista: [carNovoDado('Carro 1')] };
 car = carBanco.lista[carBanco.atual]; carSel = null; carDesenhar();
}
function carEstado(k) { return car.est[k] || 0; } /* 0 no carro, 1 aberta, 2 no suporte */

/* leva um ponto da posição original para aberto ou suporte */
function carMove(k, v) {
 const e = carEstado(k), P = CAR_PECAS[k], b = P[2][0];
 let x = v[0], y = v[1], z = v[2];
 if (e === 1 && P[3] === 'porta') {
  const lado = b[2] < 0 ? -1 : 1, a = -lado * 1.0, dx = x - b[0], dy = y - lado * 0.88;
  return [b[0] + dx * Math.cos(a) - dy * Math.sin(a) * -1, lado * 0.88 - dx * Math.sin(a) + dy * Math.cos(a), z];
 }
 if (e === 1) {
  const eixo = P[3] === 'capo' ? b[1] : b[0], a = P[3] === 'capo' ? 0.9 : -0.9, dx = x - eixo, dz = z - b[4];
  return [eixo + dx * Math.cos(a) - dz * Math.sin(a), y, b[4] + dx * Math.sin(a) + dz * Math.cos(a)];
 }
 if (e === 2) {
  const i = Object.keys(CAR_PECAS).filter(function(n) { return carEstado(n) === 2; }).indexOf(k);
  const cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2, gira = b[3] - b[2] > b[1] - b[0] && !P[3];
  const dx = x - cx, dy = y - cy;
  return [(i % 4) * 1.45 + (gira ? dy * 0.7 : dx), 2.3 + Math.floor(i / 4) * 1.2 + (gira ? dx : dy), z - b[4] + 0.15];
 }
 return v;
}
function carCantos(b) {
 const x1 = b[0], x2 = b[1], f = b[6] || 0, t = b[7] || 0;
 return [[x1, b[2], b[4]], [x2, b[2], b[4]], [x2, b[3], b[4]], [x1, b[3], b[4]], [x1 + f, b[2], b[5]], [x2 - t, b[2], b[5]], [x2 - t, b[3], b[5]], [x1 + f, b[3], b[5]]];
}
const CAR_LADOS = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]];

function carSvg() {
 const a = carGiro * Math.PI / 180, s = Math.sqrt(1 - carInc * carInc);
 const R = function(v) { const x = v[0] - 2.2, y = v[1]; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), v[2]]; };
 const P = function(v) { const r = R(v); return [r[0], r[1] * carInc - r[2] * s]; };
 carFaces = [];
 const caixa = function(k, b, cor) {
  const base = carCantos(b), m = k ? base.map(function(v) { return carMove(k, v); }) : base, r = m.map(R);
  const meio = function(l) { return [0, 1, 2].map(function(j) { return l.reduce(function(t, v) { return t + v[j]; }, 0) / l.length; }); };
  const c = meio(r);
  CAR_LADOS.forEach(function(l) {
   const q = l.map(function(i) { return r[i]; }), f = meio(q);
   const u = [0, 1, 2].map(function(j) { return q[1][j] - q[0][j]; }), w = [0, 1, 2].map(function(j) { return q[3][j] - q[0][j]; });
   let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
   if (n[0] * (f[0] - c[0]) + n[1] * (f[1] - c[1]) + n[2] * (f[2] - c[2]) < 0) n = n.map(function(x) { return -x; });
   if (n[1] * s + n[2] * carInc <= 0) return;
   const luz = 0.35 * (1 - Math.max(0, (n[2] + n[1] * 0.6) / (Math.hypot(n[0], n[1], n[2]) || 1)));
   carFaces.push({ k: k, cor: cor, luz: Math.max(0, luz), d: f[1] * s + f[2] * carInc, p: l.map(function(i) { return P(m[i]); }), base: l.map(function(i) { return base[i]; }) });
  });
 };
 [[0.15, 4.25, -0.82, 0.82, 0.3, 0.42], [1.32, 1.4, -0.82, 0.82, 0.42, 0.95], [3.45, 3.55, -0.82, 0.82, 0.42, 0.95]].forEach(function(b) { caixa('', b, '#374151'); });
 caixa('', [0.4, 1.15, -0.45, 0.45, 0.42, 0.75], '#6b7280');
 [[1.85, -0.45], [1.85, 0.45], [2.85, -0.45], [2.85, 0.45]].forEach(function(p) { caixa('', [p[0], p[0] + 0.45, p[1] - 0.25, p[1] + 0.25, 0.42, 0.7], '#1f2937'); caixa('', [p[0] + 0.35, p[0] + 0.45, p[1] - 0.25, p[1] + 0.25, 0.7, 1.1], '#1f2937'); });
 Object.keys(CAR_PECAS).forEach(function(k) { CAR_PECAS[k][2].forEach(function(b) { caixa(k, b, b[8] ? '#bae6fd' : CAR_PECAS[k][4] || car.cor); }); });
 [0.78, 3.6].forEach(function(x) { [-0.86, 0.86].forEach(function(y) {
  const aro = function(r, off) { return Array.from({ length: 14 }, function(_, i) { return P([x + r * Math.cos(i * Math.PI / 7), y + off, 0.33 + r * Math.sin(i * Math.PI / 7)]); }); };
  const lado = y < 0 ? -0.09 : 0.09, d = R([x, y + lado, 0.33]);
  carFaces.push({ cor: '#111827', luz: 0, d: d[1] * s + d[2] * carInc, p: aro(0.33, lado) }, { cor: '#d1d5db', luz: 0, d: d[1] * s + d[2] * carInc + 0.01, p: aro(0.17, lado * 1.1) });
 }); });
 carFaces.sort(function(p, q) { return p.d - q.d; });
 const pts = function(p) { return p.map(function(q) { return q[0].toFixed(3) + ',' + q[1].toFixed(3); }).join(' '); };
 let g = carFaces.map(function(f, i) {
  return '<polygon data-f="' + i + '" points="' + pts(f.p) + '" fill="' + f.cor + '" stroke="' + (f.k && f.k === carSel ? '#facc15' : '#1f2937') + '" stroke-width="' + (f.k && f.k === carSel ? 0.035 : 0.008) + '"/>'
   + (f.luz ? '<polygon points="' + pts(f.p) + '" fill="#000" opacity="' + f.luz.toFixed(2) + '" pointer-events="none"/>' : '')
   + car.am.map(function(m, n) {
    if (m.k !== f.k || !f.base || f.base.map(String).join() !== m.face) return '';
    const q = [0, 1].map(function(j) { return m.w.reduce(function(t, w, c) { return t + w * f.p[c][j]; }, 0); });
    return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r=".07" fill="#facc15" stroke="#111827" stroke-width=".015"/><text x="' + q[0] + '" y="' + (q[1] + 0.035) + '" font-size=".09" text-anchor="middle" fill="#111827">' + (n + 1) + '</text>';
   }).join('');
 }).join('');
 const sup = Object.keys(CAR_PECAS).some(function(k) { return carEstado(k) === 2; }), w = 7 / carZoom, h = (sup ? 5.4 : 3.8) / carZoom;
 return '<svg id="carSvg" viewBox="' + [-w / 2, (sup ? 0.3 : -0.45) - h / 2, w, h].join(' ') + '" role="img" aria-label="Carro em 3D">' + g + '</svg>';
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
  + '<div class="el-chips">' + bt('carMarcar=!carMarcar;carDesenhar()', '📍 Marcar amassado', carMarcar) + bt('carZoom=Math.min(3,carZoom*1.25);carAtualizar()', '＋') + bt('carZoom=Math.max(0.6,carZoom/1.25);carAtualizar()', '−') + bt('carDesmontar()', 'Desmontar tudo') + bt('carMontar()', 'Montar tudo') + '</div>'
  + '<div id="carBox" onpointerdown="carArrasta(event)">' + carSvg() + '</div><p class="el-dica">' + (carMarcar ? 'Toque no local do amassado.' : 'Arraste para girar. Toque numa peça.') + '</p>'
  + '<label>Peça<select onchange="carSel=this.value;carDesenhar()">' + op('', 'Escolha', carSel || '') + Object.keys(CAR_PECAS).map(function(k) { return op(k, CAR_PECAS[k][0], carSel); }).join('') + '</select></label>'
  + (p && p[1] ? '<div class="el-chips">' + (p[3] ? bt('carPor(\'' + carSel + '\',1)', 'Abrir', carEstado(carSel) === 1) : '') + bt('carPor(\'' + carSel + '\',2)', 'Tirar e pôr no suporte', carEstado(carSel) === 2) + bt('carPor(\'' + carSel + '\',0)', p[3] ? 'Fechar / recolocar' : 'Recolocar') + '</div>' : '') + '</div></div><div>';
 const caixa = Object.keys(car.paraf);
 h += '<div class="el-card"><h3>Caixa de parafusos (' + caixa.reduce(function(t, k) { return t + car.paraf[k]; }, 0) + ')</h3>' + (caixa.map(function(k) {
  return '<div class="el-item"><label>' + CAR_PECAS[k][0] + '<input type="number" min="0" value="' + car.paraf[k] + '" onchange="carParaf(\'' + k + '\',this.value)"></label></div>';
 }).join('') || '<small>Vazia. Tire uma peça para guardar os parafusos aqui.</small>') + '</div>';
 h += '<div class="el-card"><h3>Amassados (' + car.am.length + ')</h3>' + (car.am.map(function(m, i) {
  return '<div class="el-item"><label>' + (i + 1) + ' · ' + CAR_PECAS[m.k][0] + '<input value="' + lojaEsc(m.nome) + '" onchange="carAm(' + i + ',\'nome\',this.value)"></label><select onchange="carAm(' + i + ',\'g\',this.value)">' + ['Leve', 'Médio', 'Grave'].map(function(g) { return op(g, g, m.g); }).join('') + '</select>' + bt('carAmTirar(' + i + ')', 'Excluir') + '</div>';
 }).join('') || '<small>Nenhum marcado.</small>') + '</div></div></div>';
 document.getElementById('carConteudo').innerHTML = h;
}
