/* ======================================================================
   Inicialização — Login, logout, recuperação de senha
   (instruções executadas na ordem original do script)
   ====================================================================== */

(function setupAuthExtras() {
  async function onReady() {
    if (!supabaseClient || !supabaseClient.auth) return;

    supabaseClient.auth.onAuthStateChange(function(event, session) {
      if (event === 'PASSWORD_RECOVERY') {
        mostrarTelaNovaSenha();
      }
      if (session && session.user && session.user.email) {
        ativarMenuAdminSePermitido(session.user.email);
      }
    });

    try {
      var params = new URLSearchParams(window.location.search || '');
      var hash = window.location.hash || '';
      var precisaRecuperar = params.get('recuperar') === '1'
        || params.get('type') === 'recovery'
        || !!params.get('code')
        || !!params.get('token_hash')
        || hash.indexOf('type=recovery') >= 0
        || hash.indexOf('access_token') >= 0;

      if (precisaRecuperar) {
        window.__pendenteRecuperacaoSenha = true;
        mostrarTelaNovaSenha();
        var st = document.getElementById('novaSenhaStatus');
        var er = typeof lerErroAuthNaUrl === 'function' ? lerErroAuthNaUrl() : {};
        if (er && er.error) {
          if (st) {
            st.style.color = '#fca5a5';
            st.textContent = 'Este link é inválido ou já expirou. Volte e solicite um novo em "Esqueci a senha". Use o link mais recente e abra só uma vez.';
          }
        } else {
          if (st) st.textContent = 'Validando link...';
          var ok = await processarLinkRecuperacao();
          if (ok) {
            if (st) { st.style.color = '#86efac'; st.textContent = 'Link validado. Defina sua nova senha abaixo.'; }
            mostrarTelaNovaSenha();
          } else {
            if (st) {
              st.style.color = '#fca5a5';
              st.textContent = 'Não foi possível validar o link (expirado ou já usado). Solicite um novo em Esqueci a senha e abra o e-mail mais recente.';
            }
          }
        }
      }
    } catch (e) {
      console.warn(e);
    }

    supabaseClient.auth.getSession().then(function(res) {
      var s = res && res.data && res.data.session;
      if (s && s.user && s.user.email) ativarMenuAdminSePermitido(s.user.email);
    }).catch(function(){});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();
})();

// patch mostrarAba para admin
(function() {
  var orig = window.mostrarAba;
  if (typeof orig !== 'function') return;
  window.mostrarAba = function(nome) {
    if (nome === 'admin' && !window.__isAdmin) {
      if (typeof mostrarToast === 'function') mostrarToast('Acesso restrito ao administrador.', 'aviso');
      nome = 'dashboard';
    }
    orig(nome);
    if (nome === 'admin' && window.__isAdmin) {
      var el = document.getElementById('aba-admin');
      if (el) el.style.display = 'block';
      if (typeof carregarPainelAdmin === 'function') carregarPainelAdmin();
    }
  };
})();

(function ensureAdminMenu() {
  function tick() {
    try {
      if (!supabaseClient || !supabaseClient.auth) return;
      supabaseClient.auth.getUser().then(function(res) {
        var u = res && res.data && res.data.user;
        if (u && u.email && typeof ativarMenuAdminSePermitido === 'function') {
          ativarMenuAdminSePermitido(u.email);
        }
      }).catch(function(){});
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(tick, 800); setTimeout(tick, 2500); });
  else { setTimeout(tick, 800); setTimeout(tick, 2500); }
})();

