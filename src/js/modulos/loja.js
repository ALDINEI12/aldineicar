/* ======================================================================
   Loja: produtos, compra e pagamento
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

async function cadastrarProdutoLoja() {

 const inputNome = document.getElementById('prodNome');
 const inputPreco = document.getElementById('prodPreco');
 const inputDesc = document.getElementById('prodDesc');
 const inputEstoque = document.getElementById('prodEstoque');

 if (!inputNome || !inputPreco) {
 console.error("ERRO: Campos do formulário não encontrados no HTML!");
 alert("Erro no formulário: os campos não foram encontrados.");
 return;
 }

 const dados = {
 user_id: usuarioAtualId,
 nome: inputNome.value,
 preco: parseFloat(inputPreco.value),
 descricao: inputDesc.value,
 estoque: parseInt(inputEstoque.value) || 0
 };

 console.log("Dados que serão salvos:", dados);

 const { data, error } = await supabaseClient
 .from('produtos_loja')
 .insert([dados]);

 if (error) {
 console.error("Erro do Supabase:", error);
 alert("Erro ao salvar no banco: " + error.message);
 } else {
 alert("Produto salvo com sucesso!");

 inputNome.value = '';
 inputPreco.value = '';
 inputDesc.value = '';
 inputEstoque.value = '';

 fecharModal();
 await carregarProdutosDaLoja();
 }
}

async function carregarProdutosDaLoja() {
 const container = document.getElementById('vitrine-produtos');
 if (!container) return;

 try {
 const { data, error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('user_id', usuarioAtualId);

 if (error) throw error;

 if (!data || data.length === 0) {
 container.innerHTML = `<p style="grid-column: 1/-1; color: #64748b; text-align: center; padding: 40px; font-weight: 500;">Sua loja ainda está vazia. Adicione produtos acima para exibi-los na vitrine pública!</p>`;
 return;
 }

 container.innerHTML = data.map(p => `
 <div class="card-produto" style="background: white; border-radius: 12px; padding: 16px; border: 1px solid #e2e8f0; text-align: center; display: flex; flex-direction: column; justify-content: space-between;">
 <img src="${p.imagem_url || 'https://via.placeholder.com/150'}" style="width:100%; height:130px; object-fit:cover; border-radius:8px; margin-bottom: 12px;" onerror="this.src='https://via.placeholder.com/150'">
 <h3 style="margin: 4px 0; font-size: 14px; font-weight: 700; color: #0f172a;">${p.nome}</h3>
 <p style="font-size: 12px; color: #64748b; margin-bottom: 8px; max-height: 32px; overflow: hidden; text-overflow: ellipsis;">${p.descricao || ''}</p>
 <p style="font-weight: 800; color: #e11d48; font-size: 16px; margin-bottom: 4px;">R$ ${parseFloat(p.preco).toFixed(2)}</p>
 <p style="font-size:11px; color:#475569; margin-bottom: 12px;">Disponível: <b>${p.estoque || 0} unid.</b></p>
 <div style="display: flex; gap: 6px; margin-top: auto;">
 <button onclick="editarProduto('${p.id}')" style="flex:1; background:#f1f5f9; color:#334155; border:none; padding:8px; border-radius:6px; font-size:12px; font-weight:600; cursor:pointer;">Editar</button>
 <button onclick="deletarProduto('${p.id}')" style="background:#fee2e2; color:#dc2626; border:none; padding:8px 10px; border-radius:6px; cursor:pointer;">🗑️</button>
 </div>
 </div>
 `).join('');
 } catch (err) {
 console.error("Erro ao renderizar vitrine:", err);
 }
}

async function deletarProdutoLoja(id) {
 if (!confirm('Deseja realmente excluir este produto da sua vitrine?')) return;

 try {
 const { error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('id', id);

 const { error: deleteError } = await supabaseClient
 .from('produtos_loja')
 .delete()
 .eq('id', id);

 if (deleteError) throw deleteError;

 mostrarToast('Produto removido com sucesso!', 'sucesso');
 carregarProdutosLoja();
 } catch (error) {
 console.error(error);
 mostrarToast('Erro ao excluir produto.', 'erro');
 }
}

async function deletarProduto(id) {
 if (!confirm("Tem certeza que deseja excluir este produto?")) return;

 const { error } = await supabaseClient
 .from('produtos_loja')
 .delete()
 .eq('id', id);

 if (error) {
 alert("Erro ao excluir: " + error.message);
 } else {
 alert("Produto removido!");
 carregarProdutosDaLoja();
 }
}

async function editarProduto(id) {

 const { data, error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('id', id)
 .single();

 if (error) return alert("Erro ao carregar dados para edição");

 document.getElementById('prodNome').value = data.nome;
 document.getElementById('prodPreco').value = data.preco;
 document.getElementById('prodDesc').value = data.descricao;
 document.getElementById('prodEstoque').value = data.estoque;

 document.getElementById('editandoId').value = data.id;

 document.getElementById('modal-cadastro-produto').style.display = 'flex';
}

function abrirModalCompra(id, nome, preco, estoque) {
 produtoSelecionadoParaCompra = id;
 precoUnitarioSelecionado = parseFloat(preco) || 0;
 estoqueDisponivelSelecionado = parseInt(estoque) || 0;
 nomeProdutoSelecionado = nome;

 if (estoqueDisponivelSelecionado <= 0) {
 alert('Desculpe, este produto está esgotado no momento!');
 return;
 }

 const modalAntigo = document.getElementById('modalCompraProdutoDinamico');
 if (modalAntigo) modalAntigo.remove();

 const divModal = document.createElement('div');
 divModal.id = 'modalCompraProdutoDinamico';
 divModal.style = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.85);z-index:99999;display:flex;justify-content:center;align-items:center;backdrop-filter:blur(4px);';

 divModal.innerHTML = `
 <div style="background:#1c1c1e;padding:24px;border-radius:12px;width:90%;max-width:440px;max-height:92vh;overflow-y:auto;border:1px solid #2c2c2e;color:#fff;font-family:sans-serif;">
 <div id="etapaDadosCompra">
 <h3 style="margin:0 0 4px;font-size:18px;font-weight:700;">Finalizar Compra</h3>
 <p style="font-weight:700;color:#22c55e;margin:8px 0 2px;font-size:16px;">${nome}</p>
 <p style="font-size:13px;color:#22c55e;margin:0;">Preço unitário: R$ ${precoUnitarioSelecionado.toFixed(2)}</p>
 <p style="font-size:12px;color:#a1a1aa;margin:4px 0 0;">Estoque: ${estoqueDisponivelSelecionado} un.</p>
 <hr style="border:0;border-top:1px solid #2c2c2e;margin:16px 0;">
 <div style="margin-bottom:14px;">
 <label style="display:block;margin-bottom:6px;font-size:13px;color:#a1a1aa;font-weight:600;">Quantidade</label>
 <input type="number" id="vendaQtd" value="1" min="1" max="${estoqueDisponivelSelecionado}" oninput="calcularTotalCompraDinamica()" style="width:100%;padding:10px;background:#2c2c2e;border:1px solid #3a3a3c;border-radius:8px;color:#fff;font-weight:600;">
 </div>
 <div style="background:#2c2c2e;padding:12px;border-radius:8px;margin-bottom:16px;display:flex;justify-content:space-between;">
 <span style="font-size:14px;color:#a1a1aa;font-weight:600;">Total</span>
 <span id="vendaTotalExibicao" style="font-weight:800;color:#22c55e;font-size:18px;">R$ ${precoUnitarioSelecionado.toFixed(2)}</span>
 </div>
 <div style="margin-bottom:12px;">
 <label style="display:block;margin-bottom:6px;font-size:13px;color:#a1a1aa;font-weight:600;">Seu Nome</label>
 <input type="text" id="vendaNome" placeholder="Digite seu nome" style="width:100%;padding:10px;background:#2c2c2e;border:1px solid #3a3a3c;border-radius:8px;color:#fff;">
 </div>
 <div style="margin-bottom:20px;">
 <label style="display:block;margin-bottom:6px;font-size:13px;color:#a1a1aa;font-weight:600;">WhatsApp</label>
 <input type="text" id="vendaTel" placeholder="(75) 99999-9999" style="width:100%;padding:10px;background:#2c2c2e;border:1px solid #3a3a3c;border-radius:8px;color:#fff;">
 </div>
 <div style="display:flex;gap:10px;justify-content:flex-end;">
 <button type="button" onclick="fecharModalCompraDinamica()" style="background:#3a3a3c;color:#fff;border:none;padding:10px 16px;border-radius:8px;font-weight:600;cursor:pointer;">Cancelar</button>
 <button type="button" onclick="gerarPixSimplesERegistrar()" style="background:#22c55e;color:#fff;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;">Gerar PIX →</button>
 </div>
 </div>

 <div id="etapaPixCompra" style="display:none;">
 <h3 style="margin:0 0 8px;font-size:18px;font-weight:700;">Pague com PIX</h3>
 <p style="font-size:13px;color:#a1a1aa;margin:0 0 12px;">Escaneie o QR ou copie o código no app do banco.</p>
 <div style="text-align:center;background:#09090b;border-radius:12px;padding:16px;border:1px solid #27272a;margin-bottom:14px;">
 <p style="margin:0 0 8px;font-size:12px;color:#a1a1aa;font-weight:600;">TOTAL A PAGAR</p>
 <p id="pixValorGrande" style="margin:0 0 14px;font-size:28px;font-weight:800;color:#22c55e;">R$ 0,00</p>
 <div id="pixQrBox" style="display:flex;justify-content:center;margin-bottom:12px;min-height:200px;align-items:center;"></div>
 <p style="margin:0 0 6px;font-size:11px;color:#71717a;">PIX Copia e Cola</p>
 <textarea id="pixCopiaCola" readonly style="width:100%;height:70px;font-size:10px;background:#18181b;color:#e4e4e7;border:1px solid #3f3f46;border-radius:8px;padding:8px;resize:none;"></textarea>
 <button type="button" onclick="copiarPixCopiaCola()" style="margin-top:8px;width:100%;padding:10px;background:#3f3f46;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">📋 Copiar código PIX</button>
 </div>
 <p id="pixChaveInfo" style="font-size:11px;color:#a1a1aa;margin:0 0 8px;"></p>
 <p id="pixPedidoId" style="font-size:11px;color:#64748b;margin:0 0 14px;"></p>
 <div style="background:#422006;border:1px solid #f59e0b;border-radius:8px;padding:12px;margin-bottom:14px;">
 <p style="margin:0;font-size:12px;color:#fde68a;line-height:1.45;"><b>Pedido aguardando pagamento.</b><br>Fechar esta tela <u>não</u> confirma o pagamento. A oficina confirma quando o valor cair na conta (ou via webhook, se configurado).</p>
 </div>
 <button type="button" onclick="fecharModalCompraDinamica()" style="width:100%;background:#3a3a3c;color:#fff;border:none;padding:12px;border-radius:8px;font-weight:700;cursor:pointer;">Fechar</button>
 </div>
 </div>
 `;
 document.body.appendChild(divModal);
}

function calcularTotalCompraDinamica() {
 const inputQtd = document.getElementById('vendaQtd');
 const txtTotal = document.getElementById('vendaTotalExibicao');
 if (!inputQtd || !txtTotal) return;
 let qtd = parseInt(inputQtd.value) || 1;
 if (qtd > estoqueDisponivelSelecionado) {
 qtd = estoqueDisponivelSelecionado;
 inputQtd.value = qtd;
 }
 if (qtd < 1) { qtd = 1; inputQtd.value = 1; }
 txtTotal.innerText = 'R$ ' + (qtd * precoUnitarioSelecionado).toFixed(2);
}

function fecharModalCompraDinamica() {

 const modal = document.getElementById('modalCompraProdutoDinamico');
 if (modal) modal.remove();
}

function obterIdLojaAtual() {
 if (typeof idOficinaDaLojaAtual !== 'undefined' && idOficinaDaLojaAtual) return idOficinaDaLojaAtual;
 const p = new URLSearchParams(window.location.search);
 return p.get('id') || p.get('loja') || p.get('user_id') || null;
}

function pararPollLojaPix() {
  if (__lojaPollTimer) {
    clearInterval(__lojaPollTimer);
    __lojaPollTimer = null;
  }
}

function salvarLojaVendaPendente(obj) {
  __lojaVendaPendente = obj;
  try { sessionStorage.setItem('aldineicar_loja_venda', JSON.stringify(obj)); } catch (e) {}
}

function carregarLojaVendaPendente() {
  if (__lojaVendaPendente) return __lojaVendaPendente;
  try {
    var raw = sessionStorage.getItem('aldineicar_loja_venda');
    if (raw) __lojaVendaPendente = JSON.parse(raw);
  } catch (e) {}
  return __lojaVendaPendente;
}

function limparLojaVendaPendente() {
  __lojaVendaPendente = null;
  try { sessionStorage.removeItem('aldineicar_loja_venda'); } catch (e) {}
}

async function criarPreferenciaLojaMP(dados) {
  var headers = { 'Content-Type': 'application/json' };
  if (typeof supabaseKey === 'string' && supabaseKey) {
    headers['Authorization'] = 'Bearer ' + supabaseKey;
    headers['apikey'] = supabaseKey;
  }
  var res = await fetch(LOJA_CRIAR_PREF_URL, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(dados)
  });
  var json = await res.json().catch(function() { return {}; });
  // 200 + modo manual = ok (oficina sem token)
  if (json && (json.modo === 'manual' || json.error === 'oficina_sem_mp')) return json;
  if (!res.ok) throw new Error(json.error || json.message || ('HTTP ' + res.status));
  return json;
}

async function confirmarVendaLojaMP(opts) {
  opts = opts || {};
  var headers = { 'Content-Type': 'application/json' };
  if (typeof supabaseKey === 'string' && supabaseKey) {
    headers['Authorization'] = 'Bearer ' + supabaseKey;
    headers['apikey'] = supabaseKey;
  }
  var res = await fetch(LOJA_CONFIRMAR_URL, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(opts)
  });
  var json = await res.json().catch(function() { return {}; });
  if (!res.ok) throw new Error(json.error || json.message || ('HTTP ' + res.status));
  return json;
}

function atualizarUIStatusLojaPix(html) {
  var el = document.getElementById('lojaPixStatusTxt');
  if (el) el.innerHTML = html;
}

function iniciarPollLojaPix(opts) {
  opts = opts || {};
  pararPollLojaPix();
  var tentativas = 0;
  var maxTentativas = opts.maxTentativas || 60;
  var intervalMs = opts.intervalMs || 3000;

  async function tick() {
    tentativas++;
    var pend = carregarLojaVendaPendente();
    if (!pend) { pararPollLojaPix(); return; }

    atualizarUIStatusLojaPix(
      'Aguardando confirmação do PIX no Mercado Pago...<br>'
      + '<span style="color:#94a3b8;font-size:12px;">(' + tentativas + '/' + maxTentativas + ')</span>'
    );

    try {
      // Sempre consulta via edge da oficina (token do dono) — NÃO usa token da plataforma
      var conf = await confirmarVendaLojaMP({
        office_id: pend.office_id,
        id_venda: pend.id_venda,
        external_reference: pend.external_reference || pend.txid || pend.mp_external_ref
      });
      if (conf && conf.ok) {
        pararPollLojaPix();
        atualizarUIStatusLojaPix('✅ <b style="color:#22c55e;">Pagamento aprovado!</b><br>A oficina já recebeu a confirmação da venda.');
        limparLojaVendaPendente();
        if (typeof mostrarToast === 'function') mostrarToast('Pagamento confirmado!', 'sucesso');
        var btn = document.getElementById('btnLojaAbrirMp');
        if (btn) btn.style.display = 'none';
        var btnJa = document.getElementById('btnLojaJaPaguei');
        if (btnJa) btnJa.style.display = 'none';
        return;
      }
      if (conf && conf.status && conf.status !== 'pending' && conf.status !== 'in_process') {
        // status conhecido mas não approved (rejected etc.)
        console.log('[loja poll] status MP:', conf.status);
      }
    } catch (e) {
      console.warn('[loja poll]', e);
    }

    if (tentativas >= maxTentativas) {
      pararPollLojaPix();
      atualizarUIStatusLojaPix(
        'Ainda não confirmamos automaticamente.<br>'
        + 'Se você já pagou, a oficina pode confirmar em Vendas. Ou toque em "Já paguei".'
      );
      var btnJa = document.getElementById('btnLojaJaPaguei');
      if (btnJa) btnJa.style.display = 'block';
    }
  }

  tick();
  __lojaPollTimer = setInterval(tick, intervalMs);
}

async function verificarLojaJaPaguei() {
  var pend = carregarLojaVendaPendente();
  if (!pend) {
    alert('Pedido não encontrado nesta sessão.');
    return;
  }
  try {
    atualizarUIStatusLojaPix('Verificando pagamento...');
    var conf = await confirmarVendaLojaMP({
      office_id: pend.office_id,
      id_venda: pend.id_venda,
      external_reference: pend.external_reference
    });
    if (conf.ok) {
      pararPollLojaPix();
      atualizarUIStatusLojaPix('✅ <b style="color:#22c55e;">Pagamento confirmado!</b>');
      limparLojaVendaPendente();
      alert('Pagamento confirmado! Obrigado.');
    } else {
      atualizarUIStatusLojaPix('Ainda pendente (' + (conf.status || 'aguardando') + '). Se acabou de pagar, aguarde alguns segundos.');
    }
  } catch (e) {
    alert('Erro: ' + (e.message || e));
  }
}

async function processarRetornoLojaPago() {
  try {
    var params = new URLSearchParams(window.location.search || '');
    if (params.get('loja_pago') !== '1' && params.get('loja_pago') !== 'pendente') return;
    var ref = params.get('ref') || '';
    var office = params.get('office') || '';
    var venda = params.get('venda') || '';
    var paymentId = params.get('payment_id') || params.get('collection_id') || '';
    var pend = carregarLojaVendaPendente() || {};
    if (!office) office = pend.office_id;
    if (!venda) venda = pend.id_venda;
    if (!ref) ref = pend.external_reference;
    if (!office) return;

    var conf = await confirmarVendaLojaMP({
      office_id: office,
      id_venda: venda,
      external_reference: ref,
      payment_id: paymentId
    });
    if (conf && conf.ok) {
      limparLojaVendaPendente();
      alert('Pagamento da loja confirmado! Obrigado pela compra.');
    }
    try {
      var u = new URL(window.location.href);
      ['loja_pago','ref','office','venda','payment_id','collection_id','status','preference_id'].forEach(function(k) {
        u.searchParams.delete(k);
      });
      window.history.replaceState({}, '', u.pathname + (u.search || ''));
    } catch (e2) {}
  } catch (e) {
    console.warn('retorno loja', e);
  }
}

/**
 * Verifica vendas "Aguardando PIX" no MP da oficina e marca como Pago PIX.
 * Retorna true se alguma venda foi atualizada.
 */
async function confirmarPendentesLojaPix(officeId, histArr) {
  if (!officeId || !Array.isArray(histArr)) return false;
  var pendentes = [];
  for (var i = 0; i < histArr.length; i++) {
    var h = histArr[i];
    if (!h) continue;
    var st = String(h.status || '');
    if (st.indexOf('Aguardando') < 0) continue;
    var isVenda = h.tipo_registro === 'VENDA_DIRETA_BALCAO' ||
      h.tipo_registro === 'LOJA_VIRTUAL' ||
      (h.pagamento && String(h.pagamento).indexOf('Mercado Pago') >= 0) ||
      h.mp_external_ref || h.pix_txid;
    if (!isVenda) continue;
    pendentes.push({ idx: i, item: h });
  }
  if (!pendentes.length) return false;
  if (typeof confirmarVendaLojaMP !== 'function') return false;

  var alguma = false;
  // limita a 5 por abertura de aba para não sobrecarregar
  var max = Math.min(pendentes.length, 5);
  for (var j = 0; j < max; j++) {
    var p = pendentes[j];
    var ref = p.item.mp_external_ref || p.item.pix_txid || '';
    if (!ref && !p.item.id_venda) continue;
    try {
      var conf = await confirmarVendaLojaMP({
        office_id: officeId,
        id_venda: p.item.id_venda || '',
        external_reference: ref
      });
      if (conf && conf.ok) {
        alguma = true;
        // atualiza array local (edge já salvou no banco)
        histArr[p.idx].status = 'Pago PIX';
        histArr[p.idx].pagamento = 'PIX Mercado Pago';
        histArr[p.idx].mp_payment_id = conf.payment_id || histArr[p.idx].mp_payment_id;
        histArr[p.idx].pago_em = new Date().toISOString();
        histArr[p.idx].confirmacao = 'automatica_mp_oficina';
      }
    } catch (e) {
      console.warn('[confirmar pendente]', e);
    }
  }
  if (alguma) {
    historico = histArr;
    if (typeof mostrarToast === 'function') {
      mostrarToast('Venda(s) PIX confirmada(s) automaticamente!', 'sucesso');
    }
  }
  return alguma;
}

function pararMonitorPendentesLojaDono() {
  if (__lojaDonoPollTimer) { clearInterval(__lojaDonoPollTimer); __lojaDonoPollTimer = null; }
}

async function tickMonitorPendentesLojaDono() {
  try {
    if (!usuarioAtualId || !navigator.onLine) return;
    // só se houver MP conectado
    if (!dadosOficina || !(dadosOficina.mp_access_token || dadosOficina.mp_loja_ativo)) return;
    var lista = Array.isArray(historico) ? historico : [];
    var pend = lista.filter(function(h) {
      if (!h) return false;
      var st = String(h.status || '');
      if (st !== 'Aguardando PIX' && st.indexOf('Aguardando') < 0) return false;
      var isVenda = h.tipo_registro === 'VENDA_DIRETA_BALCAO' || h.tipo_registro === 'LOJA_VIRTUAL'
        || (h.pagamento && String(h.pagamento).indexOf('PIX') >= 0);
      return isVenda;
    });
    if (!pend.length) return;
    var mudou = await confirmarPendentesLojaPix(usuarioAtualId, lista);
    if (mudou) {
      // recarrega historico do banco
      try {
        var { data } = await supabaseClient.from('user_data').select('historico').eq('user_id', usuarioAtualId).single();
        if (data && Array.isArray(data.historico)) historico = data.historico;
      } catch (e2) {}
      if (typeof renderizarListaVendasExclusiva === 'function') {
        var vd = document.getElementById('aba-vendas');
        if (vd && vd.style.display !== 'none') renderizarListaVendasExclusiva();
      }
      if (typeof renderDashboard === 'function') {
        var dash = document.getElementById('aba-dashboard');
        if (dash && dash.style.display !== 'none') renderDashboard();
      }
      if (typeof mostrarToast === 'function') mostrarToast('Venda PIX confirmada automaticamente!', 'sucesso');
      try {
        if (typeof dispararNotificacaoBrowser === 'function') {
          dispararNotificacaoBrowser('ALDINEICAR', 'Pagamento PIX da loja confirmado!');
        }
      } catch (e3) {}
    }
  } catch (e) { console.warn('[loja dono poll]', e); }
}

function iniciarMonitorPendentesLojaDono() {
  pararMonitorPendentesLojaDono();
  if (!usuarioAtualId) return;
  // primeira checagem em 5s, depois a cada 20s
  setTimeout(tickMonitorPendentesLojaDono, 5000);
  __lojaDonoPollTimer = setInterval(tickMonitorPendentesLojaDono, 20000);
}

function obterCategoriasLoja() {
 if (!dadosOficina || typeof dadosOficina !== 'object') return ['Geral'];
 if (!Array.isArray(dadosOficina.categorias_loja) || dadosOficina.categorias_loja.length === 0) {
 dadosOficina.categorias_loja = ['Geral'];
 }

 dadosOficina.categorias_loja = dadosOficina.categorias_loja
 .map(c => String(c || '').trim())
 .filter(Boolean);
 if (!dadosOficina.categorias_loja.length) dadosOficina.categorias_loja = ['Geral'];
 return dadosOficina.categorias_loja;
}

function preencherSelectCategoriasLoja(selecionada) {
 const sel = document.getElementById('prodCategoria');
 if (!sel) return;
 const cats = obterCategoriasLoja();
 sel.innerHTML = cats.map(c => '<option value="' + c.replace(/"/g, '&quot;') + '">' + c + '</option>').join('');
 if (selecionada && cats.includes(selecionada)) sel.value = selecionada;
 else sel.value = cats[0];
}

function filtrarProdutosLoja(cat) {
 categoriaLojaAtual = cat || 'Todos';
 renderBotoesCategoriasLoja();
 if (typeof renderizarProdutosLoja === 'function') renderizarProdutosLoja();
 else if (typeof carregarProdutosLoja === 'function') carregarProdutosLoja();
}

async function promptNovaCategoriaLoja(selecionarNoModal) {
 const nome = prompt('Nome da nova categoria da loja:');
 if (!nome || !nome.trim()) return;
 const cat = nome.trim();
 const cats = obterCategoriasLoja();
 if (cats.some(c => c.toLowerCase() === cat.toLowerCase())) {
 if (typeof mostrarToast === 'function') mostrarToast('Essa categoria já existe.', 'aviso');
 else alert('Essa categoria já existe.');
 preencherSelectCategoriasLoja(cat);
 return;
 }
 cats.push(cat);
 dadosOficina.categorias_loja = cats;
 if (typeof salvarNoBanco === 'function') await salvarNoBanco();
 renderBotoesCategoriasLoja();
 preencherSelectCategoriasLoja(cat);
 if (typeof mostrarToast === 'function') mostrarToast('Categoria "' + cat + '" criada.', 'sucesso');
}

async function salvarProdutoLoja() {
 const id = document.getElementById('editandoId').value;
 const nome = (document.getElementById('prodNome').value || '').trim();
 const preco = parseFloat(document.getElementById('prodPreco').value);
 const descricao = document.getElementById('prodDesc').value || '';
 const estoque = parseInt(document.getElementById('prodEstoque').value, 10) || 0;
 const imagem_url = document.getElementById('prodImgUrl').value || '';
 const catEl = document.getElementById('prodCategoria');
 let categoria = catEl ? (catEl.value || '').trim() : 'Geral';
 if (!categoria) categoria = 'Geral';

 if (!nome || isNaN(preco)) {
 if (typeof mostrarToast === 'function') mostrarToast('Preencha nome e preço.', 'erro');
 else alert('Preencha nome e preço.');
 return;
 }

 const cats = obterCategoriasLoja();
 if (!cats.includes(categoria)) {
 cats.push(categoria);
 dadosOficina.categorias_loja = cats;
 if (typeof salvarNoBanco === 'function') await salvarNoBanco();
 }

 const user_id = usuarioAtualId;
 if (!user_id) {
 if (typeof mostrarToast === 'function') mostrarToast('Faça login para salvar.', 'erro');
 return;
 }

 const dadosProduto = { nome, preco, descricao, estoque, imagem_url, user_id, categoria };

 try {
 if (id) {
 const { error } = await supabaseClient.from('produtos_loja').update(dadosProduto).eq('id', id);
 if (error) throw error;
 if (typeof mostrarToast === 'function') mostrarToast('Produto atualizado!', 'sucesso');
 } else {
 const { error } = await supabaseClient.from('produtos_loja').insert([dadosProduto]);
 if (error) throw error;
 if (typeof mostrarToast === 'function') mostrarToast('Produto cadastrado!', 'sucesso');
 }
 fecharModalProduto();
 if (typeof carregarProdutosLoja === 'function') await carregarProdutosLoja();
 else if (typeof carregarProdutosDaLoja === 'function') await carregarProdutosDaLoja();
 renderBotoesCategoriasLoja();
 } catch (error) {
 console.error(error);
 if (typeof mostrarToast === 'function') mostrarToast('Erro: ' + (error.message || error), 'erro');
 else alert('Erro: ' + (error.message || error));
 }
}

async function carregarProdutosLoja() {
 const container = document.getElementById('vitrine-produtos');
 if (!container) return;
 container.innerHTML = '<p style="color:#64748b;padding:16px;text-align:center;">Carregando...</p>';
 const user_id = usuarioAtualId;
 if (!user_id) return;
 try {
 const { data, error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('user_id', user_id)
 .order('created_at', { ascending: false });
 if (error) throw error;
 produtosLoja = data || [];

 const cats = obterCategoriasLoja();
 produtosLoja.forEach(p => {
 if (p.categoria && !cats.includes(p.categoria)) cats.push(p.categoria);
 });
 dadosOficina.categorias_loja = cats;
 renderBotoesCategoriasLoja();
 renderizarProdutosLoja();
 } catch (err) {
 console.error(err);
 container.innerHTML = '<p style="color:#ef4444;padding:16px;">Erro ao carregar produtos.</p>';
 }
}

const LOJA_ESTOQUE_MINIMO = 2;   // com esta quantidade ou menos, o produto entra em "Precisa repor"

function lojaEsc(t) {
 return String(t == null ? '' : t).replace(/[&<>"']/g, function(c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
 });
}

function lojaDinheiro(v, casas) {
 return 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

function lojaLinha(p, repor) {
 const qtd = Number(p.estoque) || 0;
 const id = lojaEsc(p.id);
 const src = p.imagem_url ? resolverUrlFoto(p.imagem_url) : '';
 const foto = urlFotoValida(src) ? '<img src="' + lojaEsc(src) + '" alt="" loading="lazy" onerror="window.__retryFoto&&window.__retryFoto(this)">' : 'Foto';
 return '<div class="loja-item">'
  + '<button type="button" class="loja-abrir" title="Editar produto" onclick="prepararEdicaoProduto(\'' + id + '\')">'
  + '<span class="loja-foto">' + foto + '</span>'
  + '<span class="loja-info"><b>' + lojaEsc(p.nome) + '</b>'
  + '<small' + (repor ? ' class="alerta"' : '') + '>' + (qtd > 0 ? qtd + ' em estoque' : 'Esgotado') + '</small></span>'
  + (repor ? '' : '<strong>' + lojaDinheiro(p.preco, 2) + '</strong>')
  + '</button>'
  + (repor ? '<button type="button" class="loja-repor" onclick="reporProdutoLoja(\'' + id + '\')">Repor</button>' : '')
  + '<button type="button" class="loja-excluir" aria-label="Excluir produto" onclick="deletarProdutoLoja(\'' + id + '\')">🗑️</button>'
  + '</div>';
}

async function reporProdutoLoja(id) {
 await prepararEdicaoProduto(id);
 const campo = document.getElementById('prodEstoque');
 if (campo) { campo.focus(); campo.select(); }
}

function renderizarProdutosLoja() {
 const vitrine = document.getElementById('vitrine-produtos');
 if (!vitrine) return;
 const todos = produtosLoja || [];
 const baixo = function(p) { return (Number(p.estoque) || 0) <= LOJA_ESTOQUE_MINIMO; };

 const resumo = document.getElementById('lojaResumo');
 if (resumo) {
  const valor = todos.reduce(function(t, p) { return t + (Number(p.preco) || 0) * Math.max(0, Number(p.estoque) || 0); }, 0);
  resumo.innerHTML = '<div><span>Produtos</span><b>' + todos.length + '</b></div>'
   + '<div><span>Em estoque</span><b>' + lojaDinheiro(valor, 0) + '</b></div>'
   + '<div><span>Repor</span><b class="alerta">' + todos.filter(baixo).length + '</b></div>';
 }

 const filtrados = todos.filter(function(p) {
  return categoriaLojaAtual === 'Todos' || (p.categoria || 'Geral') === categoriaLojaAtual;
 });
 if (!filtrados.length) {
  vitrine.innerHTML = '<p class="lista-vazia">Nenhum produto nesta categoria.</p>';
  return;
 }
 const bloco = function(titulo, lista, repor) {
  if (!lista.length) return '';
  return '<section class="loja-bloco"><h3>' + titulo + '</h3>'
   + lista.map(function(p) { return lojaLinha(p, repor); }).join('') + '</section>';
 };
 const faltando = filtrados.filter(baixo);
 vitrine.innerHTML = bloco('Precisa repor', faltando, true)
  + bloco(faltando.length ? 'Demais produtos' : 'Produtos', filtrados.filter(function(p) { return !baixo(p); }), false);
}

function renderBotoesCategoriasLoja() {
 const box = document.getElementById('botoesCategoriasLoja');
 if (!box) return;
 const cats = obterCategoriasLoja();
 let html = '<button type="button" class="' + (categoriaLojaAtual === 'Todos' ? 'active btn-green' : '') + '" onclick="filtrarProdutosLoja(\'Todos\')">Todos</button>';
 cats.forEach(c => {
 const active = categoriaLojaAtual === c ? ' active' : '';
 const safe = String(c).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
 html += '<span class="cat-loja-chip' + (categoriaLojaAtual === c ? ' is-active' : '') + '">'
 + '<button type="button" class="cat-loja-btn' + active + '" onclick="filtrarProdutosLoja(\'' + safe + '\')">' + c + '</button>'
 + '<button type="button" class="cat-loja-del" title="Remover categoria" onclick="removerCategoriaLoja(\'' + safe + '\')">×</button>'
 + '</span>';
 });
 box.innerHTML = html;
}

async function removerCategoriaLoja(cat) {
 if (!cat) return;
 const cats = obterCategoriasLoja();
 if (cats.length <= 1) {
 if (typeof mostrarToast === 'function') mostrarToast('Mantenha ao menos uma categoria.', 'aviso');
 return;
 }
 const emUso = (typeof produtosLoja !== 'undefined' && produtosLoja.some(p => (p.categoria || 'Geral') === cat));
 const msg = emUso
 ? 'A categoria "' + cat + '" tem produtos. Remover mesmo assim? (produtos ficam em "Geral")'
 : 'Remover a categoria "' + cat + '"?';
 if (!confirm(msg)) return;

 dadosOficina.categorias_loja = cats.filter(c => c !== cat);
 if (!dadosOficina.categorias_loja.length) dadosOficina.categorias_loja = ['Geral'];

 if (emUso && usuarioAtualId) {
 try {
 const { data } = await supabaseClient.from('produtos_loja').select('id, categoria').eq('user_id', usuarioAtualId);
 const ids = (data || []).filter(p => (p.categoria || '') === cat).map(p => p.id);
 for (const id of ids) {
 await supabaseClient.from('produtos_loja').update({ categoria: 'Geral' }).eq('id', id);
 }
 if (!dadosOficina.categorias_loja.includes('Geral')) {
 dadosOficina.categorias_loja.unshift('Geral');
 }
 } catch (e) { console.error(e); }
 }

 if (categoriaLojaAtual === cat) categoriaLojaAtual = 'Todos';
 if (typeof salvarNoBanco === 'function') await salvarNoBanco();
 renderBotoesCategoriasLoja();
 preencherSelectCategoriasLoja();
 if (typeof carregarProdutosLoja === 'function') await carregarProdutosLoja();
 if (typeof mostrarToast === 'function') mostrarToast('Categoria removida.', 'sucesso');
}

async function prepararEdicaoProduto(id, nome, preco, descricao, estoque, imagem_url, categoria) {
 let prod = null;
 if (typeof produtosLoja !== 'undefined' && Array.isArray(produtosLoja)) {
 prod = produtosLoja.find(p => String(p.id) === String(id));
 }
 if (!prod && id) {
 try {
 const { data } = await supabaseClient.from('produtos_loja').select('*').eq('id', id).single();
 prod = data;
 } catch (e) {}
 }
 document.getElementById('titulo-modal-produto').innerText = 'Editar Produto';
 document.getElementById('editandoId').value = id || (prod && prod.id) || '';
 document.getElementById('prodNome').value = (prod && prod.nome) || nome || '';
 document.getElementById('prodPreco').value = (prod && prod.preco) != null ? prod.preco : (preco || '');
 document.getElementById('prodDesc').value = (prod && prod.descricao) || (descricao && descricao !== 'null' ? descricao : '') || '';
 document.getElementById('prodEstoque').value = (prod && prod.estoque) != null ? prod.estoque : (estoque || 0);
 const img = (prod && prod.imagem_url) || (imagem_url && imagem_url !== 'null' ? imagem_url : '') || '';
 if (img) mostrarPreviewProduto(img);
 else limparFotoProduto();
 if (typeof preencherSelectCategoriasLoja === 'function') {
 preencherSelectCategoriasLoja((prod && prod.categoria) || categoria || 'Geral');
 }
 document.getElementById('modal-cadastro-produto').style.display = 'block';
}

function prepararNovoProduto() {
 const idEl = document.getElementById('editandoId');
 if (idEl) idEl.value = '';
 const tit = document.getElementById('titulo-modal-produto');
 if (tit) tit.innerText = 'Novo Produto';
 ['prodNome','prodPreco','prodDesc','prodEstoque'].forEach(function(id) {
 const el = document.getElementById(id);
 if (el) el.value = '';
 });
 if (typeof limparFotoProduto === 'function') limparFotoProduto();
 if (typeof preencherSelectCategoriasLoja === 'function') {
 preencherSelectCategoriasLoja(typeof categoriaLojaAtual !== 'undefined' && categoriaLojaAtual !== 'Todos' ? categoriaLojaAtual : null);
 }
 animAbrirModal(document.getElementById('modal-cadastro-produto'), 'block');
}

function fecharModalProduto() {
 animFecharModal(document.getElementById('modal-cadastro-produto'));
}

/* exportações globais */
window.verificarLojaJaPaguei = verificarLojaJaPaguei;
window.iniciarPollLojaPix = iniciarPollLojaPix;
window.processarRetornoLojaPago = processarRetornoLojaPago;
window.confirmarPendentesLojaPix = confirmarPendentesLojaPix;
window.iniciarMonitorPendentesLojaDono = iniciarMonitorPendentesLojaDono;
window.pararMonitorPendentesLojaDono = pararMonitorPendentesLojaDono;
