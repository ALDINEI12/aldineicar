/* ======================================================================
   Revisões (só no ramo Mecânica). Dados na tabela "revisoes", que só o
   dono da oficina enxerga (ver supabase/sql/revisoes.sql).
   ====================================================================== */
let revLista = [];
let revBusca = '';

/* prazos sugeridos [km, meses]: o mecânico ajusta conforme o carro */
const REV_SERVICOS = {
 'Troca de óleo': [5000, 6], 'Filtros': [10000, 12], 'Freios': [20000, 12], 'Correia dentada': [50000, 36],
 'Bateria': [0, 24], 'Fluido de freio': [20000, 24], 'Arrefecimento': [30000, 24], 'Alinhamento': [10000, 6], 'Outro': [0, 6]
};

function revHoje() { return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function revDataBR(d) { return d ? d.split('-').reverse().join('/') : ''; }
function revKm(k) { return k ? Number(k).toLocaleString('pt-BR') + ' km' : ''; }
function revPlaca(p) { return String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function revDias(d) { return Math.round((new Date(d + 'T12:00') - new Date(revHoje() + 'T12:00')) / 86400000); }
function revVal(id) { return document.getElementById(id).value.trim(); }
function revCaixa() { return document.getElementById('revConteudo'); }

function revTopo(titulo, botao) {
 return '<div class="page-head"><div class="page-head-text"><h2>' + titulo + '</h2></div>' + botao + '</div>';
}
const REV_VOLTAR = '<button type="button" class="rv-sec" onclick="desenharRevisoes()">‹ Voltar</button>';

async function abrirRevisoes() {
 revCaixa().innerHTML = revTopo('Revisões', '') + '<p>Carregando...</p>';
 const { data, error } = await supabaseClient.from('revisoes').select('*').eq('user_id', usuarioAtualId).order('data', { ascending: false });
 if (error) {
  console.error(error);
  revCaixa().innerHTML = revTopo('Revisões', '<button type="button" class="rv-sec" onclick="abrirRevisoes()">Tentar de novo</button>')
   + '<div class="rv-card">Não foi possível carregar as revisões.<small>Erro: ' + lojaEsc([error.code, error.message].filter(Boolean).join(' - ')) + '</small></div>';
  return;
 }
 revLista = data || [];
 desenharRevisoes();
}

/* último registro de cada serviço em cada placa: é ele que define o próximo aviso */
function revUltimos() {
 const vistos = {};
 return revLista.filter(function(r) {
  const chave = r.placa + '|' + r.servico;
  if (vistos[chave]) return false;
  vistos[chave] = true;
  return true;
 });
}

function revLinha(r, avisar) {
 const dias = r.prox_data ? revDias(r.prox_data) : null;
 const quando = dias === null ? '' : dias < 0 ? 'há ' + (-dias) + ' dias' : dias === 0 ? 'hoje' : 'em ' + dias + ' dias';
 return '<div class="rv-item"><button type="button" class="rv-abrir" onclick="revHistorico(\'' + lojaEsc(r.placa) + '\')"><b>' + lojaEsc((r.carro || 'Carro') + ' · ' + r.placa) + '</b>'
  + '<small>' + lojaEsc([r.servico, r.cliente, quando].filter(Boolean).join(' · ')) + '</small></button>'
  + (avisar ? '<button type="button" class="rv-avisar" onclick="revAvisar(\'' + lojaEsc(r.id) + '\')">Avisar</button>' : '') + '</div>';
}

function desenharRevisoes() {
 revCaixa().innerHTML = revTopo('Revisões', '<button type="button" class="btn-page-action" onclick="revFormulario()">＋ Registrar</button>')
  + '<input type="search" id="revBusca" placeholder="Buscar por placa, carro ou cliente" aria-label="Buscar" oninput="revBusca=this.value;desenharListaRevisoes()">'
  + '<div id="revListas" class="rv-grade"></div>';
 document.getElementById('revBusca').value = revBusca;
 desenharListaRevisoes();
}

function desenharListaRevisoes() {
 const termo = revBusca.trim().toLowerCase();
 const ultimos = revUltimos().filter(function(r) { return [r.placa, r.carro, r.cliente].join(' ').toLowerCase().includes(termo); })
  .sort(function(a, b) { return String(a.prox_data || '9999').localeCompare(String(b.prox_data || '9999')); });
 const bloco = function(titulo, lista, cor, avisar) {
  return '<div class="rv-card"><h3 class="' + cor + '">' + titulo + ' (' + lista.length + ')</h3>'
   + (lista.map(function(r) { return revLinha(r, avisar); }).join('') || '<small>Nada aqui.</small>') + '</div>';
 };
 const vencidas = ultimos.filter(function(r) { return r.prox_data && revDias(r.prox_data) < 0; });
 const proximas = ultimos.filter(function(r) { return r.prox_data && revDias(r.prox_data) >= 0 && revDias(r.prox_data) <= 30; });
 const emDia = ultimos.filter(function(r) { return vencidas.indexOf(r) < 0 && proximas.indexOf(r) < 0; });
 document.getElementById('revListas').innerHTML = bloco('Vencidas', vencidas, 'rv-vermelho', true)
  + bloco('Próximos 30 dias', proximas, 'rv-amarelo', true) + bloco('Em dia', emDia, '', false);
}

function revFormulario(placa) {
 const campo = function(id, rotulo, extra) { return '<label>' + rotulo + '<input id="' + id + '" ' + (extra || '') + '></label>'; };
 revCaixa().innerHTML = revTopo('Registrar', REV_VOLTAR) + '<div class="rv-card rv-form">'
  + campo('revPlacaIn', 'Placa', 'maxlength="8" autocomplete="off" onchange="revPreencher()"')
  + campo('revCarro', 'Carro (marca, modelo, ano)')
  + campo('revCliente', 'Cliente')
  + campo('revFone', 'WhatsApp com DDD', 'type="tel"')
  + '<label>Serviço<select id="revServico" onchange="revSugerir()">' + Object.keys(REV_SERVICOS).map(function(s) { return '<option>' + s + '</option>'; }).join('') + '</select></label>'
  + campo('revOutro', 'Nome do serviço (se for "Outro")')
  + campo('revData', 'Data', 'type="date" onchange="revSugerir()"')
  + campo('revKmAtual', 'Km atual', 'type="number" min="0" onchange="revSugerir()"')
  + campo('revProxKm', 'Próxima em km', 'type="number" min="0"')
  + campo('revProxData', 'Próxima na data', 'type="date"')
  + '<button type="button" class="btn-page-action rv-largo" id="revSalvarBtn" onclick="revSalvar()">Salvar</button></div>';
 document.getElementById('revData').value = revHoje();
 if (placa) { document.getElementById('revPlacaIn').value = placa; revPreencher(); }
 revSugerir();
}

function revPreencher() {
 const placa = revPlaca(revVal('revPlacaIn'));
 const r = revLista.find(function(x) { return x.placa === placa; });
 if (!r) return;
 document.getElementById('revCarro').value = r.carro || '';
 document.getElementById('revCliente').value = r.cliente || '';
 document.getElementById('revFone').value = r.telefone || '';
}

function revSugerir() {
 const prazo = REV_SERVICOS[revVal('revServico')] || [0, 6];
 const km = parseInt(revVal('revKmAtual'), 10) || 0;
 document.getElementById('revProxKm').value = km && prazo[0] ? km + prazo[0] : '';
 const d = new Date((revVal('revData') || revHoje()) + 'T12:00');
 const dia = d.getDate();
 d.setMonth(d.getMonth() + prazo[1]);
 if (d.getDate() !== dia) d.setDate(0);   // ex.: 31/08 + 6 meses = último dia de fevereiro
 document.getElementById('revProxData').value = d.toISOString().slice(0, 10);
}

async function revSalvar() {
 const placa = revPlaca(revVal('revPlacaIn'));
 const servico = revVal('revServico') === 'Outro' ? revVal('revOutro') : revVal('revServico');
 if (placa.length !== 7) { mostrarToast('Informe a placa com 7 letras e números.', 'aviso'); return; }
 if (!servico || !revVal('revData')) { mostrarToast('Informe o serviço e a data.', 'aviso'); return; }
 const botao = document.getElementById('revSalvarBtn');
 botao.disabled = true;
 const { error } = await supabaseClient.from('revisoes').insert({
  user_id: usuarioAtualId, placa: placa, carro: revVal('revCarro'), cliente: revVal('revCliente'), telefone: revVal('revFone'),
  servico: servico, data: revVal('revData'), km: parseInt(revVal('revKmAtual'), 10) || null,
  prox_km: parseInt(revVal('revProxKm'), 10) || null, prox_data: revVal('revProxData') || null
 });
 if (error) {
  console.error(error);
  botao.disabled = false;
  mostrarToast('Não foi possível salvar.', 'erro');
  return;
 }
 mostrarToast('Revisão registrada!', 'sucesso');
 revBusca = '';
 abrirRevisoes();
}

function revHistorico(placa) {
 const itens = revLista.filter(function(r) { return r.placa === placa; });
 if (!itens.length) { desenharRevisoes(); return; }
 revCaixa().innerHTML = revTopo('Histórico', REV_VOLTAR)
  + '<div class="rv-card"><h3>' + lojaEsc(itens[0].carro || 'Carro') + '</h3><small>' + lojaEsc([placa, itens[0].cliente].filter(Boolean).join(' · ')) + '</small></div>'
  + '<div class="rv-card">' + itens.map(function(r) {
   const prox = [revKm(r.prox_km), revDataBR(r.prox_data)].filter(Boolean).join(' ou ');
   return '<div class="rv-item"><div class="rv-abrir"><b>' + lojaEsc(r.servico) + '</b><small>' + lojaEsc([revDataBR(r.data), revKm(r.km)].filter(Boolean).join(' · '))
    + (prox ? '<br>Próxima: ' + lojaEsc(prox) : '') + '</small></div>'
    + '<button type="button" class="rv-sec" aria-label="Excluir" onclick="revExcluir(\'' + lojaEsc(r.id) + '\')">🗑️</button></div>';
  }).join('') + '</div>'
  + '<button type="button" class="btn-page-action rv-largo" onclick="revFormulario(\'' + lojaEsc(placa) + '\')">＋ Novo serviço neste carro</button>';
}

function revExcluir(id) {
 const r = revLista.find(function(x) { return String(x.id) === String(id); });
 if (!r) return;
 abrirConfirmacao('Excluir este registro de revisão?', async function() {
  const { error } = await supabaseClient.from('revisoes').delete().eq('id', r.id);
  if (error) { mostrarToast('Não foi possível excluir.', 'erro'); return; }
  revLista = revLista.filter(function(x) { return x !== r; });
  revHistorico(r.placa);
 });
}

function revAvisar(id) {
 const r = revLista.find(function(x) { return String(x.id) === String(id); });
 if (!r) return;
 let fone = String(r.telefone || '').replace(/\D/g, '');
 if (fone && fone.length <= 11) fone = '55' + fone;
 const texto = 'Olá' + (r.cliente ? ', ' + r.cliente : '') + '! Aqui é da ' + (dadosOficina.nome || 'oficina') + '. A revisão de '
  + r.servico.toLowerCase() + ' do seu ' + (r.carro || 'carro') + ' (placa ' + r.placa + ') está prevista para ' + revDataBR(r.prox_data) + '. Quer agendar?';
 window.open('https://wa.me/' + fone + '?text=' + encodeURIComponent(texto), '_blank');
}
