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
 const caixa = document.getElementById('vendasConteudo');
 if (!caixa) return;
 vendasTela('Lista');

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

 desenharVendas(historicoGeral);
 } catch (err) {
 console.error("Erro na listagem das vendas:", err);
 caixa.textContent = 'Erro ao carregar as vendas: ' + err.message;
 }
}

async function deletarVendaPorIndice(idxHist) {
 const alvo = historico[idxHist];
 if (alvo && alvo.origem === 'balcao') {
 abrirConfirmacao('Cancelar esta venda e devolver os produtos ao estoque?', function() { cancelarVendaBalcao(alvo.id_venda); });
 return;
 }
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

