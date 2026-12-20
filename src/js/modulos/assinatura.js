/* ======================================================================
   Plano mensal / assinatura
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

/* ===== Plano mensal R$15 ===== */
async function obterMetaUsuario() {
  try {
    var res = await supabaseClient.auth.getUser();
    return (res && res.data && res.data.user && res.data.user.user_metadata) || {};
  } catch (e) { return {}; }
}

function formatarDataBRISO(iso) {
  if (!iso) return '—';
  try {
    var d = new Date(iso);
    return d.toLocaleDateString('pt-BR');
  } catch (e) { return String(iso).slice(0, 10); }
}

async function garantirVencimentoInicial() {
  try {
    var res = await supabaseClient.auth.getUser();
    var user = res && res.data && res.data.user;
    if (!user) return;
    var meta = user.user_metadata || {};
    if (meta.assinatura_proximo_vencimento) return;
    if (!(meta.taxa_cadastro_paga || meta.taxa_liberada_admin || meta.assinatura_ativa)) return;
    var base = new Date();
    var prox = new Date(base);
    prox.setDate(prox.getDate() + 30);
    await supabaseClient.auth.updateUser({
      data: {
        assinatura_ativa: true,
        assinatura_status: 'ativa',
        assinatura_proximo_vencimento: prox.toISOString(),
        assinatura_ultimo_pagamento: base.toISOString(),
        taxa_cadastro_paga: true
      }
    });
  } catch (e) { console.warn('[assinatura] garantirVencimento', e); }
}

async function verificarAvisoAssinatura() {
  try {
    if (typeof isEmailAdmin === 'function') {
      var u = await supabaseClient.auth.getUser();
      var em = u && u.data && u.data.user && u.data.user.email;
      if (em && isEmailAdmin(em)) return; // admin isento
    }
    await garantirVencimentoInicial();
    var meta = await obterMetaUsuario();
    var venc = meta.assinatura_proximo_vencimento;
    if (!venc) return;
    var hoje = new Date();
    hoje.setHours(0,0,0,0);
    var dv = new Date(venc);
    dv.setHours(0,0,0,0);
    var dias = Math.round((dv.getTime() - hoje.getTime()) / 86400000);

    var banner = document.getElementById('banner-assinatura');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'banner-assinatura';
      banner.className = 'banner-assinatura';
      var header = document.querySelector('header') || document.body;
      if (header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);
      else document.body.prepend(banner);
    }

    if (dias > 3) {
      banner.style.display = 'none';
      return;
    }

    banner.style.display = 'block';
    if (dias < 0) {
      banner.className = 'banner-assinatura banner-assinatura-critico';
      banner.innerHTML = '<div><strong>Plano vencido</strong> — sua conta pode ser bloqueada. Pague a mensalidade de R$ ' + ASSINATURA_VALOR_MENSAL + ',00.</div>'
        + '<button type="button" onclick="pagarAssinaturaMensal()">Pagar agora</button>';
    } else if (dias === 0) {
      banner.className = 'banner-assinatura banner-assinatura-critico';
      banner.innerHTML = '<div><strong>Vence hoje</strong> — plano mensal R$ ' + ASSINATURA_VALOR_MENSAL + ',00. Vencimento: ' + formatarDataBRISO(venc) + '</div>'
        + '<button type="button" onclick="pagarAssinaturaMensal()">Pagar agora</button>';
    } else {
      banner.className = 'banner-assinatura banner-assinatura-aviso';
      banner.innerHTML = '<div><strong>Faltam ' + dias + ' dia(s)</strong> para o vencimento do plano (R$ ' + ASSINATURA_VALOR_MENSAL + ',00). Vencimento: ' + formatarDataBRISO(venc) + '</div>'
        + '<button type="button" onclick="pagarAssinaturaMensal()">Pagar agora</button>';
    }
  } catch (e) { console.warn(e); }
}

async function pagarAssinaturaMensal() {
  try {
    var sessionRes = await supabaseClient.auth.getSession();
    var token = sessionRes.data.session && sessionRes.data.session.access_token;
    if (!token) { alert('Faça login novamente'); return; }
    if (typeof mostrarToast === 'function') mostrarToast('Gerando pagamento...', 'aviso');
    var res = await fetch(ASSINATURA_PAGAR_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token,
        'apikey': supabaseKey
      },
      body: '{}'
    });
    var json = await res.json().catch(function() { return {}; });
    if (!res.ok) throw new Error(json.error || ('HTTP ' + res.status));
    var url = json.init_point || json.sandbox_init_point;
    if (!url) throw new Error('Link de pagamento não retornado');
    window.location.href = url;
  } catch (e) {
    alert('Erro ao iniciar pagamento: ' + (e.message || e));
  }
}

async function processarRetornoAssinatura() {
  try {
    var params = new URLSearchParams(window.location.search || '');
    var st = params.get('assinatura');
    var paymentId = params.get('payment_id') || params.get('collection_id') || '';
    if (st !== 'ok' && st !== 'pendente' && !paymentId) return;
    if (!supabaseClient || !supabaseClient.auth) return;
    var sessionRes = await supabaseClient.auth.getSession();
    if (!sessionRes.data.session) return;
    if (st === 'ok' || (paymentId && st !== 'falha')) {
      var res = await fetch(ASSINATURA_CONFIRMAR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + sessionRes.data.session.access_token,
          'apikey': supabaseKey
        },
        body: JSON.stringify({ payment_id: paymentId })
      });
      var json = await res.json().catch(function() { return {}; });
      if (res.ok) {
        alert('Pagamento confirmado! Próximo vencimento: ' + formatarDataBRISO(json.proximo_vencimento));
        try {
          var u = new URL(window.location.href);
          u.searchParams.delete('assinatura');
          u.searchParams.delete('payment_id');
          u.searchParams.delete('collection_id');
          u.searchParams.delete('status');
          u.searchParams.delete('preference_id');
          window.history.replaceState({}, '', u.pathname);
        } catch (e2) {}
        await verificarAvisoAssinatura();
      } else if (st === 'ok') {
        console.warn('confirmar assinatura', json);
      }
    }
  } catch (e) { console.warn(e); }
}

/* exportações globais */
window.pagarAssinaturaMensal = pagarAssinaturaMensal;
window.verificarAvisoAssinatura = verificarAvisoAssinatura;
window.processarRetornoAssinatura = processarRetornoAssinatura;
