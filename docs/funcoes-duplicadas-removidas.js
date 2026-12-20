/* Funções duplicadas do script original. Em JavaScript a ÚLTIMA declaração de mesmo nome
   sempre vencia (hoisting), então estas versões nunca eram executadas. Guardadas só para consulta. */

/* cadastrarProdutoLoja — linhas 302-336 do script original */
async function cadastrarProdutoLoja() {
 const nome = document.getElementById('prodNome').value;
 const preco = document.getElementById('prodPreco').value;
 const descricao = document.getElementById('prodDesc').value;
 const estoque = document.getElementById('prodEstoque').value;

 if (!nome || !preco) {
 alert("Preencha ao menos o Nome e o Preço!");
 return;
 }

 const { error } = await supabaseClient
 .from('produtos_loja')
 .insert([{
 user_id: usuarioAtualId,
 nome: nome,
 preco: preco,
 descricao: descricao,
 estoque: estoque
 }]);

 if (error) {
 alert("Erro ao salvar: " + error.message);
 } else {
 alert("Produto salvo com sucesso!");

 document.getElementById('prodNome').value = '';
 document.getElementById('prodPreco').value = '';
 document.getElementById('prodDesc').value = '';
 document.getElementById('prodEstoque').value = '';

 fecharModal();
 await carregarProdutosDaLoja();
 }
}

/* fecharModal — linhas 338-340 do script original */
function fecharModal() {
 document.getElementById('modal-cadastro-produto').style.display = 'none';
}

/* fecharModal — linhas 342-344 do script original */
function fecharModal() {
 document.getElementById('modal-cadastro-produto').style.display = 'none';
}

/* prepararNovoProduto — linhas 485-495 do script original */
function prepararNovoProduto() {
 document.getElementById('editandoId').value = '';
 document.getElementById('titulo-modal-produto').innerText = 'Novo Produto';
 document.getElementById('prodCategoria').value = 'pintor';
 document.getElementById('prodImgFile').value = '';
 document.getElementById('prodNome').value = '';
 document.getElementById('prodPreco').value = '';
 document.getElementById('prodDesc').value = '';
 document.getElementById('prodEstoque').value = '';
 document.getElementById('modal-cadastro-produto').style.display = 'flex';
 }

/* carregarProdutosLoja — linhas 497-546 do script original */
async function carregarProdutosLoja() {
 const container = document.getElementById('vitrine-produtos');
 if (!container) return;

 container.innerHTML = '<p style="color: #64748b; padding: 20px;">Carregando vitrine...</p>';

 const user_id = supabaseClient.auth.user ? supabaseClient.auth.user().id : usuarioAtualId;
 if (!user_id) return;

 try {

 const { data, error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('user_id', user_id)
 .order('created_at', { ascending: false });

 if (error) throw error;

 if (data.length === 0) {
 container.innerHTML = '<p style="color: #64748b; padding: 20px; grid-column: 1/-1; text-align:center;">Nenhum produto cadastrado na sua loja ainda.</p>';
 return;
 }

 container.innerHTML = '';
 data.forEach(prod => {

 const img = prod.imagem_url || 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&auto=format&fit=crop&q=60';

 container.innerHTML += `
 <div class="card" style="min-height: auto; gap: 10px; padding: 16px;">
 <img src="${img}" style="width: 100%; height: 130px; object-fit: cover; border-radius: 8px; background: #f1f5f9;">
 <h3 style="margin: 4px 0 0 0; font-size: 15px; color: #0f172a;">${prod.nome}</h3>
 <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${prod.descricao || 'Sem descrição.'}</p>
 <div style="display:flex; justify-content:space-between; align-items:center; margin-top: 4px;">
 <span style="font-weight: 700; color: #0f172a; font-size: 16px;">R$ ${parseFloat(prod.preco).toFixed(2)}</span>
 <span style="font-size: 11px; background: #f1f5f9; padding: 2px 8px; border-radius: 12px; color: #475569; font-weight: 600;">Estoque: ${prod.estoque}</span>
 </div>
 <div style="display: flex; gap: 6px; margin-top: 8px;">
 <button onclick="prepararEdicaoProduto('${prod.id}', '${prod.nome}', ${prod.preco}, '${prod.descricao || ''}', ${prod.estoque}, '${prod.imagem_url || ''}')" style="flex: 1; padding: 8px; background: #f1f5f9; color: #334155; font-size: 12px; border: none; border-radius: 6px; font-weight: 600; cursor: pointer;">Editar</button>
 <button onclick="deletarProdutoLoja('${prod.id}')" style="padding: 8px; background: #fff5f5; color: #e11d48; font-size: 12px; border: 1px solid #fee2e2; border-radius: 6px; cursor: pointer;">🗑️</button>
 </div>
 </div>
 `;
 });
 } catch (error) {
 console.error(error);
 mostrarToast('Erro ao carregar produtos.', 'erro');
 }
}

/* renderizarProdutosLoja — linhas 548-580 do script original */
function renderizarProdutosLoja() {
 const vitrine = document.getElementById('vitrine-produtos');
 vitrine.innerHTML = '';

 const filtrados = produtosLoja.filter(p => {
 if (categoriaLojaAtual === 'Todos') return true;
 return p.categoria === categoriaLojaAtual;
 });

 if (filtrados.length === 0) {
 vitrine.innerHTML = '<p style="color:#64748b; font-weight:600; padding:10px;">Nenhum item nesta categoria.</p>';
 return;
 }

 filtrados.forEach(prod => {
 const imgTag = prod.imagem_url ? `<img src="${prod.imagem_url}" style="width:100%; height:140px; object-fit:cover; border-radius:8px; margin-bottom:10px;">` : `<div style="width:100%; height:140px; background:#f1f5f9; display:flex; align-items:center; justify-content:center; border-radius:8px; margin-bottom:10px; color:#94a3b8; font-size:12px;">Sem Foto</div>`;

 vitrine.innerHTML += `
 <div class="card" style="min-height:auto; padding:15px; position:relative;">
 <span style="position:absolute; top:8px; right:8px; background:#f1f5f9; color:#475569; font-size:10px; font-weight:bold; padding:3px 8px; border-radius:12px; text-transform:uppercase;">${prod.categoria || 'Geral'}</span>
 ${imgTag}
 <h3 style="font-size:14px; margin-bottom:4px; color:#0f172a;">${prod.nome}</h3>
 <p style="font-size:11px; color:#64748b; margin-bottom:8px; min-height:33px; overflow:hidden;">${prod.descricao || ''}</p>
 <div style="font-size:16px; font-weight:700; color:#e11d48; margin-bottom:8px;">R$ ${parseFloat(prod.preco).toFixed(2)}</div>
 <div style="font-size:12px; color:#475569; margin-bottom:12px;">Estoque: <b>${prod.estoque || 0} u.</b></div>
 <div style="display:flex; gap:5px;">
 <button onclick="prepararEdicaoProduto('${prod.id}')" style="flex:1; padding:8px; background:#f1f5f9; border:none; border-radius:6px; font-size:12px; font-weight:600; color:#334155; cursor:pointer;">Editar</button>
 <button onclick="deletarProdutoLoja('${prod.id}')" style="padding:8px; background:#fff5f5; border:none; border-radius:6px; color:#e11d48; cursor:pointer;">🗑️</button>
 </div>
 </div>
 `;
 });
 }

/* filtrarProdutosLoja — linhas 582-587 do script original */
function filtrarProdutosLoja(cat) {
 categoriaLojaAtual = cat;
 document.querySelectorAll('#botoesCategoriasLoja button').forEach(b => b.classList.remove('active'));
 document.getElementById('btn-cat-loja-' + cat).classList.add('active');
 renderizarProdutosLoja();
 }

/* prepararEdicaoProduto — linhas 589-598 do script original */
function prepararEdicaoProduto(id, nome, preco, descricao, estoque, imagem_url) {
 document.getElementById('titulo-modal-produto').innerText = 'Editar Produto';
 document.getElementById('editandoId').value = id;
 document.getElementById('prodImgUrl').value = imagem_url === 'null' ? '' : imagem_url;
 document.getElementById('prodNome').value = nome;
 document.getElementById('prodPreco').value = preco;
 document.getElementById('prodDesc').value = descricao === 'null' ? '' : descricao;
 document.getElementById('prodEstoque').value = estoque;
 document.getElementById('modal-cadastro-produto').style.display = 'flex';
}

/* salvarProdutoLoja — linhas 600-656 do script original */
async function salvarProdutoLoja() {

 const id = document.getElementById('editandoId').value;
 const nome = document.getElementById('prodNome').value;
 const preco = parseFloat(document.getElementById('prodPreco').value);
 const descricao = document.getElementById('prodDesc').value;
 const estoque = parseInt(document.getElementById('prodEstoque').value) || 0;
 const imagem_url = document.getElementById('prodImgUrl').value;

 if (!nome || !preco) {
 mostrarToast('Por favor, preencha o nome e o preço!', 'erro');
 return;
 }

 const user_id = supabaseClient.auth.user ? supabaseClient.auth.user().id : usuarioAtualId;

 if (!user_id) {
 mostrarToast('Você precisa estar logado para salvar produtos.', 'erro');
 return;
 }

 const dadosProduto = {
 nome,
 preco,
 descricao,
 estoque,
 imagem_url,
 user_id
 };

 try {
 if (id) {

 const { error } = await supabaseClient
 .from('produtos_loja')
 .update(dadosProduto)
 .eq('id', id);

 if (error) throw error;
 mostrarToast('Produto atualizado com sucesso!', 'sucesso');
 } else {

 const { error } = await supabaseClient
 .from('produtos_loja')
 .insert([dadosProduto]);

 if (error) throw error;
 mostrarToast('Produto cadastrado com sucesso!', 'sucesso');
 }

 fecharModalProduto();
 carregarProdutosLoja();
 } catch (error) {
 console.error(error);
 mostrarToast('Erro ao salvar produto: ' + error.message, 'erro');
 }
}

/* abrirModalOficina — linhas 798-801 do script original */
function abrirModalOficina() {
 atualizarInputsOficina();
 document.getElementById('modalOficina').style.display='flex';
 }

/* fecharModalOficina — linhas 803-803 do script original */
function fecharModalOficina() { document.getElementById('modalOficina').style.display='none'; }

/* fecharModalOficina — linhas 804-804 do script original */
function fecharModalOficina() { document.getElementById('modalOficina').style.display = 'none'; }

/* fecharModalProduto — linhas 805-805 do script original */
function fecharModalProduto() { document.getElementById('modal-cadastro-produto').style.display = 'none'; }

/* salvarProdutoLoja — linhas 855-878 do script original */
async function salvarProdutoLoja() {
 const id = document.getElementById('editandoId').value;
 const dados = {
 nome: document.getElementById('prodNome').value,
 preco: document.getElementById('prodPreco').value,
 descricao: document.getElementById('prodDesc').value,
 estoque: document.getElementById('prodEstoque').value,
 imagem_url: document.getElementById('prodImgUrl').value,
 user_id: usuarioAtualId
 };

 let res;
 if (id) {
 res = await supabaseClient.from('produtos_loja').update(dados).eq('id', id);
 } else {
 res = await supabaseClient.from('produtos_loja').insert([dados]);
 }

 if (res.error) return alert("Erro ao salvar: " + res.error.message);

 alert("Produto salvo!");
 fecharModal();
 carregarProdutosDaLoja();
}

/* prepararNovoProduto — linhas 880-889 do script original */
function prepararNovoProduto() {
 document.getElementById('titulo-modal-produto').innerText = 'Novo Produto';
 document.getElementById('editandoId').value = '';
 document.getElementById('prodImgUrl').value = '';
 document.getElementById('prodNome').value = '';
 document.getElementById('prodPreco').value = '';
 document.getElementById('prodDesc').value = '';
 document.getElementById('prodEstoque').value = '';
 document.getElementById('modal-cadastro-produto').style.display = 'flex';
}

/* fecharModalProduto — linhas 891-893 do script original */
function fecharModalProduto() {
 document.getElementById('modal-cadastro-produto').style.display = 'none';
}

/* editarProduto — linhas 895-905 do script original */
async function editarProduto(id) {
 const { data } = await supabaseClient.from('produtos_loja').select('*').eq('id', id).single();
 document.getElementById('editandoId').value = data.id;
 document.getElementById('prodNome').value = data.nome;
 document.getElementById('prodPreco').value = data.preco;
 document.getElementById('prodDesc').value = data.descricao;
 document.getElementById('prodEstoque').value = data.estoque;
 document.getElementById('prodImgUrl').value = data.imagem_url || '';
 document.getElementById('titulo-modal-produto').innerText = "Editar Produto";
 document.getElementById('modal-cadastro-produto').style.display = 'flex';
}

/* abrirModal — linhas 2695-2702 do script original */
function abrirModal(){
 const m = document.getElementById('modal');
 if (!m) return;
 m.style.display = 'block';
 const c = m.querySelector('.modal-content');
 if (c) { c.scrollTop = 0; }

 }

/* fecharModalMaterial — linhas 2703-2707 do script original */
function fecharModalMaterial(){
 const m = document.getElementById('modal');
 if (m) m.style.display = 'none';

 }

/* fecharModal — linhas 2708-2711 do script original */
function fecharModal() {

 document.getElementById('modal-cadastro-produto').style.display = 'none';
}

/* carregarProdutosVitrinePublica — linhas 3271-3325 do script original */
async function carregarProdutosVitrinePublica(idOficina) {
 const containerVitrine = document.getElementById('vitrine-publica-cliente');
 if (!containerVitrine) return;

 containerVitrine.innerHTML = '<p style="color: #a1a1aa;">Buscando peças no banco de dados...</p>';

 try {

 const { data: produtos, error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('user_id', idOficina);

 if (error) throw error;

 containerVitrine.innerHTML = '';

 if (!produtos || produtos.length === 0) {
 containerVitrine.innerHTML = `
 <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #a1a1aa;">
 <p style="font-size: 16px; font-weight: 600; margin-bottom: 4px;">Nenhum produto em exposição.</p>
 <p style="font-size: 13px; color: #71717a;">Verifique se você cadastrou os produtos usando este mesmo usuário no painel administrativo.</p>
 </div>
 `;
 return;
 }

 const imagemPadrao = 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&auto=format&fit=crop&q=60';

 produtos.forEach(prod => {
 const urlImagem = (typeof resolverUrlFoto==='function' && prod.imagem_url) ? (resolverUrlFoto(prod.imagem_url)||imagemPadrao) : (prod.imagem_url || imagemPadrao);

 containerVitrine.innerHTML += `
 <div style="background: #18181b; border: 1px solid #27272a; border-radius: 8px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; min-height: 310px;">
 <img src="${urlImagem}" style="width: 100%; height: 130px; object-fit: cover; border-radius: 6px; background: #09090b;">
 <div style="margin-top: 12px; flex: 1;">
 <h4 style="font-size: 15px; color: #ffffff; font-weight: 700; margin: 0;">${prod.nome}</h4>
 <p style="font-size: 12px; color: #a1a1aa; margin: 4px 0 0 0; line-height: 1.4;">${prod.descricao || 'Disponível para instalação.'}</p>
 </div>
 <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 15px; border-top: 1px solid #27272a; padding-top: 12px;">
 <span style="font-size: 16px; font-weight: 800; color: #e11d48;">R$ ${parseFloat(prod.preco).toFixed(2)}</span>
 // SUBSTITUA POR ESTE:
<button onclick="console.log('Botão acionado com sucesso para o produto ID:', '${prod.id}'); abrirModalCompra('${prod.id}', '${prod.nome}', '${prod.preco}', '${prod.qtd || prod.quantidade || 0}')" style="background: #22c55e; color: #ffffff; border: none; padding: 8px 14px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer; transition: 0.2s;">
 🛒 Comprar Agora
</button>
 </div>
 </div>
 `;
 });

 } catch (err) {
 console.error("Erro completo na requisição:", err);
 containerVitrine.innerHTML = '<p style="color: #e11d48; text-align: center; grid-column:1/-1;">Erro ao carregar os dados dos produtos.</p>';
 }
}

/* abrirModalOrcamentoCliente — linhas 3327-3329 do script original */
function abrirModalOrcamentoCliente() {
 document.getElementById('modal-orcamento-cliente').style.display = 'flex';
}

/* fecharModalOrcamentoCliente — linhas 3331-3333 do script original */
function fecharModalOrcamentoCliente() {
 document.getElementById('modal-orcamento-cliente').style.display = 'none';
}

/* carregarProdutosVitrinePublica — linhas 3430-3478 do script original */
async function carregarProdutosVitrinePublica(idOficina) {
 const containerVitrine = document.getElementById('vitrine-publica-cliente');
 if (!containerVitrine) return;

 containerVitrine.innerHTML = '<p style="color: #a1a1aa;">Carregando peças da oficina...</p>';

 try {
 const { data: produtos, error } = await supabaseClient
 .from('produtos_loja')
 .select('*')
 .eq('user_id', idOficina);

 if (error) throw error;

 containerVitrine.innerHTML = '';

 if (!produtos || produtos.length === 0) {
 containerVitrine.innerHTML = '<p style="color: #a1a1aa; grid-column: 1/-1; text-align: center; padding: 30px;">Nenhum produto em exposição nesta vitrine no momento.</p>';
 return;
 }

 const imagemPadraoSegura = 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&auto=format&fit=crop&q=60';

 produtos.forEach(prod => {
 const urlImagem = (typeof resolverUrlFoto==='function' && prod.imagem_url) ? (resolverUrlFoto(prod.imagem_url)||imagemPadraoSegura) : (prod.imagem_url || imagemPadraoSegura);

 containerVitrine.innerHTML += `
 <div style="background: #18181b; border: 1px solid #27272a; border-radius: 8px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; min-height: 310px;">
 <img src="${urlImagem}" style="width: 100%; height: 130px; object-fit: cover; border-radius: 6px; background: #09090b;"
 onerror="this.onerror=null; this.src='${imagemPadraoSegura}';">
 <div style="margin-top: 12px; flex: 1;">
 <h4 style="font-size: 15px; color: #ffffff; font-weight: 700; margin: 0;">${prod.nome}</h4>
 <p style="font-size: 12px; color: #a1a1aa; margin: 4px 0 0 0; line-height: 1.4;">${prod.descricao || 'Disponível para instalação.'}</p>
 </div>
 // ALTERE PARA ESTE NOVO BLOCO:
<div style="display: flex; align-items: center; justify-content: space-between; margin-top: 15px; border-top: 1px solid #27272a; padding-top: 12px;">
 <span style="font-size: 16px; font-weight: 800; color: #e11d48;">R$ ${parseFloat(prod.preco).toFixed(2)}</span>
 <button onclick="abrirModalCompra('${prod.id}', '${prod.nome}', '${prod.preco}', '${prod.estoque || 0}')" style="background: #22c55e; color: #ffffff; border: none; padding: 6px 14px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; transition: 0.2s;">
 Comprar Agora
 </button>
</div>
 `;
 });

 } catch (err) {
 console.error("Erro vitrine:", err);
 containerVitrine.innerHTML = '<p style="color: #e11d48;">Erro ao conectar com os produtos.</p>';
 }
}

/* pixCRC16 — linhas 3485-3495 do script original */
function pixCRC16(payload) {
 let crc = 0xFFFF;
 for (let i = 0; i < payload.length; i++) {
 crc ^= payload.charCodeAt(i) << 8;
 for (let j = 0; j < 8; j++) {
 crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
 crc &= 0xFFFF;
 }
 }
 return crc.toString(16).toUpperCase().padStart(4, '0');
}

/* pixTLV — linhas 3496-3499 do script original */
function pixTLV(id, value) {
 const v = String(value);
 return id + String(v.length).padStart(2, '0') + v;
}

/* fecharModalEspecifico — linhas 4355-4361 do script original */
function fecharModalEspecifico(idModal) {
 const modal = document.getElementById(idModal);
 if (modal) {
 modal.style.display = 'none';
 }

}

/* fecharModal — linhas 4362-4364 do script original */
function fecharModal() {
 fecharModalEspecifico('modal');
}

/* formatarDataBR_ISO — linhas 5470-5475 do script original */
function formatarDataBR_ISO(iso) {
 if (!iso) return '';
 const p = iso.split('-');
 if (p.length !== 3) return iso;
 return p[2] + '/' + p[1] + '/' + p[0];
}

/* abrirModalNovoAgendamento — linhas 6210-6229 do script original */
function abrirModalNovoAgendamento() {
 const modal = document.getElementById('modal-novo-agendamento');
 if (!modal) return;
 document.getElementById('agdNome').value = '';
 document.getElementById('agdTel').value = '';
 document.getElementById('agdVeiculo').value = '';
 document.getElementById('agdServico').value = '';
 var agdVal = document.getElementById('agdValor');
 if (agdVal) agdVal.value = '';
 document.getElementById('agdObs').value = '';
 const inputData = document.getElementById('agdData');
 const hoje = _hojeISO();
 inputData.min = hoje;
 inputData.value = hoje;
 preencherHorariosNovoAgendamento();
 modal.style.display = 'block';
 const c = modal.querySelector('.modal-content');
 if (c) c.scrollTop = 0;

}

/* fecharModalNovoAgendamento — linhas 6231-6235 do script original */
function fecharModalNovoAgendamento() {
 const modal = document.getElementById('modal-novo-agendamento');
 if (modal) modal.style.display = 'none';

}

/* abrirModalOrcamentoCliente — linhas 6350-6358 do script original */
function abrirModalOrcamentoCliente() {
 const modal = document.getElementById('modal-orcamento-cliente');
 if (modal) modal.style.display = 'block';
 if (typeof carregarDatasDisponiveisCliente === 'function') {
 carregarDatasDisponiveisCliente();
 } else if (typeof prepararMinDataAgendamento === 'function') {
 prepararMinDataAgendamento();
 }
}

/* toggleMenuMais — linhas 6360-6365 do script original */
function toggleMenuMais() {
 const sheet = document.getElementById('menu-mais-sheet');
 if (!sheet) return;
 const aberto = sheet.style.display === 'flex' || sheet.style.display === 'block';
 sheet.style.display = aberto ? 'none' : 'flex';
}

/* renderBotoesCategoriasLoja — linhas 6900-6911 do script original */
function renderBotoesCategoriasLoja() {
 const box = document.getElementById('botoesCategoriasLoja');
 if (!box) return;
 const cats = obterCategoriasLoja();
 let html = '<button type="button" id="btn-cat-loja-Todos" class="' + (categoriaLojaAtual === 'Todos' ? 'active btn-green' : '') + '" onclick="filtrarProdutosLoja(\'Todos\')">Todos</button>';
 cats.forEach(c => {
 const active = categoriaLojaAtual === c ? ' active' : '';
 const safe = c.replace(/'/g, "\\'");
 html += '<button type="button" id="btn-cat-loja-' + c.replace(/[^a-zA-Z0-9_-]/g, '_') + '" class="' + active + '" onclick="filtrarProdutosLoja(\'' + safe + '\')">' + c + '</button>';
 });
 box.innerHTML = html;
}

/* vitrineEstaAberta — linhas 6939-6942 do script original */
function vitrineEstaAberta() {
 if (!dadosOficina) return true;
 return dadosOficina.vitrine_aberta !== false;
}

/* alternarVitrineAberta — linhas 6955-6964 do script original */
async function alternarVitrineAberta() {
 if (!dadosOficina) dadosOficina = {};
 var nova = !vitrineEstaAberta();
 dadosOficina.vitrine_aberta = nova === true; // boolean estrito
 atualizarUIVitrineAberta();
 if (typeof salvarNoBanco === 'function') await salvarNoBanco(true);
 if (typeof mostrarToast === 'function') {
 mostrarToast(dadosOficina.vitrine_aberta ? 'Vitrine aberta ao público.' : 'Vitrine fechada. Ninguém verá serviços, loja ou poderá agendar.', dadosOficina.vitrine_aberta ? 'sucesso' : 'aviso');
 }
}

/* prepararNovoProduto — linhas 6966-6978 do script original */
function prepararNovoProduto() {
 const idEl = document.getElementById('editandoId');
 if (idEl) idEl.value = '';
 const tit = document.getElementById('titulo-modal-produto');
 if (tit) tit.innerText = 'Novo Produto';
 ['prodImgUrl','prodNome','prodPreco','prodDesc','prodEstoque'].forEach(id => {
 const el = document.getElementById(id);
 if (el) el.value = '';
 });
 preencherSelectCategoriasLoja(categoriaLojaAtual !== 'Todos' ? categoriaLojaAtual : null);
 const modal = document.getElementById('modal-cadastro-produto');
 if (modal) modal.style.display = 'block';
}

/* prepararEdicaoProduto — linhas 6980-7000 do script original */
async function prepararEdicaoProduto(id, nome, preco, descricao, estoque, imagem_url, categoria) {
 let prod = null;
 if (typeof produtosLoja !== 'undefined' && Array.isArray(produtosLoja)) {
 prod = produtosLoja.find(p => String(p.id) === String(id));
 }
 if (!prod && id) {
 try {
 const { data } = await supabaseClient.from('produtos_loja').select('*').eq('id', id).single();
 prod = data;
 } catch (e) {}
 }
 document.getElementById('titulo-modal-produto').innerText = 'Editar Produto';
 document.getElementById('editandoId').value = id || (prod && prod.id) || '';
 document.getElementById('prodImgUrl').value = (prod && prod.imagem_url) || (imagem_url && imagem_url !== 'null' ? imagem_url : '') || '';
 document.getElementById('prodNome').value = (prod && prod.nome) || nome || '';
 document.getElementById('prodPreco').value = (prod && prod.preco) != null ? prod.preco : (preco || '');
 document.getElementById('prodDesc').value = (prod && prod.descricao) || (descricao && descricao !== 'null' ? descricao : '') || '';
 document.getElementById('prodEstoque').value = (prod && prod.estoque) != null ? prod.estoque : (estoque || 0);
 preencherSelectCategoriasLoja((prod && prod.categoria) || categoria || 'Geral');
 document.getElementById('modal-cadastro-produto').style.display = 'block';
}

/* fecharModalProduto — linhas 7055-7058 do script original */
function fecharModalProduto() {
 const m = document.getElementById('modal-cadastro-produto');
 if (m) m.style.display = 'none';
}

/* prepararNovoProduto — linhas 7712-7727 do script original */
function prepararNovoProduto() {
 const idEl = document.getElementById('editandoId');
 if (idEl) idEl.value = '';
 const tit = document.getElementById('titulo-modal-produto');
 if (tit) tit.innerText = 'Novo Produto';
 ['prodNome','prodPreco','prodDesc','prodEstoque'].forEach(id => {
 const el = document.getElementById(id);
 if (el) el.value = '';
 });
 limparFotoProduto();
 if (typeof preencherSelectCategoriasLoja === 'function') {
 preencherSelectCategoriasLoja(typeof categoriaLojaAtual !== 'undefined' && categoriaLojaAtual !== 'Todos' ? categoriaLojaAtual : null);
 }
 const modal = document.getElementById('modal-cadastro-produto');
 if (modal) modal.style.display = 'block';
}

