/* ===== Cofre do motor em 3D (esquema ilustrativo): retirar e recolocar peças ===== */
/* chave: [nome, parafusos, formas]. Formas: c caixa, y cilindro, o anel, t tubo, s sanfona */
const MOTOR_PECAS = (function() {
 const C = '#d9dce0', E = '#b4bac1', D = '#8d949d', A = '#57c4ee', K = '#4b515a';
 const c = function(cor, x, y, z, l, h, p, g) { return ['c', cor, x, y, z, [l, h, p], g]; };
 const y = function(cor, x, yy, z, r, h, g) { return ['y', cor, x, yy, z, [r, h], g]; };
 const o = function(cor, x, yy, z, r, t, g) { return ['o', cor, x, yy, z, [r, t], g]; };
 const t = function(cor, pts, r) { return ['t', cor, pts, r]; };
 const n = function(q, f) { return Array.from({ length: q }, function(_, i) { return f(i); }); };
 const deitado = [Math.PI / 2, 0, 0], lado = [0, 0, Math.PI / 2];
 const pote = function(x, h, z, r, cor, tampa) { return [y(cor, x, h, z, r, r * 1.1), y(cor, x, h + r * .68, z, r * .72, r * .35), y(tampa, x, h + r * .98, z, r * .38, .08), o(K, x, h + r * .55, z, r * 1.0, .012, deitado)].concat(n(10, function(i) { const a = i * .628; return c(K, x + Math.cos(a) * r * .36, h + r * .98, z + Math.sin(a) * r * .36, .025, .08, .025); })); };
 const cano = function(pts, r, cor) { return [t(cor || E, pts, r), o(K, pts[0][0], pts[0][1], pts[0][2], r * 1.15, .012, deitado)]; };
 return {
  filtro: ['Filtro de ar', 3, [c(A, -1.5, .4, .35, .6, .3, .8), c(A, -1.5, .57, .35, .52, .05, .7)].concat(n(9, function(i) { return c('#2d9fd0', -1.5, .61, .04 + i * .078, .48, .035, .025); }))],
  bateria: ['Bateria', 2, [c(A, -1.35, .72, -1.12, .7, .34, .34), c(D, -1.35, .91, -1.12, .66, .04, .3), y('#d9534f', -1.6, .97, -1.12, .04, .08), y(K, -1.1, .97, -1.12, .04, .08)].concat(n(6, function(i) { return y(C, -1.48 + i * .075, .95, -1.02, .022, .03); }))],
  freio: ['Reservatório de fluido do freio', 2, [c(A, 1.35, .82, -1.1, .55, .2, .3), y(A, 1.3, .96, -1.1, .13, .1), y(K, 1.3, 1.04, -1.1, .08, .07), y(D, 1.35, .6, -.98, .2, .2, deitado), y(E, 1.35, .6, -.8, .08, .2, deitado)].concat(cano([[1.35, .6, -.72], [1.2, .45, -.4], [1.5, .2, .1]], .016, K))],
  direcao: ['Reservatório da direção hidráulica', 1, pote(.3, .82, -.3, .24, A, C).concat(cano([[.42, .68, -.3], [.6, .5, 0], [.95, .35, .5]], .04, D))],
  partida: ['Reservatório de partida a frio', 1, [y(A, .93, .8, -.38, .1, .3), y(A, .93, .99, -.38, .06, .08), y(K, .93, 1.05, -.38, .07, .05)].concat(cano([[.93, .66, -.38], [.6, .7, -.1], [.2, .75, .1]], .014, K))],
  arref: ['Reservatório de expansão do arrefecimento', 1, pote(1.42, .78, -.32, .27, A, D).concat(cano([[1.4, .65, -.2], [1.55, .5, .5], [1.0, .45, 1.1], [.6, .48, 1.25]], .055, D))],
  limpador: ['Reservatório do lavador do para-brisa', 2, pote(1.38, .55, .92, .23, A, A).concat([y(C, 1.38, .3, .92, .18, .3)])],
  vareta: ['Vareta de medição do óleo', 0, [t(D, [[.28, .2, .62], [.35, .65, .72], [.42, .92, .74]], .022), o(A, .43, .97, .75, .055, .018)]],
  oleo: ['Abastecimento de óleo do motor', 0, [y(A, -.02, .93, .36, .13, .09), y(A, -.02, 1.0, .36, .09, .05), c(K, -.02, 1.04, .36, .14, .025, .035)]],
  tampa: ['Tampa de válvulas', 8, [c(C, -.3, .76, .38, 1.15, .15, .46), c(E, -.3, .86, .38, 1.0, .06, .26)].concat(n(9, function(i) { return c(C, -.75 + i * .11, .9, .38, .035, .03, .24); }), n(8, function(i) { return y(D, -.83 + (i % 4) * .36, .85, i < 4 ? .18 : .58, .025, .03); }))],
  cabecote: ['Cabeçote', 10, [c(E, -.3, .59, .38, 1.22, .19, .56)].concat(n(6, function(i) { return c(D, -.82 + i * .21, .59, .68, .09, .16, .05); }))],
  bloco: ['Bloco do motor e cárter', 6, [c(D, -.3, .28, .38, 1.25, .43, .66), c(K, -.3, .02, .38, 1.1, .1, .55), y(E, -.6, .2, .76, .11, .24, deitado)].concat(n(7, function(i) { return c(E, -.82 + i * .17, .3, .72, .025, .34, .03); }))],
  cambio: ['Caixa de câmbio', 9, [y(E, .55, .25, .38, .33, .5, lado), y(D, .9, .25, .38, .24, .25, lado), c(E, .6, .5, .38, .3, .14, .34)].concat(n(8, function(i) { return y(K, .31, .25 + Math.sin(i * .785) * .3, .38 + Math.cos(i * .785) * .3, .025, .05, lado); }))],
  coletor: ['Coletor de admissão', 7, [].concat.apply([c(E, -.3, .86, -.34, 1.15, .18, .22)], n(4, function(i) { const x = -.72 + i * .29; return [t(C, [[x, .62, .1], [x, .93, -.08], [x, .9, -.3]], .07), o(K, x, .63, .1, .08, .015, deitado)]; }))],
  injetor: ['Flauta e bicos injetores', 4, [t(D, [[-.85, .78, .06], [.25, .78, .06]], .03)].concat(n(4, function(i) { return y('#3f7f5a', -.72 + i * .29, .72, .08, .035, .12); }))],
  corpo: ['Corpo de borboleta', 3, [y(D, .38, .87, -.34, .13, .2, lado), c(K, .38, 1.0, -.34, .12, .09, .12), o(E, .49, .87, -.34, .12, .025, [0, Math.PI / 2, 0])]],
  duto: ['Duto sanfonado de admissão', 2, [['s', K, [[-1.3, .62, .0], [-1.05, .98, -.4], [-.45, 1.04, -.55], [.2, 1.0, -.55], [.52, .9, -.34]], .105]]],
  captacao: ['Tubo de captação de ar', 2, cano([[-1.55, .42, .78], [-1.45, .4, 1.15], [-1.0, .42, 1.18], [-.5, .35, 1.12]], .14, E)],
  velas: ['Cabos e velas', 0, [].concat.apply([], n(4, function(i) { const x = -.68 + i * .25; return [y(K, x, .93, .52, .045, .1), t('#3b4048', [[x, .97, .52], [x + .1, 1.08, .64], [.4, .88, .64], [.52, .7, .56]], .02)]; }))],
  bobina: ['Bobina de ignição', 3, [c(K, .55, .7, .58, .2, .15, .24)].concat(n(4, function(i) { return y(E, .5 + (i % 2) * .11, .8, .52 + (i > 1) * .12, .03, .05); }))],
  escape: ['Coletor de escape', 7, [].concat.apply([y(D, -.3, .2, .9, .11, .3)], n(4, function(i) { return [t('#a8876f', [[-.72 + i * .29, .55, .66], [-.72 + i * .29, .48, .86], [-.3, .28, .9]], .058)]; }))],
  alternador: ['Alternador', 3, [y(E, -1.0, .38, .72, .19, .28, lado), y(D, -1.18, .38, .72, .08, .06, lado)].concat(n(12, function(i) { return c(D, -1.0, .38 + Math.sin(i * .524) * .19, .72 + Math.cos(i * .524) * .19, .2, .025, .025); }))],
  correia: ['Correia e polias', 1, [t('#2a2d32', [[-1.19, .58, .72], [-1.19, .4, .93], [-1.19, .02, .56], [-1.19, .12, .28], [-1.19, .5, .5], [-1.19, .58, .72]], .025), y(D, -1.17, .15, .42, .16, .06, lado)]],
  radiador: ['Radiador', 4, [c(D, -.1, .12, 1.36, 2.1, .5, .07), c(C, -.1, .4, 1.36, 2.2, .06, .11)].concat(n(34, function(i) { return c(K, -1.1 + i * .06, .12, 1.4, .012, .46, .01); }))],
  ventoinha: ['Ventoinha do radiador', 4, [o(K, .35, .13, 1.25, .28, .03), y(D, .35, .13, 1.25, .07, .08, deitado)].concat(n(7, function(i) { const a = i * .898; return c(K, .35 + Math.cos(a) * .15, .13 + Math.sin(a) * .15, 1.25, .22, .08, .015, [0, 0, a]); }))],
  fusiveis: ['Caixa de fusíveis e relés', 2, [c(E, -.95, .62, -.66, .72, .16, .3)].concat(n(16, function(i) { return c(i % 3 ? K : C, -1.25 + (i % 8) * .086, .74, -.74 + (i > 7) * .15, .06, .08, .09); }))],
  chicote: ['Chicote elétrico', 0, [t(K, [[-.95, .66, -.55], [-.6, .72, -.62], [.2, .7, -.68], [.9, .66, -.55], [1.6, .55, .1], [1.62, .4, 1.1]], .035), t(K, [[-.6, .72, -.62], [-.9, .8, -.1], [-.95, .55, .55]], .025), t(K, [[.2, .7, -.68], [.1, .9, -.1], [.45, .85, .5]], .02)]],
  mangueiras: ['Mangueiras do arrefecimento', 4, cano([[-.95, .55, .3], [-1.05, .75, .75], [-.8, .55, 1.15], [-.75, .4, 1.3]], .065, D).concat(cano([[.3, .55, .62], [.7, .7, .85], [.85, .45, 1.2], [.8, .3, 1.3]], .06, D), cano([[.3, .6, -.05], [.75, .65, -.55], [.55, .6, -1.1]], .045, K))],
  motor_limpador: ['Palhetas e motor do limpador', 3, [c(K, .2, 1.12, -1.36, .1, .05, .1), t(K, [[-1.3, 1.16, -1.18], [-.4, 1.16, -1.36], [.2, 1.14, -1.36]], .022), t(K, [[-.2, 1.16, -1.16], [.8, 1.16, -1.34], [1.35, 1.14, -1.34]], .022), y(D, -.4, .95, -1.3, .1, .16, deitado)]]
 };
})();
/* numeração das peças que o manual destaca */
const MOTOR_NUM = ['filtro', 'bateria', 'freio', 'direcao', 'partida', 'arref', 'limpador', 'vareta', 'oleo'];
let carModo = 'carro', motor3 = null, motorSel = null;
function motorForma(f) {
 let geo;
 const curva = function() { return new THREE.CatmullRomCurve3(f[2].map(function(p) { return new THREE.Vector3(p[0], p[1], p[2]); })); };
 if (f[0] === 't' || f[0] === 's') geo = new THREE.TubeGeometry(curva(), 48, f[3], 14);
 else if (f[0] === 'c') geo = new THREE.BoxGeometry(f[5][0], f[5][1], f[5][2]);
 else if (f[0] === 'y') geo = new THREE.CylinderGeometry(f[5][0], f[5][0], f[5][1], 24);
 else if (f[0] === 'u') geo = new THREE.CylinderGeometry(f[5][0], f[5][0], f[5][1], 32, 1, true);
 else geo = new THREE.TorusGeometry(f[5][0], f[5][1], 8, 36, f[5][2] || Math.PI * 2);
 const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: f[1], metalness: .15, roughness: .65, side: THREE.DoubleSide }));
 if (f[0] === 't' || f[0] === 's') {
  if (f[0] === 's') { const cv = curva(); for (let i = 1; i < 26; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(f[3] * 1.07, .018, 6, 24), m.material); a.position.copy(cv.getPointAt(i / 26)); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), cv.getTangentAt(i / 26)); m.add(a); } }
 } else {
  m.position.set(f[2], f[3], f[4]); if (f[6]) m.rotation.set(f[6][0], f[6][1], f[6][2]);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: '#3b4149' })));
 }
 return m;
}
function motorNumero(n) {
 const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
 x.fillStyle = '#0b4f7a'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 36px sans-serif'; x.textAlign = 'center'; x.fillText(n, 32, 45);
 const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(.19, .19, 1); return s;
}
function motorCriar() {
 const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
 const cena = new THREE.Scene(); cena.background = new THREE.Color('#eef1f4');
 const sol = new THREE.DirectionalLight('#ffffff', .45); sol.position.set(-2, 5, 3);
 cena.add(new THREE.HemisphereLight('#ffffff', '#777f8a', .8), sol);
 if (!motorInterno) {
 /* carroceria em volta: assoalho, parede corta-fogo, grade do para-brisa, torres e para-lamas */
 const fixo = function(f) { cena.add(motorForma(f)); }, caixa = function(cor, x, y, z, l, h, p, g) { fixo(['c', cor, x, y, z, [l, h, p], g]); };
 caixa('#9aa1a9', 0, -.25, .05, 3.8, .05, 2.9); caixa('#c9cdd2', 0, .35, -.86, 3.8, .9, .07); caixa('#c9cdd2', 0, .82, -1.02, 3.8, .05, .3); caixa('#dfe2e6', 0, 1.02, -1.5, 3.9, .08, .2);
 for (let i = 0; i < 46; i++) caixa('#2f343b', -1.6 + i * .07, 1.08, -1.5, .025, .05, .17);
 [-1, 1].forEach(function(l) {
  caixa('#dfe2e6', l * 1.98, .45, .05, .22, .1, 2.95); caixa('#c9cdd2', l * 1.88, .1, .05, .06, .65, 2.9); caixa('#b4bac1', l * 1.55, .1, 1.45, .42, .4, .18);
  fixo(['y', '#c9cdd2', l * 1.66, .25, -.6, [.28, .55]]); fixo(['o', '#8d949d', l * 1.66, .54, -.6, [.17, .03], [Math.PI / 2, 0, 0]]);
  [0, 2.1, 4.2].forEach(function(a) { fixo(['y', '#4b515a', l * 1.66 + Math.cos(a) * .17, .55, -.6 + Math.sin(a) * .17, [.03, .05]]); });
  for (let i = 0; i < 6; i++) fixo(['y', '#6b727b', l * 1.98, .52, -1.1 + i * .46, [.025, .025]]);
 });
 caixa('#dfe2e6', 0, .42, 1.55, 3.5, .08, .16); caixa('#6b727b', 0, .48, 1.55, .2, .05, .12); caixa('#c9cdd2', 0, -.1, 1.55, 3.6, .2, .1);
 }
 const G = {};
 Object.keys(motorLista()).forEach(function(k) { G[k] = new THREE.Group(); G[k].userData.k = k; motorLista()[k][2].forEach(function(f) { G[k].add(motorForma(f)); }); const n = MOTOR_NUM.indexOf(k), num = motorInterno ? motorLista()[k][3] : n >= 0 ? n + 1 : '';
  G[k].userData.ex = motorLista()[k][4];
  if (num && !(motorInterno && /[234]$/.test(k))) { const b = new THREE.Box3().setFromObject(G[k]), m = motorNumero(num); b.getCenter(m.position); m.position.y = b.max.y + .12; G[k].add(m); }
  cena.add(G[k]); });
 motor3 = { r: r, cena: cena, G: G, cam: new THREE.PerspectiveCamera(38, 1, .1, 60), giro: motorInterno ? 1.15 : 1.5708, alto: motorInterno ? 1.25 : .62, dist: motorInterno ? (motorExplodir ? 18 : 9) : 5.6 };
 const c = r.domElement; let ini = null, andou = false;
 c.onpointerdown = function(e) { c.setPointerCapture(e.pointerId); ini = [e.clientX, e.clientY, e.clientX, e.clientY]; andou = false; };
 c.onpointermove = function(e) {
  if (!ini) return;
  if (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8) andou = true;
  if (andou) { motor3.giro += (e.clientX - ini[2]) * .008; motor3.alto = Math.min(1.35, Math.max(.05, motor3.alto - (e.clientY - ini[3]) * .006)); }
  ini[2] = e.clientX; ini[3] = e.clientY;
 };
 c.onpointercancel = function() { ini = null; };
 c.onpointerup = function(e) {
  ini = null; if (andou) return;
  const b = c.getBoundingClientRect(), raio = new THREE.Raycaster();
  raio.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), motor3.cam);
  const hit = raio.intersectObjects(Object.values(G), true).find(function(h) { if (!h.object.isMesh) return false; let g = h.object; while (!g.userData.k) g = g.parent; return g.visible; });
  if (hit) { let g = hit.object; while (!g.userData.k) g = g.parent; motorSel = g.userData.k; motorDesenhar(); }
 };
}
function motorFora(k) { return !!(car.motor && car.motor[k]); }
/* destaque da peça escolhida e lugar de cada peça retirada na bancada */
function motorArrumar() {
 let x = -1.9, z = 1.75, fundo = 0;
 Object.keys(motorLista()).forEach(function(k) {
  const g = motor3.G[k];
  g.traverse(function(m) { if (m.isMesh) m.material.emissive.set(k === motorSel ? '#8a6d00' : '#000000'); });
  const p = new THREE.Vector3();
  if (motorExplodir && g.userData.ex) p.fromArray(g.userData.ex);
  if (motorFora(k)) {
   const atual = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
   const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()); g.position.copy(atual);
   if (x + s.x > 2) { x = -1.9; z += fundo + .15; fundo = 0; }
   p.set(x - b.min.x, -.1 - b.min.y, z - b.min.z); x += s.x + .15; fundo = Math.max(fundo, s.z);
  }
  g.userData.alvo = p;
  g.visible = !(motorInterno && motorSoCorreia) || k.indexOf('i_d_') === 0 || k === 'i_polia';
 });
}
function motorParado() {
 if (!motorInterno) return;
 Object.keys(motor3.G).forEach(function(k) {
  const g = motor3.G[k], vidro = !!motorFluxo || motorRodando && /^i_(bloco|cabecote)/.test(k);
  g.quaternion.identity(); if (motorRodando) { g.position.set(0, 0, 0); g.visible = MOTOR_NUCLEO.test(k); }
  g.traverse(function(m) { if (m.isSprite) m.visible = !motorRodando && !motorFluxo && motorExplodir; else if (m.material) { m.material.transparent = vidro; m.material.opacity = vidro ? .16 : 1; m.material.depthWrite = !vidro; } });
 });
}
function motorQuadro(agora) {
 if (motorInterno) motorFluir(agora || 0);
 const c = motor3.r.domElement;
 if (!c.isConnected || !c.clientWidth) { motor3.rodando = false; return; }
 const w = c.parentNode.clientWidth, h = Math.round(Math.min(window.innerHeight * .65, w * .85));
 if (motor3.w !== w || motor3.h !== h) { motor3.w = w; motor3.h = h; motor3.r.setSize(w, h); motor3.cam.aspect = w / h; motor3.cam.updateProjectionMatrix(); }
 if (motorInterno && motorRodando) motorAnimar(agora || 0); else Object.values(motor3.G).forEach(function(g) { g.position.lerp(g.userData.alvo, .14); });
 const d = motor3.dist * (motorInterno && motorSoCorreia ? .65 : 1) * Math.max(1, .95 * h / w), so = motorInterno && motorSoCorreia, alvo = new THREE.Vector3(motorInterno && motorExplodir ? (so ? -3.1 : -.9) : so ? -1.5 : 0, motorInterno ? .4 : .1, Object.keys(motorLista()).some(motorFora) ? .8 : .1);
 motor3.cam.position.set(d * Math.sin(motor3.alto) * Math.cos(motor3.giro), d * Math.cos(motor3.alto), d * Math.sin(motor3.alto) * Math.sin(motor3.giro)).add(alvo); motor3.cam.lookAt(alvo);
 motor3.r.render(motor3.cena, motor3.cam); requestAnimationFrame(motorQuadro);
}
function motorTirar(k, fora) { motorRodando = false; car.motor = car.motor || {}; if (fora) car.motor[k] = 1; else delete car.motor[k]; carSalvar(); motorDesenhar(); }
function motorZoom(f) { motor3.dist = Math.min(30, Math.max(2.5, motor3.dist * f)); }
function motorDesenhar() {
 const bt = function(a, t) { return '<button type="button" class="el-btn" onclick="' + a + '">' + t + '</button>'; };
 const fora = Object.keys(motorLista()).filter(motorFora), p = motorLista()[motorSel];
 document.getElementById('carConteudo').innerHTML = '<div class="page-head"><div class="page-head-text"><h2>' + (motorInterno ? 'Motor por dentro' : 'Cofre do motor') + '</h2></div>' + bt(motorInterno ? 'motorVista(false)' : 'motorVista(true)', motorInterno ? 'Ver o cofre' : 'Motor por dentro') + bt('carModo=\'carro\';carDesenhar()', 'Ver o carro') + '</div>'
  + '<div class="el-grid"><div><div class="el-card"><div class="el-chips">' + (motorInterno ? bt('motorRodando=false;motorFluxo=\'\';motorExplodir=!motorExplodir;motor3.dist=motorExplodir?18:9;motorDesenhar()', motorExplodir ? 'Montado' : 'Explodido') : '') + (motorInterno ? '<label>Mostrar o caminho<select onchange="motorVerFluxo(this.value)"><option value="">Nenhum</option>' + Object.keys(MOTOR_FLUXOS).map(function(k) { return '<option value="' + k + '"' + (k === motorFluxo ? ' selected' : '') + '>' + MOTOR_FLUXOS[k][0] + '</option>'; }).join('') + '</select></label>' : '') + (motorInterno ? bt('motorLigar()', motorRodando ? '■ Parar motor' : '▶ Ligar motor') : '') + (motorRodando && motorInterno ? '<label>Velocidade<input type="range" min="0.1" max="3" step="0.1" value="' + motorVel + '" oninput="motorVel=Number(this.value)"></label>' : '') + (motorInterno ? bt('motorRodando=false;motorSoCorreia=!motorSoCorreia;motorDesenhar()', motorSoCorreia ? 'Ver motor todo' : 'Só a correia dentada') : '') + bt('motorZoom(.8)', '＋') + bt('motorZoom(1.25)', '−') + bt('car.motor={};carSalvar();motorDesenhar()', 'Recolocar tudo') + '</div><div id="motorBox">Carregando 3D…</div>'
  + '<p class="el-dica">Arraste para girar. Toque numa peça.</p>' + (motorInterno ? '<p><b id="motorTempos"></b></p><small>Celta 2010 · 1.0 VHCE Flexpower · 999 cm³ · 4 cilindros · 8 válvulas · ordem de ignição 1-3-4-2</small>' : '') + (p ? '<div class="el-painel"><b>' + p[0] + '</b><p>' + (motorInterno ? MOTOR_FUNCAO[motorSel] || MOTOR_FUNCAO[motorSel.replace(/\d$/, '')] || '' : '') + '</p><div class="el-chips">' + (motorFora(motorSel) ? bt('motorTirar(motorSel,0)', 'Recolocar') : bt('motorTirar(motorSel,1)', 'Retirar')) + '</div></div>' : '')
  + '<small>Esquema ilustrativo: confira a posição e os parafusos no veículo.</small></div></div><div><div class="el-card"><h3>Peças (' + fora.length + ' fora)</h3>'
  + Object.keys(motorLista()).map(function(k) { return '<div class="el-item"><label><input type="checkbox"' + (motorFora(k) ? ' checked' : '') + ' onchange="motorSel=\'' + k + '\';motorTirar(\'' + k + '\',this.checked)"> ' + (motorInterno ? (motorLista()[k][3] ? motorLista()[k][3] + ' · ' : '') : MOTOR_NUM.indexOf(k) >= 0 ? (MOTOR_NUM.indexOf(k) + 1) + '. ' : '') + motorLista()[k][0] + '</label></div>'; }).join('')
  + '</div><div class="el-card"><h3>Parafusos guardados (' + fora.reduce(function(t, k) { return t + motorLista()[k][1]; }, 0) + ')</h3>' + (fora.filter(function(k) { return motorLista()[k][1]; }).map(function(k) { return '<div class="el-item">' + motorLista()[k][0] + ': ' + motorLista()[k][1] + '</div>'; }).join('') || '<small>Nenhum.</small>') + '</div></div></div>';
 carTres(function() {
  const box = document.getElementById('motorBox'); if (!box) return;
  try { if (!motor3) motorCriar(); } catch (e) { box.textContent = 'Este aparelho não conseguiu abrir o 3D.'; return; }
  box.textContent = ''; box.appendChild(motor3.r.domElement); motorArrumar(); motorParado();
  if (!motor3.rodando) { motor3.rodando = true; requestAnimationFrame(motorQuadro); }
 });
}

/* ===== Correia dentada: números do desenho do catálogo ===== */
function correiaDentada(P) {
 const C = '#d9dce0', D = '#9aa1a9', K = '#3f454d', eixo = [0, 0, Math.PI / 2], perfil = [0, Math.PI / 2, 0];
 const cx = function(cor, x, y, z, l, h, p, g) { return ['c', cor, x, y, z, [l, h, p], g]; };
 const cil = function(cor, x, y, z, r, h) { return ['y', cor, x, y, z, [r, h], eixo]; };
 const anel = function(cor, x, y, z, r, t) { return ['o', cor, x, y, z, [r, t], perfil]; };
 const paraf = function(x, y, z) { return [cil(K, x, y, z, .025, .2), cil(D, x - .11, y, z, .05, .05)]; };
 const engrenagem = function(x, y, r, dentes) {
  return [cil(D, x, y, 0, r, .14), anel(K, x - .075, y, 0, r * .65, .02), cil(C, x - .08, y, 0, r * .28, .05)].concat(Array.from({ length: dentes }, function(_, i) { const a = i / dentes * Math.PI * 2; return cx(K, x, y + Math.sin(a) * r, Math.cos(a) * r, .13, .05, .035, [-a, 0, 0]); }));
 };
 const volta = [[1.85, 0], [1.74, .22], [1.52, .33], [1.3, .24], [.75, .14], [.55, .12], [.3, .18], [0, .2], [-.2, 0], [0, -.2], [.75, -.26], [1.3, -.32], [1.52, -.33], [1.74, -.22], [1.85, 0]];
 P.i_d_capa_tras = ['Capa traseira da correia', 3, [anel(C, -1.38, 1.52, 0, .42, .05), anel(C, -1.38, 0, 0, .27, .05), cx(C, -1.36, .75, .39, .06, 1.6, .08), cx(C, -1.36, .75, -.39, .06, 1.6, .08), cx(C, -1.36, 1.05, 0, .05, .14, .75), cx(C, -1.36, .4, 0, .05, .14, .75)], '1', [-.7, 0, 0]];
 P.i_d_eng_comando = ['Engrenagem do comando e parafuso', 1, engrenagem(-1.52, 1.52, .31, 30).concat(paraf(-1.66, 1.52, 0)), '3', [-1.35, 0, 0]];
 P.i_d_tensor = ['Tensor da correia e parafuso', 1, [cil(D, -1.52, .65, .34, .14, .14), anel(K, -1.6, .65, .34, .09, .025), cx(C, -1.44, .72, .38, .05, .3, .12)].concat(paraf(-1.64, .65, .34)), '5', [-1.35, 0, .65]];
 P.i_d_correia = ['Correia dentada', 0, [-.045, 0, .045].map(function(d) { return ['t', '#23262b', volta.map(function(v) { return [-1.52 + d, v[0], v[1]]; }), .028]; }), '7', [-2.1, 0, 0]];
 P.i_d_eng_vira = ['Engrenagem do virabrequim e parafuso', 1, engrenagem(-1.52, 0, .17, 16).concat(paraf(-1.66, 0, 0)), '8', [-1.35, -.15, 0]];
 P.i_d_capa_sup = ['Capa superior da correia', 3, [cx(C, -1.68, 1.42, 0, .05, .85, .8), cil(C, -1.68, 1.8, 0, .4, .05)].concat([0, 1, 2, 3].map(function(i) { return cx(D, -1.72, 1.55, 0, .02, .55, .025, [i * .785, 0, 0]); })), '11', [-2.9, .2, 0]];
 P.i_d_capa_inf = ['Capa inferior da correia', 2, [cx(C, -1.68, .55, .28, .05, .85, .2), cx(C, -1.68, .55, -.28, .05, .85, .2), anel(C, -1.68, 0, 0, .3, .08), cx(C, -1.68, .5, 0, .05, .14, .5)], '12', [-2.9, -.2, 0]];
}

/* ===== Comando, válvulas e periféricos ===== */
const MOTOR_CIL = [-.9, -.3, .3, .9], MOTOR_FOGO = [0, 3 * Math.PI, Math.PI, 2 * Math.PI]; /* ordem de ignição 1-3-4-2 */
function pecasCompletas(P) {
 const C = '#d9dce0', D = '#9aa1a9', K = '#3f454d', X = [0, 0, Math.PI / 2], Z = [Math.PI / 2, 0, 0];
 const cx = function(cor, x, y, z, l, h, p) { return ['c', cor, x, y, z, [l, h, p]]; };
 const cl = function(cor, x, y, z, r, h, g) { return ['y', cor, x, y, z, [r, h], g]; };
 const tb = function(cor, pts, r) { return ['t', cor, pts, r]; };
 const comando = [cl(C, -.1, 1.68, 0, .045, 2.55, X)];
 MOTOR_CIL.forEach(function(x, i) {
  [['adm', -.1, 2.5 * Math.PI, -.13], ['esc', .1, 1.5 * Math.PI, .13]].forEach(function(v) {
   const a = Math.PI - (MOTOR_FOGO[i] + v[2]) / 2, px = x + v[1];
   comando.push(cl('#c3c8ce', px, 1.68 + Math.cos(a) * .035, Math.sin(a) * .035, .065, .07, X));
   P['i_v' + v[0] + (i + 1)] = ['Válvula de ' + (v[0] === 'adm' ? 'admissão ' : 'escape ') + (i + 1), 0, [cl(C, px, 1.45, 0, .018, .3), cl(v[0] === 'adm' ? '#57c4ee' : '#c4785a', px, 1.31, 0, .085, .03), cl(D, px, 1.595, 0, .05, .04)].concat([0, 1, 2].map(function(j) { return ['o', K, px, 1.49 + j * .032, 0, [.045, .008], Z]; })), '', [0, 2.35, v[3] * 4]];
  });
  P['i_vela' + (i + 1)] = ['Vela de ignição ' + (i + 1), 0, [cl(C, x, 1.62, .3, .04, .24), cl(K, x, 1.47, .3, .05, .1), cl(D, x, 1.38, .3, .025, .08)], '', [0, 2.2, 1.3]];
 });
 P.i_comando = ['Comando de válvulas', 4, comando, '', [0, 2.9, 0]];
 P.i_admissao = ['Coletor de admissão', 7, MOTOR_CIL.map(function(x) { return tb(C, [[x, 1.5, -.38], [x, 1.8, -.62], [x * .8, 1.6, -.95]], .085); }).concat([cl(C, 0, 1.58, -.98, .14, 2.0, X)]), '', [0, .5, -2.4]];
 P.i_borboleta = ['Corpo de borboleta', 3, [cl(D, 1.18, 1.58, -.98, .15, .2, X), cx(K, 1.18, 1.76, -.98, .14, .12, .14)], '', [1.2, .5, -2.4]];
 P.i_flauta = ['Flauta e bicos injetores', 4, [tb(D, [[-1.0, 1.86, -.56], [1.0, 1.86, -.56]], .035)].concat(MOTOR_CIL.map(function(x) { return cl('#3f7f5a', x, 1.74, -.5, .04, .18, Z); })), '', [0, 1.5, -2.2]];
 P.i_escape = ['Coletor de escape', 7, MOTOR_CIL.map(function(x) { return tb('#a8876f', [[x, 1.45, .38], [x, 1.3, .62], [x * .3, .65, .72]], .075); }).concat([cl('#8f7260', 0, .45, .72, .17, .5)]), '', [0, -.2, 2.2]];
 P.i_bobina = ['Bobina e cabos de vela', 2, [cx(K, 1.45, 1.55, .25, .22, .25, .34)].concat(MOTOR_CIL.map(function(x, i) { return tb('#2b3038', [[1.4, 1.66, .15 + i * .07], [x + .1, 2.02, .42], [x, 1.76, .3]], .025); })), '', [1.3, 1.6, 1.2]];
 P.i_oleo_bomba = ['Bomba de óleo e pescador', 6, [cx(D, -1.33, 0, -.28, .14, .34, .34), tb(K, [[-1.3, -.15, -.25], [-.8, -.55, -.1], [-.2, -.66, 0]], .04), cl(K, -.2, -.7, 0, .12, .05)], '', [-.5, -1.3, -1.5]];
 P.i_filtro_oleo = ['Filtro de óleo', 0, [cl('#57c4ee', -.55, .3, -.62, .17, .34, Z), cl(K, -.55, .3, -.82, .1, .07, Z)], '', [0, -.2, -2.6]];
 P.i_bomba_agua = ['Bomba de água', 3, [cl(D, -1.3, .72, -.2, .2, .14, X), cl(C, -1.4, .72, -.2, .12, .08, X)], '', [-1.6, .5, -1.6]];
 P.i_termo = ['Válvula termostática', 2, [cl(D, 1.38, 1.5, -.12, .11, .14, X), tb(K, [[1.44, 1.5, -.12], [1.7, 1.5, -.15], [1.8, 1.2, -.2]], .06)], '', [1.5, .9, -.8]];
 P.i_alternador = ['Alternador', 3, [cl(C, -1.05, .7, .75, .27, .4, X), cl(D, -1.33, .7, .75, .12, .1, X)].concat(Array.from({ length: 12 }, function(_, i) { return cx(K, -1.05, .7 + Math.sin(i * .524) * .27, .75 + Math.cos(i * .524) * .27, .3, .03, .03); })), '', [-1.0, .1, 2.6]];
 P.i_partida = ['Motor de partida', 2, [cl(D, 1.18, .05, .7, .2, .55, X), cl(K, 1.2, .3, .7, .1, .42, X), cl(C, 1.52, .05, .7, .09, .14, X)], '', [.7, -.9, 2.4]];
 P.i_sensor = ['Sensor de rotação', 1, [cl(K, -1.6, -.42, .1, .05, .24), tb(K, [[-1.6, -.52, .1], [-1.45, -.65, .3], [-1.0, -.55, .45]], .02)], '', [-2.2, -1.9, .8]];
}

/* para que serve cada peça (pela chave, sem o número do cilindro) */
const MOTOR_FUNCAO = { i_tampa: 'Fecha o comando e segura o óleo no cabeçote.', i_cabecote: 'Fecha os cilindros e leva válvulas, velas e comando.', i_junta: 'Veda compressão, água e óleo entre bloco e cabeçote.', i_bloco: 'Estrutura dos cilindros e apoio do virabrequim.', i_pistao: 'Recebe a força da queima e desce no cilindro.', i_aneis: 'Vedam a compressão e controlam o óleo.', i_biela: 'Liga o pistão ao virabrequim.', i_bbiela: 'Reduzem o atrito entre biela e virabrequim.', i_capa: 'Prende a biela ao virabrequim.', i_vira: 'Transforma o sobe e desce em rotação.', i_bsup: 'Apoiam o virabrequim sobre uma película de óleo.', i_binf: 'Apoiam o virabrequim sobre uma película de óleo.', i_mancais: 'Prendem o virabrequim ao bloco.', i_parafm: 'Fixam as capas dos mancais.', i_carter: 'Reservatório do óleo do motor.', i_retentor: 'Impede vazamento de óleo na traseira.', i_volante: 'Suaviza o giro e recebe a embreagem.', i_polia: 'Aciona os acessórios pela correia externa.', i_comando: 'Abre as válvulas no momento certo. Gira à metade da rotação.', i_vadm: 'Deixa entrar a mistura no cilindro.', i_vesc: 'Solta os gases queimados.', i_vela: 'Solta a faísca que inicia a queima.', i_admissao: 'Distribui o ar para os cilindros.', i_borboleta: 'Controla a entrada de ar conforme o acelerador.', i_flauta: 'Leva combustível aos bicos, que pulverizam na admissão.', i_escape: 'Conduz os gases queimados ao escapamento.', i_bobina: 'Gera a alta tensão das velas.', i_oleo_bomba: 'Puxa o óleo do cárter e o envia sob pressão.', i_filtro_oleo: 'Retém as impurezas do óleo.', i_bomba_agua: 'Faz o líquido de arrefecimento circular.', i_termo: 'Só libera água ao radiador com o motor quente.', i_alternador: 'Carrega a bateria e alimenta a parte elétrica.', i_partida: 'Gira o volante para dar a partida.', i_sensor: 'Informa a posição do virabrequim à central.', i_d_capa_tras: 'Protege a parte de trás da correia.', i_d_eng_comando: 'Gira o comando.', i_d_tensor: 'Mantém a correia esticada.', i_d_correia: 'Sincroniza virabrequim e comando.', i_d_eng_vira: 'Move a correia dentada.', i_d_capa_sup: 'Protege a correia.', i_d_capa_inf: 'Protege a correia.' };

/* ===== funcionamento: virabrequim, pistões, bielas, comando e válvulas em sincronia ===== */
let motorRodando = false, motorAng = 0, motorVel = 1, motorUltimo = 0;
const MOTOR_NUCLEO = /^i_(disco|plato|tuchos|bloco|cabecote|pistao|aneis|biela|bbiela|capa|vira|comando|vadm|vesc|vela|volante|polia|d_eng|d_correia|d_tensor)/;
function motorAnimar(agora) {
 const G = motor3.G;
 motorAng = (motorAng + Math.min(.05, (agora - motorUltimo) / 1000 || 0) * 3 * motorVel) % (4 * Math.PI); motorUltimo = agora;
 const t = motorAng, eixoX = new THREE.Vector3(1, 0, 0);
 const girar = function(g, ang, cy) { const c = new THREE.Vector3(0, cy, 0); g.quaternion.setFromAxisAngle(eixoX, ang); g.position.copy(c).sub(c.applyQuaternion(g.quaternion)); };
 ['i_vira', 'i_volante', 'i_polia', 'i_d_eng_vira', 'i_disco', 'i_plato'].forEach(function(k) { girar(G[k], t, 0); });
 ['i_comando', 'i_d_eng_comando'].forEach(function(k) { girar(G[k], t / 2, 1.68 - (k === 'i_comando' ? 0 : .16)); });
 const texto = [];
 MOTOR_CIL.forEach(function(x, i) {
  const q = i === 0 || i === 3 ? .2 : -.2, a = t + (q > 0 ? 0 : Math.PI), y = .2 * Math.cos(a), z = .2 * Math.sin(a), topo = y + Math.sqrt(.7396 - z * z), sobe = topo - (q + .86), n = i + 1;
  ['i_pistao', 'i_aneis'].forEach(function(k) { G[k + n].position.set(0, sobe, 0); });
  const rot = new THREE.Quaternion().setFromAxisAngle(eixoX, Math.atan2(-z, topo - y));
  ['i_biela', 'i_bbiela', 'i_capa'].forEach(function(k) { const g = G[k + n], velho = new THREE.Vector3(0, q, 0).applyQuaternion(rot); g.quaternion.copy(rot); g.position.set(0, y - velho.y, z - velho.z); });
  const fase = (t - MOTOR_FOGO[i] + 4 * Math.PI) % (4 * Math.PI), tempo = Math.floor(fase / Math.PI);
  G['i_vesc' + n].position.set(0, tempo === 1 ? -.07 * Math.sin(fase - Math.PI) : 0, 0);
  G['i_vadm' + n].position.set(0, tempo === 2 ? -.07 * Math.sin(fase - 2 * Math.PI) : 0, 0);
  G['i_vela' + n].traverse(function(m) { if (m.isMesh) m.material.emissive.set(fase < .45 ? '#ff7a00' : '#000000'); });
  texto.push('Cil. ' + n + ': ' + ['explosão', 'escape', 'admissão', 'compressão'][tempo]);
 });
 const e = document.getElementById('motorTempos'); if (e) e.textContent = texto.join(' · ');
}
function motorLigar() {
 motorRodando = !motorRodando;
 if (motorRodando) { motorExplodir = false; motorSoCorreia = false; motorSel = null; car.motor = {}; motor3.dist = 7; motor3.giro = 1.3; motor3.alto = 1.4; }
 motorDesenhar();
}

/* ===== Embreagem, câmbio, acessórios, sensores e vedações ===== */
function pecasExtras(P) {
 const C = '#d9dce0', D = '#9aa1a9', K = '#3f454d', X = [0, 0, Math.PI / 2], Z = [Math.PI / 2, 0, 0], L = [0, Math.PI / 2, 0];
 const cx = function(cor, x, y, z, l, h, p) { return ['c', cor, x, y, z, [l, h, p]]; };
 const cl = function(cor, x, y, z, r, h, g) { return ['y', cor, x, y, z, [r, h], g]; };
 const an = function(cor, x, y, z, r, t, g) { return ['o', cor, x, y, z, [r, t], g]; };
 const tb = function(cor, pts, r) { return ['t', cor, pts, r]; };
 const n = function(q, f) { return Array.from({ length: q }, function(_, i) { return f(i); }); };
 const peca = function(k, nome, parafusos, formas, ex, funcao) { P[k] = [nome, parafusos, formas, '', ex]; MOTOR_FUNCAO[k] = funcao; };
 peca('i_disco', 'Disco de embreagem', 0, [cl('#8a6d4f', 1.82, 0, 0, .46, .05, X), cl(D, 1.82, 0, 0, .14, .12, X)].concat(n(6, function(i) { return cl(K, 1.85, Math.sin(i * 1.047) * .22, Math.cos(i * 1.047) * .22, .045, .05, X); })), [1.9, -1.0, 0], 'Liga e desliga o motor do câmbio.');
 peca('i_plato', 'Platô de embreagem', 6, [an(D, 1.94, 0, 0, .47, .06, L), an(K, 1.98, 0, 0, .18, .025, L)].concat(n(12, function(i) { const a = i * .524; return ['c', C, 1.99, Math.sin(a) * .31, Math.cos(a) * .31, [.03, .26, .04], [Math.PI / 2 - a, 0, 0]]; })), [2.6, -1.0, 0], 'Pressiona o disco contra o volante.');
 peca('i_rolamento', 'Rolamento de embreagem', 0, [cl(C, 2.14, 0, 0, .13, .12, X)], [3.2, -1.0, 0], 'Empurra o platô quando se pisa no pedal.');
 peca('i_cambio', 'Caixa de câmbio F17', 9, [cl(C, 2.3, 0, 0, .66, .22, X), cl(D, 2.65, -.05, 0, .48, .5, X), cl(C, 3.0, -.1, 0, .34, .25, X), cx(D, 2.65, .45, 0, .45, .18, .4), cl(K, 2.6, -.35, .45, .12, .2, Z)].concat(n(8, function(i) { return cl(K, 2.2, Math.sin(i * .785) * .58, Math.cos(i * .785) * .58, .03, .08, X); })), [4.2, -.4, 0], 'Multiplica o torque e envia às rodas.');
 peca('i_correia_acess', 'Correia de acessórios', 0, [tb('#23262b', [[-1.9, .34, -.05], [-1.9, .95, .55], [-1.9, .92, .95], [-1.9, .45, .98], [-1.9, -.1, 1.15], [-1.9, -.5, .95], [-1.9, -.34, .1], [-1.9, 0, -.34], [-1.9, .34, -.05]], .03)], [-4.3, .2, .6], 'Move o alternador e o compressor.');
 peca('i_compressor', 'Compressor do ar-condicionado (se houver)', 4, [cl(D, -1.3, -.25, .85, .24, .6, X), cl(K, -1.75, -.25, .85, .2, .12, X)], [-.8, -1.2, 2.6], 'Comprime o gás do ar-condicionado.');
 peca('i_catalisador', 'Catalisador', 3, [cl('#b9bec5', 0, -.25, .95, .24, .75), tb('#a8876f', [[0, .25, .75], [0, .15, .95]], .09), tb(D, [[0, -.6, .95], [0, -.9, 1.0], [.8, -1.0, 1.0]], .09)], [0, -1.6, 2.8], 'Reduz os gases poluentes.');
 peca('i_sonda', 'Sonda lambda', 0, [cl(K, .28, .1, .98, .05, .2, X), tb('#111111', [[.38, .1, .98], [.7, .4, .9], [.9, 1.2, .7]], .015)], [1.0, -1.2, 3.2], 'Mede o oxigênio do escape para corrigir a mistura.');
 peca('i_sensor_temp', 'Sensor de temperatura', 0, [cl('#c8a25a', 1.42, 1.68, -.28, .05, .16, X)], [2.2, 1.2, -1.0], 'Informa a temperatura do motor.');
 peca('i_sensor_det', 'Sensor de detonação', 1, [cl(K, .0, .9, -.44, .08, .07, Z)], [0, .3, -3.0], 'Detecta batida de pino.');
 peca('i_sensor_map', 'Sensor de pressão da admissão (MAP)', 1, [cx(K, -.5, 1.75, -1.0, .18, .13, .14)], [-.5, 1.6, -3.0], 'Mede a pressão do ar na admissão.');
 peca('i_parafcab', 'Parafusos do cabeçote', 10, n(10, function(i) { return cl(K, -1.15 + (i % 5) * .575, 1.45, i < 5 ? -.22 : .22, .028, .65); }), [0, 3.5, 0], 'Fixam o cabeçote ao bloco.');
 peca('i_tuchos', 'Tuchos hidráulicos', 0, [].concat.apply([], MOTOR_CIL.map(function(x) { return [-.1, .1].map(function(d) { return cl(D, x + d, 1.6, -.13, .045, .14); }); })), [0, 2.5, -1.2], 'Mantêm a folga das válvulas automaticamente.');
 peca('i_junta_adm', 'Junta da admissão', 0, MOTOR_CIL.map(function(x) { return an('#c4785a', x, 1.5, -.38, .1, .018); }), [0, .5, -1.5], 'Veda entre coletor e cabeçote.');
 peca('i_junta_esc', 'Junta do escape', 0, MOTOR_CIL.map(function(x) { return an('#c4785a', x, 1.45, .38, .095, .018); }), [0, -.2, 1.3], 'Veda a saída dos gases.');
 peca('i_junta_carter', 'Junta do cárter', 0, [cx('#c4785a', 0, -.49, -.36, 2.55, .025, .05), cx('#c4785a', 0, -.49, .36, 2.55, .025, .05), cx('#c4785a', -1.26, -.49, 0, .05, .025, .75), cx('#c4785a', 1.26, -.49, 0, .05, .025, .75)], [0, -2.55, 0], 'Veda o cárter.');
 peca('i_bujao', 'Bujão do cárter', 0, [cl('#c8a25a', 1.2, -.78, 0, .06, .12, X)], [1.0, -3.2, 0], 'Por onde se escoa o óleo.');
 peca('i_vareta', 'Vareta de óleo', 0, [tb(D, [[.75, -.5, -.3], [.8, .8, -.55], [.85, 1.75, -.55]], .022), an('#57c4ee', .85, 1.82, -.55, .06, .018)], [.5, .6, -3.2], 'Mostra o nível do óleo.');
 peca('i_ret_diant', 'Retentor dianteiro', 0, [an(K, -1.31, 0, 0, .13, .04, L)], [-.7, 0, 0], 'Veda a frente do virabrequim.');
 peca('i_mangueiras', 'Mangueiras de arrefecimento', 4, [tb(K, [[1.8, 1.2, -.2], [1.9, .4, -.5], [1.6, .1, -1.0]], .07), tb(K, [[-1.45, .72, -.2], [-1.8, .9, -.7], [-1.6, 1.3, -1.1]], .07)], [0, .9, -3.6], 'Levam o líquido ao radiador e de volta.');
}

/* ===== caminhos do óleo, da água e do ar (bolinhas em movimento) ===== */
let motorFluxo = '';
const MOTOR_FLUXOS = { oleo: ['Óleo', '#d99a00', [[[-.2, -.7, 0], [-1.33, -.1, -.28], [-.55, .3, -.62], [-.5, .3, -.3], [-1.2, 0, 0], [1.2, 0, 0]], [[-.55, .3, -.5], [-1.0, 1.0, -.3], [-1.0, 1.68, 0], [1.1, 1.68, 0], [1.2, .6, .2], [.6, -.65, .1]]]], agua: ['Água', '#1d8fe0', [[[-1.6, 1.3, -1.1], [-1.3, .72, -.2], [-1.1, .9, .3], [1.1, .9, .3], [1.2, 1.45, 0], [1.38, 1.5, -.12], [1.8, 1.2, -.2], [1.6, .1, -1.0]]]], ar: ['Ar e gases', '#e8532f', MOTOR_CIL.map(function(x) { return [[1.3, 1.58, -.98], [x * .8, 1.6, -.95], [x, 1.8, -.62], [x, 1.45, -.2], [x, 1.1, 0], [x, 1.45, .3], [x, 1.3, .62], [0, .45, .72], [0, -.6, .95], [.8, -1.0, 1.0]]; })] };
let motorBolas = null;
function motorFluir(agora) {
 if (!motorBolas || motorBolas.nome !== motorFluxo) {
  if (motorBolas) motor3.cena.remove(motorBolas.g);
  const g = new THREE.Group(), f = MOTOR_FLUXOS[motorFluxo], lista = [];
  (f ? f[2] : []).forEach(function(pts) {
   const c = new THREE.CatmullRomCurve3(pts.map(function(p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
   g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(100)), new THREE.LineBasicMaterial({ color: f[1], depthTest: false })));
   for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshBasicMaterial({ color: f[1], depthTest: false })); g.add(b); lista.push({ b: b, c: c, t: i / 14 }); }
  });
  motor3.cena.add(g); motorBolas = { nome: motorFluxo, g: g, lista: lista };
 }
 motorBolas.lista.forEach(function(x) { x.b.position.copy(x.c.getPointAt((x.t + agora * .00012) % 1)); });
}
function motorVerFluxo(v) { motorFluxo = v; if (v) { motorExplodir = false; motorSoCorreia = false; car.motor = {}; motor3.dist = 8.5; } motorDesenhar(); }

/* ===== Motor por dentro (vista explodida). Números iguais aos do desenho do catálogo ===== */
/* chave: [nome, parafusos, formas, número, deslocamento explodido] */
const INTERNO_PECAS = (function() {
 const C = '#d9dce0', D = '#9aa1a9', K = '#565d66', B = '#c8a25a', A = '#57c4ee', P = {};
 const c = function(cor, x, y, z, l, h, p, g) { return ['c', cor, x, y, z, [l, h, p], g]; };
 const y = function(cor, x, yy, z, r, h, g) { return ['y', cor, x, yy, z, [r, h], g]; };
 const o = function(cor, x, yy, z, r, t, g, arco) { return ['o', cor, x, yy, z, [r, t, arco], g]; };
 const eixoX = [0, 0, Math.PI / 2], plano = [Math.PI / 2, 0, 0], perfil = [0, Math.PI / 2, 0];
 const n = function(q, f) { return Array.from({ length: q }, function(_, i) { return f(i); }); };
 const cil = [-.9, -.3, .3, .9], mancal = [-1.2, -.6, 0, .6, 1.2], pino = [.2, -.2, -.2, .2];
 P.i_tampa = ['Tampa de válvulas', 8, [c(C, 0, 1.82, 0, 2.45, .2, .55), c(D, 0, 1.95, 0, 2.0, .07, .3), y(A, .6, 2.02, 0, .12, .09)], '', [0, 2.7, 0]];
 P.i_cabecote = ['Cabeçote', 10, [c(C, 0, 1.52, 0, 2.55, .34, .72)].concat(n(4, function(i) { return y(K, cil[i], 1.52, .37, .12, .03, plano); }), n(10, function(i) { return y(D, -1.1 + (i % 5) * .55, 1.72, i < 5 ? -.29 : .29, .04, .08); })), '', [0, 2.0, 0]];
 P.i_junta = ['Junta do cabeçote', 0, [c(K, 0, 1.31, -.33, 2.55, .025, .08), c(K, 0, 1.31, .33, 2.55, .025, .08)].concat(n(4, function(i) { return o(K, cil[i], 1.31, 0, .27, .022, plano); })), '26', [0, 1.5, 0]];
 P.i_bloco = ['Bloco do motor', 0, [c(D, 0, .72, -.34, 2.55, 1.1, .08), c(D, -1.25, .72, 0, .07, 1.1, .7), c(D, 1.25, .72, 0, .07, 1.1, .7), c(D, 0, .28, .34, 2.55, .22, .08)].concat(n(4, function(i) { return ['u', '#c3c8ce', cil[i], .8, 0, [.265, .94]]; }), n(4, function(i) { return o(K, cil[i], 1.27, 0, .275, .025, plano); }), n(7, function(i) { return c(C, -1.05 + i * .35, .55, -.4, .05, .7, .05); })), '1', [0, 0, -1.25]];
 cil.forEach(function(x, i) {
  const q = pino[i], topo = q + .86, k = i + 1, sobe = 1.0;
  P['i_pistao' + k] = ['Pistão ' + k, 0, [y(C, x, topo, 0, .245, .32), y(K, x, topo - .03, 0, .075, .5, plano)], '10', [0, sobe, .1]];
  P['i_aneis' + k] = ['Anéis do pistão ' + k, 0, n(3, function(j) { return o(K, x, topo + .13 - j * .065, 0, .25, .014, plano); }), '', [0, sobe + .5, .1]];
  P['i_biela' + k] = ['Biela ' + k, 0, [c(D, x, q + .44, 0, .09, .66, .07), o(D, x, topo - .03, 0, .085, .035, perfil), o(D, x, q, 0, .15, .045, perfil, Math.PI)], '11', [0, sobe - .45, .75]];
  P['i_bbiela' + k] = ['Bronzinas de biela ' + k, 0, [o(B, x, q, 0, .11, .022, perfil), o(A, x, q, 0, .11, .008, perfil)], '13', [0, -.1, 1.15]];
  P['i_capa' + k] = ['Capa e parafusos da biela ' + k, 2, [o(D, x, q, 0, .15, .045, [0, Math.PI / 2, Math.PI], Math.PI), y(K, x, q - .09, -.15, .025, .2), y(K, x, q - .09, .15, .025, .2)], '12', [0, -.75, .9]];
 });
 P.i_vira = ['Virabrequim', 0, mancal.map(function(x) { return y(C, x, 0, 0, .11, .2, eixoX); }).concat([].concat.apply([], cil.map(function(x, i) { const q = pino[i]; return [y(C, x, q, 0, .085, .25, eixoX), c(D, x - .16, q / 2, 0, .1, .44, .24), c(D, x + .16, q / 2, 0, .1, .44, .24)]; })), [y(C, -1.45, 0, 0, .075, .34, eixoX), y(D, 1.38, 0, 0, .2, .12, eixoX)]), '22', [0, -1.0, 0]];
 P.i_bsup = ['Bronzinas de mancal superiores', 0, mancal.map(function(x, i) { return o(i === 2 ? A : B, x, 0, 0, .135, .028, perfil, Math.PI); }), '18', [0, -.45, 0]];
 P.i_binf = ['Bronzinas de mancal inferiores', 0, mancal.map(function(x, i) { return o(i === 2 ? A : B, x, 0, 0, .135, .028, [0, Math.PI / 2, Math.PI], Math.PI); }), '19', [0, -1.55, 0]];
 P.i_mancais = ['Capas dos mancais', 10, mancal.map(function(x) { return c(D, x, -.21, 0, .18, .13, .52); }), '', [0, -1.75, 0]];
 P.i_parafm = ['Parafusos dos mancais', 0, [].concat.apply([], mancal.map(function(x) { return [-.19, .19].map(function(z) { return y(K, x, -.3, z, .035, .32); }); })), '21', [0, -2.25, 0]];
 P.i_carter = ['Cárter', 12, [c(K, 0, -.55, 0, 2.55, .07, .75), c(K, .5, -.75, 0, 1.3, .34, .55)], '', [0, -2.85, 0]];
 P.i_retentor = ['Retentor traseiro', 0, [o(K, 1.48, 0, 0, .2, .055, perfil)], '16', [.55, -1.0, 0]];
 P.i_volante = ['Volante do motor', 6, [y(D, 1.62, 0, 0, .55, .08, eixoX), o(K, 1.62, 0, 0, .57, .035, perfil), y(C, 1.68, 0, 0, .2, .06, eixoX)].concat(n(6, function(i) { return y(K, 1.72, Math.sin(i * 1.047) * .12, Math.cos(i * 1.047) * .12, .03, .05, eixoX); })), '14', [1.2, -1.0, 0]];
 P.i_polia = ['Polia do virabrequim', 1, [y(D, -1.72, 0, 0, .3, .14, eixoX), y(C, -1.78, 0, 0, .15, .08, eixoX), y(K, -1.86, 0, 0, .06, .1, eixoX)].concat(n(3, function(i) { return o(K, -1.7 + i * .05, 0, 0, .34, .016, perfil); })), '23', [-3.6, 0, 0]];
 correiaDentada(P);
 pecasCompletas(P);
 pecasExtras(P);
 return P;
})();
let motorSoCorreia = false;
let motorInterno = false, motorExplodir = true, motor3fora = null, motor3dentro = null;
function motorVista(dentro) {
 if (motorInterno !== dentro) { if (motorInterno) motor3dentro = motor3; else motor3fora = motor3; motor3 = dentro ? motor3dentro : motor3fora; }
 motorInterno = dentro; motorSel = null; motorDesenhar();
}
function motorLista() { return motorInterno ? INTERNO_PECAS : MOTOR_PECAS; }
