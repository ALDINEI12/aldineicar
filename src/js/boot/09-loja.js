/* ======================================================================
   Inicialização — Loja: produtos, compra e pagamento
   (instruções executadas na ordem original do script)
   ====================================================================== */

/** Poll em background no painel do DONO: confirma PIX pendentes a cada 20s */
var __lojaDonoPollTimer = null;

