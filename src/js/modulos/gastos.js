/* ======================================================================
   Gastos e contas fixas
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function parseDataGasto(g) {
 if (!g) return null;
 const raw = g.data || g.data_gasto || g.created_at || '';
 if (!raw) return null;
 if (typeof parseDataHistorico === 'function') {
 const d = parseDataHistorico(raw);
 if (d && !isNaN(d.getTime())) return d;
 }
 const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
 if (m) {
 const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
 if (!isNaN(d.getTime())) return d;
 }
 const d2 = new Date(raw);
 return isNaN(d2.getTime()) ? null : d2;
}

function obterMesFiltroGastos() {
 const el = document.getElementById('gastosFiltroMes');
 if (el && el.value) return el.value;
 const hoje = new Date();
 return hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0');
}

function preencherSelectCategoriasGastos() {
 const sel = document.getElementById('gastoCategoria');
 if (!sel) return;
 const atual = sel.value;
 sel.innerHTML = CATEGORIAS_GASTOS.map(c =>
 '<option value="' + c + '">' + c + '</option>'
 ).join('');
 if (atual) { if (CATEGORIAS_GASTOS.indexOf(atual) < 0) sel.add(new Option(atual, atual)); sel.value = atual; }
}

function limparFormGasto() {
 const idEl = document.getElementById('gastoEditId');
 if (idEl) idEl.value = '';
 const dataEl = document.getElementById('gastoData');
 if (dataEl) {
 const hoje = new Date();
 dataEl.value = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
 }
 const desc = document.getElementById('gastoDescricao');
 if (desc) desc.value = '';
 const val = document.getElementById('gastoValor');
 if (val) val.value = '';
 const obs = document.getElementById('gastoObs');
 if (obs) obs.value = '';
 const chkPago = document.getElementById('gastoPago');
 if (chkPago) chkPago.checked = true;
 const cat = document.getElementById('gastoCategoria');
 if (cat) cat.value = CATEGORIAS_GASTOS[0];
 const btn = document.getElementById('btnSalvarGasto');
 if (btn) btn.textContent = '＋ Adicionar despesa';
 const btnCancel = document.getElementById('btnCancelarEditGasto');
 if (btnCancel) btnCancel.style.display = 'none';
}

async function salvarGastoOficina() {
 const data = (document.getElementById('gastoData') && document.getElementById('gastoData').value) || '';
 const descricao = ((document.getElementById('gastoDescricao') && document.getElementById('gastoDescricao').value) || '').trim();
 const categoria = (document.getElementById('gastoCategoria') && document.getElementById('gastoCategoria').value) || 'Outros';
 const valor = parseFloat(document.getElementById('gastoValor') && document.getElementById('gastoValor').value);
 const obs = ((document.getElementById('gastoObs') && document.getElementById('gastoObs').value) || '').trim();
 const editId = (document.getElementById('gastoEditId') && document.getElementById('gastoEditId').value) || '';

 if (!data) {
 if (typeof mostrarToast === 'function') mostrarToast('Informe a data da despesa.', 'aviso');
 else alert('Informe a data da despesa.');
 return;
 }
 if (!descricao) {
 if (typeof mostrarToast === 'function') mostrarToast('Informe a descrição.', 'aviso');
 else alert('Informe a descrição.');
 return;
 }
 if (isNaN(valor) || valor <= 0) {
 if (typeof mostrarToast === 'function') mostrarToast('Informe um valor válido.', 'aviso');
 else alert('Informe um valor válido.');
 return;
 }

 if (!Array.isArray(gastosOficina)) gastosOficina = [];
 const pago = !document.getElementById('gastoPago') || document.getElementById('gastoPago').checked;

 if (editId) {
 const idx = gastosOficina.findIndex(g => String(g.id) === String(editId));
 if (idx >= 0) {
 gastosOficina[idx] = {
 ...gastosOficina[idx],
 data: data,
 descricao: descricao,
 categoria: categoria,
 valor: valor,
 obs: obs,
 pago: pago
 };
 if (typeof mostrarToast === 'function') mostrarToast('Despesa atualizada!', 'sucesso');
 }
 } else {
 gastosOficina.unshift({
 id: 'gst-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
 data: data,
 descricao: descricao,
 categoria: categoria,
 valor: valor,
 obs: obs,
 pago: pago,
 created_at: new Date().toISOString()
 });
 if (typeof mostrarToast === 'function') mostrarToast('Despesa adicionada!', 'sucesso');
 }
 const chkRec = document.getElementById('gastoRecorrente');
 if (!editId && chkRec && chkRec.checked && gastosOficina[0]) {
 const modelo = gstCriarModelo(descricao, categoria, parseInt(String(data).slice(8, 10), 10) || 1, String(data).slice(0, 7));
 gastosOficina[0].recorrente_id = modelo.id;
 chkRec.checked = false; } limparFormGasto(); gstFecharForm();
 renderGastosOficina();
 if (typeof salvarNoBanco === 'function') await salvarNoBanco();
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 const dash = document.getElementById('aba-dashboard');
 if (dash && dash.style.display !== 'none' && typeof renderDashboard === 'function') {
 renderDashboard();
 }
}

function prepararEdicaoGasto(id) {
 if (!Array.isArray(gastosOficina)) return;
 const g = gastosOficina.find(x => String(x.id) === String(id));
 if (!g) return;
 const idEl = document.getElementById('gastoEditId');
 if (idEl) idEl.value = g.id;
 const dataEl = document.getElementById('gastoData');
 if (dataEl) dataEl.value = (g.data || '').toString().slice(0, 10);
 const desc = document.getElementById('gastoDescricao');
 if (desc) desc.value = g.descricao || '';
 const cat = document.getElementById('gastoCategoria');
 if (cat) {
 preencherSelectCategoriasGastos();
 cat.value = g.categoria || 'Outros';
 if (cat.value !== (g.categoria || 'Outros') && g.categoria) {
 const opt = document.createElement('option');
 opt.value = g.categoria;
 opt.textContent = g.categoria;
 cat.appendChild(opt);
 cat.value = g.categoria;
 }
 }
 const val = document.getElementById('gastoValor');
 if (val) val.value = g.valor != null ? g.valor : '';
 const obs = document.getElementById('gastoObs');
 if (obs) obs.value = g.obs || '';
 const chkPago = document.getElementById('gastoPago');
 if (chkPago) chkPago.checked = gstEstaPago(g);
 const btn = document.getElementById('btnSalvarGasto');
 if (btn) btn.textContent = '💾 Salvar alteração';
 const btnCancel = document.getElementById('btnCancelarEditGasto');
 if (btnCancel) btnCancel.style.display = '';
 gstAbrirForm(false);
}

function cancelarEdicaoGasto() { limparFormGasto(); gstFecharForm(); }

async function removerGastoOficina(id) {
 if (!Array.isArray(gastosOficina)) return;
 const fazer = async function () {
 gastosOficina = gastosOficina.filter(g => String(g.id) !== String(id));
 const editId = document.getElementById('gastoEditId');
 if (editId && String(editId.value) === String(id)) limparFormGasto();
 renderGastosOficina();
 if (typeof salvarNoBanco === 'function') await salvarNoBanco(false, true);
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast('Despesa removida.', 'sucesso');
 };
 if (typeof abrirConfirmacao === 'function') {
 abrirConfirmacao('Excluir esta despesa?', fazer);
 } else if (confirm('Excluir esta despesa?')) {
 await fazer();
 }
}

function gstEstaPago(g) {
 return (parseFloat(g.valor) || 0) > 0 && g.pago !== false;
}

async function gstMarcarPago(id, pago) {
 const g = (gastosOficina || []).find(x => String(x.id) === String(id));
 if (!g) return;
 g.pago = !!pago;
 renderGastosOficina();
 try { await salvarNoBanco(false, true); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast(g.descricao + (pago ? ': marcada como paga' : ': voltou para a pagar'), 'sucesso');
}

function gstCartao(g) {
 const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const brl = v => typeof formatarBRL === 'function' ? formatarBRL(v) : ('R$ ' + v.toFixed(2));
 const v = parseFloat(g.valor) || 0, pago = gstEstaPago(g);
 const id = esc(g.id).replace(/'/g, "\\'");
 const p = String(g.data || '').split('-').map(Number);
 const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
 const dias = Math.round((new Date(p[0], p[1] - 1, p[2]) - hoje) / 86400000);
 let quando = 'Paga', atrasada = false;
 if (!pago) {
  atrasada = dias < 0;
  quando = atrasada ? 'Venceu há ' + (-dias) + (dias === -1 ? ' dia' : ' dias') : dias === 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : 'Vence em ' + dias + ' dias';
 }
 let h = '<div class="gv-item' + (pago ? ' paga' : atrasada || dias <= 1 ? ' urgente' : '') + '"><div class="gv-linha">'
  + '<span class="gv-dia">' + esc(String(g.data || '').slice(8, 10)) + '</span>'
  + '<div class="gv-info"><b>' + esc(g.descricao || 'Despesa') + '</b><span>' + quando + ' · ' + esc(g.recorrente_id ? 'Conta fixa' : (g.categoria || 'Outros')) + '</span></div>'
  + (v > 0 ? '<b class="gv-valor">' + brl(v) + '</b>' : '') + '</div>';
 if (v <= 0) h += '<label class="gv-digitar">Valor (R$)<input type="number" inputmode="decimal" step="0.01" min="0" placeholder="0,00" onchange="gstSalvarValorFixa(\'' + id + '\', this.value)"></label>';
 else if (!pago) h += '<button type="button" class="gv-pagar" onclick="gstMarcarPago(\'' + id + '\', true)">Marcar como paga</button>';
 h += '<details><summary>Opções</summary>' + (g.obs ? '<p>' + esc(g.obs) + '</p>' : '') + '<div class="gv-acoes">'
  + (pago ? '<button type="button" onclick="gstMarcarPago(\'' + id + '\', false)">Desfazer pagamento</button>' : '')
  + '<button type="button" onclick="prepararEdicaoGasto(\'' + id + '\')">Editar</button>'
  + '<button type="button" onclick="removerGastoOficina(\'' + id + '\')">Excluir</button>'
  + (g.recorrente_id ? '<button type="button" onclick="gstPararRecorrente(\'' + esc(g.recorrente_id) + '\')">Parar de repetir</button>' : '')
  + '</div></details></div>';
 return h;
}

function renderGastosOficina() { if (typeof gstGarantirEstilosOrg === 'function') gstGarantirEstilosOrg();
 if (typeof gstGarantirBotaoCheck === "function") gstGarantirBotaoCheck();
 preencherSelectCategoriasGastos();
 svGarantirEstilos();
 gstGarantirEstilos();
 const listaEl = document.getElementById('lista-gastos-oficina');
 const totalEl = document.getElementById('gastosTotalMes');
 const contEl = document.getElementById('gastosContagemMes');
 const mes = obterMesFiltroGastos();
 const filtro = document.getElementById('gastosFiltroMes');
 if (filtro && !filtro.value) filtro.value = mes;
 const dataEl = document.getElementById('gastoData');
 if (dataEl && !dataEl.value) {
 const hoje = new Date();
 dataEl.value = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
 }
 if (!Array.isArray(gastosOficina)) gastosOficina = [];
 gstGarantirCheckbox();
 if (gstGerarContasFixasDoMes(mes)) { try { salvarNoBanco(true); } catch (e) {} }

 const doMes = gastosOficina.filter(g => g && !g.modelo_recorrente && String(g.data || '').slice(0, 7) === mes);
 const brl = v => typeof formatarBRL === 'function' ? formatarBRL(v) : ('R$ ' + v.toFixed(2));
 const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const soma = l => l.reduce((t, g) => t + (parseFloat(g.valor) || 0), 0);
 const total = soma(doMes);
 if (totalEl) totalEl.textContent = brl(total);
 if (contEl) contEl.textContent = 'Total do mês: ' + brl(total);
 const boxAberto = document.getElementById('gstFixasBox');
 const boxPago = listaEl;
 if (!boxAberto) return;

 const semValor = doMes.filter(g => !((parseFloat(g.valor) || 0) > 0)).length;
 document.getElementById('gstResumo').innerHTML = '<div class="gv-resumo">'
  + '<div class="falta"><span>Falta pagar</span><b>' + brl(soma(doMes.filter(g => !gstEstaPago(g)))) + '</b>' + (semValor ? '<small>' + semValor + ' sem valor</small>' : '') + '</div>'
  + '<div><span>Já pago</span><b>' + brl(soma(doMes.filter(gstEstaPago))) + '</b></div></div>';

 const cats = {};
 doMes.forEach(g => { const c = g.categoria || 'Outros'; cats[c] = (cats[c] || 0) + 1; });
 const catAtual = cats[window.__gstCat] ? window.__gstCat : 'todas';
 document.getElementById('gstChips').innerHTML = ['todas'].concat(Object.keys(cats).sort()).map(c =>
  '<button type="button" class="sv-chip' + (catAtual === c ? ' ativo' : '') + '" onclick="window.__gstCat=\'' + esc(c).replace(/'/g, "\\'") + '\';renderGastosOficina()">'
  + (c === 'todas' ? 'Todas' : esc(c)) + ' <b>' + (c === 'todas' ? doMes.length : cats[c]) + '</b></button>').join('');

 const busca = String(window.__gstBusca || '').toLowerCase().trim();
 const lista = doMes.filter(g => (catAtual === 'todas' || (g.categoria || 'Outros') === catAtual)
  && (!busca || [g.descricao, g.categoria, g.obs].join(' ').toLowerCase().indexOf(busca) >= 0));
 const porData = (a, b) => String(a.data).localeCompare(String(b.data));
 const abertas = lista.filter(g => !gstEstaPago(g)).sort(porData);
 const pagas = lista.filter(gstEstaPago).sort((a, b) => porData(b, a));
 const temModelo = gastosOficina.some(g => g && g.modelo_recorrente && !g.mes_fim);

 boxAberto.innerHTML = '<h3>A vencer</h3>'
  + (abertas.map(gstCartao).join('') || '<p class="gst-dica">Nada a pagar por aqui.</p>')
  + (temModelo ? '' : '<button type="button" class="sv-btn sv-azul gst-largo" onclick="gstAdicionarPadrao()">＋ Adicionar Energia, Água e Internet</button>')
  + '<button type="button" class="sv-btn gst-largo" onclick="gstNovaContaFixa()">＋ Nova conta fixa</button>';
 boxPago.innerHTML = '<h3>Pagas</h3>' + (pagas.map(gstCartao).join('') || '<p class="gst-dica">Nenhuma despesa paga neste filtro.</p>');
}

function onFiltroMesGastosChange() {
 renderGastosOficina();
}

function gstCriarModelo(descricao, categoria, dia, mesInicio) {
 const modelo = {
 id: 'rec-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
 modelo_recorrente: true,
 descricao: descricao,
 categoria: categoria || 'Outros',
 dia: Math.min(Math.max(parseInt(dia, 10) || 1, 1), 28),
 mes_inicio: mesInicio,
 valor: 0,
 data: '',
 created_at: new Date().toISOString()
 };
 gastosOficina.push(modelo);
 return modelo;
}

function gstGerarContasFixasDoMes(mes) {
 if (!Array.isArray(gastosOficina) || !mes) return false;
 let criou = false;
 gastosOficina.filter(g => g && g.modelo_recorrente).forEach(m => {
 if (m.mes_inicio && mes < m.mes_inicio) return;
 if (m.mes_fim && mes > m.mes_fim) return;
 const existe = gastosOficina.some(g => g && g.recorrente_id === m.id && String(g.data || '').slice(0, 7) === mes);
 if (existe) return;
 gastosOficina.push({
 id: 'gst-' + Date.now() + '-' + Math.floor(Math.random() * 100000),
 data: mes + '-' + String(m.dia || 1).padStart(2, '0'),
 descricao: m.descricao,
 categoria: m.categoria,
 valor: 0,
 obs: '',
 pago: false,
 recorrente_id: m.id,
 created_at: new Date().toISOString()
 });
 criou = true;
 });
 return criou;
}

async function gstSalvarValorFixa(id, valor) {
 const g = (gastosOficina || []).find(x => String(x.id) === String(id));
 if (!g) return;
 const v = parseFloat(String(valor).replace(',', '.'));
 if (g.pago === undefined && !(parseFloat(g.valor) > 0)) g.pago = false;
 g.valor = Number.isFinite(v) && v > 0 ? v : 0;
 renderGastosOficina();
 try { await salvarNoBanco(false, true); } catch (e) {}
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast(g.valor > 0 ? g.descricao + ': valor salvo!' : g.descricao + ': valor zerado', 'sucesso');
}

async function gstAdicionarPadrao() {
 const mes = obterMesFiltroGastos();
 const ja = n => (gastosOficina || []).some(g => g && g.modelo_recorrente && !g.mes_fim && String(g.descricao).toLowerCase() === n.toLowerCase());
 [['Energia (luz)', 'Energia', 10], ['Água', 'Água', 10], ['Internet', 'Internet', 10]].forEach(c => {
 if (!ja(c[0])) gstCriarModelo(c[0], c[1], c[2], mes);
 });
 renderGastosOficina();
 try { await salvarNoBanco(false, true); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast('Contas fixas criadas! Agora é só digitar os valores.', 'sucesso');
}

function gstFecharJanela() {
 const el = document.getElementById('gst-janela');
 if (el) el.remove();
}

function gstNovaContaFixa() {
 gstFecharJanela();
  const bg = 'var(--surface)', fg = 'var(--ink)', ln = 'var(--line)';
 const wrap = document.createElement('div');
 wrap.id = 'gst-janela';
 wrap.style.cssText = 'position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
 wrap.onclick = function(e) { if (e.target === wrap) gstFecharJanela(); };
 wrap.innerHTML = '<div style="background:' + bg + ';color:' + fg + ';width:100%;max-width:420px;border-radius:18px;padding:20px 18px;box-shadow:0 20px 60px rgba(0,0,0,.35)">'
 + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><b style="font-size:17px">🔁 Nova conta fixa</b>'
 + '<button type="button" onclick="gstFecharJanela()" style="border:none;background:transparent;color:' + fg + ';font-size:20px">✕</button></div>'
 + '<label class="sv-label">Nome da conta</label>'
 + '<input id="gstNomeNova" class="sv-busca" type="text" placeholder="Ex.: Aluguel, Telefone, Seguro" style="margin-bottom:12px">'
 + '<label class="sv-label">Dia do vencimento (1 a 28)</label>'
 + '<input id="gstDiaNova" class="sv-busca" type="number" min="1" max="28" value="10" style="margin-bottom:16px">'
 + '<button type="button" onclick="gstConfirmarNova()" style="width:100%;padding:13px;border:none;border-radius:12px;background:#dc2626;color:#fff;font-weight:700;font-size:15px">Criar conta fixa</button></div>';
 document.body.appendChild(wrap);
 setTimeout(function() { const el = document.getElementById('gstNomeNova'); if (el) el.focus(); }, 60);
}

async function gstConfirmarNova() {
 const nome = ((document.getElementById('gstNomeNova') || {}).value || '').trim();
 if (!nome) { if (typeof mostrarToast === 'function') mostrarToast('Informe o nome da conta.', 'aviso'); return; }
 const diaTxt = (document.getElementById('gstDiaNova') || {}).value || '10';
 gstFecharJanela();
 gstCriarModelo(nome, nome, parseInt(diaTxt, 10) || 10, obterMesFiltroGastos());
 renderGastosOficina();
 try { await salvarNoBanco(false, true); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast('Conta fixa "' + nome + '" criada.', 'sucesso');
}

function gstPararRecorrente(modeloId) {
 const m = (gastosOficina || []).find(g => g && g.id === modeloId);
 if (!m) return;
 const fazer = async function () {
 const mes = obterMesFiltroGastos();
 const [y, mm] = mes.split('-').map(Number);
 const ant = new Date(y, mm - 2, 1);
 m.mes_fim = ant.getFullYear() + '-' + String(ant.getMonth() + 1).padStart(2, '0');
 // remove só os lançamentos sem valor deste mês em diante (os já pagos ficam no histórico)
 gastosOficina = gastosOficina.filter(g => !(g && g.recorrente_id === modeloId && String(g.data || '').slice(0, 7) >= mes && !(parseFloat(g.valor) > 0)));
 renderGastosOficina();
 try { await salvarNoBanco(false, true); } catch (e) {}
 try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
 if (typeof mostrarToast === 'function') mostrarToast('"' + m.descricao + '" não vai mais se repetir.', 'sucesso');
 };
 const msg = 'Parar de repetir "' + m.descricao + '" a partir deste mês? Os meses já pagos continuam no histórico.';
 if (typeof abrirConfirmacao === 'function') abrirConfirmacao(msg, fazer);
 else if (confirm(msg)) fazer();
}

function gstGarantirCheckbox() {
 if (document.getElementById('gastoRecorrente')) return;
 const btn = document.getElementById('btnSalvarGasto');
 if (!btn || !btn.parentNode) return;
 const lab = document.createElement('label');
 lab.className = 'gst-check';
 lab.innerHTML = '<input type="checkbox" id="gastoRecorrente"> 🔁 Repetir todo mês (conta fixa)';
 btn.parentNode.insertBefore(lab, btn);
}

function gstGarantirBotaoCheck() { return;
 const chk = document.getElementById('gastoRecorrente');
 if (!chk) return;
 const lab = chk.closest('label');
 if (!lab || lab.querySelector('.gst-abrir')) return;
 const btn = document.createElement('button');
 btn.type = 'button';
 btn.className = 'gst-abrir';
 btn.style.cssText = 'width:100%;margin-top:6px;padding:10px;border-radius:12px;border:1px dashed var(--line);background:transparent;color:var(--ink);font-weight:600;font-size:13px';
 btn.textContent = '＋ Nova conta fixa (repete todo mês)';
 btn.onclick = function() { if (typeof gstNovaContaFixa === 'function') gstNovaContaFixa(); };
 lab.parentNode.insertBefore(btn, lab.nextSibling);
}

/* ===== Gastos organizados ===== */
function gstAbrirForm(novo) {
  const card = document.getElementById('gst-form-card'), fundo = document.getElementById('gst-form-fundo');
  if (!card) return;
  gstGarantirEstilosOrg();
  if (novo && typeof limparFormGasto === 'function') limparFormGasto();
  if (typeof preencherSelectCategoriasGastos === 'function') preencherSelectCategoriasGastos();
  if (typeof gstGarantirCheckbox === 'function') gstGarantirCheckbox();
  const edit = (document.getElementById('gastoEditId') || {}).value;
  const tit = document.getElementById('gst-form-titulo');
  if (tit) tit.textContent = edit ? '✏️ Editar despesa' : '＋ Nova despesa';
  const chk = document.getElementById('gastoRecorrente');
  if (chk && chk.closest('label')) chk.closest('label').style.display = edit ? 'none' : '';
  if (fundo) { fundo.style.display = 'block'; fundo.classList.add('aberto'); }
  card.style.display = 'block'; card.classList.add('aberto');
  setTimeout(function () { const el = document.getElementById(novo ? 'gastoDescricao' : 'gastoValor'); if (el) el.focus(); }, 80);
}

function gstFecharForm() {
  const card = document.getElementById('gst-form-card'), fundo = document.getElementById('gst-form-fundo');
  if (card) { card.style.display = 'none'; card.classList.remove('aberto'); }
  if (fundo) { fundo.style.display = 'none'; fundo.classList.remove('aberto'); }
}

function gstMudarMes(d) {
  const el = document.getElementById('gastosFiltroMes');
  const p = obterMesFiltroGastos().split('-').map(Number);
  const dt = new Date(p[0], p[1] - 1 + d, 1);
  if (el) el.value = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
  window.__gstCat = 'todas'; window.__gstBusca = '';
  const bs = document.querySelector('#gstBarra input'); if (bs) bs.value = '';
  renderGastosOficina();
}

/* exportações globais */
window.gstSalvarValorFixa = gstSalvarValorFixa;
window.gstMarcarPago = gstMarcarPago;
window.gstAdicionarPadrao = gstAdicionarPadrao;
window.gstNovaContaFixa = gstNovaContaFixa;
window.gstPararRecorrente = gstPararRecorrente;
window.gstConfirmarNova = gstConfirmarNova;
window.gstFecharJanela = gstFecharJanela;
window.gstAbrirForm = gstAbrirForm;
window.gstFecharForm = gstFecharForm;
window.gstMudarMes = gstMudarMes;
