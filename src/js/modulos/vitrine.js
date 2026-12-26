/* ======================================================================
   Vitrine pública e modo cliente
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

/* handler global de IMG removido — ele trocava fotos válidas do Storage por placeholder */
function verificarModoCliente() {
 const parametrosUrl = new URLSearchParams(window.location.search);
 const idLoja = parametrosUrl.get('id') || parametrosUrl.get('loja') || parametrosUrl.get('user_id');
 if (!idLoja) return false;

 idOficinaDaLojaAtual = idLoja;
 window.__modoClienteVitrine = true;

 const aplicarModoVitrine = () => {
 try {
 document.documentElement.classList.add('modo-vitrine-publica');
 if (document.body) document.body.classList.add('modo-vitrine-publica');
 } catch (e) {}

 if (!document.getElementById('estilo-modo-cliente')) {
 const estiloEsconder = document.createElement('style');
 estiloEsconder.id = 'estilo-modo-cliente';
 estiloEsconder.textContent = `
 html.modo-vitrine-publica, body.modo-vitrine-publica {
 background: #09090b !important;
 margin: 0 !important;
 min-height: 100%;
 }
 body.modo-vitrine-publica #loginOverlay,
 body.modo-vitrine-publica #appContainer,
 body.modo-vitrine-publica #btn-resumo-flutuante,
 body.modo-vitrine-publica #bottom-nav,
 body.modo-vitrine-publica #menu-mais-sheet,
 body.modo-vitrine-publica .bottom-nav,
 body.modo-vitrine-publica .menu-mais-sheet,
 body.modo-vitrine-publica .sidebar,
 body.modo-vitrine-publica .resumo,
 body.modo-vitrine-publica #modal,
 body.modo-vitrine-publica #modalOficina,
 body.modo-vitrine-publica #modal-cadastro-produto,
 body.modo-vitrine-publica #modal-novo-agendamento,
 body.modo-vitrine-publica #modalConfirmar,
 body.modo-vitrine-publica #toast-container {
 display: none !important;
 visibility: hidden !important;
 pointer-events: none !important;
 }
 body.modo-vitrine-publica #visao-cliente-externo {
 display: flex !important;
 visibility: visible !important;
 opacity: 1 !important;
 flex-direction: column !important;
 min-height: 100vh !important;
 min-height: 100dvh !important;
 position: relative !important;
 z-index: 50 !important;
 background: #09090b !important;
 color: #fafafa !important;
 }
 `;
 document.head.appendChild(estiloEsconder);
 }

 const hideIds = [
 'loginOverlay', 'appContainer', 'btn-resumo-flutuante',
 'bottom-nav', 'menu-mais-sheet', 'modal', 'modalOficina',
 'modal-cadastro-produto', 'modal-novo-agendamento', 'modalConfirmar'
 ];
 hideIds.forEach(id => {
 const el = document.getElementById(id);
 if (el) {
 el.style.setProperty('display', 'none', 'important');
 el.style.setProperty('visibility', 'hidden', 'important');
 }
 });
 document.querySelectorAll('.bottom-nav, .menu-mais-sheet').forEach(el => {
 el.style.setProperty('display', 'none', 'important');
 });

 const visao = document.getElementById('visao-cliente-externo');
 if (visao) {
 visao.style.setProperty('display', 'flex', 'important');
 visao.style.setProperty('visibility', 'visible', 'important');
 visao.style.setProperty('opacity', '1', 'important');
 visao.style.flexDirection = 'column';
 visao.style.minHeight = '100vh';
 visao.style.background = '#09090b';
 }
 };

 const iniciar = () => {
 aplicarModoVitrine();
 setTimeout(aplicarModoVitrine, 50);
 setTimeout(aplicarModoVitrine, 300);
 setTimeout(() => {
 if (typeof carregarProdutosVitrinePublica === 'function') {
 carregarProdutosVitrinePublica(idLoja);
 }
 }, 350);
 };

 if (document.readyState === 'loading') {
 document.addEventListener('DOMContentLoaded', iniciar);
 } else {
 iniciar();
 }
 return true;
}

function solicitarOrcamentoProduto(nomeProduto) {
 abrirModalOrcamentoCliente();
 document.getElementById('cliOrcDescricao').value = `Olá! Gostaria de solicitar o orçamento e instalação para o item: ${nomeProduto}`;
}

async function enviarOrcamentoCliente() {
 const nome = document.getElementById('cliOrcNome').value.trim();
 const telefone = document.getElementById('cliOrcTelefone').value.trim();
 const veiculo = document.getElementById('cliOrcVeiculo').value.trim();
 const desc = document.getElementById('cliOrcDescricao').value.trim();
 const dataAg = document.getElementById('cliOrcData') ? document.getElementById('cliOrcData').value : '';
 const horaAg = document.getElementById('cliOrcHora') ? document.getElementById('cliOrcHora').value : '';
 const selServ = document.getElementById('cliOrcServico');
 const servId = selServ ? selServ.value : '';
 const servOpt = selServ && selServ.selectedIndex >= 0 ? selServ.options[selServ.selectedIndex] : null;
 const servNome = servOpt ? (servOpt.getAttribute('data-nome') || '').trim() : '';
 const servPreco = servOpt ? parseFloat(servOpt.getAttribute('data-preco') || '0') : 0;

 if (!nome || !telefone) {
 alert('Preencha Nome e Telefone!');
 return;
 }
 if ((!servId || servId === 'outro') && !desc) {
 alert('Selecione o tipo de serviço ou descreva o que precisa!');
 return;
 }
 if (!dataAg || !horaAg) {
 alert('Escolha data e horário do agendamento!');
 return;
 }
 const hoje = new Date(); hoje.setHours(0,0,0,0);
 if (new Date(dataAg + 'T00:00:00') < hoje) {
 alert('A data não pode ser no passado.');
 return;
 }

 try {
 const dispCheck = __dispClienteCache || obterDisponibilidadePadrao();
 if (typeof diaEstaDisponivel === 'function' && !diaEstaDisponivel(dataAg, dispCheck)) {
 alert('Esta data não está mais disponível. Escolha outra.');
 if (typeof carregarDatasDisponiveisCliente === 'function') carregarDatasDisponiveisCliente();
 return;
 }
 } catch (e) {}
 if (!idOficinaDaLojaAtual) {
 alert('Identificador da oficina ausente.');
 return;
 }
 try {
 const { data: dadosAtuais, error: erroBusca } = await supabaseClient
 .from('user_data').select('*').eq('user_id', idOficinaDaLojaAtual).single();
 if (erroBusca) throw new Error('Oficina não encontrada no banco.');

 let listaHistorico = Array.isArray(dadosAtuais.historico) ? dadosAtuais.historico : [];
 let listaClientes = Array.isArray(dadosAtuais.clientes) ? dadosAtuais.clientes : [];
 const [y, m, d] = dataAg.split('-');
 const dataBR = d + '/' + m + '/' + y;

 const novoAgendamento = {
 id_agendamento: 'AGD-' + Math.floor(100000 + Math.random() * 900000),
 data: new Date().toLocaleString('pt-BR'),
 status: 'Agendado',
 tipo_registro: 'AGENDAMENTO',
 agendamento: { data: dataAg, hora: horaAg, data_br: dataBR, label: dataBR + ' às ' + horaAg },
 cliente: { nome, endereco: 'Agendamento Online', tel: telefone, cidade: 'Sátiro Dias/BA', city: 'Sátiro Dias/BA' },
 veiculo: { modelo: veiculo || '---', placa: '---', ano: '', cor: '', avaliador: 'Agendamento Online', tipo_servico: (servNome && servId !== 'outro' ? servNome : (desc || servNome || 'Serviço')).trim() },
 materiais: [], mao_obra: [], totalMateriais: 0, totalMateriaisCalculado: 0, totalMaoObraCalculado: 0, deslocamento: 0, totalCobrado: (servId && servId !== 'outro' ? (servPreco||0) : 0), lucro: 0, servico_preco: servPreco||0, servico_nome: servNome||'',
 fotos: (typeof fotosAgendamentoCliente !== 'undefined' && fotosAgendamentoCliente.length) ? fotosAgendamentoCliente.slice() : []
 };
 listaHistorico.unshift(novoAgendamento);
 const clienteExiste = listaClientes.some(c => c && c.nome && c.nome.toLowerCase() === nome.toLowerCase());
 if (!clienteExiste) {
 listaClientes.push({ nome, endereco: 'Agendamento Online', tel: telefone, city: 'Sátiro Dias/BA', cidade: 'Sátiro Dias/BA' });
 }
 const { error: erroUpdate } = await supabaseClient.from('user_data').update({
 historico: listaHistorico, clientes: listaClientes, updated_at: new Date()
 }).eq('user_id', idOficinaDaLojaAtual);
 if (erroUpdate) throw erroUpdate;

 alert('Perfeito, ' + nome + '!\nAgendamento solicitado para ' + dataBR + ' às ' + horaAg + '.\nA oficina confirmará em breve.');
 fecharModalOrcamentoCliente();
 ['cliOrcNome','cliOrcTelefone','cliOrcVeiculo','cliOrcDescricao','cliOrcData','cliOrcHora'].forEach(id => {
 const el = document.getElementById(id); if (el) el.value = '';
 });
 if (typeof limparFotosAgendamento === 'function') limparFotosAgendamento();
 if (typeof historico !== 'undefined' && idOficinaDaLojaAtual === usuarioAtualId) {
 historico.unshift(novoAgendamento);
 if (typeof renderAgenda === 'function') renderAgenda();
 }
 } catch (err) {
 console.error(err);
 alert('Erro ao agendar: ' + (err.message || ''));
 }
}

async function carregarDatasDisponiveisCliente() {
 const selData = document.getElementById('cliOrcData');
 const selHora = document.getElementById('cliOrcHora');
 if (!selData) return;

 selData.innerHTML = '<option value="">Carregando datas...</option>';
 if (selHora) selHora.innerHTML = '<option value="">Escolha a data primeiro</option>';

 let disp = (typeof obterDisponibilidadePadrao === 'function')
 ? obterDisponibilidadePadrao()
 : { diasSemana: { '0': false, '1': true, '2': true, '3': true, '4': true, '5': true, '6': false }, horarios: ['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00','17:00'], bloqueados: [] };

 try {
 const params = new URLSearchParams(window.location.search);
 const id = (typeof idOficinaDaLojaAtual !== 'undefined' && idOficinaDaLojaAtual)
 ? idOficinaDaLojaAtual
 : (params.get('id') || params.get('loja') || params.get('user_id'));

 if (id && typeof supabaseClient !== 'undefined') {
 try {
 const { data, error } = await supabaseClient
 .from('user_data')
 .select('dados_oficina, historico')
 .eq('user_id', id)
 .maybeSingle();
 if (error) {
 console.warn('Disponibilidade: falha ao buscar oficina', error);
 } else if (data) {
 if (data.dados_oficina && typeof obterDisponibilidadeOficina === 'function') {
 disp = obterDisponibilidadeOficina(data.dados_oficina);
 }
 window.__histAgendaCliente = Array.isArray(data.historico) ? data.historico : [];
 }
 } catch (netErr) {
 console.warn('Disponibilidade: rede/offline, usando padrão', netErr);
 }
 }
 } catch (e) {
 console.warn('Disponibilidade: erro geral, usando padrão', e);
 }

 __dispClienteCache = disp;

 try {
 const datas = (typeof listarProximasDatasDisponiveis === 'function')
 ? listarProximasDatasDisponiveis(disp, 60)
 : [];
 if (!datas.length) {
 selData.innerHTML = '<option value="">Sem datas disponíveis no momento</option>';
 return;
 }
 const nomes = (typeof NOMES_DIA_AGENDA !== 'undefined') ? NOMES_DIA_AGENDA : ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
 selData.innerHTML = '<option value="">Selecione a data</option>' + datas.map(function(iso) {
 const dt = new Date(iso + 'T12:00:00');
 const nomeDia = nomes[dt.getDay()] || '';
 const label = (typeof formatarDataBR_ISO === 'function') ? formatarDataBR_ISO(iso) : iso;
 return '<option value="' + iso + '">' + nomeDia + ' · ' + label + '</option>';
 }).join('');
 } catch (e) {
 console.error(e);
 selData.innerHTML = '<option value="">Erro ao montar datas</option>';
 }
}

function atualizarHorariosCliente() {
 const selData = document.getElementById('cliOrcData');
 const selHora = document.getElementById('cliOrcHora');
 if (!selData || !selHora) return;

 const iso = selData.value;
 if (!iso) {
 selHora.innerHTML = '<option value="">Escolha a data primeiro</option>';
 return;
 }

 const disp = __dispClienteCache || obterDisponibilidadePadrao();
 if (!diaEstaDisponivel(iso, disp)) {
 selHora.innerHTML = '<option value="">Dia indisponível</option>';
 return;
 }

 const ocupados = {};
 (window.__histAgendaCliente || []).forEach(function(item) {
 if (!item || item.tipo_registro !== 'AGENDAMENTO') return;
 if ((item.status || '') === 'Cancelado') return;
 const ag = item.agendamento || {};
 if (ag.data === iso && ag.hora) ocupados[ag.hora] = true;
 });

 const livres = (disp.horarios || HORARIOS_PADRAO_AGENDA).filter(function(h) {
 return !ocupados[h];
 });

 if (livres.length === 0) {
 selHora.innerHTML = '<option value="">Sem horários livres neste dia</option>';
 return;
 }
 selHora.innerHTML = '<option value="">Selecione o horário</option>' + livres.map(function(h) {
 return '<option value="' + h + '">' + h + '</option>';
 }).join('');
}

function obterLinkVitrine() {
 if (!usuarioAtualId) return '';
 const limpo = (window.location.origin + window.location.pathname).split('?')[0];
 return limpo + '?id=' + usuarioAtualId;
}

function atualizarCardLinkVitrine() {
 const el = document.getElementById('texto-link-vitrine');
 if (el) el.innerText = obterLinkVitrine() || 'Faça login para gerar o link.';
 document.getElementById('vtNomeAdm').textContent = dadosOficina.nome || 'Minha oficina';
 atualizarUIVitrineAberta();
 if (typeof preencherCamposTextosVitrineAdmin === 'function') preencherCamposTextosVitrineAdmin();
 if (typeof renderBotoesCategoriasLoja === 'function') renderBotoesCategoriasLoja();
 if (typeof atualizarBotaoNotifUI === 'function') atualizarBotaoNotifUI();
}

async function copiarLinkVitrine() {
 const link = obterLinkVitrine();
 if (!link) return;
 try { await navigator.clipboard.writeText(link); mostrarToast('Link copiado!', 'sucesso'); }
 catch(e) { const ta=document.createElement('textarea'); ta.value=link; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); mostrarToast('Link copiado!', 'sucesso'); }
}

function abrirVitrinePublica() {
 const link = obterLinkVitrine();
 if (link) window.open(link, '_blank');
}

function atualizarUIVitrineAberta() {
 const aberta = vitrineEstaAberta();
 const badge = document.getElementById('badge-vitrine-status');
 const btn = document.getElementById('btn-toggle-vitrine');
 if (badge) {
 badge.textContent = aberta ? 'Aberta' : 'Fechada';
 badge.className = aberta ? 'badge-vitrine-on' : 'badge-vitrine-off';
 }
 if (btn) btn.textContent = aberta ? '⏸ Fechar vitrine' : '▶ Abrir vitrine';
}

async function alternarVitrineAberta() {
 if (!dadosOficina) dadosOficina = {};
 const atual = dadosOficina.vitrine_aberta !== false;
 dadosOficina.vitrine_aberta = !atual === true ? true : false;

 if (typeof salvarNoBanco === 'function') {
 await salvarNoBanco(true);
 }
 atualizarUIVitrineAberta();
 if (typeof mostrarToast === 'function') {
 mostrarToast(dadosOficina.vitrine_aberta ? 'Vitrine aberta ao público.' : 'Vitrine fechada ao público.', 'sucesso');
 }
}

function vitrineEstaAberta() {
 if (!dadosOficina) return true;
 return dadosOficina.vitrine_aberta !== false;
}

async function carregarProdutosVitrinePublica(idOficina) {
 const containerVitrine = document.getElementById('vitrine-publica-cliente');
 const filtrosBox = document.getElementById('filtros-vitrine-publica');
 if (!containerVitrine) return;
 idOficinaVitrinePublica = idOficina;
 containerVitrine.innerHTML = '<p style="color:#a1a1aa;grid-column:1/-1;text-align:center;padding:24px;">Carregando produtos...</p>';
 if (filtrosBox) filtrosBox.innerHTML = '';

 try {

 let oficina = null;
 try {
 const { data } = await supabaseClient.from('user_data').select('dados_oficina').eq('user_id', idOficina).single();
 oficina = data && data.dados_oficina ? data.dados_oficina : null;
 } catch (e) {}

 if (typeof aplicarTextosVitrinePublica === 'function') aplicarTextosVitrinePublica(oficina || {});

 if (oficina && oficina.vitrine_aberta === false) {
 if (typeof mostrarVitrinePublicaFechada === 'function') mostrarVitrinePublicaFechada(oficina);
 return;
 }

 const { data: produtos, error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('user_id', idOficina)
 .order('created_at', { ascending: false });
 if (error) throw error;

 produtosVitrinePublicaCache = produtos || [];

 let cats = [];
 if (oficina && Array.isArray(oficina.categorias_loja)) cats = oficina.categorias_loja.slice();
 produtosVitrinePublicaCache.forEach(p => {
 const c = (p.categoria || 'Geral').trim();
 if (c && !cats.includes(c)) cats.push(c);
 });
 if (!cats.length) cats = ['Geral'];

 window.__catsVitrinePublica = cats;
 renderFiltrosVitrinePublica(cats);
 renderVitrinePublicaFiltrada();
 bindFiltrosVitrinePublica();
 } catch (err) {
 console.error('Erro vitrine pública:', err);
 containerVitrine.innerHTML = '<p style="color:#e11d48;grid-column:1/-1;text-align:center;">Erro ao carregar produtos.</p>';
 }
}

function filtrarVitrinePublica(cat) {
 categoriaVitrinePublica = cat || 'Todos';
 const cats = (window.__catsVitrinePublica && window.__catsVitrinePublica.length)
 ? window.__catsVitrinePublica
 : (function() {
 const arr = [];
 (produtosVitrinePublicaCache || []).forEach(p => {
 const c = (p.categoria || 'Geral').trim();
 if (c && !arr.includes(c)) arr.push(c);
 });
 return arr.length ? arr : ['Geral'];
 })();
 renderFiltrosVitrinePublica(cats);
 renderVitrinePublicaFiltrada();
}

function bindFiltrosVitrinePublica() {
 const box = document.getElementById('filtros-vitrine-publica');
 if (!box || box.__boundFiltros) return;
 box.__boundFiltros = true;
 box.addEventListener('click', function(e) {
 const btn = e.target.closest('button[data-cat]');
 if (!btn) return;
 e.preventDefault();
 filtrarVitrinePublica(btn.getAttribute('data-cat'));
 });
}

function renderFiltrosVitrinePublica(cats) {
 const box = document.getElementById('filtros-vitrine-publica');
 if (!box) return;
 const all = ['Todos'].concat(cats || []);
 box.innerHTML = all.map(c => {
 const active = categoriaVitrinePublica === c;
 const safe = String(c).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
 return '<button type="button" class="vt-chip' + (active ? ' active' : '') + '" onclick="filtrarVitrinePublica(\'' + safe + '\')">' + c + '</button>';
 }).join('');
}

function renderVitrinePublicaFiltrada() {
 const containerVitrine = document.getElementById('vitrine-publica-cliente');
 if (!containerVitrine) return;
 const lista = (produtosVitrinePublicaCache || []).filter(p => {
 if (categoriaVitrinePublica === 'Todos') return true;
 return (p.categoria || 'Geral') === categoriaVitrinePublica;
 });
 const contagem = document.getElementById('vt-contagem-produtos');
 if (contagem) {
 contagem.textContent = lista.length ? (lista.length + (lista.length === 1 ? ' item' : ' itens')) : '';
 }
 if (!lista.length) {
 containerVitrine.innerHTML = '<div class="vt-empty"><div class="vt-empty-icon">🛒</div><p>Nenhum produto nesta categoria.</p></div>';
 return;
 }
 const imgPadrao = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect fill="%2318181b" width="200" height="200"/><text x="50%" y="50%" fill="%2371717a" font-size="14" text-anchor="middle" dy=".3em">Sem foto</text></svg>');
 containerVitrine.innerHTML = lista.map(prod => {
 const urlImagem = (typeof resolverUrlFoto==='function' && prod.imagem_url) ? (resolverUrlFoto(prod.imagem_url)||imgPadrao) : (prod.imagem_url || imgPadrao);
 const cat = prod.categoria || 'Geral';
 const nomeSafe = (prod.nome || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
 const preco = parseFloat(prod.preco || 0).toFixed(2).replace('.', ',');
 const estoque = parseInt(prod.estoque, 10) || 0;
 const estoqueLbl = estoque > 0 ? (estoque + ' em estoque') : 'Consulte disponibilidade';
 return (
 '<article class="vt-card">'
 + '<div class="vt-card-img-wrap">'
 + '<span class="vt-card-cat">' + cat + '</span>'
 + '<img class="vt-card-img" src="' + urlImagem.replace(/"/g, '&quot;') + '" alt="' + (prod.nome || '').replace(/"/g, '&quot;') + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + imgPadrao + '\';">'
 + '</div>'
 + '<div class="vt-card-body">'
 + '<h3 class="vt-card-title">' + (prod.nome || '') + '</h3>'
 + '<p class="vt-card-desc">' + (prod.descricao || 'Produto disponível na oficina.') + '</p>'
 + '<div class="vt-card-foot">'
 + '<div><div class="vt-card-price">R$ ' + preco + '</div>'
 + '<div class="vt-card-stock">' + estoqueLbl + '</div></div>'
 + '<button type="button" class="vt-card-buy" onclick="abrirModalCompra(\'' + prod.id + '\',\'' + nomeSafe + '\',\'' + prod.preco + '\',\'' + estoque + '\')">Comprar</button>'
 + '</div></div></article>'
 );
 }).join('');
}

function obterTextosVitrine() {
 const d = (typeof dadosOficina === 'object' && dadosOficina) ? dadosOficina : {};
 return {
 titulo: (d.vitrine_hero_titulo || '').trim() || 'Peças e serviços para o seu veículo',
 sub: (d.vitrine_hero_sub || '').trim() || 'Escolha um produto ou agende um atendimento com a oficina.',
 nome: (d.nome || 'ALDINEICAR').trim()
 };
}

function preencherCamposTextosVitrineAdmin() {
 const t = obterTextosVitrine();
 const elT = document.getElementById('vitrineHeroTitulo');
 const elS = document.getElementById('vitrineHeroSub');
 if (elT) elT.value = (dadosOficina && dadosOficina.vitrine_hero_titulo) || t.titulo;
 if (elS) elS.value = (dadosOficina && dadosOficina.vitrine_hero_sub) || t.sub;
 atualizarHeroAdmin();
}

async function salvarTextosVitrine() {
 if (!dadosOficina) dadosOficina = {};
 const elT = document.getElementById('vitrineHeroTitulo');
 const elS = document.getElementById('vitrineHeroSub');
 dadosOficina.vitrine_hero_titulo = (elT && elT.value || '').trim();
 dadosOficina.vitrine_hero_sub = (elS && elS.value || '').trim();
 atualizarHeroAdmin();
 document.getElementById('vtTextos').style.display = 'none';
 if (typeof salvarNoBanco === 'function') await salvarNoBanco();
 if (typeof mostrarToast === 'function') mostrarToast('Textos da vitrine salvos!', 'sucesso');
 else alert('Textos salvos!');
}

function aplicarTextosVitrinePublica(oficina) {
 const d = oficina || {};
 const titulo = (d.vitrine_hero_titulo || '').trim() || 'Peças e serviços para o seu veículo';
 const sub = (d.vitrine_hero_sub || '').trim() || 'Escolha um produto ou agende um atendimento com a oficina.';
 const nome = (d.nome || 'ALDINEICAR').trim();
 const elT = document.getElementById('vt-hero-titulo');
 const elS = document.getElementById('vt-hero-sub');
 const elN = document.getElementById('vt-header-nome');
 if (elT) elT.textContent = titulo;
 if (elS) elS.textContent = sub;
 if (elN) {

 if (nome.toUpperCase().endsWith('CAR') && nome.length > 3) {
 const base = nome.slice(0, -3);
 elN.innerHTML = base + '<span>CAR</span>';
 } else {
 elN.textContent = nome;
 }
 }
}

function abrirModalOrcamentoCliente() {
 const modal = document.getElementById('modal-orcamento-cliente');
 if (typeof animAbrirModal === 'function') {
 animAbrirModal(modal, 'flex');
 } else if (modal) {
 modal.style.display = 'flex';
 modal.classList.add('aberto');
 }

 if (typeof limparFotosAgendamento === 'function') {
 try { limparFotosAgendamento(); } catch (e) {}
 }
 if (typeof carregarDatasDisponiveisCliente === 'function') {
 carregarDatasDisponiveisCliente();
 }
}

function fecharModalOrcamentoCliente() {
 if (typeof animFecharModal === 'function') {
 animFecharModal(document.getElementById('modal-orcamento-cliente'));
 } else {
 const modal = document.getElementById('modal-orcamento-cliente');
 if (modal) {
 modal.classList.remove('aberto');
 modal.style.display = 'none';
 }
 }
}

function obterServicosVitrine(fonte) {
 var d = fonte || (typeof dadosOficina !== 'undefined' ? dadosOficina : {}) || {};
 return Array.isArray(d.servicos_vitrine) ? d.servicos_vitrine : [];
}

function setModoEdicaoServicoVitrine(editando) {
 var btn = document.getElementById('btnSalvarServicoVitrine');
 var btnCancel = document.getElementById('btnCancelarEditServico');
 var idxEl = document.getElementById('servVitrineEditIdx');
 if (btn) btn.textContent = editando ? '💾 Salvar alterações' : '＋ Adicionar serviço';
 if (btnCancel) btnCancel.style.display = editando ? 'inline-flex' : 'none';
 if (!editando && idxEl) idxEl.value = '';
}

function cancelarEdicaoServicoVitrine() {
 var idxEl = document.getElementById('servVitrineEditIdx');
 if (idxEl) idxEl.value = '';
 ['servVitrineNome','servVitrinePreco','servVitrineDesc'].forEach(function(id){
 var el = document.getElementById(id); if (el) el.value = '';
 });
 limparFotoServicoVitrine();
 setModoEdicaoServicoVitrine(false);
}

function prepararEdicaoServicoVitrine(i) {
 var lista = obterServicosVitrine();
 if (i < 0 || i >= lista.length) return;
 var s = lista[i] || {};
 abrirFormServico();
 var idxEl = document.getElementById('servVitrineEditIdx');
 if (idxEl) idxEl.value = String(i);
 var n = document.getElementById('servVitrineNome'); if (n) n.value = s.nome || '';
 var p = document.getElementById('servVitrinePreco'); if (p) p.value = (s.preco != null ? s.preco : '');
 var d = document.getElementById('servVitrineDesc'); if (d) d.value = s.descricao || '';
 var foto = s.foto || s.imagem || '';
 if (foto) aplicarPreviewFotoServico(foto);
 else limparFotoServicoVitrine();
 setModoEdicaoServicoVitrine(true);

 var form = document.getElementById('servVitrineNome');
 if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderServicosVitrineAdmin() {
 var box = document.getElementById('lista-servicos-vitrine-admin');
 if (!box) return;
 var lista = obterServicosVitrine();
 if (!lista.length) { box.innerHTML = '<p class="grupo-hint">Nenhum serviço cadastrado ainda. Toque em ＋ Serviço.</p>'; return; }
 box.innerHTML = lista.map(function(s,i){
  var foto = s.foto || s.imagem || '';
  var src = foto ? (resolverUrlFoto(foto) || foto) : '';
  return '<div class="vt-card vt-cor' + (i % 4) + '">'
   + '<button type="button" class="vt-card-abrir" title="Editar" onclick="prepararEdicaoServicoVitrine('+i+')">'
   + (src ? '<img src="'+lojaEsc(src)+'" alt="" loading="lazy" onerror="window.__retryFoto&&window.__retryFoto(this)">' : '')
   + '<span class="vt-card-info"><b>' + lojaEsc(s.nome || 'Serviço') + '</b><span>' + vendaDinheiro(s.preco) + '</span></span></button>'
   + '<button type="button" class="vt-card-del" aria-label="Remover serviço" onclick="confirmarRemoverServico('+i+')">×</button></div>';
 }).join('');
}

function confirmarRemoverServico(i) {
 abrirConfirmacao('Remover este serviço da vitrine?', function() { removerServicoVitrine(i); });
}

function compartilharVitrineWhats() {
 const link = obterLinkVitrine();
 if (!link) return;
 window.open('https://wa.me/?text=' + encodeURIComponent('Conheça nossos serviços: ' + link), '_blank');
}

function abrirFormServico() {
 var f = document.getElementById('vtFormServico');
 f.style.display = '';
 f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function fecharFormServico() {
 cancelarEdicaoServicoVitrine();
 document.getElementById('vtFormServico').style.display = 'none';
}

function novoServicoVitrine() {
 cancelarEdicaoServicoVitrine();
 abrirFormServico();
}

function atualizarHeroAdmin() {
 document.getElementById('vtHeroPrevTitulo').textContent = document.getElementById('vitrineHeroTitulo').value;
 document.getElementById('vtHeroPrevSub').textContent = document.getElementById('vitrineHeroSub').value;
}

function alternarTextosVitrine() {
 var c = document.getElementById('vtTextos');
 c.style.display = c.style.display === 'none' ? '' : 'none';
}

async function adicionarServicoVitrine() {
 var nome = (document.getElementById('servVitrineNome')&&document.getElementById('servVitrineNome').value||'').trim();
 var preco = parseFloat(document.getElementById('servVitrinePreco')&&document.getElementById('servVitrinePreco').value||'0');
 var desc = (document.getElementById('servVitrineDesc')&&document.getElementById('servVitrineDesc').value||'').trim();
 var foto = (document.getElementById('servVitrineFoto')&&document.getElementById('servVitrineFoto').value||'').trim();
 var idxEl = document.getElementById('servVitrineEditIdx');
 var editIdx = idxEl && idxEl.value !== '' ? parseInt(idxEl.value, 10) : -1;
 if (!nome) { alert('Informe o nome do serviço.'); return; }
 if (!dadosOficina.servicos_vitrine) dadosOficina.servicos_vitrine = [];

 if (!isNaN(editIdx) && editIdx >= 0 && editIdx < dadosOficina.servicos_vitrine.length) {
 var atual = dadosOficina.servicos_vitrine[editIdx] || {};
 dadosOficina.servicos_vitrine[editIdx] = {
 id: atual.id || ('srv-'+Date.now()),
 nome: nome,
 preco: isNaN(preco)?0:preco,
 descricao: desc,
 foto: foto || ''
 };
 if (typeof mostrarToast==='function') mostrarToast('Serviço atualizado!','sucesso');
 } else {
 dadosOficina.servicos_vitrine.push({
 id: 'srv-'+Date.now(),
 nome: nome,
 preco: isNaN(preco)?0:preco,
 descricao: desc,
 foto: foto || ''
 });
 if (typeof mostrarToast==='function') mostrarToast('Serviço adicionado!','sucesso');
 }

 fecharFormServico();
 renderServicosVitrineAdmin();
 if (typeof salvarNoBanco==='function') await salvarNoBanco();
}

async function removerServicoVitrine(i) {
 if (!dadosOficina.servicos_vitrine) return;

 var idxEl = document.getElementById('servVitrineEditIdx');
 if (idxEl && parseInt(idxEl.value, 10) === i) cancelarEdicaoServicoVitrine();
 dadosOficina.servicos_vitrine.splice(i,1);
 renderServicosVitrineAdmin();
 if (typeof salvarNoBanco==='function') await salvarNoBanco();
}

function normalizarWhatsappNumero(v){ return String(v||'').replace(/\D/g,''); }

function normalizarInstagramUser(v){
 return String(v||'').trim().replace(/^@/,'').replace(/https?:\/\/(www\.)?instagram\.com\//i,'').replace(/\/$/,'');
}

function linkGoogleMaps(oficina){
 var d=oficina||{};
 if (d.maps_url && String(d.maps_url).trim()) return String(d.maps_url).trim();
 var end=[d.end,d.cep].filter(Boolean).join(', ');
 if (!end) return '';
 return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(end);
}

function aplicarContatosVitrinePublica(oficina){
 var d=oficina||{};
 var waNum=normalizarWhatsappNumero(d.whatsapp||d.fone||'');
 var ig=normalizarInstagramUser(d.instagram||'');
 var maps=linkGoogleMaps(d);
 var aWa=document.getElementById('vt-link-whatsapp');
 var aIg=document.getElementById('vt-link-instagram');
 var aMp=document.getElementById('vt-link-maps');
 var endTxt=document.getElementById('vt-endereco-txt');
 if (aWa){
 if (waNum){
 aWa.href='https://wa.me/55'+waNum.replace(/^55/,'');
 aWa.style.display='flex';
 var lab=aWa.querySelector('.vt-icon-label'); if(lab) lab.textContent='WhatsApp';
 } else aWa.style.display='none';
 }
 if (aIg){
 if (ig){
 aIg.href='https://instagram.com/'+ig;
 aIg.style.display='flex';
 var lab=aIg.querySelector('.vt-icon-label'); if(lab) lab.textContent='@'+ig;
 } else aIg.style.display='none';
 }
 if (aMp){
 if (maps){
 aMp.href=maps;
 aMp.style.display='flex';
 var lab=aMp.querySelector('.vt-icon-label'); if(lab) lab.textContent='Maps';
 } else aMp.style.display='none';
 }
 if (endTxt){ var end=[d.end,d.cep].filter(Boolean).join(' · '); if(end){ endTxt.textContent='📍 '+end; endTxt.style.display='block'; } else endTxt.style.display='none'; }
 var ft=document.getElementById('vt-footer-nome'); if(ft) ft.textContent=(d.nome||'ALDINEICAR');
}

function vitrineMostrarAba(aba){
 var secS=document.getElementById('vt-secao-servicos');
 var secL=document.getElementById('vt-secao-loja');
 var tabS=document.getElementById('vt-tab-servicos');
 var tabL=document.getElementById('vt-tab-loja');
 var isLoja=aba==='loja';
 if(secS) secS.style.display=isLoja?'none':'block';
 if(secL) secL.style.display=isLoja?'block':'none';
 if(tabS) tabS.classList.toggle('active',!isLoja);
 if(tabL) tabL.classList.toggle('active',isLoja);
 if(isLoja && typeof renderVitrinePublicaFiltrada==='function'){ try{ renderVitrinePublicaFiltrada(); }catch(e){} }
}

function renderServicosVitrinePublica(lista){
 var box=document.getElementById('vitrine-servicos-lista');
 var cont=document.getElementById('vt-contagem-servicos');
 if(!box) return;
 var items=Array.isArray(lista)?lista:[];
 if(cont) cont.textContent=items.length?(items.length+' serviço'+(items.length>1?'s':'')):'';
 if(!items.length){
 box.innerHTML='<div class="vt-empty"><div class="vt-empty-icon">🔧</div><p>Serviços em atualização. Use Agendar e descreva o que precisa.</p></div>';
 return;
 }
 box.innerHTML=items.map(function(s){
 var preco=parseFloat(s.preco)||0;
 var id=String(s.id||s.nome||'').replace(/'/g,"\\'");
 var foto=s.foto||s.imagem||'';
 var nomeEsc=(s.nome||'Serviço').replace(/"/g,'&quot;');
 var imgHtml = htmlImgServicoPublico(foto, nomeEsc);
 return '<article class="vt-servico-card">'
 + imgHtml
 + '<div class="vt-servico-body">'
 + '<h3 class="vt-servico-titulo">'+(s.nome||'Serviço')+'</h3>'
 + (s.descricao?'<p class="vt-servico-desc">'+s.descricao+'</p>':'')
 + '<div class="vt-servico-foot"><div class="vt-servico-preco">R$ '+preco.toFixed(2).replace('.',',')+'</div>'
 + '<button type="button" class="vt-servico-btn" onclick="agendarServicoVitrine(\''+id+'\')">Agendar</button></div>'
 + '</div></article>';
 }).join('');
}

function agendarServicoVitrine(servId){
 if(typeof abrirModalOrcamentoCliente==='function') abrirModalOrcamentoCliente();
 setTimeout(function(){
 var sel=document.getElementById('cliOrcServico'); if(!sel) return;
 for(var i=0;i<sel.options.length;i++){ if(sel.options[i].value===String(servId)){ sel.selectedIndex=i; onCliOrcServicoChange(); break; } }
 },250);
}

function preencherSelectServicosCliente(lista){
 var sel=document.getElementById('cliOrcServico'); if(!sel) return;
 var items=Array.isArray(lista)?lista:[];
 if(!items.length){ sel.innerHTML='<option value="">Outro / descrever abaixo</option>'; return; }
 sel.innerHTML='<option value="">Selecione o serviço</option>'+items.map(function(s){
 var preco=parseFloat(s.preco)||0; var id=s.id||s.nome;
 return '<option value="'+String(id).replace(/"/g,'&quot;')+'" data-nome="'+String(s.nome||'').replace(/"/g,'&quot;')+'" data-preco="'+preco+'">'+(s.nome||'Serviço')+' — R$ '+preco.toFixed(2).replace('.',',')+'</option>';
 }).join('')+'<option value="outro" data-nome="Outro" data-preco="0">Outro / descrever abaixo</option>';
}

function onCliOrcServicoChange(){
 var sel=document.getElementById('cliOrcServico'); var precoEl=document.getElementById('cliOrcServicoPreco');
 if(!sel||!precoEl) return;
 var opt=sel.options[sel.selectedIndex];
 if(!opt||!opt.value||opt.value==='outro'){ precoEl.textContent=''; return; }
 var preco=parseFloat(opt.getAttribute('data-preco')||'0')||0;
 precoEl.textContent=preco>0?('Valor de referência: R$ '+preco.toFixed(2).replace('.',',')):'';
}

async function carregarDadosOficinaVitrine(idOficina){
 try{
 var res=await supabaseClient.from('user_data').select('dados_oficina').eq('user_id',idOficina).maybeSingle();
 if(res.error) throw res.error;
 var of=(res.data&&res.data.dados_oficina)?res.data.dados_oficina:{};
 window.__oficinaVitrineCache=of;
 if(typeof aplicarTextosVitrinePublica==='function') aplicarTextosVitrinePublica(of);
 aplicarContatosVitrinePublica(of);
 renderServicosVitrinePublica(obterServicosVitrine(of));
 preencherSelectServicosCliente(obterServicosVitrine(of));
 return of;
 }catch(e){ console.warn(e); renderServicosVitrinePublica([]); preencherSelectServicosCliente([]); return {}; }
}

async function chamarEdgeVitrine(url, body) {
  var headers = { 'Content-Type': 'application/json' };
  try {
    if (typeof supabaseKey === 'string' && supabaseKey) {
      headers['Authorization'] = 'Bearer ' + supabaseKey;
      headers['apikey'] = supabaseKey;
    }
  } catch (e) {}
  var res = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body || {}) });
  var json = await res.json().catch(function() { return {}; });
  if (!res.ok) throw new Error(json.error || json.message || ('HTTP ' + res.status));
  return json;
}

async function buscarDadosVitrinePublica(officeId) {
  return chamarEdgeVitrine(VITRINE_PUBLICA_URL, { office_id: officeId });
}

async function enviarAgendamentoPublicoEdge(payload) {
  return chamarEdgeVitrine(VITRINE_AGENDAR_URL, payload);
}

/** Bloqueia toda a vitrine pública (serviços, loja, agendar) */
function mostrarVitrinePublicaFechada(oficina) {
  try {
    window.__vitrinePublicaFechada = true;
    var nome = (oficina && (oficina.nome || oficina.nome_fantasia)) || 'Oficina';

    // esconde seções de conteúdo
    var serv = document.getElementById('vt-secao-servicos');
    var loja = document.getElementById('vt-secao-loja');
    var tabs = document.querySelector('.vt-tabs');
    var hero = document.querySelector('.vt-hero');
    var contatos = document.getElementById('vt-contatos');
    var endTxt = document.getElementById('vt-endereco-txt');
    var btnAgendaHeader = document.querySelector('.vt-header .vt-btn-agenda');

    if (serv) serv.style.display = 'none';
    if (loja) loja.style.display = 'none';
    if (tabs) tabs.style.display = 'none';
    if (hero) hero.style.display = 'none';
    if (contatos) contatos.style.display = 'none';
    if (endTxt) endTxt.style.display = 'none';
    if (btnAgendaHeader) btnAgendaHeader.style.display = 'none';

    // esconde modal agendamento se aberto
    var modal = document.getElementById('modal-orcamento-cliente');
    if (modal) modal.style.display = 'none';

    // painel único de fechado
    var root = document.getElementById('visao-cliente-externo');
    var painel = document.getElementById('vt-painel-fechada');
    if (!painel && root) {
      painel = document.createElement('div');
      painel.id = 'vt-painel-fechada';
      painel.className = 'vt-painel-fechada';
      root.appendChild(painel);
    }
    if (painel) {
      painel.style.display = 'flex';
      painel.innerHTML =
        '<div class="vt-fechada-card">'
        + '<div style="font-size:48px;margin-bottom:12px;">🔒</div>'
        + '<h2>Vitrine fechada</h2>'
        + '<p><strong>' + String(nome).replace(/</g,'') + '</strong> não está recebendo visitas na vitrine no momento.</p>'
        + '<p style="font-size:13px;color:#a1a1aa;">Serviços, loja e agendamentos estão indisponíveis.</p>'
        + '</div>';
    }

    var containerVitrine = document.getElementById('vitrine-publica-cliente');
    if (containerVitrine) containerVitrine.innerHTML = '';
    var listaServ = document.getElementById('vitrine-servicos-lista');
    if (listaServ) listaServ.innerHTML = '';
    var filtros = document.getElementById('filtros-vitrine-publica');
    if (filtros) filtros.innerHTML = '';
  } catch (e) {
    console.warn('mostrarVitrinePublicaFechada', e);
  }
}

function liberarVitrinePublicaUI() {
  window.__vitrinePublicaFechada = false;
  var painel = document.getElementById('vt-painel-fechada');
  if (painel) painel.style.display = 'none';
  var serv = document.getElementById('vt-secao-servicos');
  var tabs = document.querySelector('.vt-tabs');
  var hero = document.querySelector('.vt-hero');
  var btnAgendaHeader = document.querySelector('.vt-header .vt-btn-agenda');
  if (serv) serv.style.display = '';
  if (tabs) tabs.style.display = '';
  if (hero) hero.style.display = '';
  if (btnAgendaHeader) btnAgendaHeader.style.display = '';
}

/* exportações globais */
window.mostrarVitrinePublicaFechada = mostrarVitrinePublicaFechada;
window.liberarVitrinePublicaUI = liberarVitrinePublicaUI;
