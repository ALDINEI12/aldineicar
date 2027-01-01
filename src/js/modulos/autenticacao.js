/* ======================================================================
   Login, logout, recuperação de senha
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

async function handleLogin() {
 if (!supabaseClient) {
 if (typeof mostrarToast === 'function') mostrarToast('Sistema de login não carregou. Atualize a página (Ctrl+F5).', 'erro');
 else alert('Sistema de login não carregou. Atualize a página (Ctrl+F5).');
 return;
 }

 const email = document.getElementById('loginEmail').value.trim();
 const password = document.getElementById('loginPassword').value;
 const btnEntrar = document.querySelector('#loginForm button');

 if (!email || !password) {
 mostrarToast("Por favor, preencha o e-mail e a senha.", "aviso");
 return;
 }

 const textoOriginal = btnEntrar.innerText;
 btnEntrar.innerText = "Entrando...";
 btnEntrar.disabled = true;

 try {
 const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
 if (error && /ban|banned|disabled|bloque/i.test(String(error.message || ''))) {
 alert('Esta conta foi bloqueada. Fale com o suporte ALDINEICAR.');
 return;
 }
 // Modo manutenção: só admin entra
 try {
   var stM = await verificarManutencaoAntesLogin();
   if (stM && stM.manutencao) {
     var em = (data && data.user && data.user.email) ? String(data.user.email).toLowerCase() : '';
     var isAdm = (typeof isEmailAdmin === 'function' && isEmailAdmin(em)) || em === 'nbdynei707@gmail.com';
     if (!isAdm) {
       await supabaseClient.auth.signOut();
       alert(stM.mensagem || 'Sistema em manutenção. Voltamos em breve.');
       return;
     }
   }
 } catch (eM) { console.warn(eM); }


 if (error) {
 mostrarToast("Erro ao entrar: " + error.message, "erro");
 btnEntrar.innerText = textoOriginal;
 btnEntrar.disabled = false;
 return;
 }

 if (data && data.user) {
 await carregarDadosDoUsuario(data.user.id);
 document.getElementById('loginOverlay').style.display = 'none';
 window.__abriuInicio = true;
 mostrarAba('dashboard');
 }
 } catch (err) {
 console.error("Erro no login:", err); mostrarToast("Erro ao entrar: " + ((err && err.message) || "conexão ou servidor"), "erro");
 } finally {
 btnEntrar.innerText = textoOriginal;
 btnEntrar.disabled = false;
 }
 }

async function handleLogout() {
 window.__abriuInicio = false;
 try { if (typeof salvarNoBancoAgora === 'function') await salvarNoBancoAgora(true); } catch (e) {}
 await supabaseClient.auth.signOut();
 usuarioAtualId = null;
 materiais = []; historico = []; clientes = []; maoObraItens = []; gastosOficina = [];
 dadosOficina = { nome: 'ALDINEICAR', cnpj: '', end: '', cep: '', fone: '', email: '', pix: '', logoBase64: '', gastos: [] };
 localStorage.clear();
 document.getElementById('loginEmail').value = '';
 document.getElementById('loginPassword').value = '';
 document.getElementById('loginOverlay').style.display = 'flex';
 toggleTab('login');
 }

function isEmailAdmin(email) {
  email = String(email || '').trim().toLowerCase();
  if (!email) return false;
  return ADMIN_EMAILS_FRONT.indexOf(email) >= 0;
}

function ativarMenuAdminSePermitido(email) {
  var ok = false;
  try {
    ok = typeof isEmailAdmin === 'function' && isEmailAdmin(email);
  } catch (e) {
    ok = false;
  }
  if (!ok && email) {
    var e = String(email).trim().toLowerCase();
    if (e === 'nbdynei707@gmail.com') ok = true;
  }
  window.__isAdmin = !!ok;
  function hideEl(el, hide) {
    if (!el) return;
    if (hide) {
      el.classList.add('side-hidden');
      el.style.setProperty('display', 'none', 'important');
    } else {
      el.classList.remove('side-hidden');
      el.style.removeProperty('display');
      el.style.visibility = 'visible';
    }
  }
  hideEl(document.getElementById('btn-admin-nav'), !ok);
  hideEl(document.getElementById('btn-admin-side'), !ok);
  var aba = document.getElementById('aba-admin');
  if (aba && !ok) {
    aba.style.display = 'none';
  }
  if (ok) console.log('[admin] menu liberado para', email);
  else console.log('[admin] não é admin:', email);
}

async function emailJaCadastrado(email) {
  email = String(email || '').trim().toLowerCase();
  if (!email) return false;
  try {
    var headers = { 'Content-Type': 'application/json' };
    if (typeof supabaseKey === 'string' && supabaseKey) {
      headers['Authorization'] = 'Bearer ' + supabaseKey;
      headers['apikey'] = supabaseKey;
    }
    var res = await fetch(AUTH_EMAIL_EXISTE_URL, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ email: email })
    });
    var json = await res.json().catch(function() { return {}; });
    if (!res.ok) {
      console.warn('[auth] check email', json);
      return false;
    }
    return !!json.exists;
  } catch (e) {
    console.warn('[auth] check email fail', e);
    return false;
  }
}

function voltarParaLogin() {
  var login = document.getElementById('loginForm');
  var signup = document.getElementById('signupForm');
  var tabs = document.getElementById('loginTabsBar');
  var esqueci = document.getElementById('esqueciSenhaBox');
  var nova = document.getElementById('novaSenhaBox');
  if (esqueci) esqueci.style.display = 'none';
  if (nova) nova.style.display = 'none';
  if (tabs) tabs.style.display = 'flex';
  if (login) login.style.display = 'block';
  if (signup) signup.style.display = 'none';
  if (typeof toggleTab === 'function') {
    try { toggleTab('login'); } catch (e) {}
  }
  try {
    var u = new URL(window.location.href);
    u.searchParams.delete('recuperar');
    u.searchParams.delete('code');
    u.searchParams.delete('type');
    u.searchParams.delete('token_hash');
    window.history.replaceState({}, '', u.pathname + (u.search || '') + (u.hash || ''));
  } catch (e2) {}
}

function mostrarTelaEsqueciSenha() {
  try { ocultarAbasLoginSignup(); } catch (e) {}
  var login = document.getElementById('loginForm');
  var signup = document.getElementById('signupForm');
  var tabs = document.getElementById('loginTabsBar');
  var nova = document.getElementById('novaSenhaBox');
  var esqueci = document.getElementById('esqueciSenhaBox');
  if (login) login.style.display = 'none';
  if (signup) signup.style.display = 'none';
  if (tabs) tabs.style.display = 'none';
  if (nova) nova.style.display = 'none';
  if (esqueci) {
    esqueci.style.display = 'block';
    esqueci.style.visibility = 'visible';
  } else {
    alert('Tela de recuperação não encontrada. Atualize a página (Ctrl+F5).');
    return;
  }
  var emailLogin = document.getElementById('loginEmail');
  var emailRec = document.getElementById('recuperarEmail');
  if (emailLogin && emailRec && emailLogin.value && !emailRec.value) {
    emailRec.value = emailLogin.value;
  }
  if (emailRec) setTimeout(function() { try { emailRec.focus(); } catch (e2) {} }, 100);
}

function mostrarTelaNovaSenha() {
  window.__pendenteRecuperacaoSenha = true;
  var overlay = document.getElementById('loginOverlay');
  if (overlay) overlay.style.display = 'flex';
  try { ocultarAbasLoginSignup(); } catch (e) {}
  var login = document.getElementById('loginForm');
  var signup = document.getElementById('signupForm');
  var tabs = document.getElementById('loginTabsBar');
  var esqueci = document.getElementById('esqueciSenhaBox');
  if (login) login.style.display = 'none';
  if (signup) signup.style.display = 'none';
  if (tabs) tabs.style.display = 'none';
  if (esqueci) esqueci.style.display = 'none';
  var nova = document.getElementById('novaSenhaBox');
  if (nova) {
    nova.style.display = 'block';
    nova.style.visibility = 'visible';
  }
  var st = document.getElementById('novaSenhaStatus');
  if (st && (!st.textContent || st.textContent.indexOf('Validando') < 0 && st.textContent.indexOf('expir') < 0)) {
    st.textContent = 'Defina sua nova senha abaixo.';
  }
}

/** Abre tela de digitar e-mail (botão Esqueci a senha) */
function abrirEsqueciSenha() {
  mostrarTelaEsqueciSenha();
}

/** Envia e-mail de recuperação */
async function recuperarSenha() {
  var emailEl = document.getElementById('recuperarEmail') || document.getElementById('loginEmail');
  var email = (emailEl && emailEl.value || '').trim();
  if (!email) {
    alert('Digite seu e-mail para recuperar a conta.');
    return;
  }
  var btn = document.getElementById('btnEnviarRecuperacao');
  if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }
  try {
    var redirectTo = window.location.origin + window.location.pathname.replace(/\/$/, '/') ;
    if (redirectTo.indexOf('index.html') < 0 && window.location.pathname.indexOf('index.html') >= 0) {
      redirectTo = window.location.origin + window.location.pathname;
    }
    // URL limpa + flag
    redirectTo = window.location.origin + (window.location.pathname || '/') ;
    if (redirectTo.slice(-1) === '/' && redirectTo !== window.location.origin + '/') {
      /* ok */
    }
    // URL fixa do site (deve estar em Redirect URLs no Supabase)
    redirectTo = 'https://aldineicar.vercel.app/';
    try {
      if (window.location && window.location.origin && window.location.origin.indexOf('localhost') < 0) {
        redirectTo = window.location.origin + '/';
      }
    } catch (eR) {}
    redirectTo = redirectTo + '?recuperar=1';

    var res = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: redirectTo });
    if (res.error) throw res.error;
    alert('Enviamos um link para ' + email + '.\n\nAbra o e-mail, clique no link e defina a nova senha nesta tela.');
    var ok = document.getElementById('esqueciSenhaMsg');
    if (ok) {
      ok.style.display = 'block';
      ok.textContent = 'E-mail enviado! Verifique sua caixa de entrada (e o spam).';
    }
  } catch (e) {
    console.error(e);
    alert('Não foi possível enviar o e-mail: ' + (e.message || e));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Enviar link de recuperação'; }
  }
}

/** Processa token/código do link do e-mail e abre sessão de recovery */
function lerErroAuthNaUrl() {
  try {
    var url = new URL(window.location.href);
    var err = url.searchParams.get('error') || url.searchParams.get('error_code');
    var desc = url.searchParams.get('error_description') || '';
    var hash = window.location.hash || '';
    if ((!err || err === '') && hash) {
      var hp = new URLSearchParams(hash.replace(/^#/, ''));
      err = hp.get('error') || hp.get('error_code') || err;
      desc = hp.get('error_description') || desc;
    }
    if (desc) {
      try { desc = decodeURIComponent(desc.replace(/\+/g, ' ')); } catch (e) {}
    }
    return { error: err, description: desc };
  } catch (e2) {
    return { error: null, description: '' };
  }
}

async function processarLinkRecuperacao() {
  if (!supabaseClient || !supabaseClient.auth) return false;
  try {
    window.__pendenteRecuperacaoSenha = true;
    var url = new URL(window.location.href);
    var code = url.searchParams.get('code');
    var token_hash = url.searchParams.get('token_hash');
    var type = url.searchParams.get('type');
    var recuperar = url.searchParams.get('recuperar');
    var hash = window.location.hash || '';

    // Erro já veio na URL (link expirado / usado)
    var er = lerErroAuthNaUrl();
    if (er.error) {
      console.warn('[recuperar] erro na URL', er);
      return false;
    }

    // PKCE (se ainda vier code)
    if (code) {
      var ex = await supabaseClient.auth.exchangeCodeForSession(window.location.href);
      if (!ex.error) return true;
      console.warn('[recuperar] exchangeCode', ex.error);
    }

    // token_hash
    if (token_hash && (type === 'recovery' || type === 'email' || !type)) {
      var vo = await supabaseClient.auth.verifyOtp({
        token_hash: token_hash,
        type: 'recovery'
      });
      if (!vo.error) return true;
      console.warn('[recuperar] verifyOtp', vo.error);
    }

    // Hash implícito: #access_token=...&type=recovery
    if (hash.indexOf('access_token') >= 0) {
      var hp = new URLSearchParams(hash.replace(/^#/, ''));
      var access_token = hp.get('access_token');
      var refresh_token = hp.get('refresh_token');
      if (access_token) {
        var ss = await supabaseClient.auth.setSession({
          access_token: access_token,
          refresh_token: refresh_token || ''
        });
        if (!ss.error) return true;
        console.warn('[recuperar] setSession', ss.error);
      }
      await new Promise(function(r) { setTimeout(r, 500); });
      var sess = await supabaseClient.auth.getSession();
      if (sess && sess.data && sess.data.session) return true;
    }

    if (recuperar === '1') {
      var s2 = await supabaseClient.auth.getSession();
      if (s2 && s2.data && s2.data.session) return true;
    }

    return false;
  } catch (e) {
    console.warn('[recuperar] processarLink', e);
    return false;
  }
}

async function salvarNovaSenhaRecuperacao() {
  var p1 = (document.getElementById('novaSenhaRec') && document.getElementById('novaSenhaRec').value) || '';
  var p2 = (document.getElementById('novaSenhaRec2') && document.getElementById('novaSenhaRec2').value) || '';
  if (!p1 || p1.length < 6) { alert('Senha mínima: 6 caracteres.'); return; }
  if (p1 !== p2) { alert('As senhas não coincidem.'); return; }

  var btn = document.getElementById('btnSalvarNovaSenha');
  if (btn) { btn.disabled = true; btn.textContent = 'Salvando...'; }

  try {
    // Garante sessão de recovery
    var sess = await supabaseClient.auth.getSession();
    if (!sess || !sess.data || !sess.data.session) {
      var ok = await processarLinkRecuperacao();
      if (!ok) {
        sess = await supabaseClient.auth.getSession();
      } else {
        sess = await supabaseClient.auth.getSession();
      }
    }
    if (!sess || !sess.data || !sess.data.session) {
      throw new Error('Sessão de recuperação não encontrada. Abra o link do e-mail novamente (o link expira e só funciona uma vez).');
    }

    var res = await supabaseClient.auth.updateUser({ password: p1 });
    if (res.error) throw res.error;

    alert('Senha atualizada com sucesso! Você já pode entrar.');
    window.__pendenteRecuperacaoSenha = false;
    try {
      var u = new URL(window.location.href);
      u.searchParams.delete('recuperar');
      u.searchParams.delete('code');
      u.searchParams.delete('type');
      u.searchParams.delete('token_hash');
      window.history.replaceState({}, '', u.pathname);
      if (window.location.hash) {
        window.history.replaceState({}, '', u.pathname);
      }
    } catch (e2) {}

    // opcional: signOut para forçar login limpo com nova senha
    try { await supabaseClient.auth.signOut(); } catch (e3) {}
    voltarParaLogin();
  } catch (e) {
    console.error(e);
    alert('Erro ao salvar senha: ' + (e.message || e));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Salvar nova senha'; }
  }
}

/** Compat: nome antigo */
function mostrarTelaRecuperacaoSenha() {
  mostrarTelaNovaSenha();
}

async function verificarManutencaoAntesLogin() {
  try {
    var res = await fetch(ADMIN_SISTEMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': supabaseKey, 'Authorization': 'Bearer ' + supabaseKey },
      body: JSON.stringify({ action: 'status' })
    });
    var json = await res.json().catch(function() { return {}; });
    return json;
  } catch (e) {
    return { manutencao: false };
  }
}

/* exportações globais */
window.handleLogin = handleLogin;
window.ativarMenuAdminSePermitido = ativarMenuAdminSePermitido;
window.recuperarSenha = recuperarSenha;
window.abrirEsqueciSenha = abrirEsqueciSenha;
window.voltarParaLogin = voltarParaLogin;
window.salvarNovaSenhaRecuperacao = salvarNovaSenhaRecuperacao;
window.processarLinkRecuperacao = processarLinkRecuperacao;
window.mostrarTelaEsqueciSenha = mostrarTelaEsqueciSenha;
window.mostrarTelaNovaSenha = mostrarTelaNovaSenha;
window.emailJaCadastrado = emailJaCadastrado;
window.isEmailAdmin = isEmailAdmin;
window.verificarManutencaoAntesLogin = verificarManutencaoAntesLogin;
