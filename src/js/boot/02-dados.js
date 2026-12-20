/* ======================================================================
   Inicialização — Dados do usuário: carregar, salvar na nuvem e fallback local
   (instruções executadas na ordem original do script)
   ====================================================================== */

let __saveDebounceTimer = null;

let __saveWaiters = [];

let __saveSilentAcc = true;

const SAVE_DEBOUNCE_MS = 480;

