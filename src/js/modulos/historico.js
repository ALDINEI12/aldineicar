/* ======================================================================
   Histórico de serviços
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function renderHistorico(){
 const h = document.getElementById('historicoLista');
 if(!h) return; h.innerHTML='';


 const statusAgdVisivel = function(st) {
   var s = String(st || '').toLowerCase();
   try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (eN) {}
   if (s.indexOf('cancel') >= 0) return false;
   if (s.indexOf('agendado') >= 0 && s.indexOf('confirm') < 0) return false;
   if (s.indexOf('confirm') >= 0) return true;
   if (s.indexOf('execu') >= 0) return true;
   if (s.indexOf('conclu') >= 0 || s.indexOf('pronto') >= 0) return true;
   if (s.indexOf('pago') >= 0) return true;
   return false;
 };

 svGarantirEstilos();
 const filtroSv = window.__svFiltro || 'todos';
 const buscaSv = String(window.__svBusca || '').toLowerCase().trim();
 const grupoSt = function(st) {
 const s = String(st || 'Orçamento');
 if (s === 'Orçamento') return 'orc';
 if (s === 'Pago') return 'pago';
 if (s === 'Concluído' || s === 'Pronto') return 'conc';
 return 'and';
 };
 let barSv = document.getElementById('svBarra');
 if (!barSv) {
 barSv = document.createElement('div');
 barSv.id = 'svBarra';
 h.parentNode.insertBefore(barSv, h);
 barSv.innerHTML = '<input id="svBuscaInput" class="sv-busca" type="search" placeholder="🔍 Buscar cliente, veículo ou serviço" oninput="window.__svBusca=this.value;renderHistorico()"><div id="svChips" class="sv-chips"></div>';
 }
 const contSv = { todos: 0, orc: 0, and: 0, conc: 0, pago: 0 };
 historico.forEach(function(it) {
 if (!it || it.tipo_registro === 'VENDA_DIRETA_BALCAO' || it.tipo_registro === 'LOJA_VIRTUAL') return;
 if ((it.tipo_registro === 'AGENDAMENTO' || (it.agendamento && it.agendamento.data)) && !statusAgdVisivel(it.status)) return;
 contSv.todos++; contSv[grupoSt(it.status)]++;
 });
 const chipsDef = [['todos','Todos'],['orc','📋 Orçamento'],['and','🔧 Em andamento'],['conc','✅ Concluído'],['pago','💰 Pago']];
 document.getElementById('svChips').innerHTML = chipsDef.map(function(c) {
 return '<button type="button" class="sv-chip' + (filtroSv === c[0] ? ' ativo' : '') + '" onclick="window.__svFiltro=\'' + c[0] + '\';renderHistorico()">' + c[1] + ' <b>' + contSv[c[0]] + '</b></button>';
 }).join('');
 const passaSv = function(it) {
 if (filtroSv !== 'todos' && grupoSt(it.status) !== filtroSv) return false;
 if (!buscaSv) return true;
 const c = it.cliente || {}, v = it.veiculo || {};
 return [c.nome, c.tel, v.modelo, v.placa, v.tipo_servico, it.servico_nome].join(' ').toLowerCase().indexOf(buscaSv) >= 0;
 };
  const indices = [];
 for (let i = 0; i < historico.length; i++) {
 const it = historico[i];
 if (!it) continue;
 if (it.tipo_registro === 'VENDA_DIRETA_BALCAO' || it.tipo_registro === 'LOJA_VIRTUAL') continue;
 if (it.tipo_registro === 'AGENDAMENTO' || (it.agendamento && it.agendamento.data)) {
   if (!statusAgdVisivel(it.status)) continue;
 }
 if (passaSv(it)) indices.push(i);
 }
 const totalHist = indices.length;
 if (!historicoLimiteExibicao || historicoLimiteExibicao < HISTORICO_PAGE_SIZE) historicoLimiteExibicao = HISTORICO_PAGE_SIZE;
 const mostrarIdx = indices.slice(0, Math.max(historicoLimiteExibicao, totalHist));
 const meta = document.getElementById('historicoMeta');
 if (meta) {
 if (totalHist === 0) meta.textContent = 'Nenhum serviço registrado.';
 else meta.textContent = totalHist + ' serviço(s) · por cidade';
 }
 if (totalHist === 0) {
 h.innerHTML = '<p style="color:#64748b;font-size:14px;padding:16px 4px;">' + ((filtroSv !== 'todos' || buscaSv) ? 'Nenhum serviço encontrado com esse filtro.' : 'Nenhum serviço salvo ainda. Orçamentos e agendamentos confirmados aparecem aqui.') + '</p>';
 return;
 }

 const gruposHist = {};
 mostrarIdx.forEach(function(index) {
   const it = historico[index];
   const cli = (it && it.cliente) || {};
   const cidade = (typeof normalizarCidadePasta === 'function')
     ? normalizarCidadePasta(cli.cidade || cli.city || '')
     : (String(cli.cidade || cli.city || '').trim() || 'Sem cidade');
   if (!gruposHist[cidade]) gruposHist[cidade] = [];
   gruposHist[cidade].push(index);
 });
 const cidadesHist = Object.keys(gruposHist).sort(function(a, b) {
   if (a === 'Sem cidade') return 1;
   if (b === 'Sem cidade') return -1;
   return a.localeCompare(b, 'pt-BR');
 });

 h.innerHTML = '';
 cidadesHist.forEach(function(cidade, gi) {
   const idxs = gruposHist[cidade];
   const aberto = gi === 0;
   const pasta = document.createElement('div');
   pasta.className = 'cidade-pasta';
   pasta.innerHTML = '<button type="button" class="cidade-pasta-head' + (aberto ? ' aberta' : '') + '" onclick="togglePastaCidade(this)">'
     + '<span class="cidade-pasta-ico">📁</span>'
     + '<span class="cidade-pasta-nome">' + String(cidade).replace(/</g,'&lt;') + '</span>'
     + '<span class="cidade-pasta-qtd">' + idxs.length + '</span>'
     + '<span class="cidade-chev">' + (aberto ? '▾' : '▸') + '</span>'
     + '</button><div class="cidade-pasta-body" data-aberto="' + (aberto ? '1' : '0') + '" style="display:' + (aberto ? 'block' : 'none') + '"></div>';
   const bodyEl = pasta.querySelector('.cidade-pasta-body');
   h.appendChild(pasta);
   idxs.forEach(function(index) {

 const item = historico[index];
 const cliente = item.cliente || { nome: 'Sem nome', endereco: '', tel: '', cidade: '' };
 const veiculo = item.veiculo || { modelo: 'Não informado', placa: '---', ano: '', cor: '', avaliador: '', tipo_servico: '---' };

 let custoMat = item.totalMateriaisCalculado !== undefined ? item.totalMateriaisCalculado : (item.totalMateriais || 0);
 let custoMaoObra = item.totalMaoObraCalculado !== undefined ? item.totalMaoObraCalculado : 0;
 if (custoMaoObra === 0 && item.mao_obra) {
 custoMaoObra = item.mao_obra.reduce((s, mo) => s + (parseFloat(mo.valor) || 0), 0);
 }

 let custoDesloc = parseFloat(item.deslocamento) || 0;
 let valorCobrado = parseFloat(item.totalCobrado) || 0;

 let lucroReal = valorCobrado - custoMat - custoDesloc;

 const statusAtual = item.status || 'Orçamento';
 let classeStatus = 'status-orcamento';
 if (statusAtual === 'Confirmado' || statusAtual === 'Agendado') classeStatus = 'status-confirmado';
 if (statusAtual === 'Em Execução') classeStatus = 'status-execucao';
 if (statusAtual === 'Pronto' || statusAtual === 'Concluído') classeStatus = 'status-pronto';
 if (statusAtual === 'Pago') classeStatus = 'status-pago';
 const ehAgendamento = item.tipo_registro === 'AGENDAMENTO' || !!(item.agendamento && item.agendamento.data);

 const profHist = dadosOficina.profissao || 'pintor';
 let detalheObraOuVeiculo = `🚗 Veículo: ${veiculo.modelo || 'Não informado'} (${veiculo.placa || '---'})`;
 let linhaDeslocamentoHTML = '';

 if (profHist === 'eletricista') {
 detalheObraOuVeiculo = `🏢 Edifício: ${veiculo.modelo || 'Não informado'} (${veiculo.placa || '---'})`;
 if (custoDesloc > 0) {
 linhaDeslocamentoHTML = `⛽ Deslocamento: R$ ${custoDesloc.toFixed(2).replace('.', ',')}<br>`;
 }
 }

 var dataAgTxt = '';
 if (ehAgendamento && item.agendamento && item.agendamento.data) {
   var rawAg = String(item.agendamento.data);
   var horaAg = item.agendamento.hora || '';
   if (rawAg.indexOf('-') === 4) {
     var pAg = rawAg.split('-');
     dataAgTxt = (pAg[2] || '') + '/' + (pAg[1] || '') + '/' + (pAg[0] || '');
   } else dataAgTxt = rawAg;
   if (horaAg) dataAgTxt += ' às ' + horaAg;
 }
 var badgeExtra = ehAgendamento ? '<span class="badge-status status-agendamento-tag">📅 Agendamento</span>' : '';

 bodyEl.innerHTML += `<details class="sv-card ${classeStatus}"><summary class="sv-row"><div class="sv-info"><b class="sv-nome">${cliente.nome || 'Sem nome'}</b><span class="sv-sub">🔧 ${veiculo.tipo_servico || item.servico_nome || '---'}${veiculo.modelo ? ' · 🚗 ' + veiculo.modelo : ''}</span><span class="sv-sub">${ehAgendamento ? '📅 ' : '🕒 '}${dataAgTxt || item.data || '---'}</span></div><div class="sv-dir"><b class="sv-valor">R$ ${valorCobrado.toFixed(2).replace('.', ',')}</b><span class="badge-status ${classeStatus}">${statusAtual}</span></div></summary><div class="sv-body"><div class="sv-fin"><div><span>Cobrado</span><b>R$ ${valorCobrado.toFixed(2).replace('.', ',')}</b></div><div><span>Custos</span><b>R$ ${(parseFloat(custoMat)+parseFloat(custoMaoObra)+custoDesloc).toFixed(2).replace('.', ',')}</b></div><div class="${lucroReal >= 0 ? 'pos' : 'neg'}"><span>Lucro</span><b>R$ ${lucroReal.toFixed(2).replace('.', ',')}</b></div></div>${cliente.tel ? '<p class="sv-sub">📱 ' + cliente.tel + '</p>' : ''}${(item.fotos && item.fotos.length) ? '<div class="hist-fotos">' + item.fotos.map(function(f, fi){ return '<img src="'+f+'" alt="Foto '+(fi+1)+'" onclick="abrirLightboxFoto(this.src)">'; }).join('') + '</div>' : ''}<label class="sv-label">Status</label><select class="select-status-inline" onchange="alterarStatus(${index}, this.value)">
 ${(() => {
   const st = statusAtual || 'Orçamento';
   let opts = '';
   const add = (val, text) => { opts += '<option value="' + val + '"' + (st === val || (val === 'Concluído' && st === 'Pronto') ? ' selected' : '') + '>' + text + '</option>'; };
   if (ehAgendamento) {
     if (st === 'Pago') {
       add('Pago', '💰 Pago');
     } else if (st === 'Concluído' || st === 'Pronto') {
       add('Concluído', '✅ Concluído');
       add('Pago', '💰 Pago');
     } else if (st === 'Em Execução') {
       add('Em Execução', '🔧 Em Execução');
       add('Concluído', '✅ Concluído');
     } else {
       add(st === 'Confirmado' ? 'Confirmado' : st, st === 'Confirmado' ? '✓ Confirmado' : st);
       add('Em Execução', '🔧 Em Execução');
       add('Concluído', '✅ Concluído');
     }
   } else if (st === 'Pago') {
     add('Pago', '💰 Pago');
   } else if (st === 'Concluído' || st === 'Pronto') {
     add('Concluído', '✅ Concluído');
     add('Pago', '💰 Pago');
   } else if (st === 'Em Execução') {
     add('Em Execução', '🔧 Em Execução');
     add('Concluído', '✅ Concluído');
   } else {
     add(st === 'Orçamento' ? 'Orçamento' : st, st === 'Orçamento' ? '📋 Orçamento' : st);
     if (st !== 'Orçamento') add('Orçamento', '📋 Orçamento');
     add('Em Execução', '🔧 Em Execução');
   }
   return opts;
 })()}
 </select><div class="sv-acoes">${(!ehAgendamento && statusAtual === 'Orçamento') ? '<button onclick="agendarOrcamento(' + index + ')" class="sv-btn sv-azul">📅 Agendar</button>' : ''}<button onclick="carregarParaEditar(${index})" class="sv-btn">✏️ Editar</button><button onclick="gerarPDFHistorico(${index})" class="sv-btn">📄 PDF</button><button onclick="enviarWhatsAppHistorico(${index})" class="sv-btn sv-verde">📱 WhatsApp</button><button onclick="deletarHistorico(${index})" class="sv-btn sv-vermelho">🗑️ Excluir</button></div></div></details>`;
   });
 });
}

function carregarMaisHistorico() {
 historicoLimiteExibicao += HISTORICO_PAGE_SIZE;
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

