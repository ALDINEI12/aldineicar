/* ======================================================================
   Utilitários gerais (carregar libs, formatação, toasts, modais base)
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function carregarScriptOnce(url) {
 if (__libLoadPromises[url]) return __libLoadPromises[url];
 __libLoadPromises[url] = new Promise(function(resolve, reject) {
 var existing = document.querySelector('script[src="' + url + '"]');
 if (existing) {
 if (existing.getAttribute('data-loaded') === '1') { resolve(); return; }
 existing.addEventListener('load', function() { resolve(); });
 existing.addEventListener('error', function() { reject(new Error('Falha ao carregar script')); });
 return;
 }
 var s = document.createElement('script');
 s.src = url;
 s.async = true;
 s.onload = function() { s.setAttribute('data-loaded', '1'); resolve(); };
 s.onerror = function() {
 delete __libLoadPromises[url];
 reject(new Error('Falha ao carregar: ' + url));
 };
 document.head.appendChild(s);
 });
 return __libLoadPromises[url];
}

function ensureChartJS() {
 if (typeof Chart !== 'undefined') return Promise.resolve(Chart);
 return carregarScriptOnce(LIB_CDN.chartjs).then(function() {
 if (typeof Chart === 'undefined') throw new Error('Chart.js indisponível');
 return Chart;
 });
}

function ensureQRCode() {
 if (typeof QRCode !== 'undefined') return Promise.resolve(QRCode);
 return carregarScriptOnce(LIB_CDN.qrcode).then(function() {
 if (typeof QRCode === 'undefined') throw new Error('QRCode indisponível');
 return QRCode;
 });
}

function abrirConfirmacao(texto, callback){
 const modal = document.getElementById('modalConfirmar');
 const textoEl = document.getElementById('textoConfirmacao');
 if (textoEl) textoEl.innerText = texto;
 acaoConfirmada = callback;
 if (!modal) return;

 if (typeof animAbrirModal === 'function') {
 animAbrirModal(modal, 'flex');
 } else {
 modal.style.display = 'flex';
 void modal.offsetWidth;
 modal.classList.add('aberto');
 }
 }

function fecharConfirmacao(){
 const modal = document.getElementById('modalConfirmar');
 if (!modal) return;
 if (typeof animFecharModal === 'function') {
 animFecharModal(modal);
 } else {
 modal.classList.remove('aberto');
 setTimeout(function() {
 if (!modal.classList.contains('aberto')) modal.style.display = 'none';
 }, 280);
 }
 }

function confirmarAcaoExclusao() {
 const fn = (typeof acaoConfirmada === 'function') ? acaoConfirmada : null;
 acaoConfirmada = null;
 fecharConfirmacao();
 if (fn) {
 try {
 const r = fn();
 if (r && typeof r.then === 'function') r.catch(function(err){ console.error(err); });
 } catch (err) { console.error(err); }
 }
 }

function mostrarToast(mensagem, tipo = 'sucesso') {
 let container = document.getElementById('toast-container');
 if (!container) {
 container = document.createElement('div');
 container.id = 'toast-container';
 document.body.appendChild(container);
 }

 const toast = document.createElement('div');
 toast.className = `toast toast-${tipo}`;

 let icone = '✅';
 if (tipo === 'erro') icone = '❌';
 if (tipo === 'aviso') icone = '⚠️';

 toast.innerHTML = `<span>${icone}</span> <span>${mensagem}</span>`;

 container.appendChild(toast);

 setTimeout(() => {
 toast.classList.add('toast-ativo');
 }, 10);

 setTimeout(() => {
 toast.classList.remove('toast-ativo');
 setTimeout(() => {
 toast.remove();
 }, 300);
 }, 3500);
}

function formatarBRL(valor) {
 const n = Number(valor) || 0;
 return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarDataBR(d) {
 if (!d) return '--';
 return d.toLocaleDateString('pt-BR');
}

function animAbrirModal(el, displayMode) {
 if (!el) return;
 displayMode = displayMode || 'flex';
 el.style.display = displayMode;

 void el.offsetWidth;
 el.classList.add('aberto');
}

function animFecharModal(el, delay) {
 if (!el) return;
 delay = delay || 280;
 el.classList.remove('aberto');
 setTimeout(function() {
 if (!el.classList.contains('aberto')) {
 el.style.display = 'none';
 }
 }, delay);
}

function fecharModalEspecifico(idModal) {
 const modal = document.getElementById(idModal);
 animFecharModal(modal);
}

function fecharModal() {
 animFecharModal(document.getElementById('modal'));
}

