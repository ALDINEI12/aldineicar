/* ======================================================================
   Vendas
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

async function processarBaixaEstoqueEPix() {
 alert('Use "Gerar PIX". O pagamento só é confirmado pelo dono (botão Recebi) ou pelo webhook.');
}

async function confirmarPagamentoVenda(idxHist) {
 if (idxHist < 0 || idxHist >= historico.length) {
 if (typeof mostrarToast === 'function') mostrarToast('Venda não encontrada.', 'erro');
 return;
 }
 const venda = historico[idxHist];
 if ((venda.status || '') === 'Pago PIX') {
 if (typeof mostrarToast === 'function') mostrarToast('Esta venda já está paga.', 'aviso');
 return;
 }
 const total = parseFloat(venda.total_pago || 0) || 0;
 const nomeCli = (venda.cliente && venda.cliente.nome) || '';
 const ok = confirm('Confirmar recebimento de R$ ' + total.toFixed(2) + '?\n\nCliente: ' + nomeCli + '\nProduto: ' + (venda.produto_nome || ''));
 if (!ok) return;

 venda.status = 'Pago PIX';
 venda.pagamento = 'PIX';
 venda.confirmado_em = new Date().toISOString();
 venda.confirmado_por = 'oficina';

 if (venda.produto_id) {
 try {
 const { data: prod } = await supabaseClient
 .from('produtos_loja')
 .select('estoque')
 .eq('id', venda.produto_id)
 .maybeSingle();
 if (prod) {
 const novo = Math.max(0, (parseInt(prod.estoque) || 0) - (parseInt(venda.quantidade) || 1));
 await supabaseClient.from('produtos_loja').update({ estoque: novo }).eq('id', venda.produto_id);
 }
 } catch (e) { console.warn(e); }
 }

 await salvarNoBanco();
 renderizarListaVendasExclusiva();
 if (typeof renderDashboard === 'function') {
 const dash = document.getElementById('aba-dashboard');
 if (dash && dash.style.display !== 'none') renderDashboard();
 }
 if (typeof mostrarToast === 'function') mostrarToast('Pagamento confirmado!', 'sucesso');
}

async function renderizarListaVendasExclusiva() {
 const corpoTabela = document.getElementById('tabela-vendas-corpo');
 if (!corpoTabela) {
 console.error("Erro: tabela-vendas-corpo não encontrado.");
 return;
 }

 corpoTabela.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:#64748b;">🔄 Carregando vendas...</td></tr>`;

 try {
 let historicoGeral = Array.isArray(historico) ? historico : [];

 try {
 const { data: { session } } = await supabaseClient.auth.getSession();
 const idUsuarioLogado = session?.user?.id || usuarioAtualId;
 if (idUsuarioLogado) {
 const { data: dados, error } = await supabaseClient
 .from('user_data')
 .select('historico')
 .eq('user_id', idUsuarioLogado)
 .single();
 if (!error && dados && Array.isArray(dados.historico)) {
 historicoGeral = dados.historico;
 historico = dados.historico;
 }
 // Auto-confirma vendas "Aguardando PIX" via token da oficina (edge)
 try {
 if (typeof confirmarPendentesLojaPix === 'function') {
 var mudou = await confirmarPendentesLojaPix(idUsuarioLogado, historicoGeral);
 if (mudou) {
 historicoGeral = historico;
 }
 }
 } catch (eAuto) { console.warn('[vendas auto-pix]', eAuto); }
 }
 } catch (e) {
 console.warn('Usando histórico local para vendas:', e);
 }

 const vendasComIdx = [];
 historicoGeral.forEach((item, idxHist) => {
 const isVenda = item.tipo_registro === 'VENDA_DIRETA_BALCAO' ||
 item.tipo_registro === 'LOJA_VIRTUAL' ||
 item.tipo_servico === '[VENDA DIRETA]' ||
 (item.veiculo && item.veiculo.tipo_servico && String(item.veiculo.tipo_servico).includes('[VENDA DIRETA]'));
 if (isVenda) vendasComIdx.push({ item, idxHist });
 });

 if (vendasComIdx.length === 0) {
 corpoTabela.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:24px; color:#94a3b8;">Nenhuma venda encontrada.</td></tr>`;
 return;
 }

 let linhasHTML = '';
 vendasComIdx.forEach(({ item: venda, idxHist }) => {
 let nomeCliente = 'Cliente';
 if (venda.cliente) {
 if (typeof venda.cliente === 'object' && venda.cliente.nome) nomeCliente = venda.cliente.nome;
 else if (typeof venda.cliente === 'string') nomeCliente = venda.cliente;
 } else if (venda.cliente_nome) {
 nomeCliente = venda.cliente_nome;
 }

 const nomeProduto = venda.produto_nome || venda.nome_produto || 'Produto';
 const quantidadeItem = venda.quantidade || 1;

 let valorTotalRaw = venda.total_pago || venda.valor_total || venda.totalCobrado || 0;
 if (typeof valorTotalRaw === 'string') {
 valorTotalRaw = parseFloat(valorTotalRaw.replace('R$', '').replace(/\./g, '').replace(',', '.').trim()) || 0;
 }
 const valorTotal = parseFloat(valorTotalRaw) || 0;
 const statusVenda = venda.status || 'Concluído';
 const idVenda = venda.id_venda || ('#' + idxHist);

 const aguardando = String(statusVenda).toLowerCase().includes('aguardando');
 const badgeBg = aguardando ? '#fef3c7' : (String(statusVenda).toLowerCase().includes('pago') ? '#ecfdf5' : '#f1f5f9');
 const badgeFg = aguardando ? '#b45309' : (String(statusVenda).toLowerCase().includes('pago') ? '#059669' : '#475569');
 let acoes = '';
 if (aguardando) {
 acoes += `<button onclick="confirmarPagamentoVenda(${idxHist})" title="Confirmar que o PIX caiu na conta" style="background:#22c55e;color:#fff;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;font-size:12px;font-weight:700;margin-right:4px;">✓ Recebi</button>`;
 }
 acoes += `<button onclick="deletarVendaPorIndice(${idxHist})" title="Excluir" style="background:#fee2e2;color:#dc2626;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;font-size:14px;">🗑️</button>`;

 linhasHTML += `
 <tr>
 <td style="color:#64748b;">${idVenda}</td>
 <td>${venda.data || ''}</td>
 <td>${nomeCliente}</td>
 <td style="color:#059669; font-weight:600;">${nomeProduto}</td>
 <td>${quantidadeItem}</td>
 <td style="font-weight:700;">R$ ${valorTotal.toFixed(2)}</td>
 <td><span style="background:${badgeBg};color:${badgeFg};padding:4px 8px;border-radius:6px;font-size:12px;font-weight:600;">${statusVenda}</span></td>
 <td style="white-space:nowrap;">${acoes}</td>
 </tr>`;
 });

 corpoTabela.innerHTML = linhasHTML;
 } catch (err) {
 console.error("Erro na listagem das vendas:", err);
 corpoTabela.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:#ef4444;">Erro: ${err.message}</td></tr>`;
 }
}

async function deletarVendaPorIndice(idxHist) {
 abrirConfirmacao('Deseja excluir esta venda do histórico?', async function() {
 if (idxHist < 0 || idxHist >= historico.length) {
 mostrarToast('Venda não encontrada.', 'erro');
 return;
 }
 historico.splice(idxHist, 1);
 await salvarNoBanco();
 renderizarListaVendasExclusiva();
 if (typeof renderDashboard === 'function') {
 const dash = document.getElementById('aba-dashboard');
 if (dash && dash.style.display !== 'none') renderDashboard();
 }
 mostrarToast('Venda excluída com sucesso!', 'sucesso');
 });
}

function renderizarVendas(vendas) {
 const lista = document.getElementById('lista-vendas');
 lista.innerHTML = '';

 vendas.forEach(venda => {
 lista.innerHTML += `
 <tr>
 <td>${venda.data}</td>
 <td>${venda.item}</td>
 <td>R$ ${venda.valor}</td>
 <td>${venda.status}</td>
 </tr>
 `;
 });
}

