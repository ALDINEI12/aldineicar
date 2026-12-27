/* ======================================================================
   Materiais, resumo e orçamento
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function render(){
 const lista = document.getElementById('lista');
 if(!lista) return;
 lista.innerHTML='';
 const filtrados = materiais
 .map((item, index) => ({ item, index }))
 .filter(({ item }) => categoriaAtual === 'Todos' || item.cat === categoriaAtual);
 if (filtrados.length === 0) {
 lista.innerHTML = '<div class="lista-vazia">Nenhum material nesta categoria.</div>';
 atualizarResumo();
 return;
 }
 filtrados.forEach(({ item, index }) => {
 lista.innerHTML += `
 <div class="mat-row${item.qtd > 0 ? ' mat-row-ativo' : ''}">
 <div class="mat-info">
 <h3 class="mat-nome">${item.nome}</h3>
 <span class="mat-sub">${item.cat} · R$ ${Number(item.valor).toFixed(2).replace('.', ',')}</span>
 <span class="mat-links">
 <button type="button" onclick="editarMaterial(${index})">Editar</button>
 <button type="button" onclick="deletarMaterial(${index})">Excluir</button>
 </span>
 </div>
 <div class="mat-qtd">
 <button type="button" class="mat-menos" aria-label="Diminuir" onclick="menos(${index})">−</button>
 <span>${item.qtd}</span>
 <button type="button" class="mat-mais" aria-label="Aumentar" onclick="mais(${index})">+</button>
 </div>
 </div>
 `;
 });
 atualizarResumo();
 }

async function mais(i){ materiais[i].qtd++; render(); await salvarNoBanco(); }

async function menos(i){ if(materiais[i].qtd>0){ materiais[i].qtd--; render(); await salvarNoBanco(); } }

function atualizarResumo(){
 let totalMateriais = materiais.reduce((s,item)=>s+(item.valor*item.qtd),0);
 let totalMaoObra = maoObraItens.reduce((s,item)=>s+item.valor,0);
 let valorCobrado = parseFloat(document.getElementById('valorCliente').value) || 0;

 let custoDeslocamento = 0;
 const profAtual = dadosOficina.profissao || 'pintor';

 if (profAtual === 'eletricista') {
 const inputKm = document.getElementById('km-diario');
 const inputDias = document.getElementById('dias-trabalho');
 const inputGasolina = document.getElementById('preco-gasolina');
 const inputConsumo = document.getElementById('consumo-carro');

 if (inputKm && inputDias && inputGasolina && inputConsumo) {
 const km = parseFloat(inputKm.value) || 0;
 const dias = parseFloat(inputDias.value) || 0;
 const precoGasolina = parseFloat(inputGasolina.value) || 0;
 const consumo = parseFloat(inputConsumo.value) || 1;

 custoDeslocamento = ((km * dias) / consumo) * precoGasolina;
 }

 const txtCustoGasolina = document.getElementById('custo-gasolina-txt');
 if (txtCustoGasolina) {
 txtCustoGasolina.innerText = `R$ ${custoDeslocamento.toFixed(2).replace('.', ',')}`;
 }
 }

 let lucroReal = valorCobrado - totalMateriais - totalMaoObra - custoDeslocamento;

 const tm = document.getElementById('totalMateriais');
 const tmo = document.getElementById('totalMaoObra');
 const l = document.getElementById('lucro');

 if(tm) tm.innerText = totalMateriais.toFixed(2);
 const tb = document.getElementById('matBarraTotal');
 if(tb) tb.innerText = totalMateriais.toFixed(2).replace('.', ',');
 if(tmo) tmo.innerText = totalMaoObra.toFixed(2);
 if(l) l.innerText = valorCobrado > 0 ? lucroReal.toFixed(2) : '—';
 atualizarFolha();
}

// Folha do orçamento: nome da oficina, data e materiais escolhidos (sem preços)
function atualizarFolha(){
 const nome = document.getElementById('folhaOficina');
 if (nome) nome.textContent = dadosOficina.nome || 'ALDINEICAR';
 const data = document.getElementById('folhaData');
 if (data) data.textContent = new Date().toLocaleDateString('pt-BR');
 const ul = document.getElementById('folhaItens');
 if (!ul) return;
 ul.textContent = '';
 materiais.filter(m => m.qtd > 0).forEach(m => {
 const li = document.createElement('li');
 li.textContent = m.qtd + 'x ' + m.nome;
 ul.appendChild(li);
 });
}

async function salvarMaterial(){
 const nome = document.getElementById('nomeMaterial').value;
 const valor = parseFloat(document.getElementById('valorMaterial').value);
 const cat = document.getElementById('categoriaMaterial').value;
 if(!nome || isNaN(valor)) return;
 materiais.push({nome,valor,qtd:0,cat});
 render(); fecharModal();
 document.getElementById('nomeMaterial').value = '';
 document.getElementById('valorMaterial').value = '';
 fecharModalEspecifico('modal');
 await salvarNoBanco();
 }

async function deletarMaterial(index){
 abrirConfirmacao('Deseja remover este material?', async function(){
 materiais.splice(index,1); render(); await salvarNoBanco();
 });
 }

async function editarMaterial(index){
 const material = materiais[index];
 const novoNome = prompt('Editar nome:', material.nome);
 if(!novoNome) return;
 const novoValor = parseFloat(prompt('Editar valor:', material.valor));
 if(isNaN(novoValor)) return;
 material.nome = novoNome; material.valor = novoValor;
 render(); await salvarNoBanco();
 }

function buscar(texto){
 texto = texto.toLowerCase();
 document.querySelectorAll('#lista .mat-row').forEach(card=>{
 card.style.display = card.innerText.toLowerCase().includes(texto) ? '' : 'none';
 });
 }

async function salvarOrcamento(){
 const clienteNome = document.getElementById('clienteNome').value || 'Sem nome';
 const clienteEndereco = document.getElementById('clienteEndereco').value || '';
 const clienteTel = document.getElementById('clienteTel').value || '';
 const clienteCidade = document.getElementById('clienteCidade').value || 'Sátrio Dias/BA';

 const veiculoModelo = document.getElementById('veiculoModelo').value || '---';
 const veiculoPlaca = document.getElementById('veiculoPlaca').value || '---';
 const veiculoAno = document.getElementById('veiculoAno').value || '';
 const veiculoCor = document.getElementById('veiculoCor').value || '';
 const nomeAvaliador = document.getElementById('nomeAvaliador').value || '';
 const tipoServico = document.getElementById('tipoServico').value || '---';

 const valorCobrado = parseFloat(document.getElementById('valorCliente').value) || 0;

 let totalMateriais = materiais.reduce((s, item) => s + (item.valor * item.qtd), 0);
 let totalMaoObra = maoObraItens.reduce((s, mo) => s + (parseFloat(mo.valor) || 0), 0);

 let custoDesloc = 0;
 const profAtual = dadosOficina.profissao || 'pintor';

 if (profAtual === 'eletricista') {
 const inputDias = document.getElementById('dias-trabalho');
 const inputGasolina = document.getElementById('preco-gasolina');
 const inputConsumo = document.getElementById('consumo-carro');

 if (inputDias && inputGasolina && inputConsumo) {
 const dias = parseFloat(inputDias.value) || 0;
 const precoGasolina = parseFloat(inputGasolina.value) || 0;
 const consumo = parseFloat(inputConsumo.value) || 1;

 const kmDiario = 40;
 custoDesloc = ((kmDiario * dias) / consumo) * precoGasolina;
 }
 }

 const novoOrcamento = {
 data: new Date().toLocaleString('pt-BR'),
 status: 'Orçamento',
 cliente: { nome: clienteNome, endereco: clienteEndereco, tel: clienteTel, cidade: clienteCidade, city: clienteCidade },
 veiculo: {
 modelo: veiculoModelo,
 placa: veiculoPlaca,
 ano: veiculoAno,
 cor: veiculoCor,
 avaliador: nomeAvaliador,
 tipo_servico: tipoServico
 },
 materiais: materiais.filter(m => m.qtd > 0).map(m => ({ id: m.id, nome: m.nome, qtd: m.qtd, valor: m.valor })),
 mao_obra: [...maoObraItens],

 totalMateriais: totalMateriais,
 totalMateriaisCalculado: totalMateriais,
 totalMaoObraCalculado: totalMaoObra,

 deslocamento: custoDesloc,
 totalCobrado: valorCobrado,
 lucro: valorCobrado - totalMateriais - custoDesloc,
 fotos: (fotosOrcamentoAtual && fotosOrcamentoAtual.length) ? fotosOrcamentoAtual.slice() : []
 };

 var __foiEdicao = false;
 var __refEd = window.__editHistRef;
 var __posEd = __refEd ? historico.indexOf(__refEd) : -1;
 if (__posEd >= 0) {
 var __velho = historico[__posEd];
 historico[__posEd] = Object.assign({}, __velho, novoOrcamento, {
 data: __velho.data || novoOrcamento.data,
 status: __velho.status || 'Orçamento',
 cliente: Object.assign({}, __velho.cliente || {}, novoOrcamento.cliente),
 veiculo: Object.assign({}, __velho.veiculo || {}, novoOrcamento.veiculo)
 });
 window.__editHistRef = null;
 __foiEdicao = true;
 } else {
 historico.unshift(novoOrcamento);
 }
 if (typeof limparFotosOrcamento === 'function') limparFotosOrcamento();

 const clienteExiste = clientes.some(c => c.nome.toLowerCase() === clienteNome.toLowerCase());
 if(!clienteExiste && clienteNome !== 'Sem nome') {
 clientes.push({ nome: clienteNome, endereco: clienteEndereco, tel: clienteTel, city: clienteCidade, cidade: clienteCidade });
 renderClientes();
 }

 renderHistorico();
 mostrarToast(__foiEdicao ? "Serviço atualizado com sucesso!" : "Orçamento salvo com sucesso no histórico!");
 await salvarNoBanco();
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 try { if (typeof renderAgenda === 'function') renderAgenda(); } catch (e) {}
 }

function salvarEstadoProfissaoAtual() {
 if (!usuarioAtualId) return;

 const prof = dadosOficina.profissao || 'pintor';
 localStorage.setItem(`materiais_${prof}_${usuarioAtualId}`, JSON.stringify(materiais));
}

function carregarParaEditar(index) {
 const item = historico[index];
 if (!item) {
 mostrarToast("Orçamento não encontrado.");
 return;
 }

 window.__editHistRef = item;
 document.getElementById('clienteNome').value = item.cliente?.nome || item.nome || '';
 document.getElementById('clienteEndereco').value = item.cliente?.endereco || item.cliente?.end || '';
 document.getElementById('clienteTel').value = item.cliente?.tel || '';
 document.getElementById('clienteCidade').value = item.cliente?.cidade || item.cliente?.city || 'Sátrio Dias/BA';

 if (item.veiculo) {
 document.getElementById('veiculoModelo').value = item.veiculo.modelo || '';
 document.getElementById('veiculoPlaca').value = item.veiculo.placa || '';
 document.getElementById('veiculoAno').value = item.veiculo.ano || '';
 document.getElementById('veiculoCor').value = item.veiculo.cor || '';
 document.getElementById('nomeAvaliador').value = item.veiculo.avaliador || '';

 if (document.getElementById('tipoServico')) {
 document.getElementById('tipoServico').value = item.veiculo.tipo_servico || '';
 }
 }

 if (document.getElementById('valorCliente')) {
 document.getElementById('valorCliente').value = item.totalCobrado || item.total || 0;
 }

 if (typeof materiais !== 'undefined' && Array.isArray(materiais)) {
 materiais.forEach(m => m.qtd = 0);

 if (item.materiais && Array.isArray(item.materiais)) {
 item.materiais.forEach(matSalvo => {
 const matGeral = materiais.find(m =>
 (m.id && matSalvo.id && m.id == matSalvo.id) ||
 (m.nome && matSalvo.nome && m.nome.toLowerCase() === matSalvo.nome.toLowerCase())
 );

 if (matGeral) {
 matGeral.qtd = parseInt(matSalvo.qtd || matSalvo.quantidade || 0);
 }
 });
 }
 }

 

 if (typeof fotosOrcamentoAtual !== 'undefined') {
 fotosOrcamentoAtual = (item.fotos && Array.isArray(item.fotos)) ? item.fotos.slice() : [];
 if (typeof renderFotosOrcamento === 'function') renderFotosOrcamento();
 }

 if (typeof render === 'function') {
 try { render(); } catch (eR) {}
 }

 mostrarAba('materiais');
 mostrarToast("Editando: " + ((item.cliente && item.cliente.nome) || 'cliente') + ". Ao salvar, este mesmo serviço é atualizado.");
 }

function renderMaoObra() {}

async function limparResumo(){
 abrirConfirmacao('Deseja limpar todo o resumo?', async function(){
 window.__editHistRef = null;
 materiais.forEach(item=>{ item.qtd = 0; }); maoObraItens = [];
 document.getElementById('clienteNome').value = ''; document.getElementById('clienteEndereco').value = '';
 document.getElementById('clienteTel').value = ''; document.getElementById('veiculoModelo').value = '';
 document.getElementById('veiculoPlaca').value = ''; document.getElementById('veiculoAno').value = '';
 document.getElementById('veiculoCor').value = ''; document.getElementById('nomeAvaliador').value = '';
 document.getElementById('valorCliente').value = '';
 if (typeof limparFotosOrcamento === 'function') limparFotosOrcamento();
 render(); renderMaoObra(); atualizarResumo(); await salvarNoBanco();
 });
 }

function filtrarCategoria(cat){
 categoriaAtual = cat;
 const box = document.getElementById('botoesCategorias');
 if (box) {
 box.querySelectorAll('button').forEach(b => {
 const t = (b.innerText || '').trim();
 b.classList.toggle('active', t === cat);
 });
 }
 render();
 }

function configurarResumoPorProfissao() {
 const prof = dadosOficina.profissao || 'pintor';
 document.body.classList.toggle('prof-mecanico', prof === 'mecanico');
 document.body.classList.toggle('prof-eletricista', prof === 'eletricista');
 document.body.classList.toggle('prof-carro', prof === 'pintor' || prof === 'funileiro' || prof === 'mecanico');
 if (prof !== 'eletricista' && document.getElementById('aba-eletrica').style.display === 'block') mostrarAba('dashboard');
 if (prof !== 'mecanico' && document.getElementById('aba-revisoes').style.display === 'block') mostrarAba('dashboard');

 const inModelo = document.getElementById('veiculoModelo');
 const inPlaca = document.getElementById('veiculoPlaca');
 const inAno = document.getElementById('veiculoAno');
 const inCor = document.getElementById('veiculoCor');

 if (!inModelo || !inPlaca || !inAno || !inCor) return;

 const lblModelo = inModelo.previousElementSibling;
 const lblPlaca = inPlaca.previousElementSibling;
 const lblAno = inAno.previousElementSibling;
 const lblCor = inCor.previousElementSibling;

 if (prof === 'mecanico') {
 if(lblModelo) lblModelo.innerText = "MODELO / MOTORIZAÇÃO";
 if(inModelo) inModelo.placeholder = "Modelo / Motorização";
 if(lblPlaca) lblPlaca.innerText = "PLACA";
 if(inPlaca) inPlaca.placeholder = "Placa";
 if(lblAno) lblAno.innerText = "ANO";
 if(inAno) inAno.placeholder = "Ano";
 if(lblCor) lblCor.innerText = "QUILOMETRAGEM (KM)";
 if(inCor) { inCor.placeholder = "Quilometragem (KM)"; inCor.type = "text"; }
 } else if (prof === 'eletricista') {
 if(lblModelo) lblModelo.innerText = "EDIFÍCIO";
 if(inModelo) inModelo.placeholder = "Edifício";

 if(lblPlaca) lblPlaca.innerText = "IDENTIFICAÇÃO / NÚMERO";
 if(inPlaca) inPlaca.placeholder = "Identificação / Número";

 if(lblAno) lblAno.innerText = "ÁREA m²";
 if(inAno) inAno.placeholder = "Área m²";

 if(lblCor) lblCor.innerText = "TIPO DE INSTALAÇÃO";
 if(inCor) { inCor.placeholder = "Tipo de Instalação"; inCor.type = "text"; }
 } else {
 if(lblModelo) lblModelo.innerText = "MODELO DO VEÍCULO";
 if(inModelo) inModelo.placeholder = "Modelo do Veículo";
 if(lblPlaca) lblPlaca.innerText = "PLACA";
 if(inPlaca) inPlaca.placeholder = "Placa";
 if(lblAno) lblAno.innerText = "ANO";
 if(inAno) inAno.placeholder = "Ano";
 if(lblCor) lblCor.innerText = "COR DO VEÍCULO / CÓDIGO";
 if(inCor) { inCor.placeholder = "Cor do Veículo / Código"; inCor.type = "text"; }
 }
}

async function alterarStatus(index, novoStatus) {
 if (historico[index]) {
 // fluxo sequencial: grava status e atualiza dashboard (Concluído continua contando; Pago vai para Pagos)
 if (novoStatus === 'Pronto') novoStatus = 'Concluído';
 historico[index].status = novoStatus;
 if (novoStatus === 'Concluído') historico[index].concluido_em = new Date().toISOString();
 if (novoStatus === 'Pago') historico[index].pago_em = new Date().toISOString();
 renderHistorico();
 await salvarNoBanco();
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 if (typeof mostrarToast === 'function') {
   if (novoStatus === 'Em Execução') mostrarToast('Status: Em execução', 'sucesso');
   else if (novoStatus === 'Concluído') mostrarToast('Status: Concluído (conta no dashboard)', 'sucesso');
   else if (novoStatus === 'Pago') mostrarToast('Status: Pago (conta em Pagos)', 'sucesso');
 }
 }
}

function renderCategoriasETelas() {
 const profAtual = dadosOficina.profissao || 'pintor';
 const config = configuracoesProfissoes[profAtual] || configuracoesProfissoes.pintor;

 const labels = document.querySelectorAll('label');
 labels.forEach(lbl => {
 if(lbl.innerText.includes("VEÍCULO")) {
 lbl.innerText = config.labelSecao;
 }
 });

 const containerBotoes = document.getElementById('botoesCategorias');
 if (containerBotoes) {
 containerBotoes.innerHTML = '';
 config.categorias.forEach(cat => {
 const isActive = cat === categoriaAtual;
 const btnClass = isActive ? 'active' : '';
 containerBotoes.innerHTML += `<button onclick="filtrarCategoria('${cat}')" class="${btnClass}">${cat}</button>`;
 });
 }

 const selectModalCat = document.getElementById('categoriaMaterial');
 if (selectModalCat) {
 selectModalCat.innerHTML = '';
 config.categorias.forEach(cat => {
 if (cat !== 'Todos') {
 selectModalCat.innerHTML += `<option value="${cat}">${cat}</option>`;
 }
 });
 }
}

function abrirModal() {
 const m = document.getElementById('modal');
 animAbrirModal(m, 'block');
 const c = m && m.querySelector('.modal-content');
 if (c) c.scrollTop = 0;
}

function fecharModalMaterial() {
 animFecharModal(document.getElementById('modal'));
}

// Lista para o fornecedor: só nomes, tipos e quantidades (sem valores nem dados do cliente)
function montarListaMateriais() {
 const grupos = {};
 materiais.filter(m => m.qtd > 0).forEach(m => {
 const cat = m.cat || 'Outros';
 (grupos[cat] = grupos[cat] || []).push('• ' + m.qtd + 'x ' + m.nome);
 });
 const cats = Object.keys(grupos);
 if (!cats.length) return '';
 return '*LISTA DE MATERIAIS*\n\n' + cats.map(c => '*' + c + '*\n' + grupos[c].join('\n')).join('\n\n');
}

function compartilharListaMateriais() {
 const texto = montarListaMateriais();
 if (!texto) {
 if (typeof mostrarToast === 'function') mostrarToast('Escolha a quantidade de pelo menos um material.', 'aviso');
 else alert('Escolha a quantidade de pelo menos um material.');
 return;
 }
 window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
}
