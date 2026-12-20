/* ======================================================================
   Dados do usuário: carregar, salvar na nuvem e fallback local
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

async function carregarDadosDoUsuario(userId) {
 if (!userId) return;
 usuarioAtualId = userId;

 let localTimestamp = 0;

 const fallback = localStorage.getItem(`aldineicar_fallback_${userId}`);

 if (fallback) {
 const parsed = JSON.parse(fallback);
 materiais = parsed.materiais || [...materiaisPadrao];
 historico = parsed.historico || [];
 clientes = parsed.clientes || [];
 maoObraItens = [];
 dadosOficina = parsed.dadosOficina || dadosOficina;
 gastosOficina = Array.isArray(parsed.gastosOficina)
 ? parsed.gastosOficina
 : (Array.isArray(dadosOficina.gastos) ? dadosOficina.gastos : []);

 localTimestamp = parsed.local_updated_at || 0;
 } else {
 materiais = [...materiaisPadrao];
 gastosOficina = [];
 }

 try {
 const { data, error } = await supabaseClient
 .from('user_data')
 .select('*')
 .eq('user_id', userId);

 if (error) {
 console.error("Erro ao buscar do Supabase:", error);
 } else if (data && data.length > 0) {
 const registro = data[0];
 const cloudTimestamp = registro.updated_at ? new Date(registro.updated_at).getTime() : 0;

 if (localTimestamp > cloudTimestamp) {
 console.log("Sincronizando com a nuvem...");
 await salvarNoBanco(true);
 } else {
 if (registro.materiais && registro.materiais.length > 0) materiais = registro.materiais;
 if (registro.historico && registro.historico.length > 0) historico = registro.historico;
 if (registro.clientes && registro.clientes.length > 0) {
 clientes = registro.clientes.map(c => typeof c === 'string' ? {nome: c, endereco: '', tel: '', cidade: ''} : c);
 }
 
 if (registro.dados_oficina) dadosOficina = registro.dados_oficina;
 if (Array.isArray(dadosOficina.gastos)) {
 gastosOficina = dadosOficina.gastos;
 } else if (Array.isArray(registro.gastos_oficina)) {
 gastosOficina = registro.gastos_oficina;
 } else {
 gastosOficina = [];
 }

 salvarFallbackLocal();
 }
 } else {
 await salvarNoBanco(true);
 }
 } catch (err) {
 console.error("Erro na comunicação com a nuvem:", err);
 }

 atualizarInputsOficina();
 atualizarLogoHeader();
 if(!dadosOficina.profissao) dadosOficina.profissao = 'pintor';
 renderCategoriasETelas();
 configurarResumoPorProfissao();
 render();
 renderMaoObra();
 renderHistorico();
 renderClientes();
 if (typeof atualizarCardLinkVitrine === 'function') atualizarCardLinkVitrine();
 if (typeof iniciarMonitorNotificacoes === 'function') iniciarMonitorNotificacoes();
 if (typeof iniciarRealtimeWebhook === 'function') iniciarRealtimeWebhook();

 setTimeout(function() {
 if (typeof migrarFotosBase64ParaStorage === 'function') {
 migrarFotosBase64ParaStorage().catch(function(e) { console.warn(e); });
 }
 }, 1800);
}

async function inicializarSistema() {
 await carregarMateriais();
 await carregarProdutosLoja();

 }

function salvarFallbackLocal() {
 if (!usuarioAtualId) return;
 if (!dadosOficina || typeof dadosOficina !== 'object') dadosOficina = {};
 dadosOficina.gastos = Array.isArray(gastosOficina) ? gastosOficina : [];
 localStorage.setItem(`aldineicar_fallback_${usuarioAtualId}`, JSON.stringify({
 materiais,
 historico,
 clientes,
 maoObraItens,
 gastosOficina: dadosOficina.gastos,
 dadosOficina,
 local_updated_at: new Date().getTime()
 }));
 }

function atualizarStatusRedeVisual(online) {
 const badge = document.getElementById('statusRedeBadge');
 if (!badge) return;
 if (online) {
 badge.style.background = '#10b981';
 badge.innerText = '● Online';
 } else {
 badge.style.background = '#f59e0b';
 badge.innerText = '● Modo Local (Offline)';
 }
 }

function prepararPayloadLocal() {
 if (!dadosOficina || typeof dadosOficina !== 'object') dadosOficina = {};
 dadosOficina.gastos = Array.isArray(gastosOficina) ? gastosOficina : [];
 salvarFallbackLocal();
 }

async function __flushSalvarNuvem() {
 if (!usuarioAtualId) return;
 if (!navigator.onLine) {
 atualizarStatusRedeVisual(false);
 return;
 }
 atualizarStatusRedeVisual(true);
 prepararPayloadLocal();
 try {
 const { error } = await supabaseClient
 .from('user_data')
 .upsert({
 user_id: usuarioAtualId,
 materiais: materiais,
 historico: historico,
 clientes: clientes,
 mao_obra: maoObraItens,
 dados_oficina: (typeof preservarCredenciaisMp==='function'?preservarCredenciaisMp(dadosOficina):dadosOficina),
 updated_at: new Date()
 }, { onConflict: 'user_id' });
 if (error) throw error;
 } catch (e) {
 console.error("Erro ao sincronizar com a nuvem:", e);
 atualizarStatusRedeVisual(false);
 throw e;
 }
 }

async function salvarNoBanco(silencioso = false, imediato = false) {
 if (!usuarioAtualId) return;
 prepararPayloadLocal();

 if (!navigator.onLine) {
 atualizarStatusRedeVisual(false);
 if (!silencioso) {
 console.log("Modo Offline ativo: Alteração armazenada apenas no dispositivo.");
 }
 return;
 }

 if (imediato) {
 if (__saveDebounceTimer) {
 clearTimeout(__saveDebounceTimer);
 __saveDebounceTimer = null;
 }
 const pending = __saveWaiters.splice(0);
 try {
 await __flushSalvarNuvem();
 pending.forEach(function(w) { w.resolve(); });
 } catch (e) {
 pending.forEach(function(w) { w.reject(e); });
 }
 return;
 }

 __saveSilentAcc = __saveSilentAcc && !!silencioso;

 return new Promise(function(resolve, reject) {
 __saveWaiters.push({ resolve: resolve, reject: reject });
 if (__saveDebounceTimer) clearTimeout(__saveDebounceTimer);
 __saveDebounceTimer = setTimeout(async function() {
 __saveDebounceTimer = null;
 const waiters = __saveWaiters.splice(0);
 __saveSilentAcc = true;
 try {
 await __flushSalvarNuvem();
 waiters.forEach(function(w) { w.resolve(); });
 } catch (e) {
 waiters.forEach(function(w) { w.reject(e); });
 }
 }, SAVE_DEBOUNCE_MS);
 });
 }

async function salvarNoBancoAgora(silencioso = false) {
 return salvarNoBanco(silencioso, true);
 }

