/* ===== Projetos por cliente, orçamento, avisos, andamento, etiquetas e entrega ===== */
const ELE_STATUS = ['Pendente', 'Fio passado', 'Ligado', 'Testado'];
const ELE_STATUS_COR = ['', '#d97706', '#2563eb', '#16a34a'];
let eleBanco = { atual: null, lista: [] }, eleNuvemOk = true, eleTimer = null;

function eleChaveP() { return 'eletricaP_' + usuarioAtualId; }
function eleProjetoNovo(nome) { return Object.assign(eleNovo(), { id: 'p' + Date.now(), nome: nome, endereco: '', comodos: [], precos: {}, fotos: [], fundo: '', atualizado: Date.now() }); }
function eleGuardarLocal() {
 try { localStorage.setItem(eleChaveP(), JSON.stringify(eleBanco)); }
 catch (e) { mostrarToast('Memória do aparelho cheia. Remova algumas fotos.', 'aviso'); }
}
function eleSalvar() {
 ele.atualizado = Date.now();
 eleGuardarLocal();
 clearTimeout(eleTimer);
 const alvo = ele, dono = usuarioAtualId;
 eleTimer = setTimeout(function() { eleSubir(alvo, dono); }, 1200);
}
async function eleSubir(proj, dono) {
 try {
  const { error } = await supabaseClient.from('projetos_eletricos').upsert({ id: proj.id, user_id: dono, nome: proj.nome, dados: proj, updated_at: new Date(proj.atualizado).toISOString() });
  eleNuvemOk = !error;
 } catch (e) { eleNuvemOk = false; }
 const el = document.getElementById('eleNuvem');
 if (el) el.textContent = eleTextoNuvem();
}
function eleTextoNuvem() { return eleNuvemOk ? 'Salvo na nuvem e neste aparelho.' : 'Salvo só neste aparelho (nuvem indisponível: confira a internet e o projetos_eletricos.sql).'; }

function eleUsar(proj) {
 ele = proj; ele.comodos = ele.comodos || []; ele.precos = ele.precos || {}; ele.fotos = ele.fotos || [];
 eleSoCirc = -1; eleSoSala = -1; elePan = [0, 0];
 eleBanco.atual = proj.id; eleAtivo = 0; eleSel = null; eleSala2D = -1; eleArrumando = false; eleInterior = false; eleSoSala = -1; eleMoverQd = false; eleMoverComodo = -1;
}
async function abrirEletrica() {
 const dono = usuarioAtualId;
 eleBanco = { atual: null, lista: [] };
 try {
  const salvo = JSON.parse(localStorage.getItem(eleChaveP()));
  if (salvo) eleBanco = salvo;
  else { const antigo = JSON.parse(localStorage.getItem(eleChave())); if (antigo) eleBanco.lista.push(Object.assign(eleProjetoNovo('Meu projeto'), antigo)); }
 } catch (e) {}
 try {
  const { data, error } = await supabaseClient.from('projetos_eletricos').select('dados').eq('user_id', dono);
  if (error) throw error;
  eleNuvemOk = true;
  (data || []).forEach(function(r) {
   const i = eleBanco.lista.findIndex(function(x) { return x.id === r.dados.id; });
   if (i < 0) eleBanco.lista.push(r.dados);
   else if ((r.dados.atualizado || 0) > (eleBanco.lista[i].atualizado || 0)) eleBanco.lista[i] = r.dados;
  });
 } catch (e) { eleNuvemOk = false; }
 if (dono !== usuarioAtualId) return;
 if (!eleBanco.lista.length) eleBanco.lista.push(eleProjetoNovo('Meu projeto'));
 eleUsar(eleBanco.lista.find(function(x) { return x.id === eleBanco.atual; }) || eleBanco.lista[0]);
 eleDesenhar();
}

function eleProjetosCard() {
 return '<div class="el-card"><div class="el-3"><label>Obra<select onchange="eleTrocar(this.value)">' + eleBanco.lista.map(function(x) { return '<option value="' + lojaEsc(x.id) + '"' + (x.id === ele.id ? ' selected' : '') + '>' + lojaEsc(x.nome) + '</option>'; }).join('') + '</select></label>'
  + '<label>Cliente / nome<input value="' + lojaEsc(ele.nome) + '" onchange="eleDado(\'nome\',this.value)"></label><label>Endereço<input value="' + lojaEsc(ele.endereco || '') + '" onchange="eleDado(\'endereco\',this.value)"></label></div>'
  + '<div class="el-chips"><button type="button" class="el-btn" onclick="eleNovaObra()">＋ Nova obra</button><button type="button" class="el-btn" onclick="eleExcluirObra()">Excluir obra</button></div><small id="eleNuvem">' + eleTextoNuvem() + '</small></div>';
}
function eleDado(k, v) { ele[k] = v.trim() || (k === 'nome' ? 'Sem nome' : ''); eleMudou(); }
function eleTrocar(id) { eleUsar(eleBanco.lista.find(function(x) { return x.id === id; })); eleGuardarLocal(); eleDesenhar(); }
function eleNovaObra() { const n = eleProjetoNovo('Obra ' + (eleBanco.lista.length + 1)); eleBanco.lista.push(n); eleUsar(n); eleMudou(); }
function eleExcluirObra() {
 abrirConfirmacao('Excluir a obra "' + ele.nome + '"?', async function() {
  const id = ele.id;
  clearTimeout(eleTimer);
  try { const { error } = await supabaseClient.from('projetos_eletricos').delete().eq('id', id); if (error) throw error; }
  catch (e) { mostrarToast('Não deu para excluir na nuvem. Tente de novo com internet.', 'erro'); return; }
  eleBanco.lista = eleBanco.lista.filter(function(x) { return x.id !== id; });
  if (!eleBanco.lista.length) eleBanco.lista.push(eleProjetoNovo('Meu projeto'));
  eleUsar(eleBanco.lista[0]); eleGuardarLocal(); eleDesenhar();
 });
}

function eleAvisos() {
 const av = [];
 ele.circ.forEach(function(c) {
  const molhado = ele.comodos.filter(function(r) {
   return /banh|cozinha|servi|lavand|extern|varanda|garagem/i.test(r.nome) && c.pontos.some(function(p) { return p.x >= r.x && p.x <= r.x + r.l && p.y >= r.y && p.y <= r.y + r.c; });
  });
  if (molhado.length && c.tipo !== 'luz') av.push(c.nome + ': passa por ' + molhado.map(function(r) { return r.nome; }).join(', ') + '. Confira a proteção com DR.');
  if (!eleCalc(c).res) av.push(c.nome + ': sobrecarregado para a tabela. Divida o circuito.');
  if (c.tipo === 'especifico' && c.pontos.length > 1) av.push(c.nome + ': chuveiro ou aparelho específico deve ter circuito só dele.');
  const luzes = c.pontos.filter(function(p) { return eleTipoDe(c, p) === 'luz'; }).length;
  if (luzes && luzes < c.pontos.length) av.push(c.nome + ': mistura luz e tomada no mesmo circuito.');
 });
 return av;
}
function eleAvisosCard() {
 const av = eleAvisos();
 return av.length ? '<div class="el-card el-aviso"><h3>Conferir (' + av.length + ')</h3>' + av.map(function(t) { return '<div class="el-item">' + lojaEsc(t) + '</div>'; }).join('') + '</div>' : '';
}

function eleStatus(v) {
 const [i, n] = eleSel.split(',').map(Number);
 ele.circ[i].pontos[n].st = Number(v);
 eleSalvar(); eleDesenhar(); eleSel = i + ',' + n; ele3DAtualizar();
}

function eleMateriais() {
 const t = {};
 const soma = function(nome, q) { if (q) t[nome] = (t[nome] || 0) + q; };
 ele.circ.forEach(function(c) {
  const k = eleCalc(c);
  if (k.res) {
   k.fios.forEach(function(f) { soma('Cabo ' + String(k.res.mm).replace('.', ',') + ' mm² ' + f[0].toLowerCase() + ' (m)', k.m); });
   soma('Disjuntor ' + k.res.dj + ' A ' + k.polos + ' (un)', 1);
  }
  c.pontos.forEach(function(p) {
   const t = eleTipoDe(c, p), luz = t === 'luz';
   if (t === 'emenda') return soma('Caixa de passagem (un)', 1);
   if (t === 'interruptor') { soma('Caixa (un)', 2); return soma('Interruptor (un)', 1); }
   soma(t === 'poste' ? 'Poste (un)' : luz ? 'Ponto de luz (un)' : 'Tomada / interruptor (un)', 1);
   soma('Caixa (un)', luz ? 1 : 2);
  });
 });
 const dutos = {};
 eleDutos().forEach(function(d) { dutos[d.mm] = (dutos[d.mm] || 0) + 0.5; });
 ele.circ.forEach(function(c) {
  c.pontos.forEach(function(p) { dutos[20] = (dutos[20] || 0) + Math.max(0, ele.pe - eleAltura(c, p)); });
  soma('Conector de emenda (un)', eleEmendas(c).filter(Boolean).length * 3);
 });
 Object.keys(dutos).forEach(function(mm) { soma('Eletroduto ' + mm + ' mm (m)', Math.ceil(dutos[mm] * 1.1)); });
 (ele.disj || []).forEach(function(d) { if (!d.auto) soma((d.tipo === 'outro' ? d.nome : 'Disjuntor ' + ELE_DTIPOS[d.tipo][0]) + ' ' + d.amp + ' A (un)', 1); });
 soma('Mão de obra por ponto', ele.circ.reduce(function(n, c) { return n + c.pontos.length; }, 0));
 return t;
}
function eleTotal() { const m = eleMateriais(); return Object.keys(m).reduce(function(s, n) { return s + m[n] * (ele.precos[n] || 0); }, 0); }
function elePreco(el) { ele.precos[el.dataset.item] = Math.max(0, Number(el.value) || 0); eleSalvar(); document.getElementById('eleTotal').textContent = vendaDinheiro(eleTotal()); }

function eleExtrasCard() {
 const m = eleMateriais(), pts = [].concat(...ele.circ.map(function(c) { return c.pontos; }));
 const andamento = ELE_STATUS.map(function(t, k) { return t + ': ' + pts.filter(function(p) { return (p.st || 0) === k; }).length; }).join(' · ');
 const bt = function(f, t) { return '<button type="button" class="el-btn" onclick="' + f + '()">' + t + '</button>'; };
 const arquivo = function(t, fn) { return '<label>' + t + '<input type="file" accept="image/*" onchange="' + fn + '(this)"></label>'; };
 return '<div class="el-card"><h3>Orçamento</h3>' + (Object.keys(m).map(function(n) {
   return '<label>' + lojaEsc(n) + ': ' + m[n] + ' × preço (R$)<input type="number" min="0" step="0.01" data-item="' + lojaEsc(n) + '" value="' + (ele.precos[n] || '') + '" onchange="elePreco(this)"></label>';
  }).join('') || '<small>Marque pontos na planta.</small>') + '<h3>Total: <span id="eleTotal">' + vendaDinheiro(eleTotal()) + '</span></h3>' + bt('elePdfOrcamento', 'Gerar PDF do orçamento') + '</div>'
  + '<div class="el-card"><h3>Obra</h3><small>' + andamento + '. Toque em um ponto no 3D para mudar.</small>'
  + arquivo('Planta desenhada (foto de fundo)', 'eleFundo') + (ele.fundo ? bt('eleTirarFundo', 'Remover foto de fundo') : '')
  + arquivo('Fotos antes de fechar a parede (até 4)', 'eleFoto')
  + '<div class="el-fotos">' + ele.fotos.map(function(f, i) { return '<button type="button" title="Remover foto" onclick="eleTirarFoto(' + i + ')"><img src="' + lojaEsc(f) + '" alt="Foto ' + (i + 1) + '"></button>'; }).join('') + '</div>'
  + '<div class="el-chips">' + bt('eleEtiquetas', 'Etiquetas do quadro') + bt('elePdfEntrega', 'PDF de entrega') + '</div></div>';
}

function eleReduzir(input, pronto) {
 const f = input.files && input.files[0];
 if (!f) return;
 const img = new Image(), url = URL.createObjectURL(f);
 img.onload = function() {
  const k = Math.min(1, 1000 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
  cv.width = img.width * k; cv.height = img.height * k;
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(url);
  pronto(cv.toDataURL('image/jpeg', 0.7));
 };
 img.onerror = function() { mostrarToast('Não consegui abrir essa imagem.', 'erro'); };
 img.src = url;
}
function eleFundo(el) { eleReduzir(el, function(d) { ele.fundo = d; eleMudou(); }); }
function eleTirarFundo() { ele.fundo = ''; eleMudou(); }
function eleFoto(el) {
 if (ele.fotos.length >= 4) { mostrarToast('Máximo de 4 fotos por obra.', 'aviso'); return; }
 eleReduzir(el, function(d) { ele.fotos.push(d); eleMudou(); });
}
function eleTirarFoto(i) { abrirConfirmacao('Remover esta foto?', function() { ele.fotos.splice(i, 1); eleMudou(); }); }

function eleImprimir(titulo, corpo) {
 const j = window.open('', '_blank');
 if (!j) { mostrarToast('Libere pop-ups para gerar o PDF.', 'aviso'); return; }
 j.document.write('<meta charset="utf-8"><title>' + lojaEsc(titulo) + '</title><style>body{font:13px sans-serif;margin:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #bbb;padding:5px;text-align:left}svg{width:100%;max-height:420px}img{max-width:48%;margin:1%}text{fill:#fff;text-anchor:middle;font-weight:700}text.el-n{fill:#111}.el-grade{stroke:#ddd;stroke-width:.02}.el-sala{fill:none;stroke:#111;stroke-width:.08}.el-piso{fill:#eef1f5}.et{display:inline-block;border:1px dashed #000;padding:8px 14px;margin:4px;font-weight:700}</style>'
  + '<h2>' + lojaEsc(dadosOficina.nome || 'Oficina') + ' · ' + lojaEsc(titulo) + '</h2><p>' + lojaEsc([ele.nome, ele.endereco, new Date().toLocaleDateString('pt-BR')].filter(Boolean).join(' · ')) + '</p>' + corpo);
 j.document.close();
 setTimeout(function() { j.focus(); j.print(); }, 600);
}
function eleTabela(comPreco) {
 const m = eleMateriais();
 return '<table><tr><th>Item</th><th>Qtd.</th>' + (comPreco ? '<th>Unitário</th><th>Subtotal</th>' : '') + '</tr>' + Object.keys(m).map(function(n) {
  return '<tr><td>' + lojaEsc(n) + '</td><td>' + m[n] + '</td>' + (comPreco ? '<td>' + vendaDinheiro(ele.precos[n]) + '</td><td>' + vendaDinheiro(m[n] * (ele.precos[n] || 0)) + '</td>' : '') + '</tr>';
 }).join('') + '</table>' + (comPreco ? '<h3>Total: ' + vendaDinheiro(eleTotal()) + '</h3>' : '') + '<p>Estimativa. Conferir no local pela NBR 5410.</p>';
}
function elePdfOrcamento() {
 const sem = Object.keys(eleMateriais()).filter(function(n) { return !ele.precos[n]; }).length;
 if (sem) mostrarToast(sem + ' item(ns) sem preço entram como R$ 0,00.', 'aviso');
 eleImprimir('Orçamento', eleTabela(true));
}
function eleEtiquetas() { eleImprimir('Etiquetas do quadro', ele.circ.map(function(c, i) { return '<span class="et">D' + (i + 1) + ' · ' + lojaEsc(c.nome) + '</span>'; }).join('')); }
function elePdfEntrega() {
 eleImprimir('Entrega da obra', '<h3>Planta</h3>' + eleMapa() + '<h3>3D</h3>' + ele3D() + '<h3>Materiais</h3>' + eleTabela(false)
  + (ele.fotos.length ? '<h3>Fotos antes de fechar</h3>' + ele.fotos.map(function(f) { return '<img src="' + lojaEsc(f) + '">'; }).join('') : ''));
}
