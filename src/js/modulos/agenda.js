/* ======================================================================
   Agenda, calendário, disponibilidade e alarmes
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function isRegistroAgendamento(item) {
 if (!item) return false;
 return item.tipo_registro === 'AGENDAMENTO' || !!(item.agendamento && item.agendamento.data);
}

function isAgendamentoConcluido(item) {
 if (!isRegistroAgendamento(item)) return false;
 var st = String(item.status || '').trim().toLowerCase();
 return st === 'concluído' || st === 'concluido' || st === 'pago';
}

function valorServicoAgenda(item) {
 if (!item) return 0;
 let v = item.totalCobrado;
 if (v === undefined || v === null || v === '' || parseFloat(v) === 0) {
 v = item.servico_preco;
 }
 if (v === undefined || v === null || v === '') v = 0;
 if (typeof v === 'string') v = parseFloat(v.replace('R$', '').replace(/\./g, '').replace(',', '.').trim()) || 0;
 return parseFloat(v) || 0;
}

function dashAtalhoAgendamento() {
  try {
    if (typeof mostrarAba === 'function') mostrarAba('agenda');
    setTimeout(function() {
      try {
        if (typeof abrirModalNovoAgendamento === 'function') abrirModalNovoAgendamento();
      } catch (e) { console.warn(e); }
    }, 300);
  } catch (e) { console.warn(e); }
}

function dashAgendaIrParaDia(n) {
  window.__dashAgendaOffset = Math.max(0, Math.min(3, parseInt(n, 10) || 0));
  try {
    if (typeof renderDashboard === 'function') renderDashboard();
  } catch (e1) {
    try { if (typeof atualizarDashMobileUI === 'function') atualizarDashMobileUI({ totalFatOrc:0, totalServicos:0, totalVendas:0 }, null, null); } catch (e2) {}
  }
}

function dashAgendaMudarDia(delta) {
  var cur = typeof window.__dashAgendaOffset === 'number' ? window.__dashAgendaOffset : 0;
  dashAgendaIrParaDia(cur + (parseInt(delta, 10) || 0));
}

function dashAgendaSetupSwipe() {
  var box = document.getElementById('dashAgendaHoje');
  if (!box || box.__swipeBound) return;
  box.__swipeBound = true;
  var startX = 0;
  box.addEventListener('touchstart', function(ev) {
    if (ev.touches && ev.touches[0]) startX = ev.touches[0].clientX;
  }, { passive: true });
  box.addEventListener('touchend', function(ev) {
    if (!ev.changedTouches || !ev.changedTouches[0]) return;
    var dx = ev.changedTouches[0].clientX - startX;
    if (Math.abs(dx) < 50) return;
    if (dx < 0) dashAgendaMudarDia(1);  // deslizou p/ esquerda = próximo dia
    else dashAgendaMudarDia(-1);       // direita = dia anterior
  }, { passive: true });
}

function obterDisponibilidadePadrao() {
 return {
 diasSemana: { '0': false, '1': true, '2': true, '3': true, '4': true, '5': true, '6': false },
 horarios: HORARIOS_PADRAO_AGENDA.slice(),
 bloqueados: [], bloqueios: []
 };
}

function obterDisponibilidadeOficina(fonte) {
 const base = obterDisponibilidadePadrao();
 const src = fonte || (typeof dadosOficina !== 'undefined' ? dadosOficina : null);
 if (!src || !src.disponibilidade) return base;
 const d = src.disponibilidade;
 return {
 diasSemana: Object.assign({}, base.diasSemana, d.diasSemana || {}),
 horarios: Array.isArray(d.horarios) && d.horarios.length ? d.horarios.slice() : base.horarios,
 bloqueados: Array.isArray(d.bloqueados) ? d.bloqueados.slice() : [],
    bloqueios: Array.isArray(d.bloqueios) ? d.bloqueios.slice() : []
 };
}

function dataISO(d) {
 const y = d.getFullYear();
 const m = String(d.getMonth() + 1).padStart(2, '0');
 const day = String(d.getDate()).padStart(2, '0');
 return y + '-' + m + '-' + day;
}

function diaEstaDisponivel(isoDate, disp) {
 if (!isoDate || !disp) return false;
 if ((disp.bloqueados || []).includes(isoDate)) return false;
 const dt = new Date(isoDate + 'T12:00:00');
 if (isNaN(dt.getTime())) return false;
 const wd = String(dt.getDay());
 return !!(disp.diasSemana && disp.diasSemana[wd]);
}

function listarProximasDatasDisponiveis(disp, diasFrente) {
 const out = [];
 const hoje = new Date();
 hoje.setHours(0, 0, 0, 0);
 const limite = diasFrente || 60;
 for (let i = 0; i <= limite && out.length < 40; i++) {
 const d = new Date(hoje);
 d.setDate(hoje.getDate() + i);
 const iso = dataISO(d);
 if (diaEstaDisponivel(iso, disp)) out.push(iso);
 }
 return out;
}

function renderPainelDisponibilidade() {
 const boxDias = document.getElementById('disp-dias-semana');
 const boxHoras = document.getElementById('disp-horarios');
 const boxBloq = document.getElementById('disp-lista-bloqueados');
 if (!boxDias || !boxHoras) return;

 const disp = obterDisponibilidadeOficina();
 if (!dadosOficina.disponibilidade) dadosOficina.disponibilidade = disp;

 boxDias.innerHTML = '';
 for (let i = 0; i < 7; i++) {
 const on = !!(disp.diasSemana && disp.diasSemana[String(i)]);
 const btn = document.createElement('button');
 btn.type = 'button';
 btn.textContent = NOMES_DIA_AGENDA[i];
 btn.style.cssText = 'padding:10px 14px;border-radius:10px;border:1px solid ' + (on ? '#10b981' : '#e2e8f0') +
 ';background:' + (on ? '#d1fae5' : '#f8fafc') + ';color:' + (on ? '#065f46' : '#64748b') +
 ';font-weight:700;font-size:13px;cursor:pointer;';
 btn.onclick = (function(dia) {
 return function() {
 const d = obterDisponibilidadeOficina();
 d.diasSemana[String(dia)] = !d.diasSemana[String(dia)];
 dadosOficina.disponibilidade = d;
 renderPainelDisponibilidade();
 };
 })(i);
 boxDias.appendChild(btn);
 }

 boxHoras.innerHTML = '';
 HORARIOS_PADRAO_AGENDA.forEach(function(h) {
 const on = (disp.horarios || []).indexOf(h) >= 0;
 const btn = document.createElement('button');
 btn.type = 'button';
 btn.textContent = h;
 btn.style.cssText = 'padding:8px 12px;border-radius:8px;border:1px solid ' + (on ? '#3b82f6' : '#e2e8f0') +
 ';background:' + (on ? '#dbeafe' : '#f8fafc') + ';color:' + (on ? '#1d4ed8' : '#64748b') +
 ';font-weight:700;font-size:12px;cursor:pointer;';
 btn.onclick = (function(hora) {
 return function() {
 const d = obterDisponibilidadeOficina();
 const idx = d.horarios.indexOf(hora);
 if (idx >= 0) d.horarios.splice(idx, 1);
 else d.horarios.push(hora);
 d.horarios.sort();
 dadosOficina.disponibilidade = d;
 renderPainelDisponibilidade();
 };
 })(h);
 boxHoras.appendChild(btn);
 });

 if (boxBloq) {
 const lista = (disp.bloqueados || []).slice().sort();
 if (lista.length === 0) {
 boxBloq.innerHTML = '<span style="font-size:12px;color:#94a3b8;">Nenhuma data bloqueada.</span>';
 } else {
 boxBloq.innerHTML = lista.map(function(iso) {
 return '<span style="display:inline-flex;align-items:center;gap:6px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;padding:6px 10px;border-radius:20px;font-size:12px;font-weight:700;">'
 + formatarDataBR_ISO(iso)
 + ' <button type="button" onclick="desbloquearDataDisponibilidade(\'' + iso + '\')" style="border:none;background:transparent;color:#b91c1c;cursor:pointer;font-weight:800;">✕</button></span>';
 }).join('');
 }
 }
}

function bloquearDataDisponibilidade() {
 const input = document.getElementById('disp-data-bloquear');
 if (!input || !input.value) {
 alert('Escolha uma data para bloquear.');
 return;
 }
 const d = obterDisponibilidadeOficina();
 if (d.bloqueados.indexOf(input.value) < 0) d.bloqueados.push(input.value);
 d.bloqueados.sort();
 dadosOficina.disponibilidade = d;
 input.value = '';
 renderPainelDisponibilidade();
}

function desbloquearDataDisponibilidade(iso) {
 const d = obterDisponibilidadeOficina();
 d.bloqueados = (d.bloqueados || []).filter(function(x) { return x !== iso; });
 dadosOficina.disponibilidade = d;
 renderPainelDisponibilidade();
}

async function salvarDisponibilidadeAgenda() {
 if (!dadosOficina.disponibilidade) {
 dadosOficina.disponibilidade = obterDisponibilidadePadrao();
 }
 try {
 if (typeof salvarNoBanco === 'function') await salvarNoBanco();
 if (typeof mostrarToast === 'function') mostrarToast('Disponibilidade salva!', 'sucesso');
 else alert('Disponibilidade salva!');
 } catch (e) {
 alert('Erro ao salvar: ' + (e.message || e));
 }
}

function calGarantirMes() {
 if (!calMesRef || isNaN(calMesRef.getTime())) {
 const h = new Date();
 calMesRef = new Date(h.getFullYear(), h.getMonth(), 1);
 }
}

function calMudarMes(delta) {
 calGarantirMes();
 calMesRef = new Date(calMesRef.getFullYear(), calMesRef.getMonth() + delta, 1);
 calDiaSelecionado = null;
 renderAgenda();
}

function calIrHoje() {
 const h = new Date();
 calMesRef = new Date(h.getFullYear(), h.getMonth(), 1);
 calDiaSelecionado = _hojeISO();
 renderAgenda();
}

function calSelecionarDia(iso) {
 calDiaSelecionado = iso;
 try { if (iso && iso >= _hojeISO()) setTimeout(function() { abrirMiniOrcamentosAgenda(iso); }, 50); } catch (e) {}

 if (iso && iso.length >= 7) {
 const y = parseInt(iso.slice(0, 4), 10);
 const m = parseInt(iso.slice(5, 7), 10) - 1;
 calGarantirMes();
 if (calMesRef.getFullYear() !== y || calMesRef.getMonth() !== m) {
 calMesRef = new Date(y, m, 1);
 }
 }
 renderAgenda();
}

function filtrarAgenda(status) {

 filtrarAgendaUnificado(status === 'todos' ? 'todos' : status);
}

function filtrarAgendaPeriodo(periodo) {
 filtrarAgendaUnificado(periodo);
}

function filtrarAgendaUnificado(chave) {

 const periodos = ['hoje', 'semana', 'atrasados'];
 if (chave === 'todos') {
 filtroAgendaAtual = 'todos';
 filtroPeriodoAgenda = 'todos';
 } else if (periodos.includes(chave)) {
 filtroPeriodoAgenda = chave;
 filtroAgendaAtual = 'todos';
 if (chave === 'hoje') calIrHoje();
 } else {
 filtroAgendaAtual = chave;
 filtroPeriodoAgenda = 'todos';
 }
 document.querySelectorAll('.agenda-chip').forEach(b => b.classList.remove('active'));
 const btn = document.getElementById('f-ag-' + chave);
 if (btn) btn.classList.add('active');
 renderAgenda();
}

function _hojeISO() {
 const h = new Date();
 return h.getFullYear() + '-' + String(h.getMonth()+1).padStart(2,'0') + '-' + String(h.getDate()).padStart(2,'0');
}

function _inicioSemanaISO() {
 const h = new Date();
 const dia = h.getDay();
 const diff = dia === 0 ? -6 : 1 - dia;
 const seg = new Date(h);
 seg.setDate(h.getDate() + diff);
 return dataISO(seg);
}

function _fimSemanaISO() {
 const ini = new Date(_inicioSemanaISO() + 'T12:00:00');
 ini.setDate(ini.getDate() + 6);
 return dataISO(ini);
}

function _agendamentoEstaAtrasado(item) {
 const ag = item.agendamento || {};
 if (!ag.data) return false;
 const st = item.status || '';
 if (st === 'Concluído' || st === 'Cancelado') return false;
 const hoje = _hojeISO();
 if (ag.data < hoje) return true;
 if (ag.data === hoje && ag.hora) {
 const agora = new Date();
 const parts = String(ag.hora).split(':');
 const hh = parseInt(parts[0], 10);
 const mm = parseInt(parts[1] || '0', 10);
 if (!isNaN(hh) && (agora.getHours() > hh || (agora.getHours() === hh && agora.getMinutes() > mm))) return true;
 }
 return false;
}

function _agendamentoEHoje(item) {
 const ag = item.agendamento || {};
 return ag.data === _hojeISO();
}

function coletarAgendamentos() {
 const lista = Array.isArray(historico) ? historico : [];
 const out = [];
 lista.forEach((item, idx) => {
 if (item.tipo_registro === 'AGENDAMENTO' || (item.agendamento && item.agendamento.data)) {
 out.push({ item, idx });
 }
 });
 out.sort((a, b) => {
 const da = ((a.item.agendamento && a.item.agendamento.data) || '') + ((a.item.agendamento && a.item.agendamento.hora) || '');
 const db = ((b.item.agendamento && b.item.agendamento.data) || '') + ((b.item.agendamento && b.item.agendamento.hora) || '');
 return da.localeCompare(db);
 });
 return out;
}

function formatarDataBR_ISO(iso) {
 if (!iso) return '--/--/----';
 const p = String(iso).split('-');
 if (p.length !== 3) return iso;
 return p[2] + '/' + p[1] + '/' + p[0];
}

function renderAgendaContadores(todos) {

 renderCalResumo(todos);
 renderCalFiltros(todos);
}

function renderCalFiltros(todos) {
 calGarantirMes();
 const prefix = calMesRef.getFullYear() + '-' + String(calMesRef.getMonth() + 1).padStart(2, '0');
 const cont = { total: 0, pend: 0, conc: 0, canc: 0 };
 (todos || []).forEach(function(o) {
 const d = (o.item.agendamento || {}).data || '';
 if (!d.startsWith(prefix)) return;
 cont.total++;
 const st = o.item.status || 'Agendado';
 if (st === 'Concluído') cont.conc++;
 else if (st === 'Cancelado') cont.canc++;
 else cont.pend++;
 });
 const alvo = document.getElementById('cal-kpi-total');
 const box = alvo ? alvo.parentNode : null;
 if (!box) return;
 const atual = window.__calFoco || '';
 [['total','cal-kpi-total','Todos'],['pend','cal-kpi-pend','Pendentes'],['conc','cal-kpi-conc','Concluídos'],['canc','cal-kpi-canc','Cancelados']].forEach(function(f) {
 const el = document.getElementById(f[1]);
 if (!el) return;
 const card = el.closest('button') || el.closest('.cal-kpi') || el.parentNode;
 card.classList.add('cal-kpi-btn');
 card.classList.toggle('cal-kpi-foco', atual === f[0]);
 if (card.dataset.focoLigado) return;
 card.dataset.focoLigado = '1';
 card.setAttribute('role', 'button');
 card.addEventListener('click', function() {
 window.__calFoco = (window.__calFoco === f[0]) ? '' : f[0];
 if (typeof renderAgenda === 'function') renderAgenda();
 });
 });
}

function calCelulaFoco(nPend, nConc, nCanc, nTotal) {
 const f = window.__calFoco || '';
 if (!f) return '';
 if (f === 'total') return nTotal > 0 ? ' cal-foco-todos' : '';
 if (f === 'pend') return nPend > 0 ? ' cal-foco-pend' : '';
 if (f === 'conc') return nConc > 0 ? ' cal-foco-conc' : '';
 if (f === 'canc') return nCanc > 0 ? ' cal-foco-canc' : '';
 return '';
}

function renderCalResumo(todos) {
 calGarantirMes();
 const y = calMesRef.getFullYear();
 const m = calMesRef.getMonth();
 const prefix = y + '-' + String(m + 1).padStart(2, '0');
 let total = 0, pend = 0, conc = 0, canc = 0;
 todos.forEach(({ item }) => {
 const d = (item.agendamento || {}).data || '';
 if (!d.startsWith(prefix)) return;
 total++;
 const st = item.status || 'Agendado';
 if (st === 'Concluído') conc++;
 else if (st === 'Cancelado') canc++;
 else pend++;
 });
 const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
 set('cal-kpi-total', total);
 set('cal-kpi-pend', pend);
 set('cal-kpi-conc', conc);
 set('cal-kpi-canc', canc);
}

function agruparAgendamentosPorDia(todos) {
 const map = {};
 todos.forEach(({ item, idx }) => {
 const d = (item.agendamento || {}).data || '';
 if (!d) return;
 if (!map[d]) map[d] = [];
 map[d].push({ item, idx });
 });
 return map;
}

function renderCalGrid(todos) {
 if (typeof calGarantirEstilos === "function") calGarantirEstilos();
 if (typeof calGarantirEstilosCarga === "function") calGarantirEstilosCarga();
 const cargaMapa = calCargaPorDia(todos);
 if (!document.getElementById('cal-legenda') && document.getElementById('cal-grid')) {
 const lg = document.createElement('div');
 lg.id = 'cal-legenda';
 lg.innerHTML = '<span>menos</span><i></i><i class="lg-1"></i><i class="lg-2"></i><i class="lg-3"></i><span>mais</span>';
 document.getElementById('cal-grid').parentNode.insertBefore(lg, document.getElementById('cal-grid'));
 }
 const grid = document.getElementById('cal-grid');
 const label = document.getElementById('cal-mes-label');
 if (!grid) return;
 calGarantirMes();
 const y = calMesRef.getFullYear();
 const m = calMesRef.getMonth();
 if (label) label.textContent = NOMES_MES_AGENDA[m] + ' ' + y;

 const porDia = agruparAgendamentosPorDia(todos);
 const primeiro = new Date(y, m, 1);
 const ultimo = new Date(y, m + 1, 0);
 const startPad = primeiro.getDay();
 const totalDias = ultimo.getDate();
 const hoje = _hojeISO();
 if (!calDiaSelecionado) calDiaSelecionado = hoje;

 let html = '';

 for (let i = 0; i < startPad; i++) {
 html += '<div class="cal-cell cal-cell-empty"></div>';
 }
 for (let dia = 1; dia <= totalDias; dia++) {
 const iso = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
 const lista = porDia[iso] || [];
 let nPend = 0, nConc = 0, nCanc = 0;
 const nomes = [];
 lista.forEach(({ item }) => {
 const st = item.status || 'Agendado';
 if (st === 'Concluído') nConc++;
 else if (st === 'Cancelado') nCanc++;
 else nPend++;
 const nome = (item.cliente && item.cliente.nome) || '';
 if (nome && nomes.length < 2) nomes.push(nome.split(' ')[0]);
 });
  const classes = ['cal-cell'];
 if (iso === hoje) classes.push('cal-cell-hoje');
 if (iso === calDiaSelecionado) classes.push('cal-cell-sel');
 if (lista.length) classes.push('cal-cell-has');
 const cargaDia = cargaMapa[iso];
 if (cargaDia) classes.push(cargaDia.n >= 3 ? 'cal-carga-3' : (cargaDia.n === 2 ? 'cal-carga-2' : 'cal-carga-1'));
 const nivel = Math.min(3, Math.max(cargaDia ? cargaDia.n : 0, nPend + nConc));
 if (nivel) classes.push('cal-calor-' + nivel);
 const focoCls = calCelulaFoco(nPend, nConc, nCanc, lista.length);
 if (focoCls) classes.push(focoCls.trim());

 let badges = '';
 if (nPend) badges += '<span class="cal-badge cal-badge-pend">' + nPend + ' pend.</span>';
 if (nConc) badges += '<span class="cal-badge cal-badge-conc">' + nConc + ' concluíd.</span>';
 if (nCanc) badges += '<span class="cal-badge cal-badge-canc">' + nCanc + ' cancel.</span>';
 if (cargaDia && cargaDia.cont) badges += '<span class="cal-badge cal-badge-cont">↪ em andamento</span>';

 let nomesHtml = '';
 if (lista.length === 1 && nomes[0]) {
 nomesHtml = '<span class="cal-nome-evt">' + nomes[0] + '</span>';
 } else if (lista.length > 1 && nomes.length) {
 nomesHtml = '<span class="cal-nome-evt">' + nomes.join(', ') + (lista.length > 2 ? '…' : '') + '</span>';
 }

 html += '<button type="button" class="' + classes.join(' ') + '" onclick="calSelecionarDia(\'' + iso + '\')">'
 + '<span class="cal-num">' + dia + '</span>'
 + '<div class="cal-cell-body">' + badges + nomesHtml + '</div>'
 + '</button>';
 }

 const totalCells = startPad + totalDias;
 const resto = totalCells % 7;
 if (resto) {
 for (let i = 0; i < 7 - resto; i++) html += '<div class="cal-cell cal-cell-empty"></div>';
 }
 grid.innerHTML = html;
}

function renderListaDiaSelecionado(todos) {
 const container = document.getElementById('lista-agenda');
 const titulo = document.getElementById('cal-dia-titulo');
 if (!container) return;

 const iso = calDiaSelecionado || _hojeISO();
 if (titulo) {
 try {
 const dt = new Date(iso + 'T12:00:00');
 const nomeDia = NOMES_DIA_COMPLETO[dt.getDay()] || '';
 const eHoje = iso === _hojeISO();
 titulo.textContent = (eHoje ? 'Hoje, ' : '') + nomeDia.slice(0, 3).toLowerCase() + '. ' + dt.getDate();
 } catch (e) {
 titulo.textContent = formatarDataBR_ISO(iso);
 }
 }

 let agendamentos = todos.filter(({ item }) => ((item.agendamento || {}).data || '') === iso);

 if (filtroAgendaAtual !== 'todos') {
 agendamentos = agendamentos.filter(({ item }) => (item.status || '') === filtroAgendaAtual);
 }

 if (agendamentos.length === 0) {
 container.innerHTML = '<div class="cal-empty-card"><div style="font-size:32px;">📅</div><p>Nenhum agendamento neste dia.</p><button type="button" class="btn-page-action" onclick="abrirModalNovoAgendamento()">＋ Novo agendamento</button></div>';
 return;
 }

 let html = '';
 agendamentos.forEach(({ item, idx }) => {
 const cliente = item.cliente || {};
 const veiculo = item.veiculo || {};
 const ag = item.agendamento || {};
 const status = item.status || 'Agendado';
 let badgeClass = 'agenda-badge-pendente';
 if (status === 'Confirmado') badgeClass = 'agenda-badge-ok';
 if (status === 'Em Execução') badgeClass = 'agenda-badge-exec';
 if (status === 'Cancelado') badgeClass = 'agenda-badge-cancel';
 if (status === 'Concluído' || status === 'Pago') badgeClass = 'agenda-badge-done';

 const eHoje = _agendamentoEHoje(item);
 const eAtrasado = _agendamentoEstaAtrasado(item);
 let cardClass = 'ag-item';
 if (eAtrasado) cardClass += ' atrasado';
 else if (eHoje) cardClass += ' hoje';

 const tel = cliente.tel || '';
 const telLimpo = String(tel).replace(/\D/g, '');
 const nomeOficina = (typeof dadosOficina !== 'undefined' && dadosOficina.nome) ? dadosOficina.nome : 'ALDINEICAR';
 const msgWa = encodeURIComponent('Olá ' + (cliente.nome || '') + '! Sobre seu agendamento em ' + (ag.label || '') + ' — ' + nomeOficina);
 const msgLembrar = encodeURIComponent('Olá ' + (cliente.nome || '') + '! Lembrete: seu horário está marcado para ' + (ag.label || '') + '. — ' + nomeOficina);

 let extraBadge = '';
 if (eAtrasado) extraBadge = '<span class="agenda-badge agenda-badge-atrasado">Atrasado</span>';
 else if (eHoje) extraBadge = '<span class="agenda-badge agenda-badge-hoje">Hoje</span>';

 html += '<div class="' + cardClass + '">'
 + '<div class="ag-item-main">'
 + '<div class="ag-hora">' + (ag.hora || '--:--') + '</div>'
 + '<div class="ag-info">'
 + '<div class="ag-nome">' + (cliente.nome || 'Cliente') + '</div>'
 + '<div class="ag-sub">' + (veiculo.modelo || '—') + (veiculo.tipo_servico ? ' · ' + veiculo.tipo_servico : '') + (function(){ var v = parseFloat(item.totalCobrado || item.servico_preco || item.valor || 0); if (v > 0) return ' · R$ ' + v.toFixed(2).replace('.', ','); return ''; })() + '</div>'
 + '</div>'
 + (telLimpo ? '<a class="ag-ico" aria-label="WhatsApp" target="_blank" rel="noopener" href="https://wa.me/55' + telLimpo + '?text=' + msgWa + '">💬</a>' : '')
 + ((function(){ var n = { 'Agendado': 'Confirmado', 'Confirmado': 'Em Execução', 'Em Execução': 'Concluído', 'Concluído': 'Pago' }[status]; return n ? '<button type="button" class="ag-ico" title="Marcar como ' + n + '" aria-label="Marcar como ' + n + '" onclick="alterarStatusAgendamento(' + idx + ',\'' + n + '\')">✓</button>' : ''; })())
 + '</div>'
 + '<div class="ag-selos">' + (status !== 'Agendado' ? '<span class="agenda-badge ' + badgeClass + '">' + status + '</span>' : '') + (eAtrasado ? extraBadge : '') + '</div>'
 + ((item.fotos && item.fotos.length) ? '<div class="ag-fotos">' + item.fotos.map(function(f){ return '<img src="'+f+'" alt="Foto" onclick="abrirLightboxFoto(this.src)">'; }).join('') + '</div>' : '')
 + '<details class="ag-mais"><summary aria-label="Ações">⋮</summary><div class="ag-acoes">';

 if (status === 'Agendado') {
 html += '<button onclick="alterarStatusAgendamento(' + idx + ',\'Confirmado\')" class="agenda-btn agenda-btn-ok">✓ Confirmar</button>'
 + '<button onclick="alterarStatusAgendamento(' + idx + ',\'Cancelado\')" class="agenda-btn agenda-btn-cancel">✕ Cancelar</button>';
 } else if (status === 'Confirmado') {
 html += '<button onclick="alterarStatusAgendamento(' + idx + ',\'Em Execução\')" class="agenda-btn agenda-btn-exec">🔧 Em execução</button>'
 + '<button onclick="alterarStatusAgendamento(' + idx + ',\'Cancelado\')" class="agenda-btn agenda-btn-cancel">✕ Cancelar</button>';
 } else if (status === 'Em Execução') {
 html += '<button onclick="alterarStatusAgendamento(' + idx + ',\'Concluído\')" class="agenda-btn agenda-btn-done">✓ Concluir</button>'
 + '<button onclick="alterarStatusAgendamento(' + idx + ',\'Cancelado\')" class="agenda-btn agenda-btn-cancel">✕ Cancelar</button>';
 } else if (status === 'Concluído') {
 html += '<button onclick="alterarStatusAgendamento(' + idx + ',\'Pago\')" class="agenda-btn agenda-btn-ok">💰 Pago</button>';
 }
 if (status !== 'Cancelado' && status !== 'Concluído' && status !== 'Pago') {
 html += '<button onclick="converterAgendamentoEmOrcamento(' + idx + ')" class="agenda-btn agenda-btn-convert">📋 Orçamento</button>';
 }
 if (telLimpo) {
 html += '<a href="https://wa.me/55' + telLimpo + '?text=' + msgWa + '" target="_blank" class="agenda-btn agenda-btn-wa">📱 WhatsApp</a>';
 if (status !== 'Cancelado' && status !== 'Concluído') {
 html += '<a href="https://wa.me/55' + telLimpo + '?text=' + msgLembrar + '" target="_blank" class="agenda-btn agenda-btn-lembrar">🔔 Lembrar</a>';
 }
 }
 html += '<button onclick="deletarAgendamento(' + idx + ')" class="agenda-btn agenda-btn-del">🗑️</button>'
 + '</div></details></div>';
 });
 container.innerHTML = html;
}

function renderAgenda() {
 const todos = coletarAgendamentos();
 renderCalResumo(todos);
 renderCalGrid(todos);
 renderListaDiaSelecionado(todos);
 if (typeof renderProximoAtendimento === 'function') {
 try { renderProximoAtendimento(todos); } catch (e) { console.warn('[agenda] próximo atendimento:', e); }
 }
}

async function alterarStatusAgendamento(idx, novoStatus) {
 if (idx < 0 || idx >= historico.length) return;
 const item = historico[idx];
 item.status = novoStatus;

 if (String(novoStatus).toLowerCase().indexOf('conclu') === 0) {
 item.concluido_em = new Date().toISOString();
 const precoVitrine = parseFloat(item.servico_preco) || 0;
 const cobrado = parseFloat(item.totalCobrado) || 0;
 if (precoVitrine > 0 && cobrado <= 0) {
 item.totalCobrado = precoVitrine;
 }

 if (!item.lucro && (parseFloat(item.totalCobrado) || 0) > 0) {
 item.lucro = parseFloat(item.totalCobrado) || 0;
 }
 }

 await salvarNoBanco();
 renderAgenda();
 if (typeof renderHistorico === 'function') {
 try { renderHistorico(); } catch (eH) {}
 }
 if (typeof renderDashboard === 'function') {
 const dash = document.getElementById('aba-dashboard');
 if (dash && dash.style.display !== 'none') renderDashboard();
 }
 if (typeof mostrarToast === 'function') {
 if (String(novoStatus).toLowerCase().indexOf('conclu') === 0) {
 const v = valorServicoAgenda(item);
 mostrarToast(v > 0
 ? ('Serviço concluído! R$ ' + v.toFixed(2).replace('.', ',') + ' no dashboard.')
 : 'Serviço concluído!', 'sucesso');
 } else if (String(novoStatus).toLowerCase().indexOf('confirm') === 0) {
 mostrarToast('Agendamento confirmado — já aparece em Serviços.', 'sucesso');
 } else {
 mostrarToast('Status: ' + novoStatus, 'sucesso');
 }
 }
}

async function deletarAgendamento(idx) {
 abrirConfirmacao('Excluir este agendamento?', async function() {
 if (idx < 0 || idx >= historico.length) return;
 historico.splice(idx, 1);
 await salvarNoBanco();
 renderAgenda();
 if (typeof mostrarToast === 'function') mostrarToast('Agendamento removido.', 'sucesso');
 });
}

function converterAgendamentoEmOrcamento(idx) {
 if (idx < 0 || idx >= historico.length) return;
 const item = historico[idx];
 const cliente = item.cliente || {};
 const veiculo = item.veiculo || {};
 const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
 window.__editHistRef = null;
 setVal('clienteNome', cliente.nome);
 setVal('clienteEndereco', cliente.endereco || '');
 setVal('clienteTel', cliente.tel || '');
 setVal('clienteCidade', cliente.cidade || 'Sátiro Dias/BA');
 setVal('veiculoModelo', veiculo.modelo || '');
 setVal('veiculoPlaca', veiculo.placa || '');
 setVal('veiculoAno', veiculo.ano || '');
 setVal('veiculoCor', veiculo.cor || '');
 setVal('tipoServico', veiculo.tipo_servico || '');
 if (typeof fotosOrcamentoAtual !== 'undefined') {
 fotosOrcamentoAtual = (item.fotos && Array.isArray(item.fotos)) ? item.fotos.slice() : [];
 if (typeof renderFotosOrcamento === 'function') renderFotosOrcamento();
 }
 setVal('valorCliente', '');
 materiais.forEach(m => { m.qtd = 0; });
 maoObraItens = [];
 if (typeof render === 'function') render();
 if (typeof renderMaoObra === 'function') renderMaoObra();
 if (typeof atualizarResumo === 'function') atualizarResumo();
 historico[idx].convertido_orcamento = true;
 salvarNoBanco(true);
 mostrarAba('materiais');
 if (typeof mostrarToast === 'function') mostrarToast('Dados do cliente carregados no resumo. Monte o orçamento!', 'sucesso');
}

function togglePainelBloqueio() {
  var painel = document.getElementById('painel-bloqueio-agenda');
  if (!painel) return;
  if (painel.style.display === 'block' || painel.style.display === 'flex') {
    painel.style.display = 'none';
  } else {
    painel.style.display = 'block';
    if (typeof renderPainelDisponibilidade === 'function') renderPainelDisponibilidade();
  }
}

function togglePainelDisponibilidade() {
 const conteudo = document.getElementById('painel-disp-conteudo');
 const btn = document.getElementById('btn-toggle-disp');
 if (!conteudo) return;
 const aberto = conteudo.style.display !== 'none';
 conteudo.style.display = aberto ? 'none' : 'block';
 if (btn) btn.innerText = aberto ? 'Expandir' : 'Recolher';
}

function preencherHorariosNovoAgendamento() {
 const sel = document.getElementById('agdHora');
 if (!sel) return;
 const disp = typeof obterDisponibilidadeOficina === 'function' ? obterDisponibilidadeOficina() : { horarios: ['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00','17:00'] };
 const horas = (disp.horarios && disp.horarios.length) ? disp.horarios : ['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00','17:00'];
 sel.innerHTML = '<option value="">Selecione</option>' + horas.map(h => '<option value="' + h + '">' + h + '</option>').join('');
}

async function salvarNovoAgendamento() {
 const nome = (document.getElementById('agdNome').value || '').trim();
 const tel = (document.getElementById('agdTel').value || '').trim();
 const veiculo = (document.getElementById('agdVeiculo').value || '').trim();
 const servico = (document.getElementById('agdServico').value || '').trim();
 const dataAg = document.getElementById('agdData').value;
 const horaAg = document.getElementById('agdHora').value;
 const obs = (document.getElementById('agdObs').value || '').trim();
 var valorRaw = (document.getElementById('agdValor') && document.getElementById('agdValor').value) ? String(document.getElementById('agdValor').value).trim() : '';
 var valorServico = 0;
 if (valorRaw !== '') {
  valorServico = parseFloat(valorRaw.replace(',', '.'));
  if (!Number.isFinite(valorServico) || valorServico < 0) valorServico = 0;
 }

 if (!nome) {
 if (typeof mostrarToast === 'function') mostrarToast('Informe o nome do cliente.', 'aviso');
 else alert('Informe o nome do cliente.');
 return;
 }
 if (!dataAg || !horaAg) {
 if (typeof mostrarToast === 'function') mostrarToast('Escolha data e horário.', 'aviso');
 else alert('Escolha data e horário.');
 return;
 }

  const diasAg = Math.max(1, Math.min(60, parseInt((document.getElementById('agdDias') || {}).value, 10) || 1));
 const idxOrc = window.__agdOrcIndex;
 if (idxOrc !== null && idxOrc !== undefined && historico[idxOrc]) {
 const orc = historico[idxOrc];
 const dataBROrc = formatarDataBR_ISO(dataAg);
 orc.agendamento = { data: dataAg, hora: horaAg, dias: diasAg, data_br: dataBROrc, label: dataBROrc + ' às ' + horaAg };
 orc.status = 'Confirmado';
 orc.orcamento_aceito = true;
 orc.confirmado_em = new Date().toISOString();
 orc.servico_nome = servico || orc.servico_nome || '—';
 if (valorServico > 0) orc.totalCobrado = valorServico;
 if (obs) orc.obs = obs;
 await salvarNoBanco();
 fecharModalNovoAgendamento();
 calDiaSelecionado = dataAg;
 try { calMesRef = new Date(parseInt(dataAg.slice(0, 4), 10), parseInt(dataAg.slice(5, 7), 10) - 1, 1); } catch (e) {}
 renderAgenda();
 if (typeof renderHistorico === 'function') renderHistorico();
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast('Orçamento aceito e agendado!', 'sucesso');
 agdAvisoCarga(dataAg, diasAg);
 return;
 }

 const dataBR = formatarDataBR_ISO(dataAg);
 const novo = {
 id_agendamento: 'AGD-' + Math.floor(100000 + Math.random() * 900000),
 data: new Date().toLocaleString('pt-BR'),
 status: 'Agendado',
 tipo_registro: 'AGENDAMENTO',
 origem: 'painel',
 obs: obs,
 agendamento: { data: dataAg, hora: horaAg, dias: diasAg, data_br: dataBR, label: dataBR + ' às ' + horaAg },
 cliente: { nome: nome, tel: tel, endereco: '', cidade: '' },
 veiculo: { modelo: veiculo, placa: '', ano: '', cor: '', tipo_servico: servico || '—' },
 servico_nome: servico || '—',
 servico_preco: valorServico > 0 ? valorServico : null,
 totalCobrado: valorServico > 0 ? valorServico : 0,
 valor: valorServico > 0 ? valorServico : null
 };

 const conflito = (historico || []).some(item => {
 if (!item || item.tipo_registro !== 'AGENDAMENTO') return false;
 if ((item.status || '') === 'Cancelado') return false;
 const ag = item.agendamento || {};
 return ag.data === dataAg && ag.hora === horaAg;
 });
 if (conflito) {
 if (!confirm('Já existe um agendamento neste horário. Deseja criar mesmo assim?')) return;
 }

 historico.unshift(novo);
 if (nome && !(clientes || []).some(c => (c.nome || '').toLowerCase() === nome.toLowerCase())) {
 clientes.push({ nome: nome, tel: tel, endereco: '', cidade: '' });
 if (typeof renderClientes === 'function') renderClientes();
 }
 await salvarNoBanco();
 fecharModalNovoAgendamento();

 if (dataAg) {
 calDiaSelecionado = dataAg;
 try {
 const y = parseInt(dataAg.slice(0, 4), 10);
 const m = parseInt(dataAg.slice(5, 7), 10) - 1;
 calMesRef = new Date(y, m, 1);
 } catch (e) {}
 }
 renderAgenda();
 if (typeof mostrarToast === 'function') mostrarToast('Agendamento criado!', 'sucesso');
 agdAvisoCarga(dataAg, diasAg);
}

function prepararMinDataAgendamento() {
 const input = document.getElementById('cliOrcData');
 if (!input) return;
 const h = new Date();
 input.min = h.getFullYear() + '-' + String(h.getMonth()+1).padStart(2,'0') + '-' + String(h.getDate()).padStart(2,'0');
}

function obterHoraAlarmeAgenda() {
  var v = localStorage.getItem(ALARME_AGENDA_HORA_KEY) || '18:00';
  if (!/^\d{1,2}:\d{2}$/.test(v)) v = '18:00';
  return v;
}

function salvarHoraAlarmeAgenda(val) {
  if (!val) return;
  localStorage.setItem(ALARME_AGENDA_HORA_KEY, val);
  if (typeof mostrarToast === 'function') mostrarToast('Alarme da agenda às ' + val, 'sucesso');
  agendarProximoAlarmeAgenda();
}

function carregarHoraAlarmeAgendaUI() {
  var el = document.getElementById('alarmeAgendaHora');
  if (el) el.value = obterHoraAlarmeAgenda();
  atualizarBotaoNotifUI();
}

function obterAlarmesDisparados() {
  try { return JSON.parse(localStorage.getItem(ALARME_AGENDA_FIRED_KEY) || '[]'); } catch (e) { return []; }
}

function marcarAlarmeDisparado(chave) {
  var arr = obterAlarmesDisparados();
  arr.push(chave);
  localStorage.setItem(ALARME_AGENDA_FIRED_KEY, JSON.stringify(Array.from(new Set(arr)).slice(-300)));
}

function _isoAddDaysLocal(n) {
  var d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  var y = d.getFullYear();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function listarAgendamentosParaAlarme(diasFrente) {
  var alvo = _isoAddDaysLocal(diasFrente == null ? 1 : diasFrente);
  var lista = Array.isArray(historico) ? historico : [];
  var out = [];
  lista.forEach(function(item, idx) {
    if (!item) return;
    var isAg = item.tipo_registro === 'AGENDAMENTO' || (item.agendamento && item.agendamento.data);
    if (!isAg) return;
    var st = String(item.status || '').toLowerCase();
    try { st = st.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (eN) {}
    if (st.indexOf('cancel') >= 0) return;
    if (st.indexOf('conclu') >= 0 || st.indexOf('pronto') >= 0) return;
    if (st.indexOf('pago') >= 0) return;
    var ag = item.agendamento || {};
    var dataIso = String(ag.data || '').slice(0, 10);
    if (dataIso !== alvo) return;
    out.push({ item: item, idx: idx, dataIso: dataIso, hora: ag.hora || '', cliente: (item.cliente && item.cliente.nome) || 'Cliente', servico: (item.veiculo && item.veiculo.tipo_servico) || item.servico_nome || 'Serviço', id: item.id_agendamento || ('agd-' + idx) });
  });
  out.sort(function(a, b) { return String(a.hora).localeCompare(String(b.hora)); });
  return out;
}

function _alarmeJaPassouDoHorario() {
  var parts = obterHoraAlarmeAgenda().split(':');
  var hh = parseInt(parts[0], 10) || 18;
  var mm = parseInt(parts[1], 10) || 0;
  var agora = new Date();
  var alvo = new Date();
  alvo.setHours(hh, mm, 0, 0);
  return agora.getTime() >= alvo.getTime();
}

/** Dispara alarme no dia anterior (e opcionalmente no dia, de manhã) */
async function verificarAlarmesAgenda(forcar) {
  if (!usuarioAtualId) return;
  if (!notificacoesAtivas() && !forcar) return;
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') {
    if (forcar) await solicitarPermissaoNotificacoes();
    if (Notification.permission !== 'granted') return;
  }

  // Só dispara o aviso "1 dia antes" a partir do horário configurado (ex.: 18:00)
  if (!forcar && !_alarmeJaPassouDoHorario()) return;

  var amanha = listarAgendamentosParaAlarme(1);
  var fired = obterAlarmesDisparados();
  var hojeIso = _isoAddDaysLocal(0);

  amanha.forEach(function(a) {
    var chave = 'd1|' + hojeIso + '|' + a.id + '|' + a.dataIso;
    if (!forcar && fired.indexOf(chave) >= 0) return;
    var quando = a.hora ? (a.hora + ' de amanhã') : 'amanhã';
    var dataBR = a.dataIso.split('-').reverse().join('/');
    var corpo = a.cliente + ' · ' + a.servico + '\n' + quando + ' (' + dataBR + (a.hora ? ' às ' + a.hora : '') + ')';
    dispararNotificacaoBrowser('⏰ Agenda amanhã — ALDINEICAR', corpo, {
      tag: 'agenda-d1-' + a.id,
      renotify: true,
      requireInteraction: true,
      data: { aba: 'agenda', id: a.id }
    });
    if (!forcar) marcarAlarmeDisparado(chave);
  });

  // Lembrete no próprio dia (pela manhã, se ainda não avisou)
  if (_alarmeJaPassouDoHorario() || forcar) {
    // se horário do alarme já passou, também cobre o "hoje" no início do dia via monitor
  }
  var hoje = listarAgendamentosParaAlarme(0);
  hoje.forEach(function(a) {
    var chave = 'd0|' + hojeIso + '|' + a.id;
    if (!forcar && fired.indexOf(chave) >= 0) return;
    // no dia: só depois das 07:00
    var agora = new Date();
    if (!forcar && agora.getHours() < 7) return;
    var corpo = a.cliente + ' · ' + a.servico + (a.hora ? (' às ' + a.hora) : '') + ' — hoje!';
    dispararNotificacaoBrowser('📅 Agendamento hoje — ALDINEICAR', corpo, {
      tag: 'agenda-d0-' + a.id,
      renotify: true,
      requireInteraction: true,
      data: { aba: 'agenda', id: a.id }
    });
    if (!forcar) marcarAlarmeDisparado(chave);
  });
}

function agendarProximoAlarmeAgenda() {
  if (__alarmeAgendaTimer) {
    clearTimeout(__alarmeAgendaTimer);
    __alarmeAgendaTimer = null;
  }
  if (!notificacoesAtivas()) return;
  var parts = obterHoraAlarmeAgenda().split(':');
  var hh = parseInt(parts[0], 10) || 18;
  var mm = parseInt(parts[1], 10) || 0;
  var agora = new Date();
  var alvo = new Date();
  alvo.setHours(hh, mm, 0, 0);
  if (alvo.getTime() <= agora.getTime()) {
    // próximo dia no mesmo horário
    alvo.setDate(alvo.getDate() + 1);
  }
  var delay = Math.min(alvo.getTime() - agora.getTime(), 24 * 60 * 60 * 1000);
  __alarmeAgendaTimer = setTimeout(function() {
    verificarAlarmesAgenda();
    agendarProximoAlarmeAgenda();
  }, Math.max(delay, 5000));
}

async function testarAlarmeAgenda() {
  await solicitarPermissaoNotificacoes();
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    if (typeof mostrarToast === 'function') mostrarToast('Permita notificações no navegador para o alarme funcionar.', 'aviso');
    else alert('Permita notificações no navegador.');
    return;
  }
  if (!notificacoesAtivas()) {
    localStorage.setItem(NOTIF_KEY, '1');
    atualizarBotaoNotifUI();
  }
  var amanha = listarAgendamentosParaAlarme(1);
  if (amanha.length === 0) {
    dispararNotificacaoBrowser('⏰ Teste de alarme — ALDINEICAR', 'Nenhum agendamento para amanhã. Quando houver, você recebe o aviso 1 dia antes.', {
      tag: 'agenda-teste',
      requireInteraction: true
    });
    if (typeof mostrarToast === 'function') mostrarToast('Notificação de teste enviada (sem agenda amanhã).', 'aviso');
  } else {
    await verificarAlarmesAgenda(true);
    if (typeof mostrarToast === 'function') mostrarToast('Alarme de teste: ' + amanha.length + ' agendamento(s) amanhã.', 'sucesso');
  }
}

function abrirModalNovoAgendamento() {
 try { agdGarantirCampoDuracao(); } catch (e) { console.warn(e); }
 const modal = document.getElementById('modal-novo-agendamento');
 if (!modal) return;
 var n = document.getElementById('agdNome'); if (n) n.value = '';
 var t = document.getElementById('agdTel'); if (t) t.value = '';
 var v = document.getElementById('agdVeiculo'); if (v) v.value = '';
 var s = document.getElementById('agdServico'); if (s) s.value = '';
 var o = document.getElementById('agdObs'); if (o) o.value = '';
 const inputData = document.getElementById('agdData');
 if (inputData && typeof _hojeISO === 'function') {
 const hoje = _hojeISO();
 inputData.min = hoje;
 const livres = listarProximasDatasDisponiveis(obterDisponibilidadeOficina(), 60);
 inputData.value = livres[0] || hoje;
 }
 if (typeof preencherHorariosNovoAgendamento === 'function') preencherHorariosNovoAgendamento();
 agwIrPasso(1);
 animAbrirModal(modal, 'block');
 const c = modal.querySelector('.modal-content');
 if (c) c.scrollTop = 0;
}

function fecharModalNovoAgendamento() {
 window.__agdOrcIndex = null;
 animFecharModal(document.getElementById('modal-novo-agendamento'));
}

// Abre a agenda já preenchida com os dados do orçamento aceito
function agendarOrcamento(index, dataPre) {
 const item = (historico || [])[index];
 if (!item) return;
 fecharMiniOrcamentosAgenda();
 abrirModalNovoAgendamento();
 if (dataPre) {
 const inD = document.getElementById('agdData');
 if (inD) { inD.value = dataPre; try { inD.dispatchEvent(new Event('change')); } catch (e) {} }
 if (typeof preencherHorariosNovoAgendamento === 'function') preencherHorariosNovoAgendamento();
 }
 window.__agdOrcIndex = index;
 const cli = item.cliente || {}, vei = item.veiculo || {};
 const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
 set('agdNome', cli.nome);
 set('agdTel', cli.tel);
 set('agdVeiculo', [vei.modelo, vei.placa].filter(Boolean).join(' - '));
 set('agdServico', vei.tipo_servico || item.servico_nome);
 const total = parseFloat(item.totalCobrado) || 0;
 set('agdValor', total > 0 ? String(total) : '');
 set('agdObs', 'Orçamento aceito');
 if (cli.nome) agwIrPasso(3);
 if (typeof mostrarToast === 'function') mostrarToast('Escolha a data e o horário do serviço.', 'sucesso');
}

function listarOrcamentosPendentes() {
 const out = [];
 (historico || []).forEach(function(it, i) {
 if (!it) return;
 if (it.tipo_registro === 'VENDA_DIRETA_BALCAO' || it.tipo_registro === 'LOJA_VIRTUAL') return;
 if (it.tipo_registro === 'AGENDAMENTO' || (it.agendamento && it.agendamento.data)) return;
 if ((it.status || 'Orçamento') !== 'Orçamento') return;
 out.push(i);
 });
 return out;
}

function fecharMiniOrcamentosAgenda() {
 const el = document.getElementById('mini-orc-agenda');
 if (el) el.remove();
}

function abrirMiniOrcamentosAgenda(iso) {
 fecharMiniOrcamentosAgenda();
 const lista = listarOrcamentosPendentes();
 if (!lista.length) return;
 const esc = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bg = 'var(--surface)', fg = 'var(--ink)', ln = 'var(--line)', mt = 'var(--muted)';
 let itens = '';
 lista.forEach(function(i) {
 const it = historico[i], c = it.cliente || {}, v = it.veiculo || {};
 const val = parseFloat(it.totalCobrado) || 0;
 itens += '<button type="button" onclick="agendarOrcamento(' + i + ', \'' + iso + '\')" style="display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;padding:12px;margin-bottom:8px;border:1px solid ' + ln + ';border-radius:12px;background:transparent;color:' + fg + '">'
 + '<span><b>' + esc(c.nome || 'Sem nome') + '</b><br><small style="color:' + mt + '">' + esc(v.modelo || '') + (v.tipo_servico ? ' · ' + esc(v.tipo_servico) : '') + '</small></span>'
 + '<span style="white-space:nowrap;font-weight:700">' + (val > 0 ? 'R$ ' + val.toFixed(2).replace('.', ',') : '') + ' ›</span></button>';
 });
 const wrap = document.createElement('div');
 wrap.id = 'mini-orc-agenda';
 wrap.style.cssText = 'position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
 wrap.onclick = function(e) { if (e.target === wrap) fecharMiniOrcamentosAgenda(); };
 wrap.innerHTML = '<div style="background:' + bg + ';color:' + fg + ';width:100%;max-width:480px;max-height:80vh;overflow:auto;border-radius:18px;padding:18px 16px 20px;box-shadow:0 20px 60px rgba(0,0,0,.35)">'
 + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b style="font-size:16px">📋 Agendar orçamento</b>'
 + '<button type="button" onclick="fecharMiniOrcamentosAgenda()" style="border:none;background:transparent;color:' + fg + ';font-size:20px">✕</button></div>'
 + '<p style="color:' + mt + ';font-size:13px;margin-bottom:12px">Dia ' + formatarDataBR_ISO(iso) + ' · toque no cliente que aceitou o orçamento</p>'
 + itens
 + '<button type="button" onclick="novoAgendamentoNoDia(\'' + iso + '\')" style="width:100%;padding:12px;border:none;border-radius:12px;background:#dc2626;color:#fff;font-weight:700;margin-top:4px">＋ Novo agendamento</button></div>';
 document.body.appendChild(wrap);
}

function novoAgendamentoNoDia(iso) {
 fecharMiniOrcamentosAgenda();
 abrirModalNovoAgendamento();
 window.__agdOrcIndex = null;
 const inD = document.getElementById('agdData');
 if (inD && iso) { inD.value = iso; try { inD.dispatchEvent(new Event('change')); } catch (e) {} }
 if (typeof preencherHorariosNovoAgendamento === 'function') preencherHorariosNovoAgendamento();
}

function agdDias(item) {
 return Math.max(1, parseInt(((item && item.agendamento) || {}).dias, 10) || 1);
}

function agdAtivo(item) {
 const st = String((item && item.status) || 'Agendado').toLowerCase();
 return !/conclu|pronto|pago|cancel/.test(st);
}

// Quantos serviços ativos ocupam cada dia (um serviço de 3 dias ocupa 3 dias seguidos)
function calCargaPorDia(todos) {
 const mapa = {};
 (todos || []).forEach(function(o) {
 const it = o.item;
 if (!it || !agdAtivo(it)) return;
 const ini = String((it.agendamento || {}).data || '');
 if (ini.length < 10) return;
 const dias = agdDias(it);
 const y = parseInt(ini.slice(0, 4), 10), m = parseInt(ini.slice(5, 7), 10) - 1, d = parseInt(ini.slice(8, 10), 10);
 for (let i = 0; i < dias; i++) {
 const dt = new Date(y, m, d + i);
 const iso = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
 if (!mapa[iso]) mapa[iso] = { n: 0, cont: 0 };
 mapa[iso].n++;
 if (i > 0) mapa[iso].cont++;
 }
 });
 return mapa;
}

function agdAvisoCarga(dataIni, dias) {
 try {
 const mapa = calCargaPorDia(coletarAgendamentos());
 const y = parseInt(dataIni.slice(0, 4), 10), m = parseInt(dataIni.slice(5, 7), 10) - 1, d = parseInt(dataIni.slice(8, 10), 10);
 let max = 0;
 for (let i = 0; i < dias; i++) {
 const dt = new Date(y, m, d + i);
 const iso = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
 if (mapa[iso] && mapa[iso].n > max) max = mapa[iso].n;
 }
 if (max >= 3) setTimeout(function() { if (typeof mostrarToast === 'function') mostrarToast('🔴 Atenção: há dias com ' + max + ' serviços ao mesmo tempo. Você pode ficar sobrecarregado.', 'aviso'); }, 1800);
 else if (max === 2) setTimeout(function() { if (typeof mostrarToast === 'function') mostrarToast('🟠 Dois serviços no mesmo período. Fique de olho na agenda.', 'aviso'); }, 1800);
 } catch (e) {}
}

function agdGarantirCampoDuracao() {
 const obs = document.getElementById('agdObs');
 if (!obs) return;
 if (typeof svGarantirEstilos === 'function') svGarantirEstilos();
 let inp = document.getElementById('agdDias');
 if (!inp) {
 const wrap = document.createElement('div');
 wrap.id = 'agdDiasBox';
 wrap.style.margin = '6px 0 10px';
 wrap.innerHTML = '<label class="sv-label" for="agdDias">⏱️ Duração do serviço (dias)</label>';
 inp = document.createElement('input');
 inp.type = 'number';
 inp.id = 'agdDias';
 inp.min = '1';
 inp.max = '60';
 inp.inputMode = 'numeric';
 inp.className = obs.className;
 inp.style.width = '100%';
 wrap.appendChild(inp);
 const dica = document.createElement('small');
 dica.style.cssText = 'display:block;margin-top:4px;color:#64748b;font-size:12px';
 dica.textContent = '1 = só o dia escolhido. Ex.: 3 ocupa 3 dias seguidos no calendário.';
 wrap.appendChild(dica);
 const alvo = (obs.previousElementSibling && obs.previousElementSibling.tagName === 'LABEL') ? obs.previousElementSibling : obs;
 alvo.parentNode.insertBefore(wrap, alvo);
 }
 inp.value = '1';
}

/* ======================================================================
   Próximo atendimento — cartão no topo da Agenda
   Mostra o serviço em execução (se houver) ou o próximo da fila, com os
   botões de avançar o status, ligar e WhatsApp, e os 3 seguintes.
   ====================================================================== */
const _PROX_ICO_FONE = "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path stroke=\"none\" d=\"M0 0h24v24H0z\" fill=\"none\" /><path d=\"M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2\" /></svg>";
const _PROX_ICO_WA = "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path stroke=\"none\" d=\"M0 0h24v24H0z\" fill=\"none\" /><path d=\"M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9\" /><path d=\"M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1\" /></svg>";

function _proxEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

// Data/hora do agendamento (sem hora informada = fim do dia, para não virar "atrasado" cedo)
function _agdDataHora(item) {
  const ag = (item && item.agendamento) || {};
  if (!ag.data) return null;
  const h = /^\d{1,2}:\d{2}/.test(String(ag.hora || '')) ? String(ag.hora).slice(0, 5).padStart(5, '0') : '23:59';
  const d = new Date(ag.data + 'T' + h + ':00');
  return isNaN(d.getTime()) ? null : d;
}

function _proxDuracao(min) {
  if (min < 60) return min + ' min';
  const h = Math.floor(min / 60), m = min % 60;
  return h + ' h' + (m ? ' ' + m + ' min' : '');
}

// Texto curto de quando: "em 40 min", "agora", "amanhã às 10:00", "Seg, 21/12 às 09:00"
function _proxQuando(item, agora) {
  const ag = item.agendamento || {};
  const dt = _agdDataHora(item);
  if (!dt) return '';
  const hora = ag.hora ? String(ag.hora).slice(0, 5) : '';
  if (ag.data === _hojeISO()) {
    if (!hora) return 'hoje';
    const diff = Math.round((dt - agora) / 60000);
    if (diff > 0) return 'em ' + _proxDuracao(diff);
    return diff > -2 ? 'agora' : 'começou há ' + _proxDuracao(-diff);
  }
  const amanha = new Date(agora.getTime()); amanha.setDate(amanha.getDate() + 1);
  if (ag.data === dataISO(amanha)) return 'amanhã' + (hora ? ' às ' + hora : '');
  const dia = (typeof NOMES_DIA_AGENDA !== 'undefined' ? NOMES_DIA_AGENDA[dt.getDay()] : '');
  return dia + ', ' + formatarDataBR_ISO(ag.data).slice(0, 5) + (hora ? ' às ' + hora : '');
}

function _proxBotaoPrincipal(item, idx) {
  const st = String(item.status || 'Agendado');
  let rotulo = 'Confirmar', novo = 'Confirmado';
  if (st === 'Em Execução') { rotulo = 'Concluir'; novo = 'Concluído'; }
  else if (st === 'Confirmado') { rotulo = 'Iniciar'; novo = 'Em Execução'; }
  return '<button type="button" class="prox-btn prox-btn-main" data-acao="alterarStatusAgendamento" data-args=\'' +
    JSON.stringify([idx, novo]).replace(/'/g, '&#39;') + '\'>' + rotulo + '</button>';
}

function renderProximoAtendimento(todos) {
  const box = document.getElementById('agenda-proximo');
  if (!box) return;
  todos = todos || coletarAgendamentos();
  const agora = new Date();
  const limite = agora.getTime() - 30 * 60000;   // até 30 min depois do horário ainda conta como "agora"

  const ativos = todos.filter(function (x) { return agdAtivo(x.item) && _agdDataHora(x.item); });
  const emExec = ativos.find(function (x) { return /exec/i.test(String(x.item.status || '')); });
  const futuros = ativos.filter(function (x) { return x !== emExec && _agdDataHora(x.item).getTime() >= limite; });
  const atual = emExec || futuros[0];
  const fila = futuros.filter(function (x) { return x !== atual; }).slice(0, 3);
  const atrasados = ativos.filter(function (x) { return x !== emExec && _agdDataHora(x.item).getTime() < limite; });

  let html = '<div class="prox-wrap">';
  if (!atual) {
    html += '<div class="prox-card prox-vazio"><div class="prox-quando">Próximo atendimento</div>' +
      '<div class="prox-titulo">Nenhum atendimento à frente</div>' +
      '<div class="prox-sub">Quando agendar um serviço, ele aparece aqui.</div>' +
      '<div class="prox-acoes"><button type="button" class="prox-btn prox-btn-main" data-acao="abrirModalNovoAgendamento">+ Agendar</button></div></div>';
  } else {
    const item = atual.item, idx = atual.idx;
    const cli = item.cliente || {}, vei = item.veiculo || {}, ag = item.agendamento || {};
    const quando = emExec ? 'Em execução agora' : 'Próximo atendimento · ' + _proxQuando(item, agora);
    const titulo = (ag.hora ? String(ag.hora).slice(0, 5) + ' · ' : '') + (vei.tipo_servico || 'Atendimento');
    const sub = [vei.modelo, cli.nome].filter(Boolean).join(' · ') || '—';
    const tel = String(cli.tel || '').replace(/\D/g, '');
    const oficina = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.nome) ? dadosOficina.nome : 'ALDINEICAR';
    const msg = encodeURIComponent('Olá ' + (cli.nome || '') + '! Sobre seu agendamento em ' + (ag.label || '') + ' — ' + oficina);
    html += '<div class="prox-card' + (emExec ? ' prox-exec' : '') + '">' +
      '<div class="prox-quando">' + _proxEsc(quando) + '</div>' +
      '<div class="prox-titulo">' + _proxEsc(titulo) + '</div>' +
      '<div class="prox-sub">' + _proxEsc(sub) + '</div>' +
      '<div class="prox-acoes">' + _proxBotaoPrincipal(item, idx) +
      (tel ? '<a class="prox-btn prox-btn-ico" href="tel:' + (tel.length >= 10 && tel.length <= 11 ? '+55' : '') + tel + '" aria-label="Ligar">' + _PROX_ICO_FONE + '</a>' +
             '<a class="prox-btn prox-btn-ico prox-btn-wa" href="https://wa.me/55' + tel + '?text=' + msg + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + _PROX_ICO_WA + '</a>' : '') +
      '</div></div>';
  }

  if (fila.length) {
    html += '<div class="prox-depois-titulo">Depois</div>';
    fila.forEach(function (x) {
      const it = x.item, ag = it.agendamento || {}, vei = it.veiculo || {}, cli = it.cliente || {};
      const hoje = ag.data === _hojeISO();
      const quando = hoje ? '' : _proxQuando(it, agora).replace(/ às .*/, '');
      const sub = [vei.modelo, cli.nome, quando].filter(Boolean).join(' · ');
      const ok = String(it.status || '') === 'Confirmado';
      html += '<button type="button" class="prox-linha" data-acao="calSelecionarDia" data-args=\'' + JSON.stringify([ag.data]) + '\'>' +
        '<span class="prox-hora">' + _proxEsc(ag.hora ? String(ag.hora).slice(0, 5) : '--:--') + '</span>' +
        '<span class="prox-linha-txt"><b>' + _proxEsc(vei.tipo_servico || 'Atendimento') + '</b><small>' + _proxEsc(sub) + '</small></span>' +
        '<span class="prox-dot ' + (ok ? 'prox-dot-ok' : 'prox-dot-pend') + '"></span></button>';
    });
  }
  if (atrasados.length) {
    html += '<button type="button" class="prox-atrasados" data-acao="calSelecionarDia" data-args=\'' +
      JSON.stringify([atrasados[0].item.agendamento.data]) + '\'>' + atrasados.length +
      (atrasados.length > 1 ? ' atendimentos atrasados' : ' atendimento atrasado') + ' · ver</button>';
  }
  html += '</div>';
  box.innerHTML = html;
}

/* exportações globais */
window.dashAtalhoAgendamento = dashAtalhoAgendamento;
window.dashAgendaIrParaDia = dashAgendaIrParaDia;
window.dashAgendaMudarDia = dashAgendaMudarDia;
window.dashAgendaSetupSwipe = dashAgendaSetupSwipe;
window.salvarHoraAlarmeAgenda = salvarHoraAlarmeAgenda;
window.verificarAlarmesAgenda = verificarAlarmesAgenda;
window.agendarProximoAlarmeAgenda = agendarProximoAlarmeAgenda;
window.testarAlarmeAgenda = testarAlarmeAgenda;
window.agendarOrcamento = agendarOrcamento;
window.abrirMiniOrcamentosAgenda = abrirMiniOrcamentosAgenda;
window.fecharMiniOrcamentosAgenda = fecharMiniOrcamentosAgenda;
window.novoAgendamentoNoDia = novoAgendamentoNoDia;

/* ======================================================================
   Novo agendamento em 3 passos (Cliente > Serviço > Quando)
   ====================================================================== */
function agwValor(id) {
  const el = document.getElementById(id);
  return el ? String(el.value || '').trim() : '';
}

function agwPassoAtual() {
  const modal = document.getElementById('modal-novo-agendamento');
  return parseInt(modal && modal.dataset.passo, 10) || 1;
}

function agwIrPasso(n) {
  const modal = document.getElementById('modal-novo-agendamento');
  if (!modal) return;
  if (n > 1 && !agwValor('agdNome')) {
    if (typeof mostrarToast === 'function') mostrarToast('Informe o nome do cliente.', 'aviso');
    else alert('Informe o nome do cliente.');
    n = 1;
  }
  modal.dataset.passo = n;
  modal.querySelectorAll('.agw-tela').forEach(function(t) { t.hidden = Number(t.dataset.passo) !== n; });
  modal.querySelectorAll('.agw-passo').forEach(function(p, i) {
    p.classList.toggle('feito', i < n);
    if (i === n - 1) p.setAttribute('aria-current', 'step');
    else p.removeAttribute('aria-current');
  });
  document.getElementById('agwVoltar').textContent = n === 1 ? 'Cancelar' : 'Voltar';
  document.getElementById('agwAvancar').textContent = n === 3 ? 'Confirmar' : 'Continuar';
  if (n === 3) agwRenderQuando();
  modal.scrollTop = 0;
}

function agwVoltar() {
  const n = agwPassoAtual();
  if (n === 1) fecharModalNovoAgendamento();
  else agwIrPasso(n - 1);
}

function agwAvancar() {
  const n = agwPassoAtual();
  if (n < 3) agwIrPasso(n + 1);
  else salvarNovoAgendamento();
}

function agwChip(texto, ativo, aoTocar) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'agw-chip';
  b.textContent = texto;
  b.setAttribute('aria-pressed', ativo ? 'true' : 'false');
  b.onclick = aoTocar;
  return b;
}

function agwRenderQuando() {
  const dias = document.getElementById('agwDias');
  const horas = document.getElementById('agwHoras');
  const inData = document.getElementById('agdData');
  const selHora = document.getElementById('agdHora');
  if (!dias || !horas || !inData || !selHora) return;

  // 4 próximos dias de atendimento (respeita dias da semana e datas bloqueadas)
  let lista = listarProximasDatasDisponiveis(obterDisponibilidadeOficina(), 60).slice(0, 4);
  if (inData.value && lista.indexOf(inData.value) < 0) lista = [inData.value].concat(lista.slice(0, 3)).sort();
  dias.textContent = '';
  lista.forEach(function(iso) {
    const d = new Date(iso + 'T12:00:00');
    const sem = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    dias.appendChild(agwChip(sem.charAt(0).toUpperCase() + sem.slice(1) + ' ' + d.getDate(), iso === inData.value, function() {
      inData.value = iso;
      agwRenderQuando();
    }));
  });

  horas.textContent = '';
  Array.from(selHora.options).forEach(function(o) {
    if (!o.value) return;
    horas.appendChild(agwChip(o.value, o.value === selHora.value, function() {
      selHora.value = o.value;
      agwRenderQuando();
    }));
  });

  document.getElementById('agwResumoCliente').textContent =
    [agwValor('agdNome'), agwValor('agdVeiculo')].filter(Boolean).join(' · ');
  let quando = 'escolha o dia e o horário';
  if (inData.value) {
    const d = new Date(inData.value + 'T12:00:00');
    quando = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') + ' ' +
      d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) +
      (selHora.value ? ' às ' + selHora.value : ' · escolha o horário');
  }
  document.getElementById('agwResumoServico').textContent =
    [agwValor('agdServico'), quando].filter(Boolean).join(' · ');
}
