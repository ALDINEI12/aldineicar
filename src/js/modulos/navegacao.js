/* ======================================================================
   Navegação entre abas e gestos
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function mostrarAba(nome) {
 if (window.__modoClienteVitrine) return;
 if (nome === 'admin' && !window.__isAdmin) {
   if (typeof mostrarToast === 'function') mostrarToast('Acesso restrito ao administrador.', 'aviso');
   nome = 'dashboard';
 }
 window.__abaAtual = nome;
 const ids = ['dashboard', 'materiais', 'clientes', 'historico', 'pdfeditor', 'loja', 'vitrine', 'vendas', 'revisoes', 'eletrica', 'carro', 'combustivel', 'agenda', 'gastos', 'leilao', 'admin'];
 ids.forEach(id => {
 const el = document.getElementById('aba-' + id);
 if (el) el.style.display = 'none';
 });
 document.querySelectorAll('.sidebar button, .sidebar .side-item').forEach(b => b.classList.remove('active'));
 document.querySelectorAll('.sidebar button, .sidebar .side-item').forEach(b => {
 const oc = b.getAttribute('onclick') || '';
 const da = b.getAttribute('data-aba') || '';
 if (da === nome || oc.indexOf("'" + nome + "'") >= 0 || oc.indexOf('"' + nome + '"') >= 0) {
   if (oc.indexOf('abrirModalOficina') >= 0 && nome !== 'config') return;
   b.classList.add('active');
 }
 });

 document.querySelectorAll('#bottom-nav .bn-item').forEach(b => {
 const aba = b.getAttribute('data-aba');
 if (aba === nome) b.classList.add('active');
 else b.classList.remove('active');
 });
 if (typeof centralizarAbaBottomNav === 'function') {
 setTimeout(function() { centralizarAbaBottomNav(nome); }, 30);
 }

 const search = document.querySelector('header .search');
 if (search) search.style.display = (nome === 'materiais') ? '' : 'none';

 const topAct = document.querySelector('.top-actions');
 if (topAct) topAct.style.display = (nome === 'materiais') ? 'flex' : 'none';

 if (typeof sincronizarResumoComAba === 'function') {
 sincronizarResumoComAba(nome === 'materiais');
 }

 if (nome === 'dashboard') {
 const btn = document.getElementById('btn-menu-dashboard');
 if (btn) btn.classList.add('active');
 }
 if (nome === 'dashboard') {
 const el = document.getElementById('aba-dashboard');
 if (el) { el.style.display = 'block'; if (typeof definirPeriodoDashRapido === 'function' && !window.__dashPeriodoIniciado) { window.__dashPeriodoIniciado = true; definirPeriodoDashRapido('hoje'); } else { renderDashboard(); } }
 return;
 }
 if (nome === 'leilao') { const elLq = document.getElementById('aba-leilao'); if (typeof leilRender === 'function') leilRender(); if (elLq) elLq.style.display = 'block'; return; }
 if (nome !== 'leilao' && document.body && document.body.classList.contains('prof-leiloeiro')) { if (typeof mostrarToast === 'function') mostrarToast('No modo leiloeiro só a aba Leilões fica disponível.', 'aviso'); }
 if (nome === 'materiais') { document.getElementById('aba-materiais').style.display = 'block'; return; }
 if (nome === 'clientes') { document.getElementById('aba-clientes').style.display = 'block'; return; }
 if (nome === 'historico') { document.getElementById('aba-historico').style.display = 'block'; return; }
 if (nome === 'pdfeditor') { const elPe = document.getElementById('aba-pdfeditor'); if (elPe) elPe.style.display = 'block'; if (typeof pdfEdAbrir === 'function') pdfEdAbrir(); return; }
 
 if (nome === 'agenda') {
 const el = document.getElementById('aba-agenda');
 if (el) {
 el.style.display = 'block';
 renderAgenda();
 const painel = document.getElementById('painel-bloqueio-agenda');
 if (painel) painel.style.display = 'none';
 }
 return;
 }
 if (nome === 'vitrine') {
 const el = document.getElementById('aba-vitrine');
 if (el) el.style.display = 'block';
 if (typeof atualizarCardLinkVitrine === 'function') atualizarCardLinkVitrine();
 if (typeof preencherCamposTextosVitrineAdmin === 'function') preencherCamposTextosVitrineAdmin();
 if (typeof renderServicosVitrineAdmin === 'function') renderServicosVitrineAdmin();
 return;
 }
 if (nome === 'loja') {
 document.getElementById('aba-loja').style.display = 'block';
 if (typeof carregarProdutosLoja === 'function') carregarProdutosLoja();
 else if (typeof carregarProdutosDaLoja === 'function') carregarProdutosDaLoja();
 return;
 }
 if (nome === 'vendas') {
 const el = document.getElementById('aba-vendas');
 if (el) el.style.display = 'block';
 renderizarListaVendasExclusiva();
 return;
 }
 if (nome === 'combustivel') {
 document.getElementById('aba-combustivel').style.display = 'block';
 desenharCombustivel();
 return;
 }
 if (nome === 'carro') {
 document.getElementById('aba-carro').style.display = 'block';
 abrirCarro3D();
 return;
 }
 if (nome === 'eletrica') {
 document.getElementById('aba-eletrica').style.display = 'block';
 abrirEletrica();
 return;
 }
 if (nome === 'revisoes') {
 document.getElementById('aba-revisoes').style.display = 'block';
 abrirRevisoes();
 return;
 }
 if (nome === 'gastos') {
 const el = document.getElementById('aba-gastos');
 if (el) el.style.display = 'block';
 if (typeof renderGastosOficina === 'function') renderGastosOficina();
 return;
 }
}

function toggleMenuMais() {
 const sheet = document.getElementById('menu-mais-sheet');
 if (!sheet) return;
 const aberto = sheet.classList.contains('aberto');
 if (aberto) {
 sheet.classList.remove('aberto');
 setTimeout(function() {
 if (!sheet.classList.contains('aberto')) sheet.style.display = 'none';
 }, 300);
 } else {
 sheet.style.display = 'flex';
 void sheet.offsetWidth;
 sheet.classList.add('aberto');
 }
}

function centralizarAbaBottomNav(nomeAba) {
 try {
 var track = document.getElementById('bn-scroll');
 if (!track) return;
 var alvo = null;
 if (nomeAba) {
 alvo = track.querySelector('.bn-item[data-aba="' + nomeAba + '"]');
 }
 if (!alvo) alvo = track.querySelector('.bn-item.active');
 if (!alvo) return;

 var trackRect = track.getBoundingClientRect();
 var itemRect = alvo.getBoundingClientRect();
 var delta = (itemRect.left + itemRect.width / 2) - (trackRect.left + trackRect.width / 2);
 var destino = track.scrollLeft + delta;

 var max = track.scrollWidth - track.clientWidth;
 if (destino < 0) destino = 0;
 if (destino > max) destino = max;

 if (typeof track.scrollTo === 'function') {
 try {
 track.scrollTo({ left: destino, behavior: 'smooth' });
 return;
 } catch (e1) {}
 }

 var inicio = track.scrollLeft;
 var dist = destino - inicio;
 if (Math.abs(dist) < 1) return;
 var t0 = null;
 var dur = 280;
 function step(ts) {
 if (!t0) t0 = ts;
 var p = Math.min(1, (ts - t0) / dur);

 var e = 1 - Math.pow(1 - p, 3);
 track.scrollLeft = inicio + dist * e;
 if (p < 1) requestAnimationFrame(step);
 }
 requestAnimationFrame(step);
 } catch (err) {}
}

