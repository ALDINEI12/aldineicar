/* ======================================================================
   Notificações e webhook PIX
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function obterOuCriarWebhookSecret() {
 if (!usuarioAtualId) return '';
 const key = 'aldineicar_webhook_secret_' + usuarioAtualId;
 let s = localStorage.getItem(key);
 if (!s) {
 s = 'whsec_' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
 localStorage.setItem(key, s);

 if (typeof dadosOficina === 'object') {
 dadosOficina.webhook_secret = s;
 if (typeof salvarNoBanco === 'function') salvarNoBanco();
 }
 }
 return s;
}

function obterWebhookUrl() {
 if (!usuarioAtualId) return '';

 return 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/pix-webhook?user_id=' + usuarioAtualId;
}

async function copiarWebhookInfo() {
 const url = obterWebhookUrl();
 const secret = obterOuCriarWebhookSecret();
 const txt = url + '\nSecret: ' + secret;
 try { await navigator.clipboard.writeText(txt); mostrarToast('Webhook copiado!', 'sucesso'); }
 catch(e) { alert(txt); }
}

function notificacoesAtivas() {
 const v = localStorage.getItem(NOTIF_KEY);
 return v === null ? true : v === '1';
}

function atualizarBotaoNotifUI() {
 const btn = document.getElementById('btn-toggle-notif');
 if (!btn) return;
 btn.innerText = notificacoesAtivas() ? '🔔 Ativadas' : '🔔 Desativadas';
 btn.style.background = notificacoesAtivas() ? '#10b981' : '#475569';
}

async function alternarNotificacoes() {
 localStorage.setItem(NOTIF_KEY, notificacoesAtivas() ? '0' : '1');
 if (notificacoesAtivas()) await solicitarPermissaoNotificacoes();
 atualizarBotaoNotifUI();
 mostrarToast(notificacoesAtivas() ? 'Notificações ativadas' : 'Notificações desativadas', 'aviso');
}

async function solicitarPermissaoNotificacoes() {
 if (!('Notification' in window)) return false;
 if (Notification.permission === 'granted') return true;
 if (Notification.permission === 'denied') return false;
 try { return (await Notification.requestPermission()) === 'granted'; } catch(e) { return false; }
}

function obterIdsVistos() { try { return JSON.parse(localStorage.getItem(NOTIF_SEEN_KEY)||'[]'); } catch(e){ return []; } }

function salvarIdsVistos(ids) { localStorage.setItem(NOTIF_SEEN_KEY, JSON.stringify(Array.from(new Set(ids)).slice(-200))); }

function coletarIdsNotificaveis(lista) {
 const ids = [];
 (lista||[]).forEach((item, idx) => {
 if (item.tipo_registro === 'AGENDAMENTO') ids.push(item.id_agendamento || ('agd-'+idx));
 if (item.tipo_registro === 'VENDA_DIRETA_BALCAO' || item.tipo_registro === 'LOJA_VIRTUAL') ids.push(item.id_venda || ('vnd-'+idx));
 });
 return ids;
}

function dispararNotificacaoBrowser(titulo, corpo, opts) {
 opts = opts || {};
 if (!notificacoesAtivas() || !('Notification' in window) || Notification.permission !== 'granted') return;
 var options = {
   body: corpo || '',
   icon: opts.icon || undefined,
   badge: opts.badge || undefined,
   tag: opts.tag || ('aldineicar-' + Date.now()),
   renotify: !!opts.renotify,
   requireInteraction: opts.requireInteraction !== false,
   silent: false,
   data: opts.data || { url: './index.html' }
 };
 try {
   if (navigator.serviceWorker && navigator.serviceWorker.ready) {
     navigator.serviceWorker.ready.then(function(reg) {
       if (reg && reg.showNotification) {
         reg.showNotification(titulo, options).catch(function() {
           try { var n = new Notification(titulo, options); n.onclick = function() { window.focus(); n.close(); }; } catch (e2) {}
         });
       } else {
         var n2 = new Notification(titulo, options);
         n2.onclick = function() { window.focus(); n2.close(); };
       }
     }).catch(function() {
       try { var n3 = new Notification(titulo, options); n3.onclick = function() { window.focus(); n3.close(); }; } catch (e3) {}
     });
   } else {
     var n4 = new Notification(titulo, options);
     n4.onclick = function() { window.focus(); n4.close(); };
   }
 } catch (e) {
   try { new Notification(titulo, { body: corpo }); } catch (e4) {}
 }
}

function verificarNovasNotificacoes(lista) {
 if (!notificacoesAtivas() || !usuarioAtualId) return;
 const atuais = coletarIdsNotificaveis(lista);
 const vistos = obterIdsVistos();
 if (vistos.length === 0 && atuais.length > 0) { salvarIdsVistos(atuais); return; }
 const novos = atuais.filter(id => !vistos.includes(id));
 if (novos.length === 0) { salvarIdsVistos([...vistos, ...atuais]); return; }
 let qtdAgd=0, qtdVnd=0;
 (lista||[]).forEach((item, idx) => {
 const idA = item.id_agendamento || ('agd-'+idx);
 const idV = item.id_venda || ('vnd-'+idx);
 if (novos.includes(idA) && item.tipo_registro==='AGENDAMENTO') qtdAgd++;
 if (novos.includes(idV) && (item.tipo_registro==='VENDA_DIRETA_BALCAO'||item.tipo_registro==='LOJA_VIRTUAL')) qtdVnd++;
 });
 if (qtdAgd>0) { const m = qtdAgd+' novo(s) agendamento(s)!'; mostrarToast('📅 '+m,'aviso'); dispararNotificacaoBrowser('ALDINEICAR', m); }
 if (qtdVnd>0) { const m = qtdVnd+' nova(s) venda(s)!'; mostrarToast('💰 '+m,'sucesso'); dispararNotificacaoBrowser('ALDINEICAR', m); }
 salvarIdsVistos([...vistos, ...atuais]);
}

async function sincronizarEVerificarNotificacoes() {
 if (!usuarioAtualId || !navigator.onLine) return;
 try {
 const { data, error } = await supabaseClient.from('user_data').select('historico').eq('user_id', usuarioAtualId).single();
 if (error || !data) return;
 const lista = Array.isArray(data.historico) ? data.historico : [];
 var mudouLen = lista.length !== (historico||[]).length;
 var mudouStatus = false;
 if (!mudouLen && historico && historico.length) {
  for (var i = 0; i < Math.min(lista.length, 30); i++) {
   if (String((lista[i]&&lista[i].status)||'') !== String((historico[i]&&historico[i].status)||'')) { mudouStatus = true; break; }
  }
 }
 if (mudouLen || mudouStatus) {
 historico = lista;
 const ag = document.getElementById('aba-agenda');
 if (ag && ag.style.display !== 'none' && typeof renderAgenda==='function') renderAgenda();
 const vd = document.getElementById('aba-vendas');
 if (vd && vd.style.display !== 'none' && typeof renderizarListaVendasExclusiva==='function') renderizarListaVendasExclusiva();
 if (typeof renderDashboard==='function') {
  const dash = document.getElementById('aba-dashboard');
  if (dash && dash.style.display !== 'none') renderDashboard();
 }
 }
 if (typeof notificacoesAtivas === 'function' && notificacoesAtivas()) verificarNovasNotificacoes(lista);
 } catch(e){}
}

function iniciarMonitorNotificacoes() {
 if (!usuarioAtualId) return;
 if (typeof iniciarMonitorPendentesLojaDono === 'function') iniciarMonitorPendentesLojaDono();
 if (notificacoesAtivas()) solicitarPermissaoNotificacoes();
 atualizarBotaoNotifUI();
 carregarHoraAlarmeAgendaUI();
 verificarNovasNotificacoes(historico||[]);
 verificarAlarmesAgenda();
 agendarProximoAlarmeAgenda();
 if (monitorNotifInterval) clearInterval(monitorNotifInterval);
 monitorNotifInterval = setInterval(function() {
   sincronizarEVerificarNotificacoes();
   verificarAlarmesAgenda();
 }, 60000);
}

async function processarWebhookPix(payload) {

 if (!payload) return { ok: false, error: 'payload vazio' };
 const secretLocal = obterOuCriarWebhookSecret();
 if (payload.secret && payload.secret !== secretLocal && payload.secret !== (dadosOficina && dadosOficina.webhook_secret)) {
 return { ok: false, error: 'secret inválido' };
 }
 const uid = payload.user_id || usuarioAtualId;
 if (!uid) return { ok: false, error: 'user_id ausente' };

 try {
 const { data, error } = await supabaseClient.from('user_data').select('historico').eq('user_id', uid).single();
 if (error) throw error;
 let hist = Array.isArray(data.historico) ? data.historico : [];
 const txid = payload.txid || payload.pix_txid || payload.id_venda;
 let found = false;
 let produtoParaBaixa = null;
 let qtdBaixa = 0;
 hist = hist.map(item => {
 if (!item) return item;
 const match = (txid && (item.pix_txid === txid || item.id_venda === txid))
 || (payload.id_venda && item.id_venda === payload.id_venda);
 if (match) {
 found = true;
 if (String(item.status || '').includes('Aguardando') && item.produto_id) {
 produtoParaBaixa = item.produto_id;
 qtdBaixa = parseInt(item.quantidade) || 1;
 }
 item.status = 'Pago PIX';
 item.pagamento = 'PIX';
 item.webhook_confirmado_em = new Date().toISOString();
 }
 return item;
 });
 if (!found && payload.criar_venda) {
 hist.unshift({
 id_venda: payload.id_venda || ('VND-WH-' + Date.now()),
 data: new Date().toLocaleDateString('pt-BR'),
 status: 'Pago PIX',
 tipo_registro: 'VENDA_DIRETA_BALCAO',
 pagamento: 'PIX',
 pix_txid: txid || '',
 cliente: payload.cliente || { nome: 'Webhook', tel: '' },
 produto_nome: payload.produto_nome || 'Produto',
 quantidade: payload.quantidade || 1,
 total_pago: payload.valor || 0,
 lucro: payload.valor || 0,
 webhook_confirmado_em: new Date().toISOString()
 });
 found = true;
 }
 if (!found) return { ok: false, error: 'venda não encontrada' };

 await supabaseClient.from('user_data').update({ historico: hist, updated_at: new Date() }).eq('user_id', uid);
 if (produtoParaBaixa) {
 try {
 const { data: prod } = await supabaseClient.from('produtos_loja').select('estoque').eq('id', produtoParaBaixa).maybeSingle();
 if (prod) {
 const novo = Math.max(0, (parseInt(prod.estoque)||0) - (qtdBaixa||1));
 await supabaseClient.from('produtos_loja').update({ estoque: novo }).eq('id', produtoParaBaixa);
 }
 } catch (e) {}
 }
 if (uid === usuarioAtualId) {
 historico = hist;
 if (typeof renderizarListaVendasExclusiva === 'function') renderizarListaVendasExclusiva();
 if (typeof renderDashboard === 'function') {
 const dash = document.getElementById('aba-dashboard');
 if (dash && dash.style.display !== 'none') renderDashboard();
 }
 if (typeof mostrarToast === 'function') mostrarToast('Webhook: pagamento confirmado!', 'sucesso');
 dispararNotificacaoBrowser('ALDINEICAR', 'Pagamento PIX confirmado via webhook');
 }
 return { ok: true };
 } catch (e) {
 console.error('webhook', e);
 return { ok: false, error: e.message };
 }
}

function iniciarRealtimeWebhook() {
 if (!usuarioAtualId || typeof supabaseClient.channel !== 'function') return;
 try {
 if (realtimeChannel) supabaseClient.removeChannel(realtimeChannel);
 realtimeChannel = supabaseClient
 .channel('user_data_webhook_' + usuarioAtualId)
 .on('postgres_changes', {
 event: 'UPDATE',
 schema: 'public',
 table: 'user_data',
 filter: 'user_id=eq.' + usuarioAtualId
 }, (payload) => {
 const novo = payload.new;
 if (novo && Array.isArray(novo.historico)) {
 const antes = (historico || []).length;
 historico = novo.historico;
 verificarNovasNotificacoes(historico);
 const ag = document.getElementById('aba-agenda');
 if (ag && ag.style.display !== 'none') renderAgenda();
 const vd = document.getElementById('aba-vendas');
 if (vd && vd.style.display !== 'none' && typeof renderizarListaVendasExclusiva === 'function') renderizarListaVendasExclusiva();
 if (historico.length > antes && typeof mostrarToast === 'function') {
 mostrarToast('Dados atualizados (webhook/realtime)', 'sucesso');
 }
 }
 })
 .subscribe();
 } catch (e) {
 console.warn('Realtime indisponível:', e);
 }
}

/* exportações globais */
window.processarWebhookPix = processarWebhookPix;
