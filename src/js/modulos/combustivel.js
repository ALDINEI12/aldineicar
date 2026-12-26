/* ===== Combustível ===== */
function cbLista() { if (!Array.isArray(dadosOficina.abastecimentos)) dadosOficina.abastecimentos = []; return dadosOficina.abastecimentos; }
function cbNum(id) { return parseFloat(String(document.getElementById(id).value).replace(',', '.')) || 0; }
function cbDec(n, c) { return n.toFixed(c).replace('.', ','); }
function cbResumo() {
 const l = cbLista().slice().sort(function(a, b) { return a.km - b.km; });
 const mes = new Date().toLocaleDateString('en-CA').slice(0, 7), doMes = l.filter(function(x) { return x.data.startsWith(mes); });
 const soma = function(a, k) { return a.reduce(function(t, x) { return t + x[k]; }, 0); };
 /* média: km rodados entre o primeiro e o último registro / litros depois do primeiro */
 const km = l.length > 1 ? l[l.length - 1].km - l[0].km : 0, litros = soma(l.slice(1), 'litros');
 return { gasto: soma(doMes, 'valor'), litros: soma(doMes, 'litros'), media: km > 0 && litros ? km / litros : 0, porKm: km > 0 ? soma(l.slice(1), 'valor') / km : 0, preco: l.length ? l[l.length - 1].valor / l[l.length - 1].litros : 0 };
}
function desenharCombustivel() {
 const r = cbResumo(), campo = function(id, t, extra) { return '<label>' + t + '<input id="' + id + '" ' + (extra || 'inputmode="decimal"') + '></label>'; };
 document.getElementById('cbConteudo').innerHTML = '<div class="page-head"><div class="page-head-text"><h2>Combustível</h2></div></div><div class="cb-grade"><div>'
  + '<div class="cb-painel"><small>Gasto no mês</small><strong>' + vendaDinheiro(r.gasto) + '</strong><div><span><small>Litros</small><b>' + cbDec(r.litros, 1) + '</b></span><span><small>Média</small><b>' + (r.media ? cbDec(r.media, 1) + ' km/l' : '—') + '</b></span><span><small>Por km</small><b>' + (r.porKm ? vendaDinheiro(r.porKm) : '—') + '</b></span></div></div>'
  + '<div class="cb-card"><h3>Abastecer</h3>' + campo('cbData', 'Data', 'type="date"') + campo('cbValor', 'Valor (R$)') + campo('cbLitros', 'Litros') + campo('cbKm', 'Km do carro') + '<button type="button" class="cb-bt" onclick="cbSalvar()">Salvar abastecimento</button></div></div><div>'
  + '<div class="cb-card"><h3>Custo da visita ao cliente</h3>' + campo('cbDist', 'Distância só de ida (km)', 'inputmode="decimal" oninput="cbViagem()"') + campo('cbMedia', 'Média do carro (km/l)', 'inputmode="decimal" oninput="cbViagem()" value="' + (r.media ? cbDec(r.media, 1) : '') + '"') + campo('cbPreco', 'Preço do litro (R$)', 'inputmode="decimal" oninput="cbViagem()" value="' + (r.preco ? cbDec(r.preco, 2) : '') + '"') + '<p>Ida e volta: <b id="cbCusto">—</b></p></div>'
  + '<div class="cb-card"><h3>Abastecimentos</h3>' + (cbLista().slice().sort(function(a, b) { return b.data.localeCompare(a.data) || b.km - a.km; }).map(function(x) {
   return '<div class="cb-item"><span>' + x.data.split('-').reverse().join('/') + ' · ' + cbDec(x.litros, 1) + ' L · ' + x.km.toLocaleString('pt-BR') + ' km</span><b>' + vendaDinheiro(x.valor) + '</b><button type="button" aria-label="Excluir" onclick="cbExcluir(' + x.id + ')">🗑️</button></div>';
  }).join('') || '<small>Nenhum ainda.</small>') + '</div></div></div>';
 document.getElementById('cbData').value = new Date().toLocaleDateString('en-CA');
}
function cbViagem() {
 const d = cbNum('cbDist'), m = cbNum('cbMedia'), p = cbNum('cbPreco');
 document.getElementById('cbCusto').textContent = d && m && p ? vendaDinheiro(2 * d / m * p) : '—';
}
function cbSalvar() {
 const x = { id: Date.now(), data: document.getElementById('cbData').value, valor: cbNum('cbValor'), litros: cbNum('cbLitros'), km: Math.round(parseFloat(document.getElementById('cbKm').value.replace(/\./g, '').replace(',', '.')) || 0) };
 if (!x.data || x.valor <= 0 || x.litros <= 0 || x.km <= 0) { mostrarToast('Preencha data, valor, litros e km.', 'aviso'); return; }
 cbLista().push(x); salvarNoBanco(true); desenharCombustivel();
}
function cbExcluir(id) { abrirConfirmacao('Excluir este abastecimento?', function() { dadosOficina.abastecimentos = cbLista().filter(function(x) { return x.id !== id; }); salvarNoBanco(true); desenharCombustivel(); }); }
