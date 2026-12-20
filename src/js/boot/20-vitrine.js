/* ======================================================================
   Inicialização — Vitrine pública e modo cliente
   (instruções executadas na ordem original do script)
   ====================================================================== */

window.__oficinaVitrineCache=window.__oficinaVitrineCache||null;

(function(){
 var orig=typeof abrirModalOrcamentoCliente==='function'?abrirModalOrcamentoCliente:null;
 if(!orig||orig.__servPatched) return;
 window.abrirModalOrcamentoCliente=function(){
 var r=orig.apply(this,arguments);
 preencherSelectServicosCliente(obterServicosVitrine(window.__oficinaVitrineCache||(typeof dadosOficina!=='undefined'?dadosOficina:null)));
 var p=document.getElementById('cliOrcServicoPreco'); if(p) p.textContent='';
 return r;
 };
 window.abrirModalOrcamentoCliente.__servPatched=true;
})();

(function(){
 var params=new URLSearchParams(window.location.search);
 var id=params.get('id')||params.get('loja')||params.get('user_id');
 if(!id) return;
 var run=function(){ carregarDadosOficinaVitrine(id); vitrineMostrarAba('servicos'); };
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run); else setTimeout(run,80);
})();

(function patchModalAgendamentoDisplay(){
 function openStyle(el){
 if(!el) return;
 el.style.display = 'flex';
 el.classList.add('aberto');
 }
 function closeStyle(el){
 if(!el) return;
 el.style.display = 'none';
 el.classList.remove('aberto');
 }
 var origA = window.abrirModalOrcamentoCliente;
 if (typeof origA === 'function' && !origA.__dispPatched) {
 window.abrirModalOrcamentoCliente = function(){
 var r = origA.apply(this, arguments);
 openStyle(document.getElementById('modal-orcamento-cliente'));
 return r;
 };
 window.abrirModalOrcamentoCliente.__dispPatched = true;
 }
 var origF = window.fecharModalOrcamentoCliente;
 if (typeof origF === 'function' && !origF.__dispPatched) {
 window.fecharModalOrcamentoCliente = function(){
 var r = origF.apply(this, arguments);
 closeStyle(document.getElementById('modal-orcamento-cliente'));
 return r;
 };
 window.fecharModalOrcamentoCliente.__dispPatched = true;
 }
})();

(function initSwipeNavegacaoAbas() {
 var ABAS_SWIPE = ['dashboard', 'materiais', 'agenda', 'loja'];
 var startX = 0, startY = 0, startT = 0;
 var tracking = false;
 var MIN_DX = 72;
 var MAX_DY = 55;
 var MAX_TIME = 600;

 function isMobile() {
 return window.matchMedia && window.matchMedia('(max-width: 992px)').matches;
 }

 function abaAtual() {
 if (window.__abaAtual && ABAS_SWIPE.indexOf(window.__abaAtual) >= 0) {
 return window.__abaAtual;
 }

 for (var i = 0; i < ABAS_SWIPE.length; i++) {
 var el = document.getElementById('aba-' + ABAS_SWIPE[i]);
 if (el && el.style.display !== 'none' && el.offsetParent !== null) {
 return ABAS_SWIPE[i];
 }
 }
 return window.__abaAtual || 'dashboard';
 }

 function bloqueadoPeloAlvo(target) {
 if (!target || !target.closest) return false;

 if (target.closest('.categorias-materiais, .agenda-filtros-bar, .vt-filtros, #botoesCategoriasLoja, .cat-loja-chip')) return true;
 if (target.closest('input, textarea, select, button, a, .modal, .modal-agendamento-overlay, .resumo, #bottom-nav, .menu-mais-sheet, .bottom-nav')) return true;
 if (target.closest('[contenteditable="true"]')) return true;
 return false;
 }

 function onStart(e) {
 if (!isMobile()) return;
 if (window.__modoClienteVitrine) return;
 if (document.getElementById('loginOverlay') && document.getElementById('loginOverlay').style.display !== 'none') return;

 var modalAberto = document.querySelector('.modal[style*="display: block"], .modal[style*="display:block"], .modal.aberto, .modal-agendamento-overlay.aberto, #modal-orcamento-cliente[style*="flex"]');
 if (modalAberto && modalAberto.style && modalAberto.style.display !== 'none') return;
 var resumo = document.querySelector('.resumo');
 if (resumo && (resumo.style.display === 'block' || resumo.classList.contains('aberto'))) return;

 var t = e.touches && e.touches[0];
 if (!t) return;
 if (bloqueadoPeloAlvo(e.target)) return;

 startX = t.clientX;
 startY = t.clientY;
 startT = Date.now();
 tracking = true;
 }

 function onEnd(e) {
 if (!tracking) return;
 tracking = false;
 if (!isMobile()) return;
 var t = e.changedTouches && e.changedTouches[0];
 if (!t) return;

 var dx = t.clientX - startX;
 var dy = t.clientY - startY;
 var dt = Date.now() - startT;
 if (dt > MAX_TIME) return;
 if (Math.abs(dx) < MIN_DX) return;
 if (Math.abs(dy) > MAX_DY) return;
 if (Math.abs(dx) < Math.abs(dy) * 1.4) return;

 var atual = abaAtual();
 var idx = ABAS_SWIPE.indexOf(atual);

 if (idx < 0) idx = 0;

 var novoIdx = dx < 0 ? idx + 1 : idx - 1;
 if (novoIdx < 0 || novoIdx >= ABAS_SWIPE.length) return;

 var proxima = ABAS_SWIPE[novoIdx];
 if (typeof mostrarAba === 'function') {
 mostrarAba(proxima);

 var btn = document.querySelector('#bottom-nav .bn-item[data-aba="' + proxima + '"]');
 if (btn) {
 btn.classList.add('bn-swipe-flash');
 setTimeout(function() { btn.classList.remove('bn-swipe-flash'); }, 280);
 }
 }
 }

 function onCancel() { tracking = false; }

 function bind() {
 var alvo = document.getElementById('appContainer') || document.body;
 if (alvo.__swipeBound) return;
 alvo.__swipeBound = true;
 alvo.addEventListener('touchstart', onStart, { passive: true });
 alvo.addEventListener('touchend', onEnd, { passive: true });
 alvo.addEventListener('touchcancel', onCancel, { passive: true });
 }

 if (document.readyState === 'loading') {
 document.addEventListener('DOMContentLoaded', bind);
 } else {
 bind();
 }
})();

