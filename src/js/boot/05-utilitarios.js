/* ======================================================================
   Inicialização — Utilitários gerais (carregar libs, formatação, toasts, modais base)
   (instruções executadas na ordem original do script)
   ====================================================================== */

window.addEventListener('online', async () => {
 atualizarStatusRedeVisual(true);
 console.log("Conexão restaurada! Sincronizando dados com o banco de dados nuvem...");
 if (usuarioAtualId) {
 await salvarNoBanco(true);
 }
});

window.addEventListener('offline', () => {
 atualizarStatusRedeVisual(false);
 console.log("A conexão caiu. O sistema entrou em Modo Local automaticamente.");
});

window.addEventListener('load', () => {
 atualizarStatusRedeVisual(navigator.onLine);
});

window.addEventListener('online', async () => {
 if (usuarioAtualId) {
 console.log("Conexão restabelecida! Verificando sincronização pendente...");
 await carregarDadosDoUsuario(usuarioAtualId);
 }

window.addEventListener('load', () => {

 renderizarListaVendasExclusiva();
});
});

