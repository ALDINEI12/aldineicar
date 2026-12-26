/* ===== Projeto elétrico (só ramo Elétrica). Salvo neste aparelho (localStorage). ===== */
const ELE_CORES = ['#dc2626', '#2563eb', '#d97706', '#7c3aed', '#0891b2', '#db2777'];
const ELE_TIPOS = { luz: ['Iluminação', 1.5], tomada: ['Tomadas', 2.5], especifico: ['Chuveiro / específico', 2.5] };
/* cobre PVC 70 °C, 2 condutores carregados, eletroduto embutido (NBR 5410, método B1) */
const ELE_CABOS = [[1.5, 17.5], [2.5, 24], [4, 32], [6, 41], [10, 57], [16, 76], [25, 101]];
const ELE_DISJ = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100];
let ele = null, eleAtivo = 0, eleMoverQd = false;

let eleMoverComodo = -1;
function eleChave() { return 'eletrica_' + usuarioAtualId; }
function eleNovo() { return { larg: 10, comp: 8, pe: 2.8, qd: { x: 0.5, y: 0.5 }, circ: [] }; }
const ELE_PONTOS = { baixa: ['Tomada baixa (0,30 m)', 0.3], media: ['Tomada média (1,20 m)', 1.2], alta: ['Tomada alta (2,10 m)', 2.1], luz: ['Ponto de luz no teto', null], poste: ['Poste na área externa (3 m)', 3], emenda: ['Emenda (caixa de passagem)', null], interruptor: ['Interruptor (1,20 m)', 1.2] };
let eleTipoPonto = 'baixa', eleGiro = 35, eleInclina = 0.5, eleZoom = 1, eleSel = null, eleVerFios = true, eleCheia = false;

let eleSala2D = -1, eleInterior = false, eleOlhar = 0;
function eleTipoDe(c, p) { return p.t || (c.tipo === 'luz' ? 'luz' : 'baixa'); }
function eleAltura(c, p) {
 if (p.h !== undefined) return Math.min(ele.pe, p.h);
 if (p.t === 'poste') return ELE_PONTOS.poste[1];
 const t = p.t || (c.tipo === 'luz' ? 'luz' : 'baixa');
 return t === 'luz' || t === 'emenda' ? ele.pe : Math.min(ele.pe, ELE_PONTOS[t][1]);
}

/* cada ponto puxa o fio do anterior, ou de outro escolhido (p.de; -1 = quadro) */
let eleOrigem = null, eleAba = 'planta';
function elePai(c, n) { const d = c.pontos[n].de; return d === undefined ? n - 1 : d; }

/* um trecho por ponto: sobe na origem, anda pelo teto e desce no destino */
function eleCaminho(c) {
 return c.pontos.map(function(p, n) {
  const k = elePai(c, n), a = k < 0 ? ele.qd : c.pontos[k], h = k < 0 ? Math.min(1.5, ele.pe) : eleAltura(c, a);
  return [[a.x, a.y, h], [a.x, a.y, ele.pe], [p.x, a.y, ele.pe], [p.x, p.y, ele.pe], [p.x, p.y, eleAltura(c, p)]];
 });
}

/* eletrodutos: trechos de 0,5 m no teto; circuitos no mesmo trajeto dividem o conduíte */
function eleDutos() {
 const t = {};
 ele.circ.forEach(function(c, i) {
  eleCaminho(c).forEach(function(v) {
   for (let s = 1; s < 3; s++) {
    const a = v[s], b = v[s + 1], q = Math.round((Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1])) * 2);
    for (let k = 0; k < q; k++) {
     const P = function(j) { return [a[0] + (b[0] - a[0]) * j / q, a[1] + (b[1] - a[1]) * j / q]; };
     const u = P(k), w = P(k + 1), id = [u.join(), w.join()].sort().join('|');
     (t[id] = t[id] || { a: u, b: w, circ: new Set() }).circ.add(i);
    }
   }
  });
 });
 return Object.values(t).map(function(d) { const f = d.circ.size * 3; return { a: d.a, b: d.b, fios: f, mm: f <= 5 ? 20 : f <= 9 ? 25 : 32 }; });
}

/* emenda: ponto de onde o fio segue adiante */
function eleEmendas(c) { return c.pontos.map(function(p, n) { return c.pontos.filter(function(q, m) { return elePai(c, m) === n; }).length; }); }

function eleCalc(c) {
 let m = 0;
 eleCaminho(c).forEach(function(v) { v.reduce(function(a, b) { m += Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]); return b; }); });
 m = m * 1.1;
 const volts = c.ligacao === '127' ? 127 : 220;
 const amp = (Number(c.watts) || 0) / volts;
 let res = null;
 for (const [mm, cap] of ELE_CABOS) {
  if (mm < ELE_TIPOS[c.tipo][1]) continue;
  const dj = ELE_DISJ.find(function(d) { return d >= amp && d <= cap; });
  const queda = 2 * (m / 1.1) * amp * 0.0206 / mm / volts * 100;
  if (dj && queda <= 4) { res = { mm: mm, dj: dj, queda: queda }; break; }
 }
 const fios = c.ligacao === '220ff' ? [['Fase 1 (vermelho)', '#dc2626'], ['Fase 2 (preto)', '#111827'], ['Terra (verde)', '#16a34a']]
  : [['Fase (vermelho)', '#dc2626'], ['Neutro (azul-claro)', '#38bdf8'], ['Terra (verde)', '#16a34a']];
 return { m: Math.ceil(m), amp: amp, res: res, fios: fios, polos: c.ligacao === '220ff' ? 'bipolar' : 'monopolar' };
}

function eleMapa() {
 const L = ele.larg, C = ele.comp, z = ele.comodos[eleSala2D], r = (z ? Math.max(z.l, z.c) : Math.max(L, C)) / 45;
 let s = '<svg id="eleSvg" data-base="' + (z ? [z.x - r * 2, z.y - r * 2, z.l + r * 4, z.c + r * 4] : [-r * 1.8, -r * 1.8, L + r * 3.6, C + r * 3.6]) + '" style="touch-action:' + (eleZ > 1 ? 'none' : 'pan-y') + '" viewBox="' + eleViewBox((z ? [z.x - r * 2, z.y - r * 2, z.l + r * 4, z.c + r * 4] : [-r * 1.8, -r * 1.8, L + r * 3.6, C + r * 3.6])) + '" onpointerdown="elePlanta(event)" class="arrumando-' + eleArrumando + '" role="img" aria-label="Planta com os circuitos">';
 if (ele.fundo) s += '<image href="' + lojaEsc(ele.fundo) + '" x="0" y="0" width="' + L + '" height="' + C + '" preserveAspectRatio="none" opacity=".55"/>';
 for (let x = 1; x < L; x++) s += '<line class="el-grade" x1="' + x + '" y1="0" x2="' + x + '" y2="' + C + '"/>';
 for (let y = 1; y < C; y++) s += '<line class="el-grade" x1="0" y1="' + y + '" x2="' + L + '" y2="' + y + '"/>';
 (ele.comodos || []).forEach(function(k) {
  s += '<rect class="el-sala" x="' + k.x + '" y="' + k.y + '" width="' + k.l + '" height="' + k.c + '"/><text class="el-n" x="' + (k.x + k.l / 2) + '" y="' + (k.y + k.c / 2) + '" font-size="' + r * 1.2 + '">' + lojaEsc(k.nome) + '</text>';
 });
 eleDutos().forEach(function(d) {
  s += '<line class="el-duto" x1="' + d.a[0] + '" y1="' + d.a[1] + '" x2="' + d.b[0] + '" y2="' + d.b[1] + '" stroke-width="' + r * d.mm / 17 + '"/>';
 });
 ele.circ.forEach(function(c, i) {
  const cor = ELE_CORES[i % ELE_CORES.length], o = (i - (ele.circ.length - 1) / 2) * r * 0.3, em = eleEmendas(c);
  eleCaminho(c).forEach(function(v) {
   s += '<polyline transform="translate(' + o + ' ' + o + ')" points="' + v.map(function(q) { return q[0] + ',' + q[1]; }).join(' ') + '" fill="none" stroke="' + cor + '" stroke-linejoin="round" stroke-width="' + r / (i === eleAtivo ? 3 : 5) + '"/>';
  });
  c.pontos.forEach(function(p, n) {
   const sel = i === eleAtivo && eleOrigem === n;
   s += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + cor + '"' + (sel ? ' stroke="#facc15" stroke-width="' + r / 2 + '"' : '') + '/><text x="' + p.x + '" y="' + (p.y + r * 0.45) + '" font-size="' + r * 1.2 + '">' + (p.t === 'emenda' ? 'E' : p.t === 'interruptor' ? 'I' : n + 1) + '</text>';
   if (em[n]) s += '<circle cx="' + (p.x + r) + '" cy="' + (p.y - r) + '" r="' + r * 0.55 + '" fill="#facc15" stroke="#111827" stroke-width="' + r / 7 + '"/>';
  });
 });
 s += '<rect x="' + (ele.qd.x - r * 1.4) + '" y="' + (ele.qd.y - r * 1.4) + '" width="' + r * 2.8 + '" height="' + r * 2.8 + '" fill="#111827"/><text x="' + ele.qd.x + '" y="' + (ele.qd.y + r * 0.45) + '" font-size="' + r * 1.3 + '">QD</text>';
 return s + '</svg>';
}

function eleComodosCard() {
 return '<div class="el-card"><h3>Cômodos</h3>' + ele.comodos.map(function(r, i) {
  const pts = ele.circ.reduce(function(t, c) { return t + c.pontos.filter(function(p) { return p.x >= r.x && p.x <= r.x + r.l && p.y >= r.y && p.y <= r.y + r.c; }).length; }, 0);
  const n = function(k, t) { return '<label>' + t + '<input type="number" min="1" step="0.5" value="' + r[k] + '" onchange="eleComodoCampo(' + i + ',\'' + k + '\',this.value)"></label>'; };
  return '<div class="el-item"><div class="el-3"><label>Nome<input value="' + lojaEsc(r.nome) + '" onchange="eleComodoCampo(' + i + ',\'nome\',this.value)"></label>' + n('l', 'Largura (m)') + n('c', 'Compr. (m)') + '</div>'
   + '<small>' + pts + ' ponto(s) neste cômodo</small><div class="el-chips"><button type="button" class="el-btn" onclick="eleTirarComodo(' + i + ')">Remover</button></div></div>';
 }).join('') + '<button type="button" class="el-btn" onclick="eleAddComodo()">＋ Cômodo</button></div>';
}

/* a planta cresce sozinha para caber todos os cômodos */
function eleAjustarPlanta() {
 ele.comodos.forEach(function(r) { ele.larg = Math.max(ele.larg, r.x + r.l); ele.comp = Math.max(ele.comp, r.y + r.c); });
}
function eleAddComodo() {
 const ult = ele.comodos[ele.comodos.length - 1];
 let x = ult ? ult.x + ult.l : 0, y = ult ? ult.y : 0;
 if (x + 3 > ele.larg && ult) { x = 0; y = Math.max.apply(null, ele.comodos.map(function(r) { return r.y + r.c; })); }
 ele.comodos.push({ nome: 'Cômodo ' + (ele.comodos.length + 1), x: x, y: y, l: 3, c: 3 });
 eleAjustarPlanta(); eleMudou();
}
function eleComodoCampo(i, k, v) {
 ele.comodos[i][k] = k === 'nome' ? v : Math.min(50, Math.max(1, Number(v) || 1));
 eleAjustarPlanta(); eleMudou();
}
function elePosicionar(i) { eleAba = 'planta'; eleMoverComodo = i; eleMoverQd = false; eleDesenhar(); document.getElementById('eleSvg').scrollIntoView({ block: 'center' }); }
function eleTirarComodo(i) { abrirConfirmacao('Remover este cômodo? Os pontos continuam na planta.', function() { ele.comodos.splice(i, 1); eleMoverComodo = -1; eleMudou(); }); }

let eleSoCirc = -1, eleSoSala = -1, elePan = [0, 0];
const eleDentro = function(p, r) { return p.x >= r.x && p.x <= r.x + r.l && p.y >= r.y && p.y <= r.y + r.c; };
function ele3D() {
 if (eleInterior && ele.comodos[eleSoSala]) return ele3DDentro(ele.comodos[eleSoSala]);
 const sala = ele.comodos[eleSoSala], L = sala ? sala.l : ele.larg, C = sala ? sala.c : ele.comp, H = ele.pe, ox = sala ? sala.x : 0, oy = sala ? sala.y : 0, a = eleGiro * Math.PI / 180;
 const P = function(x, y, z) {
  const dx = x - ox - L / 2, dy = y - oy - C / 2;
  return [dx * Math.cos(a) - dy * Math.sin(a), (dx * Math.sin(a) + dy * Math.cos(a)) * eleInclina - z * Math.sqrt(1 - eleInclina * eleInclina)];
 };
 const d = function(v) { return v.map(function(q) { return P(q[0], q[1], q[2]).map(function(n) { return n.toFixed(2); }).join(','); }).join(' '); };
 const raio = Math.hypot(L, C) / 2, u = raio / 32;
 const linha = function(v, cor, esp, extra) { return '<polyline points="' + d(v) + '" fill="none" stroke="' + cor + '" stroke-width="' + esp + '"' + (extra || '') + '/>'; };
 const cantos = [[ox, oy], [ox + L, oy], [ox + L, oy + C], [ox, oy + C]];
 const em = function(z) { return cantos.concat([cantos[0]]).map(function(q) { return [q[0], q[1], z]; }); };
 let g = '<polygon class="el-piso" points="' + d(em(0)) + '"/>' + linha(em(H), '#94a3b8', u / 4)
  + cantos.map(function(q) { return linha([[q[0], q[1], 0], [q[0], q[1], H]], '#94a3b8', u / 4); }).join('');
 ele.comodos.forEach(function(k) {
  if (sala && k !== sala) return;
  const q = [[k.x, k.y], [k.x + k.l, k.y], [k.x + k.l, k.y + k.c], [k.x, k.y + k.c]];
  const volta = function(z) { return q.concat([q[0]]).map(function(t) { return [t[0], t[1], z]; }); };
  g += '<polygon data-sala="' + ele.comodos.indexOf(k) + '" points="' + d(volta(0)) + '" fill="transparent" style="cursor:zoom-in"/>';
  g += linha(volta(0), '#475569', u / 3) + linha(volta(H), '#94a3b8', u / 4) + q.map(function(t) { return linha([[t[0], t[1], 0], [t[0], t[1], H]], '#94a3b8', u / 4); }).join('');
  const m = P(k.x + k.l / 2, k.y + k.c / 2, 0);
  g += '<text class="el-n" x="' + m[0] + '" y="' + m[1] + '" font-size="' + u * 2 + '">' + lojaEsc(k.nome) + '</text>';
 });
 eleDutos().forEach(function(t) {
  if (sala && !eleDentro({ x: (t.a[0] + t.b[0]) / 2, y: (t.a[1] + t.b[1]) / 2 }, sala)) return;
  g += linha([[t.a[0], t.a[1], H], [t.b[0], t.b[1], H]], '#cbd5e1', u * t.mm / 10, ' stroke-linecap="round"');
 });
 ele.circ.forEach(function(c, i) {
  if (!c.pontos.length || (eleSoCirc >= 0 && i !== eleSoCirc) || (sala && !c.pontos.some(function(p) { return eleDentro(p, sala); }))) return;
  const desvio = (i - (ele.circ.length - 1) / 2) * u * 1.6;
  g += '<g transform="translate(' + desvio + ',' + desvio / 2 + ')">';
  const v = eleCaminho(c), cor = ELE_CORES[i % ELE_CORES.length];
  if (!eleVerFios) {} else if (i === eleAtivo) {
   /* circuito escolhido: os três fios lado a lado, com as cores reais */
   eleCalc(c).fios.forEach(function(f, k) {
    g += '<g transform="translate(' + (k - 1) * u * 0.8 + ',0)">' + v.map(function(t) { return linha(t, f[1], u * 0.55); }).join('') + '</g>';
   });
  } else g += v.map(function(t) { return linha(t, cor, u / 2, ' opacity=".55"'); }).join('');
  g += '</g>';
  c.pontos.forEach(function(p, n) {
   if (sala && !eleDentro(p, sala)) return;
   const h = eleAltura(c, p), q = P(p.x, p.y, h), luz = eleTipoDe(c, p) === 'luz', poste = p.t === 'poste', sel = eleSel === i + ',' + n;
   if (poste) g += linha([[p.x, p.y, 0], [p.x, p.y, h]], '#57534e', u);
   if (!luz && !poste) {
    const t = P(p.x, p.y, H);
    g += '<rect x="' + (t[0] - u) + '" y="' + (t[1] - u * 0.6) + '" width="' + u * 2 + '" height="' + u * 1.2 + '" fill="#92400e"/>';
   }
   g += '<g data-p="' + i + ',' + n + '" style="cursor:pointer">'
    + (sel ? '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + u * 3.6 + '" fill="#facc15" opacity=".45"/>' : '')
    + (luz ? '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + u * 2 + '" fill="#facc15" stroke="' + cor + '" stroke-width="' + u / 2 + '"/>'
     : '<rect x="' + (q[0] - u * 2) + '" y="' + (q[1] - u * 1.6) + '" width="' + u * 4 + '" height="' + u * 3.2 + '" rx="' + u / 2 + '" fill="#fff" stroke="' + cor + '" stroke-width="' + u / 2 + '"/>')
    + '<text class="el-n" x="' + q[0] + '" y="' + (q[1] + u * 0.6) + '" font-size="' + u * 1.7 + '">' + eleSigla(i, n) + '</text>' + (p.st ? '<circle cx="' + (q[0] + u * 2) + '" cy="' + (q[1] - u * 1.6) + '" r="' + u + '" fill="' + ELE_STATUS_COR[p.st] + '"/>' : '') + '</g>';
  });
 });
 const q = P(ele.qd.x, ele.qd.y, Math.min(1.5, H));
 g += '<rect x="' + (q[0] - u * 2.2) + '" y="' + (q[1] - u * 2.8) + '" width="' + u * 4.4 + '" height="' + u * 5.6 + '" fill="#111827"/><text x="' + q[0] + '" y="' + (q[1] + u * 0.8) + '" font-size="' + u * 2.2 + '">QD</text>';
 const m = (raio + u * 3) / eleZoom;
 const alt = 2 * m * eleInclina + H / eleZoom, centro = -H * Math.sqrt(1 - eleInclina * eleInclina) / 2;
 return '<svg id="ele3d" viewBox="' + [-m + elePan[0] * 2 * m, centro - alt / 2 + elePan[1] * alt, 2 * m, alt].join(' ') + '" role="img" aria-label="Vista 3D">' + g + '</svg>';
}

/* T = tomada, L = luz. A numeração é única em todo o projeto. */
function eleSigla(i, n) {
 const luz = function(c, p) { const t = eleTipoDe(c, p); return t === 'luz' ? 'L' : t === 'emenda' ? 'E' : t === 'interruptor' ? 'I' : t === 'poste' ? 'P' : 'T'; };
 const eu = luz(ele.circ[i], ele.circ[i].pontos[n]);
 let k = 0;
 for (let a = 0; a <= i; a++) {
  const c = ele.circ[a], fim = a === i ? n + 1 : c.pontos.length;
  for (let b = 0; b < fim; b++) if (luz(c, c.pontos[b]) === eu) k++;
 }
 return eu + k;
}

function eleInfo() {
 if (!eleSel && eleInterior) return '<label>Ao tocar na parede, teto ou piso, colocar<select onchange="eleTipoPonto=this.value">' + eleOpcoes(Object.keys(ELE_PONTOS).filter(function(k) { return k !== 'poste'; }).map(function(k) { return [k, ELE_PONTOS[k][0]]; }), eleTipoPonto) + '</select></label><small>Circuito: ' + lojaEsc((ele.circ[eleAtivo] || { nome: 'crie um na aba Planta' }).nome) + '. Toque num ponto para editar.</small>';
 if (!eleSel) return 'Arraste para girar e inclinar. Toque em um ponto para ver onde ele fica.';
 const [i, n] = eleSel.split(',').map(Number), c = ele.circ[i], p = c && c.pontos[n];
 if (!p) return '';
 const sala = ele.comodos.find(function(r) { return p.x >= r.x && p.x <= r.x + r.l && p.y >= r.y && p.y <= r.y + r.c; });
 const h = eleAltura(c, p), num = function(v) { return String(Math.round(v * 100) / 100).replace('.', ','); };
 return ele3DPainel(c, p) + '<b>' + eleSigla(i, n) + ' · ' + ({ L: 'Ponto de luz', P: 'Poste', E: 'Emenda', I: 'Interruptor', T: 'Tomada / interruptor' })[eleSigla(i, n)[0]] + '</b><br>' + lojaEsc((sala ? sala.nome : 'Fora dos cômodos') + ' · ' + c.nome)
  + '<br>Altura ' + num(h) + ' m · ' + num(p.x) + ' m da esquerda · ' + num(p.y) + ' m do topo da planta<br><label>Andamento<select onchange="eleStatus(this.value)">' + ELE_STATUS.map(function(t, k) { return '<option value="' + k + '"' + (k === (p.st || 0) ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>';
}

function ele3DAtualizar() {
 document.getElementById('ele3dNav').innerHTML = eleNav();
 document.getElementById('ele3dBox').innerHTML = ele3D();
 document.getElementById('ele3dInfo').innerHTML = eleInfo();
}

const eleDedos = new Map();
/* um dedo gira; dois dedos ampliam e arrastam */
function ele3DArrasta(ev) {
 ev.preventDefault();
 eleDedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
 if (eleDedos.size > 1) return;
 const alvo = ev.target.closest('[data-p], [data-sala]'), x0 = ev.clientX, y0 = ev.clientY, g0 = eleGiro, t0 = eleInclina, o0 = eleOlhar;
 let andou = false, antes = null;
 const mover = function(e) {
  if (!eleDedos.has(e.pointerId)) return;
  eleDedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (eleDedos.size > 1) {
   const [a, b] = Array.from(eleDedos.values());
   const agora = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
   if (antes) {
    const larg = document.getElementById('ele3dBox').clientWidth;
    eleZoom = Math.min(6, Math.max(0.6, eleZoom * agora.d / (antes.d || agora.d)));
    elePan = [elePan[0] - (agora.x - antes.x) / larg, elePan[1] - (agora.y - antes.y) / larg];
    ele3DAtualizar();
   }
   antes = agora; andou = true; return;
  }
  if (antes) return;
  if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6) andou = true;
  if (!andou) return;
  if (eleInterior) { eleGiro = g0 - (e.clientX - x0) * 0.3; eleOlhar = Math.min(0.8, Math.max(-0.8, o0 + (e.clientY - y0) * 0.004)); ele3DAtualizar(); return; }
  eleGiro = g0 + (e.clientX - x0) * 0.5;
  eleInclina = Math.min(1, Math.max(0.15, t0 + (e.clientY - y0) * 0.004));
  ele3DAtualizar();
 };
 const soltar = function(e) {
  eleDedos.delete(e.pointerId);
  if (eleDedos.size) return;
  window.removeEventListener('pointermove', mover);
  window.removeEventListener('pointerup', soltar);
  window.removeEventListener('pointercancel', soltar);
  if (!andou && e.type === 'pointerup') { if (eleInterior) return eleToque3D(alvo, e); if (alvo && alvo.dataset.sala !== undefined && eleSoSala < 0) { eleSoSala = Number(alvo.dataset.sala); eleZoom = 1; elePan = [0, 0]; eleSel = null; }
   else eleSel = alvo && alvo.dataset.p ? alvo.dataset.p : null;
   ele3DAtualizar(); }
 };
 window.addEventListener('pointermove', mover);
 window.addEventListener('pointerup', soltar);
 window.addEventListener('pointercancel', soltar);
}
function eleFiltro(tipo, v) {
 if (tipo === 'c') eleSoCirc = Number(v); else eleSoSala = Number(v);
 elePan = [0, 0]; eleSel = null; ele3DAtualizar();
}
function eleSelect(tipo, rotulo, lista, atual) {
 return '<label>' + rotulo + '<select onchange="eleFiltro(\'' + tipo + '\',this.value)"><option value="-1">Todos</option>' + lista.map(function(x, i) { return '<option value="' + i + '"' + (i === atual ? ' selected' : '') + '>' + lojaEsc(x.nome) + '</option>'; }).join('') + '</select></label>';
}

function eleVista(q) {
 if (q === 'cima') { eleGiro = 0; eleInclina = 1; }
 else if (q === 'frente') { eleGiro = 0; eleInclina = 0.15; }
 else if (q === '3d') { eleGiro = 35; eleInclina = 0.5; eleZoom = 1; elePan = [0, 0]; }
 else if (q === 'mais') eleZoom = Math.min(6, eleZoom * 1.25);
 else if (q === 'menos') eleZoom = Math.max(0.6, eleZoom / 1.25);
 else if (q === 'fios') eleVerFios = !eleVerFios;
 else if (q === 'cheia') { eleCheia = !eleCheia; const cd = document.getElementById('ele3dCard');
  cd.classList.toggle('el-cheia', eleCheia);
  /* popover coloca a tela cheia por cima dos menus */
  if (cd.showPopover) {
   if (eleCheia) { cd.setAttribute('popover', 'manual'); cd.showPopover(); }
   else { cd.hidePopover(); cd.removeAttribute('popover'); }
  }
 }
 ele3DAtualizar();
}

function ele3DCard() {
 const bt = function(q, t) { return '<button type="button" class="el-btn" onclick="eleVista(\'' + q + '\')">' + t + '</button>'; };
 return '<div class="el-card' + (eleCheia ? ' el-cheia' : '') + '" id="ele3dCard"><h3>Mapa em 3D</h3>'
  + '<div class="el-chips">' + bt('3d', '3D') + bt('cima', 'De cima') + bt('frente', 'De frente') + bt('mais', '＋') + bt('menos', '−') + bt('fios', 'Fios') + bt('cheia', 'Tela cheia') + '</div>'
  + '<div class="el-3">' + eleSelect('c', 'Ver circuito', ele.circ, eleSoCirc) + eleSelect('s', 'Ver cômodo', ele.comodos, eleSoSala) + '</div>'
  + '<div id="ele3dNav" class="el-chips">' + eleNav() + '</div>'
  + '<div id="ele3dBox" onpointerdown="ele3DArrasta(event)">' + ele3D() + '</div><p id="ele3dInfo" aria-live="polite">' + eleInfo() + '</p>'
  + '<small>L = luz · T = tomada ou interruptor · marrom = caixa no teto · QD = quadro</small></div>';
}

/* frente do quadro: cada fase no seu disjuntor, neutros e terras nas barras */
function eleQuadro() {
 const n = ele.circ.length;
 if (!n) return '<small>Adicione um circuito.</small>';
 const W = Math.max(4, n) * 70 + 20;
 let s = '<svg viewBox="0 0 ' + W + ' 250" style="width:100%;max-width:' + W * 1.4 + 'px" role="img" aria-label="Quadro de disjuntores"><rect width="' + W + '" height="250" rx="10" fill="#e5e7eb"/>'
  + '<rect x="10" y="14" width="' + (W - 20) + '" height="14" fill="#38bdf8"/><text x="' + W / 2 + '" y="25" class="el-n">BARRA DE NEUTRO</text>'
  + '<rect x="10" y="36" width="' + (W - 20) + '" height="14" fill="#16a34a"/><text x="' + W / 2 + '" y="47">BARRA DE TERRA</text>';
 ele.circ.forEach(function(c, i) {
  const k = eleCalc(c), x = 45 + i * 70, cor = ELE_CORES[i % ELE_CORES.length], ff = c.ligacao === '220ff';
  const fio = function(dx, y1, y2, f) { return '<path d="M' + (x + dx) + ' ' + y1 + 'V' + y2 + '" stroke="' + f + '" stroke-width="5"/>'; };
  if (!ff) s += fio(20, 28, 250, '#38bdf8');
  s += fio(28, 50, 250, '#16a34a') + fio(-8, 185, 250, '#dc2626') + (ff ? fio(8, 185, 250, '#111827') : '')
   + '<rect x="' + (x - 18) + '" y="90" width="36" height="96" rx="4" fill="#fff" stroke="' + cor + '" stroke-width="3"/><rect x="' + (x - 8) + '" y="112" width="16" height="30" rx="3" fill="#111827"/>'
   + '<text class="el-n" x="' + x + '" y="107">' + (k.res ? k.res.dj + ' A' : '!') + '</text><text class="el-n" x="' + x + '" y="163">D' + (i + 1) + '</text><text class="el-n" x="' + x + '" y="178">' + (ff ? '2P' : '1P') + '</text>';
 });
 return s + '</svg>';
}

function eleDesenhar() {
 eleCheia = false;
 const num = function(k, t) { return '<label>' + t + '<input type="number" min="2" step="0.1" value="' + ele[k] + '" onchange="eleMedida(\'' + k + '\',this.value)"></label>'; };
 const c = ele.circ[eleAtivo];
 let h = '<div class="page-head"><div class="page-head-text"><h2>Projeto elétrico</h2></div><button type="button" class="el-btn el-pri" onclick="eleAddCircuito()">＋ Circuito</button></div>'
  + eleProjetosCard() + eleAvisosCard() + '<div class="el-grid"><div><div class="el-card"><div class="el-3">' + num('larg', 'Largura (m)') + num('comp', 'Comprimento (m)') + num('pe', 'Pé-direito (m)') + '</div>'
  + '<div class="el-chips">' + ele.circ.map(function(x, i) { return '<button type="button" class="el-btn' + (i === eleAtivo ? ' on' : '') + '" onclick="eleEscolher(' + i + ')"><i style="background:' + ELE_CORES[i % ELE_CORES.length] + '"></i>' + lojaEsc(x.nome) + '</button>'; }).join('') + '</div>'
  + '<p class="el-dica">' + (eleMoverComodo >= 0 ? 'Toque onde fica o canto superior esquerdo do cômodo.' : eleMoverQd ? 'Toque na planta para colocar o quadro.' : c ? eleOrigem !== null ? 'O próximo ponto vai sair ' + (eleOrigem < 0 ? 'do quadro' : 'do ponto ' + (eleOrigem + 1)) + '. Toque onde ele fica.' : 'Toque para marcar pontos. Toque num ponto para editar ou puxar dele, ou no meio do fio para emendar.' : 'Toque em ＋ Circuito para começar.') + '</p>'
  + '<label>Próximo ponto<select onchange="eleTipoPonto=this.value">' + Object.keys(ELE_PONTOS).map(function(k) { return '<option value="' + k + '"' + (k === eleTipoPonto ? ' selected' : '') + '>' + ELE_PONTOS[k][0] + '</option>'; }).join('') + '</select></label>'
  + (ele.comodos.length ? '<div class="el-chips">' + [{ nome: 'Planta toda' }].concat(ele.comodos).map(function(k, i) { return '<button type="button" class="el-btn' + (i - 1 === eleSala2D ? ' on' : '') + '" onclick="eleAbrirSala(' + (i - 1) + ')">' + lojaEsc(k.nome) + '</button>'; }).join('') + '</div>' : '')
  + eleProntosHtml() + (eleArrumando ? '<p class="el-dica">Arraste o cômodo com o dedo. Ele encosta sozinho no vizinho. Toque em ✔ Pronto para voltar a marcar pontos.</p>' : '')
  + eleAssistente() + eleMapa() + elePainel()
  + '<div class="el-chips"><button type="button" class="el-btn" onclick="eleMoverQuadro()">Mover quadro</button><button type="button" class="el-btn" onclick="eleDesfazer()">Desfazer ponto</button></div></div>'
  + eleComodosCard()
  + ele3DCard()
  + eleExtrasCard()
  + '<div class="el-card"><h3>Chegada nos disjuntores</h3>' + eleQuadro() + '</div>' + eleQd3Card() + '</div><div>';
 if (c) {
  const op = function(v, t, atual) { return '<option value="' + v + '"' + (v === atual ? ' selected' : '') + '>' + t + '</option>'; };
  h += '<div class="el-card"><label>Nome<input value="' + lojaEsc(c.nome) + '" onchange="eleCampo(\'nome\',this.value)"></label>'
   + '<label>Tipo<select onchange="eleCampo(\'tipo\',this.value)">' + Object.keys(ELE_TIPOS).map(function(k) { return op(k, ELE_TIPOS[k][0], c.tipo); }).join('') + '</select></label>'
   + '<label>Ligação<select onchange="eleCampo(\'ligacao\',this.value)">' + op('127', '127 V (fase e neutro)', c.ligacao) + op('220', '220 V (fase e neutro)', c.ligacao) + op('220ff', '220 V (duas fases)', c.ligacao) + '</select></label>'
   + '<label>Potência total (W)<input type="number" min="0" value="' + c.watts + '" onchange="eleCampo(\'watts\',this.value)"></label>'
   + '<button type="button" class="el-btn" onclick="eleExcluir()">Excluir circuito</button></div>';
 }
 h += '<div class="el-card"><h3>Quadro e materiais</h3>' + (ele.circ.map(function(x, i) {
  const k = eleCalc(x);
  return '<div class="el-item"><b style="color:' + ELE_CORES[i % ELE_CORES.length] + '">' + lojaEsc(x.nome) + '</b>'
   + (k.res ? '<span>Disjuntor ' + k.res.dj + ' A ' + k.polos + ' · cabo ' + String(k.res.mm).replace('.', ',') + ' mm² · queda ' + k.res.queda.toFixed(1).replace('.', ',') + '%</span>'
     + k.fios.map(function(f) { return '<small><i style="background:' + f[1] + '"></i>' + f[0] + ': ' + k.m + ' m</small>'; }).join('')
    : '<span>Carga alta demais para esta tabela. Divida o circuito.</span>') + '</div>';
 }).join('') || '<small>Nenhum circuito.</small>')
  + '<button type="button" class="el-btn el-pri" onclick="eleEnviar()">Enviar lista no WhatsApp</button></div>'
  + '<p class="el-dica">Estimativa para orçamento. Não inclui retornos de interruptor, agrupamento de cabos, temperatura, disjuntor geral, DR nem DPS. O eletricista responsável deve conferir pela NBR 5410; banheiro, cozinha, área de serviço e área externa exigem DR. O projeto fica salvo só neste aparelho.</p></div></div>';
 document.getElementById('eleConteudo').innerHTML = h;
 eleOrganizar();
}

/* separa os cartões em abas */
const ELE_ABAS = [['planta', 'Planta'], ['comodos', 'Cômodos'], ['3d', '3D'], ['quadro', 'Quadro'], ['obra', 'Obra e preços']];
function eleOrganizar() {
 const raiz = document.getElementById('eleConteudo'), grade = raiz.querySelector('.el-grid');
 const cards = Array.from(raiz.querySelectorAll('.el-card'));
 const nav = document.createElement('nav'); nav.className = 'el-abas';
 const corpo = document.createElement('div'); corpo.className = 'el-corpo'; corpo.dataset.aba = eleAba;
 ELE_ABAS.forEach(function(a) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = a[1]; b.className = a[0] === eleAba ? 'on' : '';
  b.onclick = function() { eleAba = a[0]; eleDesenhar(); };
  nav.appendChild(b);
 });
 cards.forEach(function(k) {
  const t = (k.querySelector('h3') || {}).textContent || '';
  k.dataset.g = k.querySelector('#eleSvg') ? 'planta' : k.id === 'ele3dCard' ? '3d' : t === 'Cômodos' ? 'comodos'
   : /disjuntores|Quadro e/.test(t) ? 'quadro' : k.querySelector('[onchange^="eleCampo"]') ? 'planta' : 'obra';
  corpo.appendChild(k);
 });
 grade.replaceWith(nav, corpo);
 const cd = raiz.querySelector('#eleSvg').closest('.el-card');
 if (eleGrande) { cd.classList.add('el-cheia'); if (cd.showPopover) { cd.setAttribute('popover', 'manual'); cd.showPopover(); } }
}

function eleMudou() { eleSel = null; eleSalvar(); eleDesenhar(); }
let eleMovendo = false, eleQdGiro = 25;
/* grava a origem de cada ponto antes de inserir ou excluir */
function eleFixar(c) { c.pontos.forEach(function(p, n) { p.de = elePai(c, n); }); }
function eleMeio(v) { return Math.round(v * 2) / 2; }

function eleToque(ev) {
 if (eleArrumando) return;
 const svg = document.getElementById('eleSvg'), pt = svg.createSVGPoint();
 pt.x = ev.clientX; pt.y = ev.clientY;
 const q = pt.matrixTransform(svg.getScreenCTM().inverse());
 const p = { x: eleMeio(Math.min(ele.larg, Math.max(0, q.x))), y: eleMeio(Math.min(ele.comp, Math.max(0, q.y))) };
 if (eleMoverComodo >= 0) { const r = ele.comodos[eleMoverComodo]; r.x = p.x; r.y = p.y; eleMoverComodo = -1; eleAjustarPlanta(); return eleMudou(); }
 if (eleMoverQd) { ele.qd = p; eleMoverQd = false; return eleMudou(); }
 let c = ele.circ[eleAtivo];
 if (!c) return;
 if (eleMovendo && c.pontos[eleOrigem]) { Object.assign(c.pontos[eleOrigem], p); eleMovendo = false; return eleMudou(); }
 const perto = function(a) { return Math.hypot(a.x - q.x, a.y - q.y) < 0.35; };
 const ordem = [eleAtivo].concat(ele.circ.map(function(x, i) { return i; }).filter(function(i) { return i !== eleAtivo; }));
 for (const i of ordem) {
  const k = ele.circ[i].pontos.findIndex(perto);
  if (k >= 0) { eleAtivo = i; eleOrigem = k; return eleDesenhar(); }
 }
 if (c.pontos.length && perto(ele.qd)) { eleOrigem = -1; return eleDesenhar(); }
 /* toque no meio do fio: cria uma emenda ali */
 for (const i of ordem) {
  const v = eleCaminho(ele.circ[i]);
  for (let n = 0; n < v.length; n++) for (let t = 1; t < 3; t++) {
   const a = v[n][t], b = v[n][t + 1], x = Math.min(Math.max(q.x, Math.min(a[0], b[0])), Math.max(a[0], b[0])), y = Math.min(Math.max(q.y, Math.min(a[1], b[1])), Math.max(a[1], b[1]));
   if (Math.hypot(x - q.x, y - q.y) > 0.3) continue;
   c = ele.circ[i]; eleFixar(c);
   c.pontos.push({ x: eleMeio(x), y: eleMeio(y), t: 'emenda', de: c.pontos[n].de });
   c.pontos[n].de = c.pontos.length - 1;
   eleAtivo = i; eleOrigem = c.pontos.length - 1; return eleMudou();
  }
 }
 eleFixar(c);
 let ult = c.pontos.length - 1;
 while (ult >= 0 && c.pontos[ult].t === 'emenda') ult--;
 p.t = eleTipoPonto === 'emenda' ? 'emenda' : eleTipoPonto;
 p.de = eleOrigem !== null && (eleOrigem < 0 || c.pontos[eleOrigem]) ? eleOrigem : ult;
 eleOrigem = null; c.pontos.push(p); eleMudou();
}

function eleRemoverPonto() {
 const c = ele.circ[eleAtivo], n = eleOrigem;
 if (!c || !c.pontos[n]) return;
 eleFixar(c);
 const pai = c.pontos[n].de;
 c.pontos.forEach(function(p) { if (p.de === n) p.de = pai; });
 c.pontos.splice(n, 1);
 c.pontos.forEach(function(p) { if (p.de > n) p.de--; });
 eleOrigem = null; eleMovendo = false; eleMudou();
}
function eleTrocarTipo(v) { const p = ele.circ[eleAtivo].pontos[eleOrigem]; delete p.h; p.t = v; eleMudou(); }
function eleSoltar() { eleOrigem = null; eleMovendo = false; eleDesenhar(); }
function eleIrEditar(i, n) { eleAba = 'planta'; eleAtivo = i; eleOrigem = n; eleSala2D = -1; eleDesenhar(); document.getElementById('eleSvg').scrollIntoView({ block: 'center' }); }

function eleOpcoes(lista, atual) { return lista.map(function(o) { return '<option value="' + o[0] + '"' + (o[0] === atual ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
function eleBt(acao, texto) { return '<button type="button" class="el-btn" onclick="' + acao + '">' + texto + '</button>'; }

/* edição do ponto tocado e do cômodo aberto, junto da planta */
function elePainel() {
 const c = ele.circ[eleAtivo], p = c && c.pontos[eleOrigem], r = ele.comodos[eleSala2D];
 let h = '';
 if (p) h += '<div class="el-painel"><b>' + eleSigla(eleAtivo, eleOrigem) + ' · ' + lojaEsc(c.nome) + '</b><label>Tipo<select onchange="eleTrocarTipo(this.value)">' + eleOpcoes(Object.keys(ELE_PONTOS).map(function(k) { return [k, ELE_PONTOS[k][0]]; }), eleTipoDe(c, p)) + '</select></label>'
  + '<small>' + (eleMovendo ? 'Toque no novo lugar.' : 'O próximo toque na planta puxa o fio daqui.') + '</small><div class="el-chips">' + eleBt('eleMovendo=true;eleDesenhar()', 'Mover') + eleBt('eleRemoverPonto()', 'Excluir ponto') + eleBt('eleSoltar()', 'Fechar') + '</div></div>';
 if (r) {
  const campo = function(k, t, tipo) { return '<label>' + t + '<input type="' + tipo + '" step="0.5" value="' + lojaEsc(String(r[k])) + '" onchange="eleComodoCampo(' + eleSala2D + ',\'' + k + '\',this.value)"></label>'; };
  h += '<div class="el-painel"><div class="el-3">' + campo('nome', 'Nome', 'text') + campo('l', 'Largura (m)', 'number') + campo('c', 'Compr. (m)', 'number') + '</div><div class="el-chips">' + eleBt('elePosicionar(' + eleSala2D + ')', 'Mover cômodo') + eleBt('eleTirarComodo(' + eleSala2D + ')', 'Excluir cômodo') + '</div></div>';
 }
 return h;
}

const ELE_DTIPOS = { mono: ['Monopolar', 1], bi: ['Bipolar', 2], tri: ['Tripolar', 3], geral: ['Geral', 3], dr: ['DR', 2], dps: ['DPS', 1], outro: ['Outro', 1] };
function eleDisjCircuitos() {
 return ele.circ.map(function(c) { const k = eleCalc(c); return { nome: c.nome, tipo: c.ligacao === '220ff' ? 'bi' : 'mono', amp: k.res ? k.res.dj : 0, auto: true }; });
}
function eleDisj() { return ele.disj || eleDisjCircuitos(); }
function eleDisjEditar(i, k, v) { ele.disj = eleDisj(); ele.disj[i][k] = k === 'amp' ? Math.max(0, Number(v) || 0) : v; eleMudou(); }
function eleDisjNovo() { ele.disj = eleDisj(); ele.disj.push({ nome: 'Disjuntor ' + (ele.disj.length + 1), tipo: 'mono', amp: 20 }); eleMudou(); }
function eleDisjTirar(i) { ele.disj = eleDisj(); ele.disj.splice(i, 1); eleMudou(); }
function eleDisjPuxar() { ele.disj = eleDisjCircuitos().concat(eleDisj().filter(function(d) { return !d.auto; })); eleMudou(); }
function eleQdGirar(v) { eleQdGiro = Number(v); document.getElementById('eleQd3').innerHTML = eleQd3(); }

function eleQd3() {
 const l = eleDisj(), mod = 46;
 const W = Math.max(6, l.reduce(function(t, d) { return t + ELE_DTIPOS[d.tipo][1]; }, 0)) * mod + 30;
 const a = eleQdGiro * Math.PI / 180;
 const P = function(x, y, z) { const dx = x - W / 2; return (dx * Math.cos(a) + z * Math.sin(a)).toFixed(1) + ',' + (y - z * 0.35 + dx * Math.sin(a) * 0.12).toFixed(1); };
 const face = function(v, cor) { return '<polygon points="' + v.map(function(q) { return P(q[0], q[1], q[2]); }).join(' ') + '" fill="' + cor + '" stroke="#475569"/>'; };
 const bloco = function(x, y, z, w, h, d, f, lado) {
  const lx = a > 0 ? x : x + w;
  return face([[lx, y, z], [lx, y, z + d], [lx, y + h, z + d], [lx, y + h, z]], lado) + face([[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d]], lado)
   + face([[x, y, z + d], [x + w, y, z + d], [x + w, y + h, z + d], [x, y + h, z + d]], f);
 };
 let s = bloco(0, 0, -20, W, 220, 20, '#d1d5db', '#9ca3af') + bloco(8, 100, 0, W - 16, 22, 6, '#94a3b8', '#64748b');
 let x = 15; const itens = l.map(function(d, i) { const w = ELE_DTIPOS[d.tipo][1] * mod; const it = { d: d, i: i, x: x, w: w - 3 }; x += w; return it; });
 if (a > 0) itens.reverse();
 itens.forEach(function(it) {
  const d = it.d, m = it.x + it.w / 2, txt = function(y, z, t, tam) { const q = P(m, y, z).split(','); return '<text class="el-n" x="' + q[0] + '" y="' + q[1] + '" font-size="' + tam + '">' + lojaEsc(t) + '</text>'; };
  s += bloco(it.x, 55, 6, it.w, 115, 34, '#fff', '#cbd5e1') + bloco(it.x + it.w * 0.2, 98, 40, it.w * 0.6, 24, 16, d.tipo === 'dr' ? '#2563eb' : d.tipo === 'dps' ? '#16a34a' : '#111827', '#334155')
   + txt(80, 40, d.amp ? d.amp + ' A' : '-', 13) + txt(148, 40, ELE_DTIPOS[d.tipo][0].slice(0, it.w > mod ? 9 : 4), 10) + txt(190 + (it.i % 2) * 16, 0, d.nome.slice(0, 10), 10);
 });
 const meia = W * 0.62;
 return '<svg viewBox="' + [-meia, -30, meia * 2, 280].join(' ') + '" style="width:100%;min-width:' + Math.min(W, 900) * 0.8 + 'px" role="img" aria-label="Quadro em 3D">' + s + '</svg>';
}

function eleQd3Card() {
 return '<div class="el-card"><h3>Quadro em 3D e disjuntores</h3><div style="overflow-x:auto" id="eleQd3">' + eleQd3() + '</div><label>Girar<input type="range" min="-45" max="45" value="' + eleQdGiro + '" oninput="eleQdGirar(this.value)"></label>'
  + eleDisj().map(function(d, i) {
   const em = function(k) { return ' onchange="eleDisjEditar(' + i + ',\'' + k + '\',this.value)"'; };
   return '<div class="el-item"><div class="el-3"><label>Nome<input value="' + lojaEsc(d.nome) + '"' + em('nome') + '></label><label>Tipo<select' + em('tipo') + '>' + eleOpcoes(Object.keys(ELE_DTIPOS).map(function(k) { return [k, ELE_DTIPOS[k][0]]; }), d.tipo) + '</select></label><label>Corrente (A)<input type="number" min="0" value="' + d.amp + '"' + em('amp') + '></label></div>' + eleBt('eleDisjTirar(' + i + ')', 'Excluir') + '</div>';
  }).join('') + '<div class="el-chips">' + eleBt('eleDisjNovo()', '＋ Disjuntor') + eleBt('eleDisjPuxar()', 'Atualizar pelos circuitos') + '</div></div>';
}

function eleAddCircuito() {
 ele.circ.push({ nome: 'Circuito ' + (ele.circ.length + 1), tipo: 'tomada', ligacao: '127', watts: 1000, pontos: [] });
 eleAtivo = ele.circ.length - 1; eleTipoPonto = 'baixa'; eleMudou();
}
function eleEscolher(i) { eleOrigem = null; eleAtivo = i; eleDesenhar(); }
function eleCampo(k, v) { ele.circ[eleAtivo][k] = k === 'watts' ? Math.max(0, Number(v) || 0) : v; eleMudou(); }
function eleMedida(k, v) {
 ele[k] = Math.min(100, Math.max(2, Number(v) || 2));
 [ele.qd].concat(...ele.circ.map(function(c) { return c.pontos; })).forEach(function(p) { p.x = Math.min(p.x, ele.larg); p.y = Math.min(p.y, ele.comp); });
 eleAjustarPlanta(); eleMudou();
}
function eleMoverQuadro() { eleMoverComodo = -1; eleMoverQd = true; eleDesenhar(); }
function eleDesfazer() { eleOrigem = null; if (ele.circ[eleAtivo]) { ele.circ[eleAtivo].pontos.pop(); eleMudou(); } }
function eleExcluir() { abrirConfirmacao('Excluir este circuito?', function() { ele.circ.splice(eleAtivo, 1); eleAtivo = 0; eleMudou(); }); }
function eleEnviar() {
 const linhas = ele.circ.map(function(c) {
  const k = eleCalc(c);
  return c.nome + (k.res ? ': disjuntor ' + k.res.dj + ' A ' + k.polos + ', cabo ' + k.res.mm + ' mm²\n' + k.fios.map(function(f) { return '  ' + f[0] + ': ' + k.m + ' m'; }).join('\n') : ': dividir circuito');
 });
 window.open('https://wa.me/?text=' + encodeURIComponent('Lista elétrica (estimativa, conferir antes de comprar)\n\n' + linhas.join('\n')), '_blank');
}

const ELE_PRONTOS = [['Sala', 4, 4], ['Quarto', 3, 3], ['Cozinha', 3, 3], ['Banheiro', 2, 1.5], ['Área de serviço', 2, 2], ['Garagem', 3, 5]];
let eleArrumando = false;
function eleArrumar() { eleArrumando = !eleArrumando; eleSala2D = -1; eleMoverQd = false; eleDesenhar(); }
function eleAddPronto(k) {
 const [nome, l, c] = ELE_PRONTOS[k], iguais = ele.comodos.filter(function(r) { return r.nome.indexOf(nome) === 0; }).length;
 /* primeiro lugar livre, de cima para baixo e da esquerda para a direita */
 const largura = Math.max(ele.larg, l);
 let x = 0, y = 0;
 const ocupado = function() { return ele.comodos.some(function(r) { return x < r.x + r.l && x + l > r.x && y < r.y + r.c && y + c > r.y; }); };
 while (ocupado()) { x += 0.5; if (x + l > largura) { x = 0; y += 0.5; } }
 ele.comodos.push({ nome: iguais ? nome + ' ' + (iguais + 1) : nome, x: x, y: y, l: l, c: c });
 eleSala2D = -1; eleArrumando = true; eleAjustarPlanta(); eleMudou();
}
function eleProntosHtml() {
 return '<div class="el-chips">' + ELE_PRONTOS.map(function(k, i) { return '<button type="button" class="el-btn" onclick="eleAddPronto(' + i + ')">＋ ' + k[0] + '</button>'; }).join('')
  + (ele.comodos.length ? '<button type="button" class="el-btn' + (eleArrumando ? ' el-pri' : '') + '" onclick="eleArrumar()">' + (eleArrumando ? '✔ Pronto' : '✥ Arrastar cômodos') + '</button>' : '') + '</div>';
}
/* encosta na borda vizinha quando chega perto */
function eleIma(v, tam, bordas) {
 let melhor = Math.round(v * 2) / 2, dist = 0.45;
 bordas.forEach(function(b) { [b, b - tam].forEach(function(alvo) { if (Math.abs(alvo - v) < dist) { dist = Math.abs(alvo - v); melhor = alvo; } }); });
 return Math.max(0, melhor);
}
function eleArrasta(ev) {
 if (!eleArrumando) return;
 const svg = document.getElementById('eleSvg'), matriz = svg.getScreenCTM().inverse();
 const ponto = function(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(matriz); };
 const ini = ponto(ev);
 let r = null;
 ele.comodos.forEach(function(k) { if (eleDentro(ini, k)) r = k; });
 if (!r) return;
 ev.preventDefault();
 const x0 = r.x, y0 = r.y, outros = ele.comodos.filter(function(k) { return k !== r; });
 /* os pontos (e o quadro) que estão dentro vão junto */
 const junto = [ele.qd].concat(...ele.circ.map(function(c) { return c.pontos; })).filter(function(p) { return eleDentro(p, r); }).map(function(p) { return { p: p, x: p.x, y: p.y }; });
 const mover = function(e) {
  const q = ponto(e);
  r.x = eleIma(Math.min(ele.larg, x0 + q.x - ini.x), r.l, [0].concat(...outros.map(function(k) { return [k.x, k.x + k.l]; })));
  r.y = eleIma(Math.min(ele.comp, y0 + q.y - ini.y), r.c, [0].concat(...outros.map(function(k) { return [k.y, k.y + k.c]; })));
  junto.forEach(function(j) { j.p.x = j.x + r.x - x0; j.p.y = j.y + r.y - y0; });
  const novo = document.createElement('div'); novo.innerHTML = eleMapa();
  const atual = document.getElementById('eleSvg'); atual.innerHTML = novo.firstChild.innerHTML;
 };
 const soltar = function() {
  window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar);
  eleAjustarPlanta(); eleMudou();
 };
 window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
}

function eleAbrirSala(i) { eleArrumando = false;  eleSala2D = i; eleMoverQd = false; eleMoverComodo = -1; eleDesenhar(); }
function eleNav() {
 const k = ele.comodos[eleSoSala];
 if (!k) return '<small>Toque no piso de um cômodo para aproximar.</small>';
 const bt = function(f, t) { return '<button type="button" class="el-btn" onclick="' + f + '()">' + t + '</button>'; };
 return '<b>' + lojaEsc(k.nome) + '</b>' + (eleInterior ? bt('eleSairInterior', 'Ver por fora') + '<small>Arraste para olhar em volta.</small>' : bt('eleEntrar', 'Entrar no cômodo')) + bt('eleCasaToda', 'Casa toda');
}
function eleEntrar() { eleInterior = true; eleOlhar = 0; eleGiro = 0; ele3DAtualizar(); }
function eleSairInterior() { eleInterior = false; eleGiro = 35; ele3DAtualizar(); }
function eleCasaToda() { eleInterior = false; eleSoSala = -1; eleGiro = 35; eleZoom = 1; elePan = [0, 0]; ele3DAtualizar(); }

/* vista de quem está em pé no meio do cômodo */
function ele3DDentro(k) {
 const H = ele.pe, a = eleGiro * Math.PI / 180, olho = Math.min(1.6, H - 0.3), f = 0.6 * Math.min(3, Math.max(0.8, eleZoom));
 /* a pessoa fica encostada atrás, para ver a parede da frente inteira */
 const cx = k.x + k.l / 2 - Math.sin(a) * k.l * 0.45, cy = k.y + k.c / 2 + Math.cos(a) * k.c * 0.45;
 const cam = function(x, y, z) {
  const rx = x - cx, ry = y - cy, rz = z - olho, lado = rx * Math.cos(a) + ry * Math.sin(a), frente = rx * Math.sin(a) - ry * Math.cos(a);
  return [lado, frente * Math.cos(eleOlhar) + rz * Math.sin(eleOlhar), rz * Math.cos(eleOlhar) - frente * Math.sin(eleOlhar)];
 };
 const tela = function(v) { return [f * v[0] / v[1], -f * v[2] / v[1]]; };
 /* corta o que fica atrás de quem olha */
 const reta = function(p, q, cor, esp) {
  let v = cam(p[0], p[1], p[2]), w = cam(q[0], q[1], q[2]);
  if (v[1] < 0.1 && w[1] < 0.1) return '';
  const corta = function(m, n) { const t = (0.1 - m[1]) / (n[1] - m[1]); return [m[0] + (n[0] - m[0]) * t, 0.1, m[2] + (n[2] - m[2]) * t]; };
  if (v[1] < 0.1) v = corta(v, w); else if (w[1] < 0.1) w = corta(w, v);
  const s = tela(v), e = tela(w);
  return '<line x1="' + s[0] + '" y1="' + s[1] + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="' + cor + '" stroke-width="' + esp + '" stroke-linecap="round"/>';
 };
 const x1 = k.x, x2 = k.x + k.l, y1 = k.y, y2 = k.y + k.c;
 let g = '';
 for (let x = x1 + 0.5; x < x2; x += 0.5) g += reta([x, y1, 0], [x, y2, 0], '#cbd5e1', 0.003);
 for (let y = y1 + 0.5; y < y2; y += 0.5) g += reta([x1, y, 0], [x2, y, 0], '#cbd5e1', 0.003);
 [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].forEach(function(c, i, l) {
  const n = l[(i + 1) % 4];
  g += reta([c[0], c[1], 0], [n[0], n[1], 0], '#475569', 0.008) + reta([c[0], c[1], H], [n[0], n[1], H], '#475569', 0.008) + reta([c[0], c[1], 0], [c[0], c[1], H], '#475569', 0.008);
 });
 let pontos = '';
 ele.circ.forEach(function(c, i) {
  if (!c.pontos.length || (eleSoCirc >= 0 && i !== eleSoCirc)) return;
  const cor = ELE_CORES[i % ELE_CORES.length], v = eleCaminho(c);
  if (eleVerFios) v.forEach(function(v) { for (let j = 1; j < v.length; j++) {
   if (eleDentro({ x: (v[j][0] + v[j - 1][0]) / 2, y: (v[j][1] + v[j - 1][1]) / 2 }, k)) g += reta(v[j - 1], v[j], cor, 0.012);
  } });
  c.pontos.forEach(function(p, n) {
   if (!eleDentro(p, k)) return;
   const m = cam(p.x, p.y, eleAltura(c, p));
   if (m[1] < 0.15) return;
   const q = tela(m), t = Math.min(0.13, 0.2 * f / m[1]), luz = eleTipoDe(c, p) === 'luz';
   pontos += '<g data-p="' + i + ',' + n + '" style="cursor:pointer"><rect x="' + (q[0] - t) + '" y="' + (q[1] - t) + '" width="' + t * 2 + '" height="' + t * 2 + '" rx="' + (luz ? t : t / 4) + '" fill="' + (luz ? '#facc15' : '#fff') + '" stroke="' + cor + '" stroke-width="' + t / 4 + '"/><text class="el-n" x="' + q[0] + '" y="' + (q[1] + t * 0.3) + '" font-size="' + t * 0.85 + '">' + eleSigla(i, n) + '</text></g>';
  });
 });
 if (eleDentro(ele.qd, k)) {
  const m = cam(ele.qd.x, ele.qd.y, Math.min(1.5, H));
  if (m[1] >= 0.15) { const q = tela(m); pontos += '<rect x="' + (q[0] - 0.07) + '" y="' + (q[1] - 0.09) + '" width="0.14" height="0.18" fill="#111827"/><text x="' + q[0] + '" y="' + (q[1] + 0.025) + '" font-size="0.07">QD</text>'; }
 }
 return '<svg id="ele3d" viewBox="-1 -0.85 2 1.7" role="img" aria-label="Vista de dentro do cômodo">' + g + pontos + '</svg>';
}

let eleMover3 = false;
function ele3DSalvar() { eleSalvar(); ele3DAtualizar(); }
function ele3DPainel(c, p) {
 const tipos = Object.keys(ELE_PONTOS).map(function(k) { return [k, ELE_PONTOS[k][0]]; });
 return '<div class="el-painel"><label>Tipo<select onchange="ele3DAcao(\'tipo\',this.value)">' + eleOpcoes(tipos, eleTipoDe(c, p)) + '</select></label><small>'
  + (eleMover3 ? 'Toque no novo lugar.' : eleInterior ? 'Toque na parede, teto ou piso para puxar o fio daqui.' : 'Entre no cômodo para mover ou puxar com um toque.') + '</small><div class="el-chips">'
  + eleBt('ele3DAcao(\'sobe\')', '▲ Subir 10 cm') + eleBt('ele3DAcao(\'desce\')', '▼ Descer 10 cm') + (eleInterior ? eleBt('ele3DAcao(\'mover\')', 'Mover') : '')
  + eleBt('ele3DAcao(\'excluir\')', 'Excluir') + eleBt('ele3DAcao(\'fechar\')', 'Fechar') + '</div></div>';
}
function ele3DAcao(a, v) {
 if (!eleSel) return;
 const [i, n] = eleSel.split(',').map(Number), c = ele.circ[i], p = c.pontos[n];
 if (a === 'fechar') { eleSel = null; eleMover3 = false; return ele3DAtualizar(); }
 if (a === 'mover') { eleMover3 = true; return ele3DAtualizar(); }
 if (a === 'tipo') { delete p.h; p.t = v; }
 if (a === 'sobe' || a === 'desce') p.h = Math.round(Math.min(ele.pe, Math.max(0, eleAltura(c, p) + (a === 'sobe' ? 0.1 : -0.1))) * 100) / 100;
 if (a === 'excluir') {
  abrirConfirmacao('Excluir este ponto?', function() {
   eleFixar(c);
   const pai = c.pontos[n].de;
   c.pontos.forEach(function(q) { if (q.de === n) q.de = pai; });
   c.pontos.splice(n, 1);
   c.pontos.forEach(function(q) { if (q.de > n) q.de--; });
   eleSel = null; eleOrigem = null; ele3DSalvar();
  });
  return;
 }
 ele3DSalvar();
}

/* lança um raio do olho até a parede, o teto ou o piso tocado (mesma câmera da vista interna) */
function eleAlvo3D(ev) {
 const k = ele.comodos[eleSoSala], svg = document.getElementById('ele3d'), pt = svg.createSVGPoint();
 pt.x = ev.clientX; pt.y = ev.clientY;
 const q = pt.matrixTransform(svg.getScreenCTM().inverse());
 const a = eleGiro * Math.PI / 180, olho = Math.min(1.6, ele.pe - 0.3), f = 0.6 * Math.min(3, Math.max(0.8, eleZoom));
 const o = [k.x + k.l / 2 - Math.sin(a) * k.l * 0.45, k.y + k.c / 2 + Math.cos(a) * k.c * 0.45, olho];
 const lado = q.x / f, z = -q.y / f, frente = Math.cos(eleOlhar) - z * Math.sin(eleOlhar);
 const d = [lado * Math.cos(a) + frente * Math.sin(a), lado * Math.sin(a) - frente * Math.cos(a), Math.sin(eleOlhar) + z * Math.cos(eleOlhar)];
 const min = [k.x, k.y, 0], max = [k.x + k.l, k.y + k.c, ele.pe];
 let t = Infinity;
 d.forEach(function(v, j) { if (Math.abs(v) > 1e-6) t = Math.min(t, ((v > 0 ? max[j] : min[j]) - o[j]) / v); });
 const r = o.map(function(v, j) { return Math.round(Math.min(max[j], Math.max(min[j], v + d[j] * t)) * 20) / 20; });
 return { x: r[0], y: r[1], h: r[2] };
}

function eleToque3D(alvo, ev) {
 if (alvo && alvo.dataset.p) {
  eleSel = alvo.dataset.p; eleMover3 = false;
  eleAtivo = Number(eleSel.split(',')[0]);
  return ele3DAtualizar();
 }
 const c = ele.circ[eleAtivo];
 if (!c) return;
 const alvo3 = eleAlvo3D(ev), sel = eleSel ? Number(eleSel.split(',')[1]) : null;
 const teto = alvo3.h >= ele.pe - 0.05;
 if (eleMover3 && sel !== null) {
  const p = c.pontos[sel], t = eleTipoDe(c, p);
  Object.assign(p, alvo3);
  if (t !== 'emenda') p.t = teto ? 'luz' : t === 'luz' || t === 'poste' ? 'baixa' : t;
  eleMover3 = false; return ele3DSalvar();
 }
 eleFixar(c);
 let ult = c.pontos.length - 1;
 while (ult >= 0 && c.pontos[ult].t === 'emenda') ult--;
 alvo3.t = eleTipoPonto === 'emenda' ? 'emenda' : teto ? 'luz' : eleTipoPonto === 'luz' || eleTipoPonto === 'poste' ? 'baixa' : eleTipoPonto;
 alvo3.de = sel !== null ? sel : ult;
 c.pontos.push(alvo3);
 eleSel = eleAtivo + ',' + (c.pontos.length - 1);
 ele3DSalvar();
}
/* planta: arrastar move, dois dedos ampliam, só um toque parado marca ponto */
let eleZ = 1, eleC = [0, 0], eleGrande = false, eleMsg = '';
const eleDedos2 = new Map(); let eleGesto = false;
function eleViewBox(b) { const w = b[2] / eleZ, h = b[3] / eleZ; return [b[0] + (b[2] - w) / 2 + eleC[0], b[1] + (b[3] - h) / 2 + eleC[1], w, h].join(' '); }
function eleZoomPlanta(f) {
 eleZ = Math.min(8, Math.max(1, eleZ * f)); if (eleZ === 1) eleC = [0, 0];
 const s = document.getElementById('eleSvg'); if (!s) return;
 s.setAttribute('viewBox', eleViewBox(s.dataset.base.split(',').map(Number))); s.style.touchAction = eleZ > 1 ? 'none' : 'pan-y';
}
function elePlanta(ev) {
 if (eleArrumando) return eleArrasta(ev);
 if (!eleDedos2.size) eleGesto = false;
 eleDedos2.set(ev.pointerId, [ev.clientX, ev.clientY]);
 if (eleDedos2.size > 1) { eleGesto = true; return; }
 const x0 = ev.clientX, y0 = ev.clientY;
 const dist = function() { const v = Array.from(eleDedos2.values()); return Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); };
 const mover = function(e) {
  const a = eleDedos2.get(e.pointerId); if (!a) return;
  const d0 = eleDedos2.size > 1 ? dist() : 0;
  eleDedos2.set(e.pointerId, [e.clientX, e.clientY]);
  if (Math.hypot(e.clientX - x0, e.clientY - y0) > 8) eleGesto = true;
  if (d0) return eleZoomPlanta(dist() / d0);
  if (eleGesto && eleZ > 1) { const k = document.getElementById('eleSvg').getScreenCTM().a; eleC = [eleC[0] - (e.clientX - a[0]) / k, eleC[1] - (e.clientY - a[1]) / k]; eleZoomPlanta(1); }
 };
 const fim = function(e) {
  eleDedos2.delete(e.pointerId);
  if (e.type === 'pointercancel') eleGesto = true;
  if (eleDedos2.size) return;
  window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fim); window.removeEventListener('pointercancel', fim);
  if (!eleGesto) eleToque(e);
 };
 window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fim); window.addEventListener('pointercancel', fim);
}
function eleExpandir() { eleGrande = !eleGrande; eleDesenhar(); }

/* assistente: entende comandos falados ou digitados, sem serviço pago */
function eleNorm(t) {
 const n = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
 return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)\b/g, function(w) { return n[w]; })
  .replace(/(\d+) ?virgula ?(\d+)/g, '$1.$2').replace(/(\d),(\d)/g, '$1.$2')
  .replace(/(\d+) (metros? )?e meio/g, function(a, d) { return d + '.5 metro '; }).replace(/meio metro/g, '0.5 metro');
}
function eleComando(frase) {
 const t = eleNorm(frase);
 const fim = function(m) { eleMsg = m; eleSalvar(); eleDesenhar(); };
 if (/desfaz|(apag|exclu|remov)\w* (o )?ultimo/.test(t)) { eleDesfazer(); return fim('Último ponto removido.'); }
 if (/zoom|aproxim|afast|amplia/.test(t)) { eleZoomPlanta(/afast|menos|diminu/.test(t) ? 0.66 : 1.5); return; }
 const aba = t.match(/(abr|mostr|ir para|ver)\w*.*\b(planta|comodos|3d|quadro|obra)\b/);
 if (aba) { eleAba = aba[2]; return fim('Abrindo ' + aba[2] + '.'); }
 const amp = t.match(/disjuntor.*?(\d+) ?a/);
 if (amp) {
  const tipo = /bipolar/.test(t) ? 'bi' : /tripolar/.test(t) ? 'tri' : /\bdr\b/.test(t) ? 'dr' : /dps/.test(t) ? 'dps' : /geral/.test(t) ? 'geral' : 'mono';
  const nome = (t.match(/(?:para|do|da|chamado) (?:o |a )?([a-z ]+)$/) || [])[1];
  ele.disj = eleDisj(); ele.disj.push({ nome: nome || 'Disjuntor ' + (ele.disj.length + 1), tipo: tipo, amp: Number(amp[1]) });
  return fim('Disjuntor de ' + amp[1] + ' A adicionado ao quadro.');
 }
 const med = t.match(/(\d+(?:\.\d+)?) ?(?:metros? )?(?:por|x) ?(\d+(?:\.\d+)?)/);
 if (med && /comodo|sala|quarto|cozinha|banheiro|area|garagem|varanda/.test(t)) {
  const nome = t.slice(0, med.index).replace(/\b(criar?|cri[ae]|adicion\w*|coloc\w*|novo|nova|comodo|chamad[oa]|de|com|1)\b/g, '').trim() || 'Cômodo ' + (ele.comodos.length + 1);
  eleAddComodo(); Object.assign(ele.comodos[ele.comodos.length - 1], { nome: nome, l: Number(med[1]), c: Number(med[2]) }); eleAjustarPlanta();
  return fim('Criei ' + nome + ', ' + med[1] + ' por ' + med[2] + ' m.');
 }
 const tipo = /interruptor/.test(t) ? 'interruptor' : /caixa|emenda/.test(t) ? 'emenda' : /luz|lampada/.test(t) ? 'luz' : /tomada/.test(t) ? (/alta/.test(t) ? 'alta' : /media/.test(t) ? 'media' : 'baixa') : null;
 if (tipo) {
  const r = ele.comodos.slice().sort(function(a, b) { return b.nome.length - a.nome.length; }).find(function(k) { return t.includes(eleNorm(k.nome)); }) || ele.comodos[eleSala2D];
  if (!r) return fim('Diga o nome de um cômodo que já existe.');
  const parede = (t.match(/parede (?:de |da )?(esquerda|direita|cima|baixo|fundo|frente)/) || [])[1];
  if (!parede && tipo !== 'luz') return fim('Diga a parede: esquerda, direita, cima ou baixo.');
  const alt = t.match(/altura (?:de )?(\d+(?:\.\d+)?)/);
  const dist = t.replace(/altura (?:de )?[\d.]+/, '').match(/(?:a|em) (\d+(?:\.\d+)?) ?(m\b|metro|centimetro|cm)/);
  const d = dist ? Number(dist[1]) / (/c/.test(dist[2]) ? 100 : 1) : null;
  const p = { x: r.x + r.l / 2, y: r.y + r.c / 2, t: tipo };
  if (parede === 'esquerda' || parede === 'direita') { p.x = parede === 'esquerda' ? r.x : r.x + r.l; p.y = r.y + Math.min(r.c, d === null ? r.c / 2 : d); }
  else if (parede) { p.y = parede === 'cima' || parede === 'fundo' ? r.y : r.y + r.c; p.x = r.x + Math.min(r.l, d === null ? r.l / 2 : d); }
  if (alt) p.h = Math.min(ele.pe, Number(alt[1]));
  if (!ele.circ[eleAtivo]) { ele.circ.push({ nome: 'Circuito 1', tipo: 'tomada', ligacao: '127', watts: 1000, pontos: [] }); eleAtivo = 0; }
  const c = ele.circ[eleAtivo]; eleFixar(c);
  let u = c.pontos.length - 1; while (u >= 0 && c.pontos[u].t === 'emenda') u--;
  p.de = u; c.pontos.push(p); eleOrigem = null;
  return fim('Coloquei ' + ELE_PONTOS[tipo][0] + ' em ' + r.nome + (parede ? ', parede ' + parede : ', no centro') + '.');
 }
 if (/(novo|criar?|adicionar) circuito/.test(t)) { eleAddCircuito(); const n = t.split('circuito')[1].trim(); if (n) ele.circ[eleAtivo].nome = n; return fim('Circuito criado.'); }
 const num = t.match(/circuito (\d+)/);
 if (num && ele.circ[num[1] - 1]) { eleAtivo = num[1] - 1; eleOrigem = null; return fim('Usando ' + ele.circ[eleAtivo].nome + '.'); }
 fim('Não entendi: “' + frase + '”.');
}
function eleOuvir() {
 const R = window.SpeechRecognition || window.webkitSpeechRecognition;
 const aviso = function(m) { eleMsg = m; const e = document.getElementById('eleMsg'); if (e) e.textContent = m; };
 if (!R) return aviso('Este navegador não tem voz. Digite o comando.');
 const r = new R(); r.lang = 'pt-BR';
 r.onresult = function(e) { eleComando(e.results[0][0].transcript); };
 r.onerror = function() { aviso('Não consegui ouvir. Libere o microfone e tente de novo.'); };
 aviso('Ouvindo…'); r.start();
}
function eleAssistente() {
 return '<div class="el-painel"><div class="el-chips">' + eleBt('eleOuvir()', '🎤 Falar comando') + eleBt('eleZoomPlanta(1.4)', '＋ Zoom') + eleBt('eleZoomPlanta(0.7)', '− Zoom') + eleBt('eleExpandir()', eleGrande ? 'Fechar tela cheia' : 'Expandir planta') + '</div>'
  + '<input placeholder="ou digite: tomada na cozinha parede esquerda a 1 metro" onchange="eleComando(this.value)"><small id="eleMsg" aria-live="polite">' + lojaEsc(eleMsg) + '</small></div>';
}
