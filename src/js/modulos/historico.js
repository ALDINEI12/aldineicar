/* ======================================================================
   Histórico de serviços
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

// Serviços: totais do mês, lista com barra de etapas e ficha do serviço
function svVisivel(it) {
  if (!it || it.tipo_registro === 'VENDA_DIRETA_BALCAO' || it.tipo_registro === 'LOJA_VIRTUAL') return false;
  if (it.tipo_registro === 'AGENDAMENTO' || (it.agendamento && it.agendamento.data)) {
    let s = String(it.status || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    if (s.indexOf('cancel') >= 0) return false;
    if (s.indexOf('confirm') >= 0) return true;
    return /execu|conclu|pronto|pago/.test(s);
  }
  return true;
}

function svGrupo(st) {
  const s = String(st || 'Orçamento');
  if (s === 'Orçamento') return 'orc';
  if (s === 'Pago') return 'pago';
  if (s === 'Concluído' || s === 'Pronto') return 'conc';
  return 'and';
}

// data do serviço (a do agendamento, se houver; senão a do registro)
function svData(it) {
  const ag = String((it.agendamento && it.agendamento.data) || '');
  let m = ag.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = String(ag || it.data || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
}

function svEtapa(it) {
  const s = String(it.status || 'Orçamento');
  if (s === 'Pago') return 3;
  if (s === 'Concluído' || s === 'Pronto') return 2;
  if (s === 'Em Execução') return 1;
  return 0;
}

const SV_CORES = ['#64748b', '#b45309', '#0b7a50', '#1d4ed8'];

function svMarca(it) {
  const e = svEtapa(it);
  return '<span class="mf-st" style="color:' + SV_CORES[e] + '">● ' + appEsc(it.status || 'Orçamento') + '</span>';
}

function svBarraEtapas(it) {
  const e = svEtapa(it);
  return '<span class="mf-etapas" aria-hidden="true">' + [0, 1, 2, 3].map(function (p) {
    return '<i' + (p <= e ? ' style="background:' + SV_CORES[e] + '"' : '') + '></i>';
  }).join('') + '</span>';
}

function svTopo(it) {
  const c = it.cliente || {}, v = it.veiculo || {};
  const d = svData(it);
  const quando = d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') : '';
  const resumo = [quando, v.tipo_servico || it.servico_nome, v.modelo].filter(function (x) { return x && x !== '---'; }).join(' · ');
  return '<span class="mf-topo"><span class="mf-quem"><strong>' + appEsc(c.nome || 'Sem nome') + '</strong><span>' + appEsc(resumo) + '</span></span>'
    + '<span class="mf-val"><strong>' + appBRL(parseFloat(it.totalCobrado) || 0) + '</strong>' + svMarca(it) + '</span></span>';
}

function svMudarMes(passo) {
  const m = window.__svMes;
  window.__svMes = new Date(m.getFullYear(), m.getMonth() + passo, 1);
  window.__svSel = null;
  renderHistorico();
}

function svAbrir(i) {
  const raiz = document.getElementById('aba-historico');
  window.__svRolagem = window.scrollY;
  window.__svSel = historico[i] || null;
  window.__svConfirmaPago = null;
  renderHistorico();
  if (raiz && window.innerWidth < 993) window.scrollTo(0, 0);
}

function svVoltar() {
  window.__svSel = null;
  renderHistorico();
  window.scrollTo(0, window.__svRolagem || 0);
}

function svAvancar(i) {
  const it = historico[i]; if (!it) return;
  const prox = ['Em Execução', 'Concluído', 'Pago'][svEtapa(it)];
  if (!prox) return;
  // "Pago" não tem como desfazer: pede um segundo toque
  if (prox === 'Pago' && window.__svConfirmaPago !== it) {
    window.__svConfirmaPago = it;
    renderHistorico();
    return;
  }
  window.__svConfirmaPago = null;
  alterarStatus(i, prox);
}

function svFicha(it, i) {
  const c = it.cliente || {}, v = it.veiculo || {};
  const materiaisV = parseFloat(it.totalMateriaisCalculado !== undefined ? it.totalMateriaisCalculado : (it.totalMateriais || 0)) || 0;
  let maoObra = parseFloat(it.totalMaoObraCalculado) || 0;
  if (!maoObra && it.mao_obra) maoObra = it.mao_obra.reduce(function (s, m) { return s + (parseFloat(m.valor) || 0); }, 0);
  const desloc = parseFloat(it.deslocamento) || 0;
  const cobrado = parseFloat(it.totalCobrado) || 0;
  const lucro = cobrado - materiaisV - desloc;
  const obra = dadosOficina.profissao === 'eletricista';
  const ehAg = it.tipo_registro === 'AGENDAMENTO' || !!(it.agendamento && it.agendamento.data);
  const e = svEtapa(it);
  const botao = e === 2 && window.__svConfirmaPago === it ? 'Toque de novo para confirmar o pagamento' : ['Iniciar serviço', 'Marcar concluído', 'Marcar como pago', 'Pago ✓'][e];
  const linha = function (a, b) { return '<div class="mf-linha"><span>' + a + '</span><strong>' + b + '</strong></div>'; };
  return '<button type="button" class="mf-btn mf-voltar" onclick="svVoltar()">← Voltar</button>'
    + '<div class="mf-caixa">' + svTopo(it) + svBarraEtapas(it)
    + '<span class="mf-dica">Orçamento → Em andamento → Concluído → Pago</span>'
    + '<button type="button" class="mf-btn mf-principal" onclick="svAvancar(' + i + ')"' + (e === 3 ? ' disabled' : '') + '>' + botao + '</button>'
    + linha(obra ? 'Edifício' : 'Veículo', appEsc(v.modelo || 'Não informado') + (v.placa && v.placa !== '---' ? ' (' + appEsc(v.placa) + ')' : ''))
    + (c.tel ? linha('Telefone', appEsc(c.tel)) : '')
    + linha('Cobrado', appBRL(cobrado))
    + linha('Custos', appBRL(materiaisV + maoObra + desloc))
    + linha('Seu lucro', '<span class="' + (lucro >= 0 ? 'mf-pos' : 'mf-neg') + '">' + appBRL(lucro) + '</span>')
    + (obra && desloc > 0 ? linha('Deslocamento', appBRL(desloc)) : '')
    + ((it.fotos && it.fotos.length) ? '<div class="hist-fotos">' + it.fotos.map(function (f, n) { return '<img src="' + appEsc(f) + '" alt="Foto ' + (n + 1) + '" onclick="abrirLightboxFoto(this.src)">'; }).join('') + '</div>' : '')
    + '<div class="mf-grade">'
    + '<button type="button" class="mf-btn mf-zap" onclick="enviarWhatsAppHistorico(' + i + ')">WhatsApp</button>'
    + '<button type="button" class="mf-btn" onclick="gerarPDFHistorico(' + i + ')">PDF</button>'
    + ((!ehAg && (it.status || 'Orçamento') === 'Orçamento') ? '<button type="button" class="mf-btn" onclick="agendarOrcamento(' + i + ')">Agendar</button>' : '')
    + '<button type="button" class="mf-btn" onclick="carregarParaEditar(' + i + ')">Editar</button>'
    + '</div><button type="button" class="mf-btn mf-excluir" onclick="deletarHistorico(' + i + ')">Excluir</button></div>';
}

function renderHistorico() {
  const lista = document.getElementById('historicoLista'); if (!lista) return;
  if (!window.__svMes) { const h = new Date(); window.__svMes = new Date(h.getFullYear(), h.getMonth(), 1); }
  const mes = window.__svMes;
  const filtro = window.__svFiltro || 'todos';
  const busca = String(window.__svBusca || '').toLowerCase().trim();
  const todos = [];
  (historico || []).forEach(function (it, i) { if (svVisivel(it)) todos.push({ it: it, i: i, d: svData(it) }); });
  // registro sem data aparece no mês atual, para não sumir
  const doMes = todos.filter(function (r) { const d = r.d || new Date(); return d.getFullYear() === mes.getFullYear() && d.getMonth() === mes.getMonth(); });
  // a busca procura em todos os meses
  const base = busca ? todos : doMes;
  const soma = function (g) { return doMes.reduce(function (a, r) { return a + (svGrupo(r.it.status) === g ? (parseFloat(r.it.totalCobrado) || 0) : 0); }, 0); };
  const nomeMes = mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(' de ', ' ');
  const set = function (id, t) { const el = document.getElementById(id); if (el) el.textContent = t; };
  set('svMes', nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1));
  set('svRecebido', appBRL(soma('pago')));
  set('svAReceber', appBRL(soma('conc')));
  set('svQtd', String(doMes.length));
  set('historicoMeta', busca ? 'Resultados de todos os meses' : '');

  const cont = { todos: base.length, orc: 0, and: 0, conc: 0, pago: 0 };
  base.forEach(function (r) { cont[svGrupo(r.it.status)]++; });
  const chips = document.getElementById('svChips');
  if (chips) chips.innerHTML = [['todos', 'Todos'], ['orc', 'Orçamento'], ['and', 'Em andamento'], ['conc', 'Concluído'], ['pago', 'Pago']].map(function (c) {
    return '<button type="button" class="mf-chip' + (filtro === c[0] ? ' ativo' : '') + '" onclick="window.__svFiltro=\'' + c[0] + '\';window.__svSel=null;renderHistorico()">' + c[1] + ' <b>' + cont[c[0]] + '</b></button>';
  }).join('');

  const vistos = base.filter(function (r) {
    if (filtro !== 'todos' && svGrupo(r.it.status) !== filtro) return false;
    if (!busca) return true;
    const c = r.it.cliente || {}, v = r.it.veiculo || {};
    return [c.nome, c.tel, v.modelo, v.placa, v.tipo_servico, r.it.servico_nome].join(' ').toLowerCase().indexOf(busca) >= 0;
  }).sort(function (a, b) { return (b.d || 0) - (a.d || 0) || b.i - a.i; });

  // no computador a ficha fica sempre ao lado; no celular só depois do toque
  let sel = vistos.find(function (r) { return r.it === window.__svSel; });
  const tocou = !!sel;
  if (!sel && window.innerWidth >= 993) sel = vistos[0];

  lista.innerHTML = vistos.length ? vistos.map(function (r) {
    return '<button type="button" class="mf-item' + (sel === r ? ' sel' : '') + '" onclick="svAbrir(' + r.i + ')">' + svTopo(r.it) + svBarraEtapas(r.it) + '</button>';
  }).join('') : '<p class="mf-vazio">' + ((busca || filtro !== 'todos') ? 'Nenhum serviço encontrado com esse filtro.' : 'Nenhum serviço neste mês. Use as setas para ver outros meses.') + '</p>';
  const det = document.getElementById('svDetalhe');
  if (det) det.innerHTML = sel ? svFicha(sel.it, sel.i) : '';
  const caixa = document.getElementById('svCaixa');
  if (caixa) caixa.classList.toggle('com-sel', tocou);
}

function carregarMaisHistorico() {
  renderHistorico();
}

function gerarPDFHistorico(index) {
 const item = historico[index];
 if(!item) return;
 if (typeof mostrarToast === 'function') mostrarToast('Preparando PDF...', 'aviso');
 ensureJsPDF().then(function() {
 construirDocumentoPDF(
 item.cliente.nome, item.cliente.endereco, item.cliente.tel, item.cliente.cidade,
 item.veiculo.modelo, item.veiculo.placa, item.veiculo.ano, item.veiculo.cor, item.veiculo.avaliador,
 item.veiculo.tipo_servico || '---',
 item.totalCobrado, item.data.split(' ')[0]
 );
 }).catch(function(err) {
 console.error(err);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível carregar o gerador de PDF.', 'erro');
 else alert('Não foi possível carregar o gerador de PDF.');
 });
 }

async function enviarWhatsAppHistorico(index) {
 const item = historico[index];
 if (!item) {
 mostrarToast("Orçamento não encontrado no histórico.");
 return;
 }

 if (!usuarioAtualId) {
 mostrarToast("Você precisa estar logado para realizar esta operação.");
 return;
 }

 try {
 const nome = item.cliente.nome;
 const end = item.cliente.endereco || '';
 const tel = item.cliente.tel || '';
 const cid = item.cliente.cidade || 'Sátrio Dias/BA';
 const modelo = item.veiculo.modelo || '---';
 const placa = item.veiculo.placa || '---';
 const ano = item.veiculo.ano || '';
 const cor = item.veiculo.cor || '';
 const avaliador = item.veiculo.avaliador || '';
 const tipoServico = item.veiculo.tipo_servico || '---';
 const valor = item.totalCobrado || 0;

 const { jsPDF } = window.jspdf;
 const doc = new jsPDF('p', 'mm', 'a4');
 let y = 15;

 if (dadosOficina.logoBase64) {
 try { doc.addImage(dadosOficina.logoBase64, 'PNG', 15, y, 45, 20); } catch (e) {
 doc.setFillColor(240,240,240); doc.rect(15, y, 45, 20, 'F');
 }
 } else {
 doc.setFillColor(240,240,240); doc.rect(15, y, 45, 20, 'F');
 }

 doc.setFont('Helvetica', 'bold').setFontSize(16).setTextColor(0,0,0);
 doc.text((dadosOficina.nome || 'ALDINEICAR').toUpperCase(), 65, y + 5);

 doc.setFont('Helvetica', 'normal').setFontSize(9).setTextColor(60,60,60);
 doc.text(`CNPJ/CPF: ${dadosOficina.cnpj || '---'}`, 65, y + 10);
 doc.text(`END: ${dadosOficina.end || '---'}`, 65, y + 14);
 doc.text(`CEP: ${dadosOficina.cep || '---'}`, 65, y + 18);
 doc.text(`FONE: ${dadosOficina.fone || '---'}`, 65, y + 22);
 doc.text(`EMAIL: ${dadosOficina.email || '---'}`, 65, y + 26);
 doc.text(`PIX: ${dadosOficina.pix || '---'}`, 65, y + 30);

 const dataOrc = item.data ? item.data.split(' ')[0] : new Date().toLocaleDateString('pt-BR');
 doc.setFont('Helvetica', 'bold').setFontSize(10).setTextColor(0,0,0);
 doc.text(dataOrc, 175, y + 5);
 y += 36;
 doc.setDrawColor(200, 200, 200).line(15, y, 195, y);
 y += 5;

 doc.setDrawColor(0,0,0).rect(85, y, 40, 8);
 doc.setFont('Helvetica', 'bold').setFontSize(11).text('ORÇAMENTO', 92, y + 5.5);
 y += 15;

 doc.setFontSize(9).setTextColor(100,100,100).text('PLACA', 25, y).text('MODELO', 95, y).text('AVALIADOR', 155, y);
 y += 4;
 doc.setFont('Helvetica', 'bold').setTextColor(0,0,0).setFontSize(10);
 doc.text(placa, 25, y).text(modelo, 95, y).text(avaliador, 155, y);

 y += 4; doc.setDrawColor(0, 0, 0).setLineWidth(0.4).line(15, y, 195, y); y += 6;

 doc.setFont('Helvetica', 'bold').setFontSize(11).text('VEÍCULO', 15, y).text('CLIENTE', 110, y);
 y += 2; doc.setLineWidth(0.2).line(15, y, 100, y).line(110, y, 195, y); y += 5;

 doc.setFont('Helvetica', 'normal').setFontSize(9.5);
 doc.text(`MODELO: ${modelo}`, 15, y).text(`NOME: ${nome}`, 110, y); y += 5.5;
 doc.text(`PLACA: ${placa}`, 15, y).text(`ENDEREÇO: ${end}`, 110, y); y += 5.5;
 doc.text(`ANO: ${ano}`, 15, y).text(`TEL: ${tel}`, 110, y); y += 5.5;
 doc.text(`COR: ${cor}`, 15, y).text(`CIDADE: ${cid}`, 110, y);

 y += 8;
 doc.setFont('Helvetica', 'bold').setFontSize(10).text('SERVIÇO A SER REALIZADO:', 15, y);
 y += 4.5;
 doc.setFont('Helvetica', 'normal').setFontSize(9.5).text(tipoServico.toUpperCase(), 15, y);

 y += 7; doc.setLineWidth(0.8).line(15, y, 195, y); y += 10;
 doc.setLineWidth(0.3).rect(65, y, 80, 16);
 doc.setFont('Helvetica', 'normal').setFontSize(9).text('TOTAL R$', 98, y + 5);
 doc.setFont('Helvetica', 'bold').setFontSize(15).text(`R$ ${valor.toFixed(2)}`, 91, y + 12);

 y += 26; doc.setLineWidth(0.2).rect(15, y, 180, 16);
 doc.setFont('Helvetica', 'bold').setFontSize(9).text('OBSERVAÇÕES', 18, y + 5);
 doc.setFont('Helvetica', 'normal').setFontSize(9).text('ORÇAMENTO VÁLIDO POR 30 DIAS', 18, y + 11);

 y += 35; doc.setLineWidth(0.2).line(60, y, 150, y); y += 4;
 doc.setFont('Helvetica', 'bold').setFontSize(9).text('ASSINATURA DO CLIENTE', 85, y);

 const pdfBlob = doc.output('blob');
 const nomeArquivo = `${usuarioAtualId}/orc_${Date.now()}.pdf`;

 const { data, error } = await supabaseClient.storage
 .from('orcamentos')
 .upload(nomeArquivo, pdfBlob, { contentType: 'application/pdf', upsert: true });

 if (error) throw error;

 const { data: urlData } = supabaseClient.storage.from('orcamentos').getPublicUrl(nomeArquivo);
 const linkPdfPublico = urlData.publicUrl;

 let textoWhats = `Olá *${nome}*, segue o orçamento do seu veículo na *${dadosOficina.nome || 'ALDINEICAR'}*:\n\n`;
 textoWhats += `🚗 *Veículo:* ${modelo} (${placa})\n`;
 textoWhats += `🔧 *Serviço:* ${tipoServico}\n`;
 textoWhats += `💰 *Valor Total:* R$ ${valor.toFixed(2)}\n\n`;
 textoWhats += `👉 *Clique no link abaixo para abrir o PDF oficial detalhado:* \n${linkPdfPublico}`;

 window.open(`https://wa.me/?text=${encodeURIComponent(textoWhats)}`, '_blank');

 } catch (err) {
 mostrarToast("Erro ao enviar WhatsApp do histórico: " + err.message, " erro ");
 }
 }

async function deletarHistorico(index){ abrirConfirmacao('Deseja excluir este serviço? O valor recebido também sai do dashboard.', async function(){
 if (!historico[index]) return;
 historico.splice(index,1);
 renderHistorico();
 try { await salvarNoBanco(false, true); } catch (e) { console.warn(e); }
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 try { if (typeof atualizarDashMobileUI === 'function') atualizarDashMobileUI(); } catch (e) {}
 try { if (typeof atualizarSubtelaResumoFinanceiro === 'function') atualizarSubtelaResumoFinanceiro(); } catch (e) {}
 try { if (typeof renderAgenda === 'function') renderAgenda(); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast('Serviço excluído e valores atualizados.', 'sucesso');
 }); }

