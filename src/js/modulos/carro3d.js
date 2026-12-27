/* ===== Carro 3D: desmontagem, suporte, amassados e parafusos (salvo neste aparelho) ===== */
let carBanco = null, car = null, carSel = null, carGiro = 35, carInc = 0.45, carZoom = 1, carMarcar = false, carFaces = [];
/* modelos 3D: [nome, arquivo, crédito] */
const CAR_MODELOS = {
 celta: ['Chevrolet Celta 4 portas', 'celta.bin', 'Dean3D · conversão Motors Garage'],
 uno: ['Fiat Uno (com escada)', 'carro_uno.bin', 'ClrModels (Sketchfab), CC BY 4.0, adaptado'],
 palio: ['Fiat Palio ELX 2006', 'carro_palio.bin', 'zapkolenko07 (Sketchfab), CC BY 4.0, adaptado'],
 onix: ['Chevrolet Onix 2024', 'carro_onix.bin', 'Doniyor 3D (Sketchfab), CC BY 4.0, adaptado']
};
const carArquivos = {}, carCenas = {};
function carNovoDado(nome) { return { nome: nome, cor: '#b9bdc2', est: {}, paraf: {}, am: [] }; }
function carSalvar() { try { localStorage.setItem('carro3d_' + usuarioAtualId, JSON.stringify(carBanco)); } catch (e) { mostrarToast('Não foi possível salvar neste aparelho.'); } }
function abrirCarro3D() {
 try { carBanco = JSON.parse(localStorage.getItem('carro3d_' + usuarioAtualId)); } catch (e) { carBanco = null; }
 if (!carBanco) carBanco = { atual: 0, lista: [carNovoDado('Carro 1')] };
 if (carPedido) {
  let i = carBanco.lista.findIndex(function(c) { return c.cliente === carPedido.id; });
  if (i < 0) { const novo = carNovoDado(carPedido.nome); novo.cliente = carPedido.id; i = carBanco.lista.push(novo) - 1; }
  carBanco.atual = i; carPedido = null; carSalvar();
 }
 car = carBanco.lista[carBanco.atual]; carSel = null; carDesenhar();
}
function carEstado(k) { return car.est[k] || 0; } /* 0 no carro, 1 aberta, 2 no suporte */

const CAR_PECAS = { /* nome, parafusos, tipo de abertura */
 pcd: ['Para-choque dianteiro', 8], grade: ['Grade dianteira', 4], pct: ['Para-choque traseiro', 8], capo: ['Capô', 4, 'capo'], tampa: ['Tampa traseira', 4, 'tampa'],
 pbr: ['Para-brisa', 0], vtr: ['Vidro traseiro', 0], teto: ['Teto', 12], ple: ['Para-lama esquerdo', 7], pld: ['Para-lama direito', 7],
 pde: ['Porta dianteira esquerda', 6, 'porta'], pdd: ['Porta dianteira direita', 6, 'porta'], pte: ['Porta traseira esquerda', 6, 'porta'], ptd: ['Porta traseira direita', 6, 'porta'],
 lte2: ['Lateral traseira esquerda', 10], ltd2: ['Lateral traseira direita', 10], fde: ['Farol dianteiro esquerdo', 3], fdd: ['Farol dianteiro direito', 3],
 lte: ['Lanterna traseira esquerda', 3], ltd: ['Lanterna traseira direita', 3], rete: ['Retrovisor esquerdo', 3], retd: ['Retrovisor direito', 3],
 fixo: ['Carroceria: teto e laterais', 0], rde: ['Roda dianteira esquerda', 5], rdd: ['Roda dianteira direita', 5], rte: ['Roda traseira esquerda', 5], rtd: ['Roda traseira direita', 5]
};
['grade', 'vtr', 'teto', 'lte2', 'ltd2', 'rete', 'retd'].forEach(function(k) { delete CAR_PECAS[k]; });
let carRaioX = false, carGrande = false, car3 = null;
function carTres(pronto) {
 const falhou = function() { mostrarToast('Não foi possível carregar o 3D.'); }, id = car.modelo || 'celta';
 const dados = function() {
  const usar = function() { if ((car.modelo || 'celta') !== id) return; carDados = carArquivos[id]; car3 = carCenas[id] || null; pronto(); carCenas[id] = car3; };
  if (carArquivos[id]) return usar();
  fetch('/' + CAR_MODELOS[id][1]).then(function(r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function(b) { carArquivos[id] = b; usar(); }).catch(falhou);
 };
 if (window.THREE) return dados();
 const s = document.createElement('script'); s.src = '/three.min.js'; s.onload = dados; s.onerror = falhou; document.head.appendChild(s);
}
/* modelo do Celta: arquivo com as peças separadas (modelo de Dean3D, conversão Motors Garage) */
let carDados = null;
function carModelo() {
 const G = {};
 Object.keys(CAR_PECAS).forEach(function(k) { G[k] = new THREE.Group(); G[k].userData.k = k; });
 const n = new DataView(carDados).getUint32(0, true), base = 4 + n;
 JSON.parse(new TextDecoder().decode(new Uint8Array(carDados, 4, n))).forEach(function(h) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(carDados, base + h.p, h.n * 3), function(v) { return v / 8000; }), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(carDados, base + h.q, h.n * 3), 3, true));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(carDados, base + h.t, h.i), 1));
  const m = new THREE.Mesh(geo); m.userData.tipo = h.s; G[h.k].add(m);
 });
 /* pneus e rodas: o arquivo do jogo não traz, então são colocados no cubo de cada eixo */
 ['rde', 'rdd', 'rte', 'rtd'].forEach(function(k) {
  const cubo = G[k].children.find(function(m) { return m.userData.tipo === 21; });
  if (!cubo) return;
  cubo.geometry.computeBoundingBox(); const c = cubo.geometry.boundingBox.getCenter(new THREE.Vector3());
  c.z = Math.sign(c.z) * .72; c.y -= .05;
  [[new THREE.TorusGeometry(.2, .085, 16, 40), 14, 0], [new THREE.TorusGeometry(.14, .022, 8, 36), 16, .06], [new THREE.CylinderGeometry(.045, .045, .05, 16).rotateX(Math.PI / 2), 16, .06]].concat([0, 1, 2, 3, 4].map(function(i) {
   return [new THREE.BoxGeometry(.125, .035, .02).translate(.075, 0, 0).rotateZ(i * Math.PI * .4), 16, .055];
  })).forEach(function(r) { const m = new THREE.Mesh(r[0]); m.position.copy(c); m.position.z += Math.sign(c.z) * r[2]; m.userData.tipo = r[1]; G[k].add(m); });
 });
 Object.keys(CAR_PECAS).forEach(function(k) {  });
 return G;
}

/* material de cada parte, pelo número do material no arquivo */
const CAR_MAT = { 0: 'pintura', 1: '#2b2f36', 2: 'luz', 3: 'pintura', 4: '#1d2025', 5: '#3a3f47', 6: '#777d86', 7: '#c9ced6', 9: '#22262c', 10: '#30343b', 11: '#1a1c20', 12: '#24272d', 13: '#40444b', 14: '#15161a', 15: '#17181b', 16: '#c9ced6', 17: '#24272d', 18: '#b8bec7', 19: '#777d86', 21: '#555a62', 22: '#dddddd', 23: 'vidro' };
function carMateriais() {
 Object.keys(car3.G).forEach(function(k) {
  const sel = k === carSel;
  const etapa = CAR_ETAPAS[(car.status || {})[k]];
  car3.G[k].children.forEach(function(o) {
   if (!o.isMesh) return;
   const c = String(o.userData.tipo)[0] === '#' ? o.userData.tipo : CAR_MAT[o.userData.tipo] || '#555a62'; o.material.dispose();
   if (carRaioX) o.material = new THREE.MeshBasicMaterial({ color: sel ? '#ffffff' : c === 'pintura' || c === 'vidro' ? '#ff9a3c' : '#ff4a1f', wireframe: true, transparent: true, opacity: sel ? .5 : .09, blending: THREE.AdditiveBlending, depthWrite: false });
   else o.material = new THREE.MeshStandardMaterial({ vertexColors: !!o.geometry.attributes.color, color: c === 'pintura' ? (etapa && etapa[1] || car.cor) : c === 'vidro' ? '#8fd0f0' : c === 'luz' ? (k[0] === 'l' ? '#c01515' : '#e8eef5') : c, metalness: c === 'pintura' && etapa && etapa[1] ? .05 : .45, roughness: c === 'pintura' && etapa && etapa[1] ? .85 : .32, side: THREE.DoubleSide, transparent: c === 'vidro', opacity: c === 'vidro' ? .3 : 1, depthWrite: c !== 'vidro', emissive: sel ? '#665200' : '#000000' });
  });
 });
}

/* define para onde cada peça vai: fechada, aberta ou no suporte */
function carDestinos() {
 let cx = -2.6, cz = 1.8, fundo = 0;
 Object.keys(CAR_PECAS).forEach(function(k) {
  const g = car3.G[k], e = car3.caixas[k].isEmpty() ? 0 : carEstado(k), tipo = CAR_PECAS[k][2], alvo = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  if (e === 1 && tipo) {
   const cx0 = car3.caixas[k], lado = Math.sign(cx0.min.z + cx0.max.z) || 1;
   const pivo = tipo === 'porta' ? new THREE.Vector3(cx0.min.x, 0, lado * .78) : new THREE.Vector3(tipo === 'capo' ? cx0.max.x : cx0.min.x, cx0.max.y, 0);
   alvo.q.setFromAxisAngle(new THREE.Vector3(0, tipo === 'porta' ? 1 : 0, tipo === 'porta' ? 0 : 1), tipo === 'porta' ? -lado : tipo === 'capo' ? -.9 : 1.15);
   alvo.p.copy(pivo).sub(pivo.clone().applyQuaternion(alvo.q));
  }
  if (e === 2) {
   const b = car3.caixas[k], t = b.getSize(new THREE.Vector3()), gira = t.z > t.x;
   if (gira) alvo.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
   const n = b.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(alvo.q)), s = n.getSize(new THREE.Vector3());
   if (cx + s.x > 3.2) { cx = -2.6; cz += fundo + .3; fundo = 0; }
   alvo.p.set(cx - n.min.x, .05 - n.min.y, cz - n.min.z); cx += s.x + .3; fundo = Math.max(fundo, s.z);
  }
  g.userData.alvo = alvo;
 });
}
/* etapas do serviço: [nome, cor da peça (vazio = cor do carro)] */
const CAR_ETAPAS = { preparada: ['Preparada (massa/lixa)', '#b38a4d'], primer: ['Com primer', '#5d6166'], pintada: ['Pintada', ''] };
const CAR_AMASSO = { Leve: [.11, .022], 'Médio': [.17, .045], Grave: [.25, .085] };
/* divide os triângulos perto da batida para a chapa poder afundar */
function carRefinar(geo, centro, raio) {
 const P = Array.from(geo.attributes.position.array), N = [], meio = {}, at = geo.attributes.normal;
 for (let i = 0; i < at.count; i++) N.push(at.getX(i), at.getY(i), at.getZ(i));
 let tri = Array.from(geo.index.array);
 const v = function(i) { return new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); }, reta = new THREE.Line3(), perto = new THREE.Vector3();
 const corte = function(a, b) {
  const h = a < b ? a + '_' + b : b + '_' + a;
  if (meio[h] !== undefined) return meio[h];
  const A = v(a), B = v(b); reta.set(A, B); reta.closestPointToPoint(centro, true, perto);
  if (A.distanceTo(B) < raio / 5 || perto.distanceTo(centro) > raio) return (meio[h] = -1);
  const i = P.length / 3; A.add(B).multiplyScalar(.5); P.push(A.x, A.y, A.z);
  for (let j = 0; j < 3; j++) N.push((N[a * 3 + j] + N[b * 3 + j]) / 2);
  return (meio[h] = i);
 };
 for (let volta = 0; volta < 7; volta++) {
  const novo = []; let mudou = false;
  for (let t = 0; t < tri.length; t += 3) {
   const q = [tri[t], tri[t + 1], tri[t + 2]], m = [corte(q[0], q[1]), corte(q[1], q[2]), corte(q[2], q[0])], n = m.filter(function(x) { return x >= 0; }).length;
   if (!n) { novo.push(q[0], q[1], q[2]); continue; }
   mudou = true;
   if (n === 3) { novo.push(q[0], m[0], m[2], m[0], q[1], m[1], m[2], m[1], q[2], m[0], m[1], m[2]); continue; }
   /* gira para o primeiro lado cortado ficar em a-b (e o segundo em b-c) */
   let r = 0; while (!(m[r] >= 0 && (n === 1 || m[(r + 1) % 3] >= 0))) r++;
   const a = q[r], b = q[(r + 1) % 3], c = q[(r + 2) % 3], ab = m[r], bc = m[(r + 1) % 3];
   if (n === 1) novo.push(a, ab, c, ab, b, c); else novo.push(ab, b, bc, a, ab, bc, a, bc, c);
  }
  tri = novo; if (!mudou) break;
 }
 const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(tri);
 return g;
}
function carAfundar(geo, m) {
 const med = CAR_AMASSO[m.g], centro = new THREE.Vector3().fromArray(m.pos), dir = new THREE.Vector3().fromArray(m.n);
 geo.computeBoundingSphere();
 if (geo.boundingSphere.center.distanceTo(centro) > geo.boundingSphere.radius + med[0]) return geo;
 const g = carRefinar(geo, centro, med[0]), p = g.attributes.position, cor = new Float32Array(p.count * 3).fill(1), antes = geo.attributes.color, v = new THREE.Vector3(), peso = new Float32Array(p.count);
 for (let i = 0; i < p.count; i++) {
  if (antes && i < antes.count) cor.set([antes.getX(i), antes.getY(i), antes.getZ(i)], i * 3);
  v.fromBufferAttribute(p, i); const d = v.distanceTo(centro) / med[0];
  if (d >= 1) continue;
  /* cratera irregular, com vincos como numa batida */
  const f = Math.pow(1 - d * d, 2) * (1 + .35 * Math.sin(v.x * 70 + v.y * 45) * Math.sin(v.z * 60));
  v.addScaledVector(dir, -med[1] * f); p.setXYZ(i, v.x, v.y, v.z); peso[i] = f;
  for (let j = 0; j < 3; j++) cor[i * 3 + j] *= 1 - .45 * Math.min(1, f);
 }
 const lisa = g.clone(); lisa.computeVertexNormals();
 peso.forEach(function(f, i) { if (f > 0) g.attributes.normal.setXYZ(i, lisa.attributes.normal.getX(i), lisa.attributes.normal.getY(i), lisa.attributes.normal.getZ(i)); });
 g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
 return g;
}
/* refaz a lataria: só peça ainda sem etapa de reparo mostra o amassado */
function carMarcas() {
 Object.keys(car3.G).forEach(function(k) {
  const lista = car.am.filter(function(m) { return m.k === k && m.n && !(car.status || {})[k]; });
  car3.G[k].children.forEach(function(o) {
   if (!o.isMesh) return;
   o.userData.orig = o.userData.orig || o.geometry;
   if (o.geometry !== o.userData.orig) o.geometry.dispose();
   o.geometry = lista.reduce(carAfundar, o.userData.orig);
  });
 });
}
function carEtapa(k, v) { car.status = car.status || {}; if (v) car.status[k] = v; else delete car.status[k]; carSalvar(); carDesenhar(); }

/* carro de um cliente, aberto pela aba Clientes */
let carPedido = null;
function abrirCarroCliente(i) { const c = clientes[i]; if (!c) return; carPedido = { id: String(c.id || c.nome + '|' + (c.tel || '')), nome: c.nome }; mostrarAba('carro'); }

function carCriar() {
 const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
 const cena = new THREE.Scene(); cena.background = new THREE.Color('#070b14');
 const sol = new THREE.DirectionalLight('#ffffff', .9); sol.position.set(-3, 6, 4);
 cena.add(new THREE.HemisphereLight('#dbe7ff', '#20242e', .85), sol, new THREE.GridHelper(20, 40, '#1f3050', '#14203a'));
 car3 = { raiz: new THREE.Group(), r: r, cena: cena, cam: new THREE.PerspectiveCamera(35, 1, .1, 100), G: carModelo(), caixas: {}, marcas: [], giro: 2.25, alto: 0.95, dist: 6.8 };
 Object.keys(car3.G).forEach(function(k) { car3.caixas[k] = new THREE.Box3().setFromObject(car3.G[k]); car3.raiz.add(car3.G[k]); });
 car3.raiz.position.y = .05; cena.add(car3.raiz);
 carGestos(r.domElement);
}
function carQuadro() {
 const c = car3.r.domElement;
 if (!c.isConnected || !c.clientWidth) { car3.rodando = false; return; }
 const w = c.parentNode.clientWidth, h = Math.round(carGrande ? window.innerHeight * .65 : Math.min(window.innerHeight * .65, w * .85));
 if (car3.w !== w || car3.h !== h) { car3.w = w; car3.h = h; car3.r.setSize(w, h); car3.cam.aspect = w / h; car3.cam.updateProjectionMatrix(); }
 Object.keys(CAR_PECAS).forEach(function(k) { const g = car3.G[k], a = g.userData.alvo; g.position.lerp(a.p, .12); g.quaternion.slerp(a.q, .12); });
 const d = car3.dist * Math.max(1, .9 * h / w), alvo = new THREE.Vector3(0, .6, Object.keys(car.paraf).length ? 1.2 : 0);
 car3.cam.position.set(d * Math.sin(car3.alto) * Math.cos(car3.giro), d * Math.cos(car3.alto), d * Math.sin(car3.alto) * Math.sin(car3.giro)).add(alvo); car3.cam.lookAt(alvo);
 car3.r.render(car3.cena, car3.cam); requestAnimationFrame(carQuadro);
}
function carZoom3(f) { car3.dist = Math.min(20, Math.max(3, car3.dist * f)); }
function carGestos(c) {
 const d = new Map(); let andou = false, ini;
 c.addEventListener('wheel', function(e) { e.preventDefault(); carZoom3(e.deltaY > 0 ? 1.1 : .9); }, { passive: false });
 c.onpointerdown = function(e) { c.setPointerCapture(e.pointerId); if (!d.size) { andou = false; ini = [e.clientX, e.clientY]; } d.set(e.pointerId, [e.clientX, e.clientY]); };
 c.onpointermove = function(e) {
  const a = d.get(e.pointerId); if (!a) return;
  const dist = function() { const v = Array.from(d.values()); return Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); };
  const antes = d.size > 1 ? dist() : 0; d.set(e.pointerId, [e.clientX, e.clientY]);
  if (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8) andou = true;
  if (antes) { andou = true; return carZoom3(antes / (dist() || 1)); }
  if (andou) { car3.giro += (e.clientX - a[0]) * .008; car3.alto = Math.min(1.5, Math.max(.1, car3.alto - (e.clientY - a[1]) * .006)); }
 };
 c.onpointercancel = function(e) { d.delete(e.pointerId); andou = true; };
 c.onpointerup = function(e) {
  d.delete(e.pointerId); if (andou || d.size) return;
  const b = c.getBoundingClientRect(), raio = new THREE.Raycaster();
  raio.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), car3.cam);
  const hit = raio.intersectObjects(Object.keys(CAR_PECAS).map(function(k) { return car3.G[k]; }), true).find(function(h) { return h.object.isMesh; });
  if (!hit) return;
  let g = hit.object; while (!g.userData.k) g = g.parent;
  carSel = g.userData.k;
  if (carMarcar) {
   const nl = hit.face.normal.clone(), olho = hit.object.worldToLocal(car3.cam.position.clone()).sub(hit.object.worldToLocal(hit.point.clone()));
   if (nl.dot(olho) < 0) nl.negate();
   if (car.status) delete car.status[carSel];
   car.am.push({ k: carSel, n: nl.toArray(), pos: g.worldToLocal(hit.point.clone()).toArray(), nome: 'Amassado ' + (car.am.length + 1), g: 'Médio' }); carSalvar(); }
  carDesenhar();
 };
}
function carMontarCena() {
 carTres(function() {
  const box = document.getElementById('carBox'); if (!box) return;
  try { if (!car3) carCriar(); } catch (e) { box.textContent = 'Este aparelho não conseguiu abrir o 3D.'; return; }
  box.textContent = ''; box.appendChild(car3.r.domElement);
  carMarcas(); carMateriais(); carDestinos();
  if (!car3.rodando) { car3.rodando = true; requestAnimationFrame(carQuadro); }
 });
}
function carExpandir() { carGrande = !carGrande; carDesenhar(); }

function carPor(k, e) {
 car.est[k] = e;
 if (e === 2) { if (car.paraf[k] === undefined) car.paraf[k] = CAR_PECAS[k][1]; } else delete car.paraf[k];
 carSalvar(); carDesenhar();
}
function carMontar() { abrirConfirmacao('Montar o carro inteiro? Os parafusos saem da caixa.', function() { car.est = {}; car.paraf = {}; carSalvar(); carDesenhar(); }); }
function carDesmontar() { Object.keys(CAR_PECAS).forEach(function(k) { if (CAR_PECAS[k][1]) { car.est[k] = 2; if (car.paraf[k] === undefined) car.paraf[k] = CAR_PECAS[k][1]; } }); carSalvar(); carDesenhar(); }
function carCampo(k, v) { if (k === 'modelo' && car.am.length && v !== car.modelo) car.am.forEach(function(m) { delete m.n; }); car[k] = v; carSalvar(); carDesenhar(); }
function carParaf(k, v) { car.paraf[k] = Math.max(0, Number(v) || 0); carSalvar(); carDesenhar(); }
function carAm(i, k, v) { car.am[i][k] = v; carSalvar(); if (k === 'g') carDesenhar(); }
function carAmTirar(i) { car.am.splice(i, 1); carSalvar(); carDesenhar(); }
function carTrocar(i) { carBanco.atual = Number(i); car = carBanco.lista[i]; carSel = null; carSalvar(); carDesenhar(); }
function carNovo() { carBanco.lista.push(carNovoDado('Carro ' + (carBanco.lista.length + 1))); carTrocar(carBanco.lista.length - 1); }

function carDesenhar() {
 const bt = function(a, t, on) { return '<button type="button" class="el-btn' + (on ? ' on' : '') + '" onclick="' + a + '">' + t + '</button>'; };
 const op = function(v, t, at) { return '<option value="' + v + '"' + (String(v) === String(at) ? ' selected' : '') + '>' + lojaEsc(t) + '</option>'; };
 const p = CAR_PECAS[carSel];
 let h = '<div class="page-head"><div class="page-head-text"><h2>Carro 3D</h2></div>' + bt('carNovo()', '＋ Carro') + '</div>'
  + '<div class="el-grid"><div><div class="el-card"><div class="el-3"><label>Veículo<select onchange="carTrocar(this.value)">' + carBanco.lista.map(function(c, i) { return op(i, c.nome, carBanco.atual); }).join('') + '</select></label>'
  + '<label>Modelo do carro<select onchange="carCampo(\'modelo\',this.value)">' + Object.keys(CAR_MODELOS).map(function(k) { return op(k, CAR_MODELOS[k][0], car.modelo || 'celta'); }).join('') + '</select></label>'
  + '<label>Nome ou placa<input value="' + lojaEsc(car.nome) + '" onchange="carCampo(\'nome\',this.value)"></label><label>Cor<input type="color" value="' + car.cor + '" onchange="carCampo(\'cor\',this.value)"></label></div>'
  + '<div class="el-chips">' + bt('carMarcar=!carMarcar;carDesenhar()', '📍 Marcar amassado', carMarcar) + bt('carZoom3(0.8)', '＋') + bt('carZoom3(1.25)', '−') + bt('carExpandir()', carGrande ? 'Fechar tela cheia' : 'Expandir') + bt('carRaioX=!carRaioX;carDesenhar()', 'Raio-X (malha)', carRaioX) + bt('carDesmontar()', 'Desmontar tudo') + bt('carMontar()', 'Montar tudo') + '</div>'
  + '<div id="carBox">Carregando 3D…</div><small>Modelo 3D: ' + CAR_MODELOS[car.modelo || 'celta'][2] + '</small><p class="el-dica">' + (carMarcar ? 'Toque no local do amassado.' : 'Arraste para girar. Toque numa peça.') + '</p>'
  + '<label>Peça<select onchange="carSel=this.value;carDesenhar()">' + op('', 'Escolha', carSel || '') + Object.keys(CAR_PECAS).map(function(k) { return op(k, CAR_PECAS[k][0], carSel); }).join('') + '</select></label>'
  + (p && p[1] ? '<div class="el-chips">' + (p[2] ? bt('carPor(\'' + carSel + '\',1)', 'Abrir', carEstado(carSel) === 1) : '') + bt('carPor(\'' + carSel + '\',2)', 'Tirar e pôr no suporte', carEstado(carSel) === 2) + bt('carPor(\'' + carSel + '\',0)', p[2] ? 'Fechar / recolocar' : 'Recolocar') + '</div>' : '') + (p ? '<label>Etapa da pintura<select onchange="carEtapa(\'' + carSel + '\',this.value)">' + op('', 'Sem preparo (como chegou)', (car.status || {})[carSel] || '') + Object.keys(CAR_ETAPAS).map(function(k) { return op(k, CAR_ETAPAS[k][0], (car.status || {})[carSel]); }).join('') + '</select></label>' : '') + '</div></div><div>';
 h += '<div class="el-card"><h3>Andamento da pintura</h3>' + Object.keys(CAR_ETAPAS).map(function(e) {
  const l = Object.keys(car.status || {}).filter(function(k) { return car.status[k] === e && CAR_PECAS[k]; });
  return '<div class="el-item"><b><span class="car-cor" style="background:' + (CAR_ETAPAS[e][1] || car.cor) + '"></span>' + CAR_ETAPAS[e][0] + ' (' + l.length + ')</b><small>' + (l.map(function(k) { return CAR_PECAS[k][0]; }).join(', ') || 'Nenhuma') + '</small></div>';
 }).join('') + '</div>';
 const caixa = Object.keys(car.paraf);
 h += '<div class="el-card"><h3>Caixa de parafusos (' + caixa.reduce(function(t, k) { return t + car.paraf[k]; }, 0) + ')</h3>' + (caixa.map(function(k) {
  return '<div class="el-item"><label>' + CAR_PECAS[k][0] + '<input type="number" min="0" value="' + car.paraf[k] + '" onchange="carParaf(\'' + k + '\',this.value)"></label></div>';
 }).join('') || '<small>Vazia. Tire uma peça para guardar os parafusos aqui.</small>') + '</div>';
 h += '<div class="el-card"><h3>Amassados (' + car.am.length + ')</h3>' + (car.am.map(function(m, i) {
  return '<div class="el-item"><label>' + (i + 1) + ' · ' + CAR_PECAS[m.k][0] + '<input value="' + lojaEsc(m.nome) + '" onchange="carAm(' + i + ',\'nome\',this.value)"></label><select onchange="carAm(' + i + ',\'g\',this.value)">' + ['Leve', 'Médio', 'Grave'].map(function(g) { return op(g, g, m.g); }).join('') + '</select>' + bt('carAmTirar(' + i + ')', 'Excluir') + '</div>';
 }).join('') || '<small>Nenhum marcado.</small>') + '</div></div></div>';
 document.getElementById('carConteudo').innerHTML = h;
 if (carGrande) { const cd = document.getElementById('carBox').closest('.el-card'); cd.classList.add('el-cheia'); if (cd.showPopover) { cd.setAttribute('popover', 'manual'); cd.showPopover(); } }
 carMontarCena();
}
