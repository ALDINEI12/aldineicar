/* ======================================================================
   Clientes e pastas por cidade
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function normalizarCidadePasta(cid) {
  var s = String(cid || '').trim().replace(/\s+/g, ' ');
  return s || 'Sem cidade';
 }

function togglePastaCidade(btn) {
  var body = btn && btn.parentElement && btn.parentElement.querySelector('.cidade-pasta-body');
  if (!body) return;
  var aberto = body.getAttribute('data-aberto') === '1';
  body.style.display = aberto ? 'none' : 'block';
  body.setAttribute('data-aberto', aberto ? '0' : '1');
  btn.classList.toggle('aberta', !aberto);
  var chev = btn.querySelector('.cidade-chev');
  if (chev) chev.textContent = aberto ? '▸' : '▾';
 }

function renderClientes(){
 const c = document.getElementById('listaClientes');
 if(!c) return; c.innerHTML='';
 if (!clientes || !clientes.length) {
 c.innerHTML = '<p style="color:#64748b;font-size:14px;padding:12px 4px;">Nenhum cliente cadastrado.</p>';
 return;
 }
 setTimeout(function() { if (!c.innerHTML.trim()) c.innerHTML = '<p style="color:#64748b;font-size:14px;padding:12px 4px;">Nenhum cliente encontrado.</p>'; }, 0);
 svGarantirEstilos();
 if (typeof appGarantirEstilosExtra === 'function') appGarantirEstilosExtra();
 let barCli = document.getElementById('cliBarra');
 if (!barCli) {
 barCli = document.createElement('div');
 barCli.id = 'cliBarra';
 c.parentNode.insertBefore(barCli, c);
 barCli.innerHTML = '<input class="sv-busca" type="search" placeholder="🔍 Buscar cliente por nome ou telefone" oninput="window.__cliBusca=this.value;renderClientes()">';
 }
 const buscaCli = String(window.__cliBusca || '').toLowerCase().trim();
 const grupos = {};
 clientes.forEach(function(cli, index) {
 if (buscaCli && [cli.nome, cli.tel, cli.endereco, cli.cidade].join(' ').toLowerCase().indexOf(buscaCli) < 0) return;
 const cidade = normalizarCidadePasta(cli.cidade || cli.city || '');
   if (!grupos[cidade]) grupos[cidade] = [];
   grupos[cidade].push({ cli: cli, index: index });
 });
 const cidades = Object.keys(grupos).sort(function(a, b) {
   if (a === 'Sem cidade') return 1;
   if (b === 'Sem cidade') return -1;
   return a.localeCompare(b, 'pt-BR');
 });
 let html = '';
 cidades.forEach(function(cidade, gi) {
   const itens = grupos[cidade];
   const aberto = gi === 0;
   html += '<div class="cidade-pasta">'
     + '<button type="button" class="cidade-pasta-head' + (aberto ? ' aberta' : '') + '" onclick="togglePastaCidade(this)">'
     + '<span class="cidade-pasta-ico">📁</span>'
     + '<span class="cidade-pasta-nome">' + cidade.replace(/</g,'&lt;') + '</span>'
     + '<span class="cidade-pasta-qtd">' + itens.length + '</span>'
     + '<span class="cidade-chev">' + (aberto ? '▾' : '▸') + '</span>'
     + '</button>'
     + '<div class="cidade-pasta-body" data-aberto="' + (aberto ? '1' : '0') + '" style="display:' + (aberto ? 'block' : 'none') + '">';
   itens.forEach(function(row) {
     const cli = row.cli;
     const index = row.index;
     const nomeCli = String(cli.nome || 'Sem nome').replace(/</g, '&lt;');
 const qtdServ = (historico || []).filter(function(h) { return h && h.cliente && String(h.cliente.nome || '').toLowerCase() === String(cli.nome || '').toLowerCase(); }).length;
 const foneLimpo = String(cli.tel || '').replace(/\D/g, '');
 html += '<div class="cli-card">'
 + '<div class="cli-avatar">' + (nomeCli.charAt(0) || '?').toUpperCase() + '</div>'
 + '<div class="cli-info"><b>' + nomeCli + '</b>'
 + '<span class="sv-sub">📱 ' + (cli.tel || 'Sem telefone') + '</span>'
 + (cli.endereco ? '<span class="sv-sub">📍 ' + String(cli.endereco).replace(/</g, '&lt;') + '</span>' : '')
 + '<span class="cli-qtd">' + qtdServ + ' serviço(s)</span></div>'
 + '<div class="cli-acoes">'
 + (foneLimpo ? '<a class="sv-btn sv-verde" href="https://wa.me/' + (foneLimpo.length <= 11 ? '55' : '') + foneLimpo + '" target="_blank" title="WhatsApp">📱</a>' : '')
 + '<button class="sv-btn" onclick="carregarDadosClienteNoResumo(' + index + ')" title="Novo orçamento">✏️</button>'
 + '<button class="sv-btn" onclick="gerarPDFClienteCompleto(' + index + ')" title="PDF">📄</button>'
 + '<button class="sv-btn sv-vermelho" onclick="deletarCliente(' + index + ')" title="Excluir">🗑️</button>'
 + '</div></div>';
   });
   html += '</div></div>';
 });
 c.innerHTML = html;
 }

function carregarDadosClienteNoResumo(index) {
 const cli = clientes[index];
 if(!cli) return;
 window.__editHistRef = null;
 document.getElementById('clienteNome').value = cli.nome;
 document.getElementById('clienteEndereco').value = cli.endereco || '';
 document.getElementById('clienteTel').value = cli.tel || '';
 document.getElementById('clienteCidade').value = cli.cidade || 'Sátrio Dias/BA';
 mostrarAba('materiais');
 }

function gerarPDFClienteCompleto(index) {
 const cli = clientes[index];
 if(!cli) return;
 ensureJsPDF().then(function() {
 construirDocumentoPDF(cli.nome, cli.endereco, cli.tel, cli.cidade, '---', '---', '---', '---', '---', '---', 0, new Date().toLocaleDateString('pt-BR'));
 }).catch(function(err) {
 console.error(err);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível carregar o gerador de PDF.', 'erro');
 else alert('Não foi possível carregar o gerador de PDF.');
 });
 }

async function deletarCliente(index){ abrirConfirmacao('Deseja excluir este registro de cliente?', async function(){ clientes.splice(index,1); renderClientes(); await salvarNoBanco(); }); }

/* exportações globais */
window.normalizarCidadePasta = normalizarCidadePasta;
window.togglePastaCidade = togglePastaCidade;
