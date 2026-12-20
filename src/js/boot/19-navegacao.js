/* ======================================================================
   Inicialização — Navegação entre abas e gestos
   (instruções executadas na ordem original do script)
   ====================================================================== */

(function() {
 const _prepEdit = typeof prepararEdicaoProduto === 'function' ? prepararEdicaoProduto : null;
 if (!_prepEdit) return;

 const openProd = function() {
 animAbrirModal(document.getElementById('modal-cadastro-produto'), 'block');
 };

 const orig = prepararEdicaoProduto;
 window.prepararEdicaoProduto = async function() {
 const r = await orig.apply(this, arguments);
 openProd();
 return r;
 };
})();

