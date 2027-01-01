/* ======================================================================
   Inicialização — Materiais, resumo e orçamento
   (instruções executadas na ordem original do script)
   ====================================================================== */

document.addEventListener('DOMContentLoaded', () => {
 try { if (typeof verificarModoCliente === 'function') verificarModoCliente(); } catch (e) { console.warn(e); }
 try { toggleTab('login'); } catch (e) { console.warn(e); }
 try { if (typeof processarRetornoMercadoPago === 'function') processarRetornoMercadoPago(); } catch (e) { console.warn(e); }
 try { if (typeof atualizarUITaxaCadastro === 'function') atualizarUITaxaCadastro(); } catch (e) {}

 if (!supabaseClient || !supabaseClient.auth) {
 console.error('Supabase não disponível — login/cadastro desabilitados até atualizar a página.');
 return;
 }

 supabaseClient.auth.onAuthStateChange(async (event, session) => {
 try {
 if (window.__modoClienteVitrine) {
 const login = document.getElementById('loginOverlay');
 const app = document.getElementById('appContainer');
 if (login) login.style.display = 'none';
 if (app) app.style.display = 'none';
 return;
 }

 // Recuperação de senha: NÃO entrar no app — só tela de nova senha
 if (event === 'PASSWORD_RECOVERY') {
 window.__pendenteRecuperacaoSenha = true;
 }
 if (window.__pendenteRecuperacaoSenha || event === 'PASSWORD_RECOVERY') {
 const loginEl = document.getElementById('loginOverlay');
 if (loginEl) loginEl.style.display = 'flex';
 if (typeof mostrarTelaNovaSenha === 'function') mostrarTelaNovaSenha();
 return;
 }

 if (session && session.user) {
 try {
   if (typeof verificarManutencaoAntesLogin === 'function') {
     var stM2 = await verificarManutencaoAntesLogin();
     if (stM2 && stM2.manutencao) {
       var em2 = String(session.user.email || '').toLowerCase();
       var isAdm2 = (typeof isEmailAdmin === 'function' && isEmailAdmin(em2)) || em2 === 'nbdynei707@gmail.com';
       if (!isAdm2) {
         await supabaseClient.auth.signOut();
         alert(stM2.mensagem || 'Sistema em manutenção. Voltamos em breve.');
         return;
       }
     }
   }
 } catch (eM2) { console.warn(eM2); }
 await carregarDadosDoUsuario(session.user.id);
 try {
 if (typeof ativarMenuAdminSePermitido === 'function') {
 ativarMenuAdminSePermitido(session.user.email);
 }
 } catch (eAdm) { console.warn(eAdm); }
 try {
   if (typeof processarRetornoAssinatura === 'function') await processarRetornoAssinatura();
   if (typeof verificarAvisoAssinatura === 'function') await verificarAvisoAssinatura();
 } catch (eAss) { console.warn(eAss); }
 const loginEl = document.getElementById('loginOverlay');
 if (loginEl) loginEl.style.display = 'none';
 const abas = ['aba-materiais', 'aba-clientes', 'aba-historico', 'aba-pdfeditor'];
 const algumaAtiva = abas.some(id => {
 const el = document.getElementById(id);
 return el && el.style.display === 'block';
 });
 if (!window.__abriuInicio && typeof mostrarAba === 'function') { window.__abriuInicio = true; mostrarAba('dashboard'); }
 } else {
 const loginEl = document.getElementById('loginOverlay');
 if (loginEl) loginEl.style.display = 'flex';
 toggleTab('login');
 }
 } catch (err) {
 console.error('onAuthStateChange', err);
 }
 });
 });

