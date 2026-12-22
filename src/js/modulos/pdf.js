/* ======================================================================
   Geração de PDF e envio por WhatsApp
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function ensureJsPDF() {
 if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
 return carregarScriptOnce(LIB_CDN.jspdf).then(function() {
 if (!window.jspdf || !window.jspdf.jsPDF) throw new Error('jsPDF indisponível');
 return window.jspdf.jsPDF;
 });
}

function construirDocumentoPDF(nomeCli, endCli, telCli, cidCli, modVeic, placVeic, anoVeic, corVeic, avaliador, tipoServico, valorFinal, dataOrc) {
 if (!window.jspdf || !window.jspdf.jsPDF) {
 ensureJsPDF().then(function() {
 construirDocumentoPDF(nomeCli, endCli, telCli, cidCli, modVeic, placVeic, anoVeic, corVeic, avaliador, tipoServico, valorFinal, dataOrc);
 }).catch(function(err) {
 console.error(err);
 if (typeof mostrarToast === 'function') mostrarToast('jsPDF não carregado.', 'erro');
 });
 return;
 }
 const { jsPDF } = window.jspdf;
 const doc = new jsPDF('p', 'mm', 'a4');
 let y = 15;

 const profPDF = dadosOficina.profissao || 'pintor';
 let txtSecao = 'VEÍCULO';
 let txtPlaca = 'PLACA';
 let txtModelo = 'MODELO';
 let txtAno = 'ANO';
 let txtCor = 'COR';

 if (profPDF === 'mecanico') {
 txtSecao = 'VEÍCULO';
 txtPlaca = 'PLACA';
 txtModelo = 'MODELO / MOTORIZAÇÃO';
 txtAno = 'ANO';
 txtCor = 'QUILOMETRAGEM';
 } else if (profPDF === 'eletricista') {
 txtSecao = 'DADOS DA OBRA';
 txtPlaca = 'IDENTIFICAÇÃO';
 txtModelo = 'EDIFÍCIO';
 txtAno = 'ÁREA m²';
 txtCor = 'TIPO DE INSTALAÇÃO';
 }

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

 doc.setFont('Helvetica', 'bold').setFontSize(10).setTextColor(0,0,0);
 doc.text(dataOrc, 175, y + 5);
 y += 36;
 doc.setDrawColor(200, 200, 200).line(15, y, 195, y);
 y += 5;

 doc.setDrawColor(0,0,0).rect(85, y, 40, 8);
 doc.setFont('Helvetica', 'bold').setFontSize(11).text('ORÇAMENTO', 92, y + 5.5);
 y += 15;

 doc.setFontSize(9).setTextColor(100,100,100).text(txtPlaca, 25, y).text(txtModelo, 95, y).text('AVALIADOR', 155, y);
 y += 4;
 doc.setFont('Helvetica', 'bold').setTextColor(0,0,0).setFontSize(10);
 doc.text(placVeic || '---', 25, y).text(modVeic || '---', 95, y).text(avaliador || '---', 155, y);

 y += 4; doc.setDrawColor(0, 0, 0).setLineWidth(0.4).line(15, y, 195, y); y += 6;

 doc.setFont('Helvetica', 'bold').setFontSize(11).text(txtSecao, 15, y).text('CLIENTE', 110, y);
 y += 2; doc.setLineWidth(0.2).line(15, y, 100, y).line(110, y, 195, y); y += 5;

 doc.setFont('Helvetica', 'normal').setFontSize(9.5);
 doc.text(`${txtModelo}: ${modVeic || '---'}`, 15, y).text(`NOME: ${nomeCli || '---'}`, 110, y); y += 5.5;
 doc.text(`${txtPlaca}: ${placVeic || '---'}`, 15, y).text(`ENDEREÇO: ${endCli || '---'}`, 110, y); y += 5.5;
 doc.text(`${txtAno}: ${anoVeic || '---'}`, 15, y).text(`TEL: ${telCli || '---'}`, 110, y); y += 5.5;
 doc.text(`${txtCor}: ${corVeic || '---'}`, 15, y).text(`CIDADE: ${cidCli || '---'}`, 110, y);

 y += 8;
 doc.setFont('Helvetica', 'bold').setFontSize(10).text('SERVIÇO A SER REALIZADO:', 15, y);
 y += 4.5;
 doc.setFont('Helvetica', 'normal').setFontSize(9.5).text(tipoServico.toUpperCase(), 15, y);

 y += 7; doc.setLineWidth(0.8).line(15, y, 195, y); y += 10;
 doc.setLineWidth(0.3).rect(65, y, 80, 16);
 doc.setFont('Helvetica', 'normal').setFontSize(9).text('TOTAL R$', 98, y + 5);
 doc.setFont('Helvetica', 'bold').setFontSize(15).text(`R$ ${parseFloat(valorFinal).toFixed(2)}`, 91, y + 12);

 y += 26; doc.setLineWidth(0.2).rect(15, y, 180, 16);
 doc.setFont('Helvetica', 'bold').setFontSize(9).text('OBSERVAÇÕES', 18, y + 5);
 doc.setFont('Helvetica', 'normal').setFontSize(9).text('ORÇAMENTO VÁLIDO POR 30 DIAS', 18, y + 11);

 y += 35; doc.setLineWidth(0.2).line(60, y, 150, y); y += 4;
 doc.setFont('Helvetica', 'bold').setFontSize(9).text('ASSINATURA DO CLIENTE', 85, y);

 doc.save(`orcamento_${nomeCli.replace(/\s+/g, '_')}.pdf`);
 }

function gerarPDFdoResumo(){
 const nome = document.getElementById('clienteNome').value || 'Cliente';
 const end = document.getElementById('clienteEndereco').value || '';
 const tel = document.getElementById('clienteTel').value || '';
 const cid = document.getElementById('clienteCidade').value || 'Sátrio Dias/BA';
 const modelo = document.getElementById('veiculoModelo').value || '---';
 const placa = document.getElementById('veiculoPlaca').value || '---';
 const ano = document.getElementById('veiculoAno').value || '';
 const cor = document.getElementById('veiculoCor').value || '';
 const avaliador = document.getElementById('nomeAvaliador').value || '';
 const tipoServico = document.getElementById('tipoServico').value || '---';
 const valor = parseFloat(document.getElementById('valorCliente').value) || 0;
 if (typeof mostrarToast === 'function') mostrarToast('Preparando PDF...', 'aviso');
 ensureJsPDF().then(function() {
 construirDocumentoPDF(nome, end, tel, cid, modelo, placa, ano, cor, avaliador, tipoServico, valor, new Date().toLocaleDateString('pt-BR'));
 }).catch(function(err) {
 console.error(err);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível carregar o gerador de PDF.', 'erro');
 else alert('Não foi possível carregar o gerador de PDF.');
 });
 }

function enviarWhatsApp() {
 const nome = document.getElementById('clienteNome').value || 'Cliente';
 const modelo = document.getElementById('veiculoModelo').value || 'Veículo';
 const placa = document.getElementById('veiculoPlaca').value || '---';
 const tipoServico = document.getElementById('tipoServico').value || '---';
 const valor = parseFloat(document.getElementById('valorCliente').value) || 0;

 let textoWhats = `Olá *${nome}*, segue o orçamento do seu veículo na *${dadosOficina.nome || 'ALDINEICAR'}*:\n\n`;
 textoWhats += `🚗 *Veículo:* ${modelo} (${placa})\n`;
 textoWhats += `🔧 *Serviço:* ${tipoServico}\n`;
 textoWhats += `💰 *Valor Total:* R$ ${valor.toFixed(2)}\n\n`;
 textoWhats += `Aguardamos sua aprovação!`;

 let fone = (document.getElementById('clienteTel').value || '').replace(/\D/g, '');
 if (fone.length === 10 || fone.length === 11) fone = '55' + fone;
 else if (!(fone.startsWith('55') && (fone.length === 12 || fone.length === 13))) fone = '';
 window.open(`https://wa.me/${fone}?text=${encodeURIComponent(textoWhats)}`, '_blank');
 }

