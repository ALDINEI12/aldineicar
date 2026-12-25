/* ======================================================================
   Venda de balcão + nova aba Vendas
   ====================================================================== */
let balcaoCarrinho = {};     // { idProduto: quantidade }
let balcaoProdutos = [];
let balcaoOcupado = false;
let balcaoRecibo = null;

function vendaDinheiro(v) {
 return 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function vendasTela(nome) {
 ['Lista', 'Nova', 'Recibo'].forEach(function(t) {
  document.getElementById('vendas' + t).style.display = t === nome ? '' : 'none';
 });
}

function vendaNomeCliente(v) {
 return (v.cliente && (v.cliente.nome || (typeof v.cliente === 'string' ? v.cliente : ''))) || v.cliente_nome || 'Cliente';
}

function vendaData(v) {
 if (v.pago_em) { const d = new Date(v.pago_em); if (!isNaN(d)) return d.toLocaleDateString('pt-BR'); }
 return String(v.data || '').slice(0, 10);
}

function vendaLinha(v, idx, pendente) {
 const balcao = v.origem === 'balcao';
 const vitrine = v.cliente && v.cliente.endereco === 'Vitrine Virtual';
 const produto = v.produto_nome || v.nome_produto || 'Produto';
 const qtd = !v.itens && Number(v.quantidade) > 1 ? v.quantidade + ' × ' : '';
 const detalhe = [pendente || !balcao ? vendaNomeCliente(v) : 'Balcão', vitrine ? 'Loja virtual' : '', pendente ? v.data : v.pagamento]
  .filter(Boolean).join(' · ');
 const miolo = '<span class="vd-info"><b>' + lojaEsc(qtd + produto) + '</b><small>' + lojaEsc(detalhe) + '</small></span><strong>' + vendaDinheiro(valorVenda(v)) + '</strong>';
 return '<div class="vd-item">'
  + (balcao ? '<button type="button" class="vd-abrir" title="Ver comprovante" onclick="abrirReciboVenda(' + idx + ')">' + miolo + '</button>' : '<div class="vd-abrir">' + miolo + '</div>')
  + (pendente ? '<button type="button" class="vd-recebi" onclick="confirmarPagamentoVenda(' + idx + ')">Recebi</button>' : '')
  + '<button type="button" class="vd-excluir" aria-label="Excluir venda" onclick="deletarVendaPorIndice(' + idx + ')">🗑️</button></div>';
}

function desenharVendas(lista) {
 const caixa = document.getElementById('vendasConteudo');
 if (!caixa) return;
 const hoje = new Date();
 const ontem = new Date(hoje.getTime() - 86400000);
 const mes = hoje.toLocaleDateString('pt-BR').slice(3);

 const pendentes = [], outras = [];
 lista.forEach(function(v, i) {
  if (!isRegistroVenda(v)) return;
  (String(v.status || '').toLowerCase().includes('aguardando') ? pendentes : outras).push({ v: v, i: i });
 });

 let totalMes = 0;
 const porProduto = {};
 const dias = new Map();
 outras.forEach(function(o) {
  const d = vendaData(o.v);
  if (d.slice(3) === mes) {
   totalMes += valorVenda(o.v);
   const itens = o.v.itens || [{ nome: o.v.produto_nome || 'Produto', qtd: Number(o.v.quantidade) || 1 }];
   itens.forEach(function(it) { porProduto[it.nome] = (porProduto[it.nome] || 0) + it.qtd; });
  }
  if (!dias.has(d)) dias.set(d, []);
  dias.get(d).push(o);
 });

 const maisVendidos = Object.keys(porProduto).sort(function(a, b) { return porProduto[b] - porProduto[a]; }).slice(0, 3)
  .map(function(n) { return n + ' (' + porProduto[n] + ')'; }).join(', ');

 const ordem = function(t) { const p = t.split('/'); return p[2] + p[1] + p[0]; };
 const extrato = Array.from(dias.keys()).sort(function(a, b) { return ordem(b).localeCompare(ordem(a)); }).map(function(d) {
  const nome = d === hoje.toLocaleDateString('pt-BR') ? 'Hoje' : (d === ontem.toLocaleDateString('pt-BR') ? 'Ontem' : d);
  const soma = dias.get(d).reduce(function(t, o) { return t + valorVenda(o.v); }, 0);
  return '<div class="vd-dia"><span>' + lojaEsc(nome) + '</span><span>' + vendaDinheiro(soma) + '</span></div>'
   + dias.get(d).map(function(o) { return vendaLinha(o.v, o.i, false); }).join('');
 }).join('');

 const aReceber = pendentes.reduce(function(t, o) { return t + valorVenda(o.v); }, 0);

 caixa.innerHTML = '<div class="vd-col">'
  + '<div class="vd-card"><small>Vendido no mês</small><span class="vd-total">' + vendaDinheiro(totalMes) + '</span>'
  + (maisVendidos ? '<small>Mais vendidos: ' + lojaEsc(maisVendidos) + '</small>' : '') + '</div>'
  + '<div class="vd-card"><h3>A confirmar: ' + vendaDinheiro(aReceber) + '</h3>'
  + (pendentes.map(function(o) { return vendaLinha(o.v, o.i, true); }).join('') || '<small>Nada pendente.</small>') + '</div></div>'
  + '<div class="vd-card"><h3>Vendas pagas</h3>' + (extrato || '<small>Nenhuma venda ainda.</small>') + '</div>';
}

/* ---------- Nova venda ---------- */
async function abrirNovaVenda() {
 if (!navigator.onLine) { mostrarToast('Sem internet: não dá para baixar o estoque agora.', 'aviso'); return; }
 balcaoCarrinho = {};
 balcaoProdutos = [];
 document.getElementById('balcaoBusca').value = '';
 vendasTela('Nova');
 document.getElementById('balcaoProdutos').innerHTML = '<small>Carregando produtos...</small>';
 desenharCarrinho();
 const { data, error } = await supabaseClient.from('produtos_loja').select('*').eq('user_id', usuarioAtualId).order('nome');
 if (error) {
  document.getElementById('balcaoProdutos').innerHTML = '<small>Não foi possível carregar os produtos.</small>';
  return;
 }
 balcaoProdutos = data || [];
 desenharBalcao();
}

function desenharBalcao() {
 const busca = document.getElementById('balcaoBusca').value.trim().toLowerCase();
 const lista = balcaoProdutos.filter(function(p) { return String(p.nome || '').toLowerCase().includes(busca); });
 document.getElementById('balcaoProdutos').innerHTML = lista.map(function(p) {
  const id = lojaEsc(p.id);
  const q = balcaoCarrinho[p.id] || 0;
  const estoque = Number(p.estoque) || 0;
  return '<div class="vd-item"><span class="vd-info"><b>' + lojaEsc(p.nome) + '</b><small>' + vendaDinheiro(p.preco) + ' · '
   + (estoque > 0 ? estoque + ' em estoque' : 'Esgotado') + '</small></span>'
   + (q ? '<button type="button" class="vd-qtd" aria-label="Tirar um" onclick="balcaoSomar(\'' + id + '\',-1)">−</button><b>' + q + '</b>' : '')
   + '<button type="button" class="vd-qtd" aria-label="Adicionar um" onclick="balcaoSomar(\'' + id + '\',1)"' + (q >= estoque ? ' disabled' : '') + '>+</button></div>';
 }).join('') || '<small>Nenhum produto encontrado.</small>';
}

function balcaoSomar(id, passo) {
 const p = balcaoProdutos.find(function(x) { return String(x.id) === String(id); });
 if (!p) return;
 const q = Math.max(0, Math.min(Number(p.estoque) || 0, (balcaoCarrinho[p.id] || 0) + passo));
 if (q) balcaoCarrinho[p.id] = q; else delete balcaoCarrinho[p.id];
 desenharBalcao();
 desenharCarrinho();
}

function balcaoItens() {
 return balcaoProdutos.filter(function(p) { return balcaoCarrinho[p.id]; }).map(function(p) {
  return { produto_id: p.id, nome: p.nome, qtd: balcaoCarrinho[p.id], preco: Number(p.preco) || 0 };
 });
}

function balcaoLinhas(itens) {
 return itens.map(function(i) {
  return '<div class="vd-item"><span class="vd-info">' + i.qtd + ' × ' + lojaEsc(i.nome) + '</span><strong>' + vendaDinheiro(i.qtd * i.preco) + '</strong></div>';
 }).join('');
}

function desenharCarrinho() {
 const itens = balcaoItens();
 const total = itens.reduce(function(t, i) { return t + i.qtd * i.preco; }, 0);
 document.getElementById('balcaoCarrinho').innerHTML = !itens.length ? '<small>Toque em + para adicionar.</small>'
  : balcaoLinhas(itens) + '<div class="vd-soma"><span>Total</span><span>' + vendaDinheiro(total) + '</span></div><div class="vd-pagar">'
   + ['Dinheiro', 'PIX', 'Cartão'].map(function(f) { return '<button type="button" onclick="concluirVendaBalcao(\'' + f + '\')">' + f + '</button>'; }).join('') + '</div>';
}

/* soma (delta positivo) ou baixa (negativo) o estoque; desfaz o que já fez se algo falhar */
async function ajustarEstoque(itens, sinal) {
 const feitos = [];
 try {
  for (const i of itens) {
   const { data: prod, error } = await supabaseClient.from('produtos_loja').select('estoque').eq('id', i.produto_id).maybeSingle();
   if (error) throw error;
   if (!prod) { if (sinal > 0) continue; throw new Error(i.nome + ' não existe mais.'); }
   const atual = Number(prod.estoque) || 0;
   const novo = atual + sinal * i.qtd;
   if (novo < 0) throw new Error('Estoque insuficiente de ' + i.nome + ' (restam ' + atual + ').');
   const r = await supabaseClient.from('produtos_loja').update({ estoque: novo }).eq('id', i.produto_id).eq('estoque', prod.estoque).select('id');
   if (r.error) throw r.error;
   if (!r.data || !r.data.length) throw new Error('O estoque mudou agora. Tente de novo.');
   feitos.push(i);
  }
 } catch (e) {
  if (feitos.length) await ajustarEstoque(feitos, -sinal).catch(function(x) { console.error(x); });
  throw e;
 }
}

/* lê o histórico mais recente da nuvem, aplica a mudança e grava */
async function alterarHistorico(mudar) {
 const { data, error } = await supabaseClient.from('user_data').select('historico').eq('user_id', usuarioAtualId).single();
 if (error) throw error;
 const lista = Array.isArray(data.historico) ? data.historico : [];
 mudar(lista);
 const r = await supabaseClient.from('user_data').update({ historico: lista, updated_at: new Date().toISOString() }).eq('user_id', usuarioAtualId);
 if (r.error) throw r.error;
 historico = lista;
 salvarFallbackLocal();
}

async function concluirVendaBalcao(forma) {
 const itens = balcaoItens();
 if (balcaoOcupado || !itens.length) return;
 balcaoOcupado = true;
 try {
  const total = itens.reduce(function(t, i) { return t + i.qtd * i.preco; }, 0);
  const agora = new Date();
  const venda = {
   id_venda: 'BL' + agora.getTime(), data: agora.toLocaleDateString('pt-BR'), pago_em: agora.toISOString(),
   status: forma === 'PIX' ? 'Pago PIX' : 'Pago', pagamento: forma,
   tipo_registro: 'VENDA_DIRETA_BALCAO', origem: 'balcao',
   cliente: { nome: 'Balcão', tel: '' }, veiculo: { modelo: 'Balcão', placa: '---' },
   itens: itens,
   produto_nome: itens.map(function(i) { return i.qtd + ' × ' + i.nome; }).join(', '),
   quantidade: itens.reduce(function(t, i) { return t + i.qtd; }, 0),
   total_pago: total, lucro: total
  };
  await ajustarEstoque(itens, -1);
  try {
   await alterarHistorico(function(l) { l.unshift(venda); });
  } catch (e) {
   await ajustarEstoque(itens, 1);
   throw e;
  }
  mostrarRecibo(venda);
  carregarProdutosLoja();
 } catch (e) {
  console.error(e);
  mostrarToast(e.message || 'Não foi possível registrar a venda.', 'erro');
 } finally {
  balcaoOcupado = false;
 }
}

async function cancelarVendaBalcao(idVenda) {
 if (balcaoOcupado) return;
 balcaoOcupado = true;
 try {
  let venda = null;
  await alterarHistorico(function(l) {
   const i = l.findIndex(function(v) { return v.id_venda === idVenda; });
   if (i >= 0) venda = l.splice(i, 1)[0];
  });
  if (!venda) { mostrarToast('Venda não encontrada.', 'erro'); return; }
  await ajustarEstoque(venda.itens || [], 1);
  mostrarToast('Venda cancelada e estoque devolvido.', 'sucesso');
  carregarProdutosLoja();
  voltarVendas();
 } catch (e) {
  console.error(e);
  mostrarToast('Não foi possível cancelar por completo. Confira o estoque.', 'erro');
 } finally {
  balcaoOcupado = false;
 }
}

/* ---------- Comprovante ---------- */
function mostrarRecibo(v) {
 balcaoRecibo = v;
 document.getElementById('reciboCorpo').innerHTML = '<h3>' + lojaEsc(dadosOficina.nome || 'Oficina') + '</h3>'
  + '<small>Comprovante de venda, não é documento fiscal<br>' + lojaEsc(v.data) + ' · ' + lojaEsc(v.id_venda) + '</small>'
  + balcaoLinhas(v.itens) + '<div class="vd-soma"><span>Total (' + lojaEsc(v.pagamento) + ')</span><span>' + vendaDinheiro(v.total_pago) + '</span></div>';
 vendasTela('Recibo');
}

function abrirReciboVenda(idx) {
 if (historico[idx] && historico[idx].itens) mostrarRecibo(historico[idx]);
}

function reciboTexto() {
 const v = balcaoRecibo;
 return [dadosOficina.nome || 'Oficina', 'Comprovante de venda (não é documento fiscal)', v.data + ' - ' + v.id_venda, '']
  .concat(v.itens.map(function(i) { return i.qtd + ' x ' + i.nome + ' - ' + vendaDinheiro(i.qtd * i.preco); }))
  .concat(['', 'Total (' + v.pagamento + '): ' + vendaDinheiro(v.total_pago)]).join('\n');
}

function enviarReciboWhatsApp() {
 window.open('https://wa.me/?text=' + encodeURIComponent(reciboTexto()), '_blank');
}

function imprimirRecibo() {
 const j = window.open('', '_blank', 'width=360,height=600');
 if (!j) { mostrarToast('Libere pop-ups para imprimir.', 'aviso'); return; }
 j.document.write('<title>Comprovante</title><pre style="font:13px monospace;white-space:pre-wrap">' + lojaEsc(reciboTexto()) + '</pre>');
 j.document.close();
 j.focus();
 j.print();
}

function desfazerVendaAtual() {
 abrirConfirmacao('Cancelar esta venda e devolver os produtos ao estoque?', function() { cancelarVendaBalcao(balcaoRecibo.id_venda); });
}

function voltarVendas() {
 vendasTela('Lista');
 renderizarListaVendasExclusiva();
}
