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

// Clientes: lista por cidade e ficha com o histórico de cada um
function cliServicos(cli) {
  const nome = String(cli.nome || '').toLowerCase();
  const out = [];
  (historico || []).forEach(function (h) {
    if (svVisivel(h) && h.cliente && String(h.cliente.nome || '').toLowerCase() === nome) out.push(h);
  });
  return out.sort(function (a, b) { return (svData(b) || 0) - (svData(a) || 0); });
}

function cliAbrir(i) {
  window.__cliRolagem = window.scrollY;
  window.__cliSel = clientes[i] || null;
  renderClientes();
  if (window.innerWidth < 993) window.scrollTo(0, 0);
}

function cliVoltar() {
  window.__cliSel = null;
  renderClientes();
  window.scrollTo(0, window.__cliRolagem || 0);
}

function cliVerServico(i) {
  const h = historico[i]; if (!h) return;
  window.__svSel = h;
  window.__svFiltro = 'todos';
  window.__svBusca = '';
  const d = svData(h) || new Date();
  window.__svMes = new Date(d.getFullYear(), d.getMonth(), 1);
  const inp = document.getElementById('svBuscaInput'); if (inp) inp.value = '';
  mostrarAba('historico');
  renderHistorico();
  window.scrollTo(0, 0);
}

function cliAvatar(cli) {
  return '<span class="mf-avatar">' + appEsc(String(cli.nome || '?').trim().charAt(0).toUpperCase() || '?') + '</span>'
    + '<span class="mf-quem"><strong>' + appEsc(cli.nome || 'Sem nome') + '</strong><span>' + appEsc(cli.tel || 'Sem telefone') + '</span></span>';
}

function cliFicha(cli, i) {
  const servicos = cliServicos(cli);
  const pago = servicos.reduce(function (a, h) { return a + (h.status === 'Pago' ? (parseFloat(h.totalCobrado) || 0) : 0); }, 0);
  const fone = String(cli.tel || '').replace(/\D/g, '');
  const local = [cli.endereco, cli.cidade || cli.city].filter(Boolean).join(' · ');
  return '<button type="button" class="mf-btn mf-voltar" onclick="cliVoltar()">← Voltar</button>'
    + '<div class="mf-caixa"><div class="mf-pessoa">' + cliAvatar(cli) + '</div>'
    + (local ? '<span class="mf-dica">' + appEsc(local) + '</span>' : '')
    + '<div class="mf-grade">'
    + (fone ? '<a class="mf-btn mf-zap" href="https://wa.me/' + (fone.length <= 11 ? '55' : '') + fone + '" target="_blank" rel="noopener">WhatsApp</a>' : '')
    + '<button type="button" class="mf-btn" onclick="carregarDadosClienteNoResumo(' + i + ')">Novo orçamento</button>'
    + '<button type="button" class="mf-btn" onclick="gerarPDFClienteCompleto(' + i + ')">PDF</button>'
    + '<button type="button" class="mf-btn mf-excluir" onclick="deletarCliente(' + i + ')">Excluir</button></div></div>'
    + '<div class="mf-numeros dois"><div><span>Serviços</span><strong>' + servicos.length + '</strong></div><div><span>Total pago</span><strong>' + appBRL(pago) + '</strong></div></div>'
    + '<div class="mf-caixa"><strong>Últimos serviços</strong>'
    + (servicos.length ? servicos.slice(0, 5).map(function (h) {
      return '<button type="button" class="mf-serv" onclick="cliVerServico(' + historico.indexOf(h) + ')">' + svTopo(h) + '</button>';
    }).join('') : '<span class="mf-dica">Nenhum serviço salvo para este cliente.</span>')
    + '</div>';
}

/* locais começam fechados; a escolha fica salva no aparelho */
function cliLocaisAbertos() { try { return JSON.parse(localStorage.getItem('cli_locais') || '[]'); } catch (e) { return []; } }
if (!window.__cliLocais) {
  window.__cliLocais = true;
  document.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('.mf-cidade[data-local]'); if (!b) return;
    const l = cliLocaisAbertos(), i = l.indexOf(b.dataset.local);
    if (i < 0) l.push(b.dataset.local); else l.splice(i, 1);
    try { localStorage.setItem('cli_locais', JSON.stringify(l)); } catch (x) {}
    renderClientes();
  });
}

function renderClientes() {
  const c = document.getElementById('listaClientes'); if (!c) return;
  const busca = String(window.__cliBusca || '').toLowerCase().trim();
  const grupos = {};
  const vistos = [];
  (clientes || []).forEach(function (cli, i) {
    if (busca && [cli.nome, cli.tel, cli.endereco, cli.cidade].join(' ').toLowerCase().indexOf(busca) < 0) return;
    const cidade = normalizarCidadePasta(cli.cidade || cli.city || '');
    (grupos[cidade] = grupos[cidade] || []).push({ cli: cli, i: i });
  });
  const cidades = Object.keys(grupos).sort(function (a, b) {
    if (a === 'Sem cidade') return 1;
    if (b === 'Sem cidade') return -1;
    return a.localeCompare(b, 'pt-BR');
  });
  cidades.forEach(function (k) {
    grupos[k].sort(function (a, b) { return String(a.cli.nome || '').localeCompare(String(b.cli.nome || ''), 'pt-BR'); });
    vistos.push.apply(vistos, grupos[k]);
  });
  let sel = vistos.find(function (r) { return r.cli === window.__cliSel; });
  const tocou = !!sel;
  if (!sel && window.innerWidth >= 993) sel = vistos.find(function (r) { return busca || cliLocaisAbertos().indexOf(normalizarCidadePasta(r.cli.cidade || r.cli.city || '')) >= 0; });
  const rolagem = c.scrollTop;
  c.innerHTML = vistos.length ? cidades.map(function (k) {
    const aberto = !!busca || cliLocaisAbertos().indexOf(k) >= 0;
    return '<button type="button" class="mf-cidade" data-local="' + appEsc(k) + '" aria-expanded="' + aberto + '"><span>' + appEsc(k) + ' · ' + grupos[k].length + '</span><span aria-hidden="true">' + (aberto ? '▾' : '▸') + '</span></button>' + (aberto ? grupos[k] : []).map(function (r) {
      return '<button type="button" class="mf-item mf-pessoa' + (sel && sel.i === r.i ? ' sel' : '') + '" onclick="cliAbrir(' + r.i + ')">' + cliAvatar(r.cli) + '<b aria-hidden="true">›</b></button>';
    }).join('');
  }).join('') : '<p class="mf-vazio">' + (busca ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado.') + '</p>';
  c.scrollTop = rolagem;
  const det = document.getElementById('cliDetalhe');
  if (det) det.innerHTML = sel ? cliFicha(sel.cli, sel.i) : '';
  const caixa = document.getElementById('cliCaixa');
  if (caixa) caixa.classList.toggle('com-sel', tocou);
}

function carregarDadosClienteNoResumo(index) {
 const cli = clientes[index];
 if(!cli) return;
 window.__editHistRef = null;
 document.getElementById('clienteNome').value = cli.nome;
 document.getElementById('clienteEndereco').value = cli.endereco || '';
 document.getElementById('clienteTel').value = cli.tel || '';
 document.getElementById('clienteCidade').value = cli.cidade || 'Sátiro Dias/BA';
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
