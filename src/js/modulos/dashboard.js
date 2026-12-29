/* ======================================================================
   Dashboard e resumo financeiro
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function abrirResumoMobile() {
 const resumo = document.querySelector('.resumo');
 if (!resumo) return;

 if (resumo.style.display === 'block' || resumo.classList.contains('aberto')) {
 resumo.classList.remove('aberto');
 resumo.style.display = 'none';
 } else {
 resumo.classList.add('resumo-anim');
 resumo.style.display = 'block';
 void resumo.offsetWidth;
 resumo.classList.add('aberto');

 if (!document.getElementById('btn-fechar-resumo')) {
 const btnFechar = document.createElement('button');
 btnFechar.id = 'btn-fechar-resumo';
 btnFechar.innerHTML = '✖ Fechar';
 btnFechar.style.cssText = "width:100%; margin-bottom:20px; padding:10px; background:#f1f5f9; border:none; border-radius:8px;";
 btnFechar.onclick = () => {
 resumo.classList.remove('aberto');
 resumo.style.display = 'none';
 };
 resumo.prepend(btnFechar);
 }
 }
}

function sincronizarResumoComAba(naMateriais) {
 const resumo = document.querySelector('.resumo');
 const btnFlutuante = document.getElementById('btn-resumo-flutuante');
 const isMobile = window.matchMedia && window.matchMedia('(max-width: 992px)').matches;

 if (btnFlutuante) {
 if (isMobile) {
 btnFlutuante.style.display = naMateriais ? 'flex' : 'none';
 }
 }

 if (!resumo) return;

 if (naMateriais) {
 if (isMobile) {
 // Mobile: NÃO abre sozinho — só pelo botão flutuante
 resumo.classList.remove('aberto', 'resumo-anim');
 resumo.style.display = 'none';
 } else {
 resumo.style.display = '';
 resumo.classList.remove('resumo-anim', 'aberto');
 }
 } else {
 resumo.classList.remove('aberto', 'resumo-anim');
 resumo.style.display = 'none';
 }
}

function parseDataHistorico(dataStr) {
 if (!dataStr) return null;
 try {
 if (String(dataStr).includes('/')) {
 const parte = String(dataStr).split(',')[0].trim();
 const bits = parte.split('/');
 if (bits.length >= 3) {
 const dia = parseInt(bits[0], 10);
 const mes = parseInt(bits[1], 10);
 const ano = parseInt(bits[2], 10);
 if (dia && mes && ano) return new Date(ano, mes - 1, dia);
 }
 }
 const d = new Date(dataStr);
 if (!isNaN(d.getTime())) return d;
 } catch (e) {}
 return null;
}

function isRegistroVenda(item) {
 if (!item) return false;
 if (item.tipo_registro === 'VENDA_DIRETA_BALCAO' || item.tipo_registro === 'LOJA_VIRTUAL') return true;
 if (item.tipo_servico === '[VENDA DIRETA]') return true;
 if (item.veiculo && item.veiculo.tipo_servico && String(item.veiculo.tipo_servico).includes('[VENDA DIRETA]')) return true;
 return false;
}

function isVendaPaga(item) {
 if (!item) return false;
 const status = String(item.status || '').trim().toLowerCase();

 return status.includes('pago') && !status.includes('aguardando');
}

function valorVenda(item) {
 let v = item.total_pago || item.valor_total || item.totalCobrado || 0;
 if (typeof v === 'string') v = parseFloat(v.replace('R$', '').replace(/\./g, '').replace(',', '.').trim()) || 0;
 return parseFloat(v) || 0;
}

function valorOrcamento(item) {
 return parseFloat(item.totalCobrado) || parseFloat(item.total) || 0;
}

function dataReferenciaDashboard(item) {
 if (item.pago_em && String(item.status || '').trim().toLowerCase() === 'pago') {
 const dp = new Date(item.pago_em);
 if (!isNaN(dp.getTime())) return dp;
 }

 if (item.concluido_em) {
 const d = new Date(item.concluido_em);
 if (!isNaN(d.getTime())) return d;
 }
 if (item.confirmado_em) {
 const d = new Date(item.confirmado_em);
 if (!isNaN(d.getTime())) return d;
 }
 if (item.agendamento && item.agendamento.data) {
 const d = new Date(item.agendamento.data + 'T12:00:00');
 if (!isNaN(d.getTime())) return d;
 }
 return parseDataHistorico(item.data);
}

function custoMateriaisOrc(item) {
 let c = item.totalMateriaisCalculado !== undefined ? item.totalMateriaisCalculado : (item.totalMateriais || 0);
 return parseFloat(c) || 0;
}

function obterPeriodoDashboard() {
 const inputIni = document.getElementById('dashDataInicio');
 const inputFim = document.getElementById('dashDataFim');
 let ini = inputIni && inputIni.value ? new Date(inputIni.value + 'T00:00:00') : null;
 let fim = inputFim && inputFim.value ? new Date(inputFim.value + 'T23:59:59') : null;

 if (!ini && !fim) {
 const ano = new Date().getFullYear();
 ini = new Date(ano, 0, 1);
 fim = new Date(ano, 11, 31, 23, 59, 59);
 if (inputIni) inputIni.value = `${ano}-01-01`;
 if (inputFim) inputFim.value = `${ano}-12-31`;
 } else if (ini && !fim) {
 fim = new Date();
 fim.setHours(23, 59, 59, 999);
 if (inputFim) inputFim.value = fim.toISOString().slice(0, 10);
 } else if (!ini && fim) {
 ini = new Date(fim.getFullYear(), 0, 1);
 if (inputIni) inputIni.value = ini.toISOString().slice(0, 10);
 }

 if (ini && fim && ini > fim) {
 const tmp = ini; ini = fim; fim = tmp;
 if (inputIni) inputIni.value = ini.toISOString().slice(0, 10);
 if (inputFim) inputFim.value = fim.toISOString().slice(0, 10);
 }
 return { ini, fim };
}

function definirPeriodoRapido(tipo) {
 const inputIni = document.getElementById('dashDataInicio');
 const inputFim = document.getElementById('dashDataFim');
 if (!inputIni || !inputFim) return;

 const hoje = new Date();
 let ini, fim;

 __dashPeriodoRapido = tipo || 'mes';
 document.querySelectorAll('.dash-tab').forEach(function(b) { b.classList.remove('active'); });
 document.querySelectorAll('.chip-periodo').forEach(function(c) { c.classList.remove('active'); });
 try {
   if (typeof event !== 'undefined' && event && event.target && event.target.classList && event.target.classList.contains('chip-periodo')) {
     event.target.classList.add('active');
   }
 } catch (eChip) {}

 if (tipo === 'mes') {
 ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
 fim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
 } else if (tipo === 'ano') {
 ini = new Date(hoje.getFullYear(), 0, 1);
 fim = new Date(hoje.getFullYear(), 11, 31);
 } else {

 let minT = null, maxT = null;
 (historico || []).forEach(item => {
 const d = parseDataHistorico(item.data);
 if (!d) return;
 const t = d.getTime();
 if (minT === null || t < minT) minT = t;
 if (maxT === null || t > maxT) maxT = t;
 });
 (gastosOficina || []).forEach(g => {
 const d = typeof parseDataGasto === 'function' ? parseDataGasto(g) : null;
 if (!d) return;
 const t = d.getTime();
 if (minT === null || t < minT) minT = t;
 if (maxT === null || t > maxT) maxT = t;
 });
 ini = minT !== null ? new Date(minT) : new Date(hoje.getFullYear(), 0, 1);
 fim = maxT !== null ? new Date(maxT) : hoje;
 }

 const fmt = (d) => {
 const y = d.getFullYear();
 const m = String(d.getMonth() + 1).padStart(2, '0');
 const day = String(d.getDate()).padStart(2, '0');
 return `${y}-${m}-${day}`;
 };
 inputIni.value = fmt(ini);
 inputFim.value = fmt(fim);
 renderDashboard();
}

function dataNoPeriodo(data, ini, fim) {
 if (!data) return false;
 const t = data.getTime();
 if (ini && t < ini.getTime()) return false;
 if (fim && t > fim.getTime()) return false;
 return true;
}

function calcularDadosPorPeriodo(ini, fim) {
 const mapa = {};
 let totalFatOrc = 0, totalMat = 0, totalVendas = 0, totalServicos = 0, totalGastos = 0;
 let qtdOrc = 0, qtdVendas = 0, qtdServicos = 0, qtdGastos = 0;
 const nomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

 function garantirMes(chave, dataRef) {
 if (!mapa[chave]) {
 mapa[chave] = { fatOrc: 0, materiais: 0, vendas: 0, servicos: 0, gastos: 0, qtdOrc: 0, qtdVendas: 0, qtdServicos: 0, qtdGastos: 0, label: '' };
 }
 if (dataRef) mapa[chave].label = nomes[dataRef.getMonth()] + '/' + dataRef.getFullYear();
 return mapa[chave];
 }

 const lista = Array.isArray(historico) ? historico : [];
 lista.forEach(item => {
 const data = dataReferenciaDashboard(item);
 if (!dataNoPeriodo(data, ini, fim)) return;

 const chave = data.getFullYear() + '-' + String(data.getMonth() + 1).padStart(2, '0');
 const slot = garantirMes(chave, data);

 if (isRegistroVenda(item)) {
 if (!isVendaPaga(item)) return;
 const v = valorVenda(item);
 slot.vendas += v;
 slot.qtdVendas += 1;
 totalVendas += v;
 qtdVendas += 1;
 return;
 }

 if (isRegistroAgendamento(item)) {
 if (!isAgendamentoConcluido(item)) return;
 const v = valorServicoAgenda(item);
 if (v <= 0) return;
 if (item.orcamento_aceito) {
 const matAg = custoMateriaisOrc(item);
 slot.materiais += matAg;
 totalMat += matAg;
 }
 slot.servicos += v;
 slot.qtdServicos += 1;
 totalServicos += v;
 qtdServicos += 1;
 return;
 }

 const status = (item.status || '').toString().trim().toLowerCase();
 if (status !== 'pago') return;
 const fat = valorOrcamento(item);
 const mat = custoMateriaisOrc(item);
 slot.fatOrc += fat;
 slot.materiais += mat;
 slot.qtdOrc += 1;
 totalFatOrc += fat;
 totalMat += mat;
 qtdOrc += 1;
 });

 (Array.isArray(gastosOficina) ? gastosOficina : []).forEach(g => {
 if (!g || g.modelo_recorrente) return;
 const data = parseDataGasto(g);
 if (!dataNoPeriodo(data, ini, fim)) return;
 const chave = data.getFullYear() + '-' + String(data.getMonth() + 1).padStart(2, '0');
 const slot = garantirMes(chave, data);
 const v = parseFloat(g.valor) || 0;
 if (v <= 0) return;
 slot.gastos += v;
 slot.qtdGastos += 1;
 totalGastos += v;
 qtdGastos += 1;
 });

 const chaves = Object.keys(mapa).sort();
 return {
 totalFatOrc, totalMat, totalVendas, totalServicos, totalGastos,
 qtdOrc, qtdVendas, qtdServicos, qtdGastos,
 labels: chaves.map(k => mapa[k].label),
 fatOrc: chaves.map(k => mapa[k].fatOrc),
 servicos: chaves.map(k => mapa[k].servicos),
 materiais: chaves.map(k => mapa[k].materiais),
 vendas: chaves.map(k => mapa[k].vendas),
 gastos: chaves.map(k => mapa[k].gastos),
 linhas: chaves.map(k => ({
 label: mapa[k].label,
 fatOrc: mapa[k].fatOrc,
 servicos: mapa[k].servicos,
 materiais: mapa[k].materiais,
 vendas: mapa[k].vendas,
 gastos: mapa[k].gastos,
 qtdOrc: mapa[k].qtdOrc,
 qtdServicos: mapa[k].qtdServicos,
 qtdVendas: mapa[k].qtdVendas,
 qtdGastos: mapa[k].qtdGastos
 }))
 };
}

function definirPeriodoDashRapido(periodo, btn) {
  __dashPeriodoRapido = periodo || 'hoje';
  document.querySelectorAll('.dash-tab').forEach(function(b) {
    b.classList.toggle('active', b.getAttribute('data-periodo') === __dashPeriodoRapido);
  });
  document.querySelectorAll('.chip-periodo').forEach(function(c) {
    c.classList.remove('active');
  });
  // sincroniza inputs de data do dashboard detalhado
  var hoje = new Date();
  var ini = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  var fim = new Date(ini);
  if (periodo === 'ontem') {
    ini.setDate(ini.getDate() - 1);
    fim = new Date(ini);
  } else if (periodo === '7dias') {
    ini.setDate(ini.getDate() - 6);
  }
  function ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }
  var elIni = document.getElementById('dashDataInicio');
  var elFim = document.getElementById('dashDataFim');
  if (elIni) elIni.value = ymd(ini);
  if (elFim) elFim.value = ymd(fim);
  if (typeof renderDashboard === 'function') renderDashboard();
}

function dashAtalhoNovaOS() {
  try {
    if (typeof mostrarAba === 'function') mostrarAba('materiais');
    setTimeout(function() {
      try {
        var nome = document.getElementById('clienteNome') || document.getElementById('orcCliente');
        if (nome && nome.focus) nome.focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {}
    }, 250);
  } catch (e) { console.warn(e); }
}

function dashAtalhoOrcamento() {
  try {
    if (typeof mostrarAba === 'function') mostrarAba('materiais');
    setTimeout(function() {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (typeof mostrarToast === 'function') mostrarToast('Monte o orçamento e toque em Salvar Orçamento', 'aviso');
      } catch (e) {}
    }, 250);
  } catch (e) { console.warn(e); }
}

function fecharResumoFinanceiro() {
  var ov = document.getElementById('rf-subtela');
  if (ov) {
    ov.style.display = 'none';
    ov.setAttribute('aria-hidden', 'true');
  }
  document.body.style.overflow = '';
  var btn = document.getElementById('btnToggleResumoFin');
  if (btn) btn.classList.remove('ativo');
}

function toggleResumoFinanceiro() {
  var ov = document.getElementById('rf-subtela');
  if (!ov) {
    // fallback antigo
    var box = document.getElementById('dashDetalhesBox');
    if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
    return;
  }
  if (ov.style.display === 'flex' || ov.style.display === 'block') {
    fecharResumoFinanceiro();
  } else {
    abrirResumoFinanceiroToast();
  }
}

function rfIrPara(page) {
  __rfPage = page || 0;
  var track = document.getElementById('rfTrack');
  if (track) {
    var w = track.clientWidth || 1;
    track.scrollTo({ left: __rfPage * w, behavior: 'smooth' });
  }
  document.querySelectorAll('.rf-dot').forEach(function(d) {
    d.classList.toggle('active', parseInt(d.getAttribute('data-page'), 10) === __rfPage);
  });
}

function rfSyncDotsFromScroll() {
  var track = document.getElementById('rfTrack');
  if (!track) return;
  var w = track.clientWidth || 1;
  var page = Math.round(track.scrollLeft / w);
  if (page !== __rfPage) {
    __rfPage = page;
    document.querySelectorAll('.rf-dot').forEach(function(d) {
      d.classList.toggle('active', parseInt(d.getAttribute('data-page'), 10) === __rfPage);
    });
  }
}

function rfDefinirPeriodo(tipo) {
  if (tipo === 'hoje' || tipo === 'ontem' || tipo === '7dias') {
    if (typeof definirPeriodoDashRapido === 'function') definirPeriodoDashRapido(tipo);
  } else if (typeof definirPeriodoRapido === 'function') {
    definirPeriodoRapido(tipo);
  }
  document.querySelectorAll('.rf-chip').forEach(function(c) {
    c.classList.toggle('active', c.getAttribute('data-p') === tipo);
  });
  // sync date inputs from dashboard
  var di = document.getElementById('dashDataInicio');
  var df = document.getElementById('dashDataFim');
  var ri = document.getElementById('rfDataInicio');
  var rf = document.getElementById('rfDataFim');
  if (di && ri) ri.value = di.value;
  if (df && rf) rf.value = df.value;
  atualizarSubtelaResumoFinanceiro();
}

function rfAplicarDatas() {
  var ri = document.getElementById('rfDataInicio');
  var rf = document.getElementById('rfDataFim');
  var di = document.getElementById('dashDataInicio');
  var df = document.getElementById('dashDataFim');
  if (ri && di) di.value = ri.value;
  if (rf && df) df.value = rf.value;
  document.querySelectorAll('.rf-chip').forEach(function(c) { c.classList.remove('active'); });
  if (typeof renderDashboard === 'function') renderDashboard();
  atualizarSubtelaResumoFinanceiro();
}

function atualizarSubtelaResumoFinanceiro() {
  try {
    var periodo = (typeof obterPeriodoDashboard === 'function') ? obterPeriodoDashboard() : { ini: null, fim: null };
    var ini = periodo.ini, fim = periodo.fim;
    var dados = (typeof calcularDadosPorPeriodo === 'function') ? calcularDadosPorPeriodo(ini, fim) : {};
    var fmt = (typeof formatarBRL === 'function') ? formatarBRL : function(v) { return 'R$ ' + Number(v || 0).toFixed(2); };
    var fat = (dados.totalFatOrc || 0) + (dados.totalServicos || 0) + (dados.totalVendas || 0);
    var mat = dados.totalMat || 0;
    var gastos = dados.totalGastos || 0;
    var lucro = fat - mat - gastos;

    var set = function(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    set('rfFatTotal', fmt(fat));
    set('rfLucroTotal', 'Lucro: ' + fmt(lucro));
    set('rfKpiFatOrc', fmt(dados.totalFatOrc || 0));
    set('rfKpiFatOrcSub', (dados.qtdOrc || 0) + ' OS paga(s)');
    set('rfKpiServ', fmt(dados.totalServicos || 0));
    set('rfKpiServSub', (dados.qtdServicos || 0) + ' serviço(s)');
    set('rfKpiVendas', fmt(dados.totalVendas || 0));
    set('rfKpiVendasSub', (dados.qtdVendas || 0) + ' venda(s)');
    set('rfKpiMat', fmt(mat));
    set('rfKpiMatSub', 'Custo materiais');
    set('rfKpiGastos', fmt(gastos));
    set('rfKpiGastosSub', (dados.qtdGastos || 0) + ' despesa(s)');
    set('rfKpiLucro', fmt(lucro));
    set('rfKpiLucroSub', 'Receitas − custos');

    var pl = document.getElementById('rfPeriodoLabel');
    if (pl) {
      if (ini && fim && typeof formatarDataBR === 'function') {
        pl.textContent = formatarDataBR(ini) + ' → ' + formatarDataBR(fim);
      } else {
        pl.textContent = 'Período selecionado';
      }
    }
    var foot = document.getElementById('rfFootnote');
    if (foot) {
      foot.textContent = (dados.qtdOrc || 0) + ' OS · ' + (dados.qtdServicos || 0) + ' serviços · ' + (dados.qtdVendas || 0) + ' vendas no período';
    }

    // tabela mensal resumida
    var tbody = document.getElementById('rfTabelaMensal');
    if (tbody) {
      var linhas = dados.linhas || [];
      if (!linhas.length) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:#94a3b8;">Sem dados</td></tr>';
      } else {
        tbody.innerHTML = linhas.slice().reverse().slice(0, 12).map(function(m) {
          var fatM = (m.fatOrc || 0) + (m.servicos || 0) + (m.vendas || 0);
          var lucM = fatM - (m.materiais || 0) - (m.gastos || 0);
          return '<tr><td>' + (m.label || m.mes || '—') + '</td><td>' + fmt(fatM) + '</td><td>' + fmt(lucM) + '</td></tr>';
        }).join('');
      }
    }

    // sync date inputs
    var di = document.getElementById('dashDataInicio');
    var df = document.getElementById('dashDataFim');
    var ri = document.getElementById('rfDataInicio');
    var rff = document.getElementById('rfDataFim');
    if (di && ri && !ri.value) ri.value = di.value;
    if (df && rff && !rff.value) rff.value = df.value;
    if (di && ri) ri.value = di.value;
    if (df && rff) rff.value = df.value;

    renderGraficoResumoFinanceiro(dados);
  } catch (e) {
    console.warn('atualizarSubtelaResumoFinanceiro', e);
  }
}

function renderGraficoResumoFinanceiro(dados) {
  var canvas = document.getElementById('graficoFinanceiroRf');
  if (!canvas) return;

  var fmt = (typeof formatarBRL === 'function') ? formatarBRL : function(v) { return 'R$ ' + Number(v || 0).toFixed(2); };

  var fatOrc = Number(dados && dados.totalFatOrc) || 0;
  var serv = Number(dados && dados.totalServicos) || 0;
  var vendas = Number(dados && dados.totalVendas) || 0;
  var mat = Number(dados && dados.totalMat) || 0;
  var gastos = Number(dados && dados.totalGastos) || 0;
  var fatTotal = fatOrc + serv + vendas;
  var lucro = fatTotal - mat - gastos;

  var slices = [
    { nome: 'OS pagas', valor: fatOrc, cor: '#10b981', tipo: 'receita' },
    { nome: 'Serviços', valor: serv, cor: '#8b5cf6', tipo: 'receita' },
    { nome: 'Vendas loja', valor: vendas, cor: '#f59e0b', tipo: 'receita' },
    { nome: 'Materiais', valor: mat, cor: '#ef4444', tipo: 'custo' },
    { nome: 'Gastos oficina', valor: gastos, cor: '#64748b', tipo: 'custo' }
  ];
  // remove fatias zeradas para o gráfico ficar limpo (mantém legenda com 0)
  var slicesGraf = slices.filter(function(s) { return s.valor > 0.009; });
  if (!slicesGraf.length) {
    slicesGraf = [{ nome: 'Sem dados', valor: 1, cor: '#e2e8f0', tipo: 'vazio' }];
  }
  var somaGraf = slicesGraf.reduce(function(a, s) { return a + s.valor; }, 0) || 1;

  // centro
  var cLabel = document.getElementById('rfDoughnutCenterLabel');
  var cVal = document.getElementById('rfDoughnutCenterValor');
  if (cLabel) cLabel.textContent = 'Lucro';
  if (cVal) cVal.textContent = fmt(lucro);
  var sub = document.getElementById('rfChartSub');
  if (sub) sub.textContent = 'Receitas ' + fmt(fatTotal) + ' · Custos ' + fmt(mat + gastos);

  // legenda detalhada
  var leg = document.getElementById('rfDoughnutLegend');
  if (leg) {
    var somaAll = slices.reduce(function(a, s) { return a + s.valor; }, 0) || 1;
    leg.innerHTML = slices.map(function(s) {
      var pct = ((s.valor / somaAll) * 100).toFixed(1).replace('.', ',') + '%';
      return '<div class="rf-legend-row">'
        + '<span class="rf-legend-dot" style="background:' + s.cor + '"></span>'
        + '<span class="rf-legend-name">' + s.nome + '</span>'
        + '<span class="rf-legend-pct">' + pct + '</span>'
        + '<span class="rf-legend-val">' + fmt(s.valor) + '</span>'
        + '</div>';
    }).join('');
  }

  function draw(ChartLib) {
    if (graficoFinanceiroRfInstance) {
      try { graficoFinanceiroRfInstance.destroy(); } catch (e) {}
      graficoFinanceiroRfInstance = null;
    }
    graficoFinanceiroRfInstance = new ChartLib(canvas, {
      type: 'doughnut',
      data: {
        labels: slicesGraf.map(function(s) { return s.nome; }),
        datasets: [{
          data: slicesGraf.map(function(s) { return s.valor; }),
          backgroundColor: slicesGraf.map(function(s) { return s.cor; }),
          borderColor: '#fff',
          borderWidth: 3,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(ctx) {
                var v = ctx.raw || 0;
                var p = ((v / somaGraf) * 100).toFixed(1).replace('.', ',');
                return ' ' + ctx.label + ': ' + fmt(v) + ' (' + p + '%)';
              }
            }
          }
        }
      }
    });
  }

  if (typeof Chart !== 'undefined') {
    draw(Chart);
  } else if (typeof ensureChartJS === 'function') {
    ensureChartJS().then(function(C) { draw(C || Chart); }).catch(function() {});
  }
}

function abrirResumoFinanceiroToast() {
  try {
    var ov = document.getElementById('rf-subtela');
    if (!ov) {
      if (typeof mostrarToast === 'function') mostrarToast('Subtela de resumo indisponível.', 'erro');
      return;
    }
    // garante datas do dashboard
    if (typeof renderDashboard === 'function') {
      try { renderDashboard(); } catch (e0) {}
    }
    ov.style.display = 'flex';
    ov.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var btn = document.getElementById('btnToggleResumoFin');
    if (btn) btn.classList.add('ativo');

    // marca chip ativo
    var tipo = (typeof __dashPeriodoRapido !== 'undefined') ? __dashPeriodoRapido : 'hoje';
    document.querySelectorAll('.rf-chip').forEach(function(c) {
      c.classList.toggle('active', c.getAttribute('data-p') === tipo);
    });

    atualizarSubtelaResumoFinanceiro();
    setTimeout(function() { rfIrPara(0); }, 30);

    // scroll listener once
    var track = document.getElementById('rfTrack');
    if (track && !track.__rfBound) {
      track.__rfBound = true;
      track.addEventListener('scroll', function() {
        if (track.__rfT) clearTimeout(track.__rfT);
        track.__rfT = setTimeout(rfSyncDotsFromScroll, 60);
      }, { passive: true });
    }
  } catch (e) {
    console.warn(e);
    if (typeof mostrarToast === 'function') mostrarToast('Não foi possível abrir o resumo.', 'erro');
  }
}

function obterLabelPeriodoDash(ini, fim) {
  if (!ini || !fim) {
    var map0 = { hoje: 'Faturamento de Hoje', ontem: 'Faturamento de Ontem', '7dias': 'Faturamento (7 dias)', mes: 'Faturamento deste mês', ano: 'Faturamento deste ano', tudo: 'Faturamento total' };
    return map0[__dashPeriodoRapido] || 'Faturamento';
  }
  var hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  var ini0 = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate());
  var fim0 = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate());
  var ymd = function(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  if (ymd(ini0) === ymd(hoje) && ymd(fim0) === ymd(hoje)) return 'Faturamento de Hoje';
  var ontem = new Date(hoje); ontem.setDate(ontem.getDate() - 1);
  if (ymd(ini0) === ymd(ontem) && ymd(fim0) === ymd(ontem)) return 'Faturamento de Ontem';
  var d7 = new Date(hoje); d7.setDate(d7.getDate() - 6);
  if (ymd(ini0) === ymd(d7) && ymd(fim0) === ymd(hoje)) return 'Faturamento (7 dias)';
  var mesIni = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  var mesFim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
  if (ymd(ini0) === ymd(mesIni) && ymd(fim0) === ymd(mesFim)) return 'Faturamento deste mês';
  var anoIni = new Date(hoje.getFullYear(), 0, 1);
  var anoFim = new Date(hoje.getFullYear(), 11, 31);
  if (ymd(ini0) === ymd(anoIni) && ymd(fim0) === ymd(anoFim)) return 'Faturamento deste ano';
  if (typeof formatarDataBR === 'function') {
    return 'Faturamento · ' + formatarDataBR(ini0) + ' → ' + formatarDataBR(fim0);
  }
  return 'Faturamento do período';
}

function toggleDashValores() {
  __dashValoresOcultos = !__dashValoresOcultos;
  var el = document.getElementById('dashFatValor');
  if (el) {
    if (__dashValoresOcultos) {
      el.setAttribute('data-real', el.textContent);
      el.textContent = 'R$ •••••';
    } else if (el.getAttribute('data-real')) {
      el.textContent = el.getAttribute('data-real');
    }
  }
}

function atualizarDashMobileUI(dados, ini, fim) {
  try {
    // Faturamento do período rápido (OS + serviços + vendas)
    var fat = (dados.totalFatOrc || 0) + (dados.totalServicos || 0) + (dados.totalVendas || 0);
    var fatEl = document.getElementById('dashFatValor');
    if (fatEl) {
      var txt = (typeof formatarBRL === 'function') ? formatarBRL(fat) : ('R$ ' + fat.toFixed(2));
      if (__dashValoresOcultos) {
        fatEl.setAttribute('data-real', txt);
        fatEl.textContent = 'R$ •••••';
      } else {
        fatEl.textContent = txt;
      }
    }
    var lbl = document.getElementById('dashFatLabel');
    if (lbl) lbl.textContent = obterLabelPeriodoDash(ini, fim);
    var hint = document.getElementById('dashFatHint');
    if (hint) {
      var agora = new Date();
      hint.textContent = 'Valor atualizado agora · ' + String(agora.getHours()).padStart(2,'0') + ':' + String(agora.getMinutes()).padStart(2,'0');
    }
    var sub = document.getElementById('dashHeroSub');
    if (sub) {
      var nome = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.nome) ? dadosOficina.nome : 'sua oficina';
      sub.textContent = 'Visão geral de ' + nome;
    }

        // Status: orçamentos + agenda (exclui só venda de produto)
    var lista = (typeof historico !== 'undefined' && Array.isArray(historico)) ? historico : [];
    var pend = 0, serv = 0, ok = 0, pago = 0;
    lista.forEach(function(h) {
      if (!h) return;
      var tipo = String(h.tipo_registro || '');
      if (tipo === 'VENDA_DIRETA_BALCAO' || tipo === 'LOJA_VIRTUAL') return;
      var stRaw = String(h.status || '');
      var st = stRaw.toLowerCase();
      try { st = st.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (eN) {}
      // Pagos (orçamento/agenda)
      if (st.indexOf('pago') >= 0) { pago++; return; }
      // Concluídos
      if (st.indexOf('conclu') >= 0 || st.indexOf('pronto') >= 0 || st.indexOf('finaliz') >= 0) { ok++; return; }
      // Em serviço = Em Execução (histórico ou agenda)
      if (st.indexOf('execu') >= 0 || st.indexOf('em execucao') >= 0 || st.indexOf('andamento') >= 0 || stRaw === 'Em Execução') { serv++; return; }
      // Cancelados fora
      if (st.indexOf('cancel') >= 0) return;
      // Pendentes: Orçamento, Agendado, Confirmado, vazio...
      pend++;
    });
    var setN = function(id, n) { var e = document.getElementById(id); if (e) e.textContent = String(n); };
    setN('dashStPend', pend);
    setN('dashStServ', serv);
    setN('dashStOk', ok);
    setN('dashStPago', pago);

    // Agenda por dia (hoje + 3 dias) — usa agendamento.data (ISO)
    if (typeof window.__dashAgendaOffset !== 'number') window.__dashAgendaOffset = 0;
    if (window.__dashAgendaOffset < 0) window.__dashAgendaOffset = 0;
    if (window.__dashAgendaOffset > 3) window.__dashAgendaOffset = 3;

    function _isoAddDays(n) {
      var d = new Date();
      d.setHours(0,0,0,0);
      d.setDate(d.getDate() + n);
      var y = d.getFullYear();
      var m = String(d.getMonth()+1).padStart(2,'0');
      var day = String(d.getDate()).padStart(2,'0');
      return { iso: y + '-' + m + '-' + day, date: d, labelDia: String(d.getDate()).padStart(2,'0'), labelMes: String(d.getMonth()+1).padStart(2,'0') };
    }
    function _nomeDiaSemana(d) {
      var nomes = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
      return nomes[d.getDay()];
    }
    function _tituloAgenda(offset) {
      if (offset === 0) return 'Agenda de Hoje';
      if (offset === 1) return 'Agenda de Amanhã';
      var info = _isoAddDays(offset);
      return 'Agenda · ' + _nomeDiaSemana(info.date) + ' ' + info.labelDia + '/' + info.labelMes;
    }

    // chips de dias
    var chipsBox = document.getElementById('dashAgendaDias');
    if (chipsBox) {
      var chipsHtml = '';
      for (var di = 0; di <= 3; di++) {
        var inf = _isoAddDays(di);
        var tit = di === 0 ? 'Hoje' : (di === 1 ? 'Amanhã' : _nomeDiaSemana(inf.date));
        chipsHtml += '<button type="button" class="dash-ag-chip' + (window.__dashAgendaOffset === di ? ' active' : '') + '" onclick="dashAgendaIrParaDia(' + di + ')">'
          + tit + '<strong>' + inf.labelDia + '/' + inf.labelMes + '</strong></button>';
      }
      chipsBox.innerHTML = chipsHtml;
    }
    var titEl = document.getElementById('dashAgendaTitulo');
    if (titEl) titEl.textContent = _tituloAgenda(window.__dashAgendaOffset);

    var box = document.getElementById('dashAgendaHoje');
    if (box) {
      var alvo = _isoAddDays(window.__dashAgendaOffset);
      var alvoIso = alvo.iso;
      var itens = [];
      var listaAg = (typeof historico !== 'undefined' && Array.isArray(historico)) ? historico : [];
      listaAg.forEach(function(h) {
        if (!h) return;
        var isAg = (h.tipo_registro === 'AGENDAMENTO') || (h.agendamento && h.agendamento.data);
        if (!isAg) return;
        var st = String(h.status || '');
        if (st === 'Cancelado') return;
        var dataIso = '';
        if (h.agendamento && h.agendamento.data) dataIso = String(h.agendamento.data).slice(0, 10);
        if (!dataIso) return;
        if (dataIso !== alvoIso) return;
        var nomeCli = '';
        if (h.cliente) {
          if (typeof h.cliente === 'object') nomeCli = h.cliente.nome || '';
          else nomeCli = String(h.cliente);
        }
        nomeCli = nomeCli || h.cliente_nome || 'Cliente';
        var servico = h.servico_nome || (h.veiculo && (h.veiculo.tipo_servico || h.veiculo.modelo)) || 'Serviço';
        var hora = (h.agendamento && h.agendamento.hora) || h.hora || h.horario || '--:--';
        var valor = parseFloat(h.totalCobrado || h.servico_preco || h.valor || 0) || 0;
        itens.push({ hora: hora, nome: nomeCli, servico: String(servico).slice(0, 40), valor: valor });
      });
      itens.sort(function(a, b) { return String(a.hora).localeCompare(String(b.hora)); });
      itens = itens.slice(0, 8);
      if (!itens.length) {
        box.innerHTML = '<p class="dash-empty">Nenhum agendamento para ' + (window.__dashAgendaOffset === 0 ? 'hoje' : 'este dia') + '.</p>';
      } else {
        box.innerHTML = itens.map(function(it) {
          var extra = it.valor > 0 ? (' · R$ ' + it.valor.toFixed(2).replace('.', ',')) : '';
          return '<div class="dash-ag-item"><div class="dash-ag-hora">' + it.hora + '</div>'
            + '<div class="dash-ag-info"><div class="dash-ag-nome">' + it.nome + '</div>'
            + '<div class="dash-ag-serv">' + it.servico + extra + '</div></div></div>';
        }).join('');
      }
    }
  try { if (typeof dashAgendaSetupSwipe === 'function') dashAgendaSetupSwipe(); } catch(_s) {}
  } catch (e) { console.warn('[dash mobile]', e); }
}

function renderDashboard() {
 const canvas = document.getElementById('graficoFinanceiro');

 if (canvas && typeof Chart === 'undefined') {
 if (canvas.__chartLoading) return;
 canvas.__chartLoading = true;
 const placeholder = canvas.parentElement;
 if (placeholder && !placeholder.querySelector('.chart-loading-hint')) {
 const hint = document.createElement('p');
 hint.className = 'chart-loading-hint';
 hint.style.cssText = 'text-align:center;color:#94a3b8;font-size:13px;font-weight:600;padding:24px;';
 hint.textContent = 'Carregando gráfico...';
 placeholder.appendChild(hint);
 }
 ensureChartJS().then(function() {
 canvas.__chartLoading = false;
 const h = placeholder && placeholder.querySelector('.chart-loading-hint');
 if (h) h.remove();
 renderDashboard();
 }).catch(function(err) {
 canvas.__chartLoading = false;
 console.error(err);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível carregar o gráfico.', 'erro');
 });
 return;
 }

 const { ini, fim } = obterPeriodoDashboard();
 const dados = calcularDadosPorPeriodo(ini, fim);

 if (typeof atualizarDashMobileUI === 'function') atualizarDashMobileUI(dados, ini, fim);
 const labelEl = document.getElementById('dashPeriodoLabel');
 if (labelEl) {
 labelEl.innerText = 'Período: ' + formatarDataBR(ini) + ' → ' + formatarDataBR(fim);
 }

 const set = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
 const totalGastos = dados.totalGastos || 0;
 const lucroTotal = (dados.totalFatOrc + dados.totalServicos + dados.totalVendas) - dados.totalMat - totalGastos;
 set('kpi-fat-orc', formatarBRL(dados.totalFatOrc));
 set('kpi-servicos', formatarBRL(dados.totalServicos));
 set('kpi-materiais', formatarBRL(dados.totalMat));
 set('kpi-vendas', formatarBRL(dados.totalVendas));
 set('kpi-gastos', formatarBRL(totalGastos));
 set('kpi-lucro', formatarBRL(lucroTotal));
 set('kpi-fat-orc-sub', dados.qtdOrc + ' orçamento(s) pago(s) no período');
 set('kpi-servicos-sub', dados.qtdServicos + ' serviço(s) concluído(s)');
 set('kpi-materiais-sub', 'Materiais das OS pagas no período');
 set('kpi-vendas-sub', dados.qtdVendas + ' venda(s) paga(s) no período');
 set('kpi-gastos-sub', (dados.qtdGastos || 0) + ' despesa(s) no período');
 set('kpi-lucro-sub', 'Receitas − materiais − gastos oficina');
 

 const tbody = document.getElementById('tabela-resumo-mensal');
 if (tbody) {
 let html = '';
 dados.linhas.forEach(m => {
 const g = m.gastos || 0;
 const lucro = (m.fatOrc + (m.servicos || 0) + m.vendas) - m.materiais - g;
 html += `<tr>
 <td>${m.label}</td>
 <td class="val-pos">${formatarBRL(m.fatOrc)}</td>
 <td style="color:#7c3aed;font-weight:700;">${formatarBRL(m.servicos || 0)}</td>
 <td class="val-neg">${formatarBRL(m.materiais)}</td>
 <td style="color:#64748b;font-weight:700;">${formatarBRL(g)}</td>
 <td class="${lucro >= 0 ? 'val-pos' : 'val-neg'}">${formatarBRL(lucro)}</td>
 <td style="color:#d97706;font-weight:700;">${formatarBRL(m.vendas)}</td>
 <td>${m.qtdOrc}</td>
 <td>${m.qtdServicos || 0}</td>
 <td>${m.qtdVendas}</td>
 </tr>`;
 });
 tbody.innerHTML = html || `<tr><td colspan="10" style="text-align:center;color:#94a3b8;padding:20px;">Nenhum dado neste período</td></tr>`;
 }

 if (graficoFinanceiroInstance) graficoFinanceiroInstance.destroy();

 const labels = dados.labels.length ? dados.labels : ['Sem dados'];
 const fatOrc = dados.labels.length ? dados.fatOrc : [0];
 const servicos = dados.labels.length ? (dados.servicos || []) : [0];
 const mat = dados.labels.length ? dados.materiais : [0];
 const vendas = dados.labels.length ? dados.vendas : [0];
 const gastosChart = dados.labels.length ? (dados.gastos || []) : [0];

 if (!canvas || typeof Chart === 'undefined') return;
graficoFinanceiroInstance = new Chart(canvas, {
 type: 'bar',
 data: {
 labels,
 datasets: [
 {
 label: 'Orçamentos (Pagos)',
 data: fatOrc,
 backgroundColor: 'rgba(16, 185, 129, 0.85)',
 borderRadius: 6,
 borderSkipped: false,
 maxBarThickness: 22
 },
 {
 label: 'Serviços concluídos',
 data: servicos,
 backgroundColor: 'rgba(139, 92, 246, 0.85)',
 borderRadius: 6,
 borderSkipped: false,
 maxBarThickness: 22
 },
 {
 label: 'Materiais',
 data: mat,
 backgroundColor: 'rgba(225, 29, 72, 0.8)',
 borderRadius: 6,
 borderSkipped: false,
 maxBarThickness: 22
 },
 {
 label: 'Vendas Loja',
 data: vendas,
 backgroundColor: 'rgba(245, 158, 11, 0.85)',
 borderRadius: 6,
 borderSkipped: false,
 maxBarThickness: 22
 },
 {
 label: 'Gastos Oficina',
 data: gastosChart,
 backgroundColor: 'rgba(100, 116, 139, 0.9)',
 borderRadius: 6,
 borderSkipped: false,
 maxBarThickness: 22
 }
 ]
 },
 options: {
 responsive: true,
 maintainAspectRatio: false,
 interaction: { mode: 'index', intersect: false },
 plugins: {
 legend: { display: false },
 tooltip: {
 callbacks: {
 label: (ctx) => ctx.dataset.label + ': ' + formatarBRL(ctx.parsed.y)
 }
 }
 },
 scales: {
 x: { grid: { display: false }, ticks: { font: { weight: '600', size: 11 }, color: '#64748b' } },
 y: {
 beginAtZero: true,
 grid: { color: '#f1f5f9' },
 ticks: {
 font: { size: 11 },
 color: '#94a3b8',
 callback: (v) => v >= 1000 ? 'R$ ' + (v / 1000).toFixed(1) + 'k' : 'R$ ' + v
 }
 }
 }
 }
 });
}

function coletarLinhasRelatorioDashboard(ini, fim) {
 const linhas = [];
 const lista = Array.isArray(historico) ? historico : [];
 lista.forEach(item => {
 const data = dataReferenciaDashboard(item);
 if (!dataNoPeriodo(data, ini, fim)) return;
 const dataStr = data ? data.toLocaleDateString('pt-BR') : '';
 const cliente = (item.cliente && item.cliente.nome) || item.cliente_nome || '';
 const tel = (item.cliente && item.cliente.tel) || '';

 if (isRegistroVenda(item)) {
 if (!isVendaPaga(item)) return;
 linhas.push({
 data: dataStr,
 tipo: 'Venda loja',
 cliente: cliente,
 telefone: tel,
 descricao: item.produto_nome || item.nome_produto || 'Produto',
 status: item.status || '',
 valor: valorVenda(item),
 materiais: 0,
 obs: 'Qtd: ' + (item.quantidade || 1)
 });
 return;
 }
 if (isRegistroAgendamento(item)) {
 if (!isAgendamentoConcluido(item)) return;
 const v = valorServicoAgenda(item);
 if (v <= 0) return;
 const serv = item.servico_nome || (item.veiculo && item.veiculo.tipo_servico) || 'Serviço';
 const ag = item.agendamento || {};
 linhas.push({
 data: dataStr,
 tipo: 'Serviço agenda',
 cliente: cliente,
 telefone: tel,
 descricao: serv,
 status: item.status || 'Concluído',
 valor: v,
 materiais: 0,
 obs: (ag.label || ((ag.data || '') + ' ' + (ag.hora || ''))).trim()
 });
 return;
 }
 const status = (item.status || '').toString().trim().toLowerCase();
 if (status !== 'pago') return;
 const veic = item.veiculo || {};
 linhas.push({
 data: dataStr,
 tipo: 'Orçamento OS',
 cliente: cliente,
 telefone: tel,
 descricao: veic.tipo_servico || veic.modelo || 'Orçamento',
 status: item.status || 'Pago',
 valor: valorOrcamento(item),
 materiais: custoMateriaisOrc(item),
 obs: (veic.placa ? 'Placa ' + veic.placa : '')
 });
 });
 linhas.sort((a, b) => {

 const pa = String(a.data).split('/');
 const pb = String(b.data).split('/');
 const da = pa.length === 3 ? pa[2] + pa[1] + pa[0] : a.data;
 const db = pb.length === 3 ? pb[2] + pb[1] + pb[0] : b.data;
 return String(da).localeCompare(String(db));
 });
 return linhas;
}

function exportarRelatorioDashboard(formato) {
 formato = (formato || 'csv').toLowerCase();
 const { ini, fim } = obterPeriodoDashboard();
 const linhas = coletarLinhasRelatorioDashboard(ini, fim);
 if (!linhas.length) {
 if (typeof mostrarToast === 'function') mostrarToast('Nenhum valor no período para exportar.', 'aviso');
 else alert('Nenhum valor no período para exportar.');
 return;
 }
 if (formato === 'pdf') {
 exportarRelatorioDashboardPDF(linhas, ini, fim);
 } else {
 exportarRelatorioDashboardCSV(linhas, ini, fim);
 }
}

function exportarRelatorioDashboardCSV(linhas, ini, fim) {
 const sep = ';';
 const header = ['Data', 'Tipo', 'Cliente', 'Telefone', 'Descrição', 'Status', 'Valor (R$)', 'Materiais (R$)', 'Obs'];
 const esc = (v) => {
 const s = String(v == null ? '' : v).replace(/"/g, '""');
 return '"' + s + '"';
 };
 const rows = [header.map(esc).join(sep)];
 let totValor = 0, totMat = 0;
 linhas.forEach(l => {
 totValor += l.valor || 0;
 totMat += l.materiais || 0;
 rows.push([
 l.data, l.tipo, l.cliente, l.telefone, l.descricao, l.status,
 (l.valor || 0).toFixed(2).replace('.', ','),
 (l.materiais || 0).toFixed(2).replace('.', ','),
 l.obs || ''
 ].map(esc).join(sep));
 });
 rows.push([esc('TOTAL'), '', '', '', '', '', esc(totValor.toFixed(2).replace('.', ',')), esc(totMat.toFixed(2).replace('.', ',')), ''].join(sep));

 const bom = '\ufeff';
 const blob = new Blob([bom + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 const d1 = ini ? ini.toISOString().slice(0, 10) : 'inicio';
 const d2 = fim ? fim.toISOString().slice(0, 10) : 'fim';
 a.href = url;
 a.download = 'relatorio-aldineicar-' + d1 + '_' + d2 + '.csv';
 document.body.appendChild(a);
 a.click();
 setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
 if (typeof mostrarToast === 'function') mostrarToast('CSV exportado!', 'sucesso');
}

function exportarRelatorioDashboardPDF(linhas, ini, fim) {
 if (!window.jspdf || !window.jspdf.jsPDF) {
 if (typeof mostrarToast === 'function') mostrarToast('Carregando gerador de PDF...', 'aviso');
 ensureJsPDF().then(function() {
 exportarRelatorioDashboardPDF(linhas, ini, fim);
 }).catch(function(err) {
 console.error(err);
 if (typeof mostrarToast === 'function') mostrarToast('jsPDF não carregado.', 'erro');
 else alert('jsPDF não carregado.');
 });
 return;
 }
 const { jsPDF } = window.jspdf;
 const doc = new jsPDF('p', 'mm', 'a4');
 const nomeOficina = (typeof dadosOficina !== 'undefined' && dadosOficina.nome) ? dadosOficina.nome : 'ALDINEICAR';
 let y = 14;
 doc.setFont('Helvetica', 'bold').setFontSize(14);
 doc.text(nomeOficina + ' — Relatório financeiro', 14, y); y += 7;
 doc.setFont('Helvetica', 'normal').setFontSize(10).setTextColor(80);
 doc.text('Período: ' + formatarDataBR(ini) + ' até ' + formatarDataBR(fim), 14, y); y += 5;
 doc.text('Gerado em: ' + new Date().toLocaleString('pt-BR'), 14, y); y += 8;
 doc.setTextColor(0);

 const colX = [14, 32, 55, 95, 130, 155, 180];
 doc.setFont('Helvetica', 'bold').setFontSize(8);
 ['Data', 'Tipo', 'Cliente', 'Descrição', 'Status', 'Valor', 'Mater.'].forEach((h, i) => doc.text(h, colX[i], y));
 y += 2;
 doc.setDrawColor(200).line(14, y, 196, y); y += 5;

 let totValor = 0, totMat = 0;
 doc.setFont('Helvetica', 'normal').setFontSize(8);
 linhas.forEach(l => {
 if (y > 280) { doc.addPage(); y = 14; }
 totValor += l.valor || 0;
 totMat += l.materiais || 0;
 const vals = [
 l.data,
 (l.tipo || '').slice(0, 12),
 (l.cliente || '').slice(0, 18),
 (l.descricao || '').slice(0, 16),
 (l.status || '').slice(0, 10),
 'R$ ' + (l.valor || 0).toFixed(2),
 'R$ ' + (l.materiais || 0).toFixed(2)
 ];
 vals.forEach((v, i) => doc.text(String(v), colX[i], y));
 y += 5;
 });
 y += 3;
 doc.setDrawColor(180).line(14, y, 196, y); y += 6;
 doc.setFont('Helvetica', 'bold').setFontSize(10);
 doc.text('Total valores: R$ ' + totValor.toFixed(2), 14, y);
 doc.text('Total materiais: R$ ' + totMat.toFixed(2), 100, y);
 y += 6;
 doc.setFont('Helvetica', 'normal').setFontSize(9);
 doc.text('Lucro aproximado (valores − materiais): R$ ' + (totValor - totMat).toFixed(2), 14, y);

 const d1 = ini ? ini.toISOString().slice(0, 10) : 'inicio';
 const d2 = fim ? fim.toISOString().slice(0, 10) : 'fim';
 doc.save('relatorio-aldineicar-' + d1 + '_' + d2 + '.pdf');
 if (typeof mostrarToast === 'function') mostrarToast('PDF gerado!', 'sucesso');
}

/* ---------- Janela de status do Dashboard ---------- */
function dashClassificarStatus(h) {
  if (!h) return null;
  const tipo = String(h.tipo_registro || '');
  if (tipo === 'VENDA_DIRETA_BALCAO' || tipo === 'LOJA_VIRTUAL') return null;
  const raw = String(h.status || '');
  let st = raw.toLowerCase();
  try { st = st.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
  if (st.indexOf('pago') >= 0) return 'pago';
  if (st.indexOf('conclu') >= 0 || st.indexOf('pronto') >= 0 || st.indexOf('finaliz') >= 0) return 'ok';
  if (st.indexOf('execu') >= 0 || st.indexOf('andamento') >= 0) return 'serv';
  if (st.indexOf('cancel') >= 0) return null;
  return 'pend';
}

function fecharJanelaStatusDash() {
  const el = document.getElementById('dash-st-janela');
  if (el) el.remove();
}

function abrirJanelaStatusDash(chave) {
  fecharJanelaStatusDash();
  appGarantirEstilosExtra();
  const titulos = { pend: '⏳ Pendentes', serv: '🔧 Em serviço', ok: '✅ Concluídos', pago: '💰 Pagos' };
  const k = appCores();
  const lista = [];
  let soma = 0;
  (historico || []).forEach(function (h, i) {
    if (dashClassificarStatus(h) !== chave) return;
    lista.push(i);
    soma += parseFloat(h.totalCobrado) || parseFloat(h.servico_preco) || 0;
  });
  let itens = '';
  lista.forEach(function (i) {
    const h = historico[i], c = h.cliente || {}, v = h.veiculo || {};
    const val = parseFloat(h.totalCobrado) || parseFloat(h.servico_preco) || 0;
    const ag = h.agendamento || {};
    const quando = ag.data_br ? ('📅 ' + ag.data_br + (ag.hora ? ' às ' + ag.hora : '')) : ('🕒 ' + String(h.data || '---').split(' ')[0].replace(',', ''));
    const serv = (v.tipo_servico && v.tipo_servico !== '---') ? v.tipo_servico : (h.servico_nome || '');
    itens += '<button type="button" class="st-item" style="color:' + k.fg + ';border-color:' + k.ln + '" onclick="dashIrParaServico(' + i + ')">'
      + '<span style="min-width:0"><b style="display:block">' + appEsc(c.nome || 'Sem nome') + '</b>'
      + '<small style="display:block;color:' + k.mt + '">' + appEsc(serv || '—') + (v.modelo && v.modelo !== '---' ? ' · ' + appEsc(v.modelo) : '') + '</small>'
      + '<small style="display:block;color:' + k.mt + '">' + appEsc(quando) + '</small></span>'
      + '<span style="white-space:nowrap;font-weight:700">' + (val > 0 ? appBRL(val) : '') + ' ›</span></button>';
  });
  if (!lista.length) itens = '<p style="text-align:center;color:' + k.mt + ';padding:18px 0">Nenhum serviço nesta situação.</p>';
  const wrap = document.createElement('div');
  wrap.id = 'dash-st-janela';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
  wrap.onclick = function (e) { if (e.target === wrap) fecharJanelaStatusDash(); };
  wrap.innerHTML = '<div style="background:' + k.bg + ';color:' + k.fg + ';width:100%;max-width:480px;max-height:80vh;overflow:auto;border-radius:18px;padding:18px 16px 16px;box-shadow:0 20px 60px rgba(0,0,0,.35)">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b style="font-size:17px">' + titulos[chave] + ' <span style="color:' + k.mt + ';font-weight:600">(' + lista.length + ')</span></b>'
    + '<button type="button" onclick="fecharJanelaStatusDash()" style="border:none;background:transparent;color:' + k.fg + ';font-size:20px">✕</button></div>'
    + (lista.length && soma > 0 ? '<p style="color:' + k.mt + ';font-size:13px;margin-bottom:12px">Total: <b style="color:' + k.fg + '">' + appBRL(soma) + '</b> · toque em um cliente para abrir em Serviços</p>' : '<p style="margin-bottom:8px"></p>')
    + itens + '</div>';
  document.body.appendChild(wrap);
}

function dashIrParaServico(i) {
  const h = (historico || [])[i];
  fecharJanelaStatusDash();
  if (!h) return;
  window.__svFiltro = 'todos';
  window.__svBusca = (h.cliente && h.cliente.nome) || '';
  window.__svSel = h;
  mostrarAba('historico');
  try { renderHistorico(); } catch (e) {}
  setTimeout(function () { const inp = document.getElementById('svBuscaInput'); if (inp) inp.value = window.__svBusca; }, 30);
}

/* exportações globais */
window.definirPeriodoDashRapido = definirPeriodoDashRapido;
window.dashAtalhoNovaOS = dashAtalhoNovaOS;
window.dashAtalhoOrcamento = dashAtalhoOrcamento;
window.fecharResumoFinanceiro = fecharResumoFinanceiro;
window.toggleResumoFinanceiro = toggleResumoFinanceiro;
window.rfIrPara = rfIrPara;
window.rfDefinirPeriodo = rfDefinirPeriodo;
window.rfAplicarDatas = rfAplicarDatas;
window.atualizarSubtelaResumoFinanceiro = atualizarSubtelaResumoFinanceiro;
window.abrirResumoFinanceiroToast = abrirResumoFinanceiroToast;
window.toggleDashValores = toggleDashValores;
window.atualizarDashMobileUI = atualizarDashMobileUI;
window.abrirJanelaStatusDash = abrirJanelaStatusDash;
window.fecharJanelaStatusDash = fecharJanelaStatusDash;
window.dashIrParaServico = dashIrParaServico;
