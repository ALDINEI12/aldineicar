/* ======================================================================
   Inicialização — Loja: produtos, compra e pagamento
   (instruções executadas na ordem original do script)
   ====================================================================== */

const _carregarProdutosLojaOriginal = typeof carregarProdutosLoja === 'function' ? carregarProdutosLoja : null;

(function patchMostrarAbaLoja() {
 const orig = window.mostrarAba;
 if (typeof orig !== 'function') return;
 window.mostrarAba = function(nome) {
 orig(nome);
 if (nome === 'loja') {
 if (typeof atualizarCardLinkVitrine === 'function') atualizarCardLinkVitrine();
 if (typeof carregarProdutosLoja === 'function') carregarProdutosLoja();
 if (typeof renderBotoesCategoriasLoja === 'function') renderBotoesCategoriasLoja();
 }
 };
})();

let categoriaVitrinePublica = 'Todos';

let produtosVitrinePublicaCache = [];

let idOficinaVitrinePublica = null;

