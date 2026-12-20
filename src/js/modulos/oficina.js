/* ======================================================================
   Dados e logo da oficina
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

async function processarNovaLogo(input) {
 const file = input && input.files && input.files[0];
 if (!file) return;
 if (!file.type || file.type.indexOf('image/') !== 0) {
 if (typeof mostrarToast === 'function') mostrarToast('Selecione uma imagem.', 'aviso');
 return;
 }
 try {
 if (typeof mostrarToast === 'function') mostrarToast('Otimizando logo...', 'aviso');
 let dataUrl;
 if (typeof redimensionarImagemArquivo === 'function') {
 dataUrl = await redimensionarImagemArquivo(file, 512, 0.75);
 } else {
 dataUrl = await new Promise(function(resolve, reject) {
 const r = new FileReader();
 r.onload = function() { resolve(r.result); };
 r.onerror = reject;
 r.readAsDataURL(file);
 });
 }
 if (typeof mostrarToast === 'function') mostrarToast('Enviando logo...', 'aviso');
 const logoAntiga = dadosOficina.logoBase64;
 const urlFinal = await uploadFotoOficina(dataUrl, 'logo');
 dadosOficina.logoBase64 = urlFinal;
 if (logoAntiga && logoAntiga !== urlFinal) {
 try { await apagarFotoStorageSeExistir(logoAntiga); } catch (e) {}
 }
 const preview = document.getElementById('previewLogoModal');
 if (preview) preview.innerHTML = `<img src="${dadosOficina.logoBase64}" style="max-height:50px; margin-top:5px; border-radius:5px;">`;
 if (typeof atualizarLogoHeader === 'function') atualizarLogoHeader();
 if (typeof mostrarToast === 'function') mostrarToast('Logo pronta!', 'sucesso');
 } catch (e) {
 console.error(e);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível usar esta imagem.', 'erro');
 }
 if (input) input.value = '';
 }

function atualizarLogoHeader() {
 const container = document.getElementById('headerLogoContainer');
 if (!container) return;
 if (dadosOficina.logoBase64) {
 container.innerHTML = `<img src="${dadosOficina.logoBase64}" alt="Logo Oficina" class="logo-img">`;
 } else {
 container.innerHTML = `<span id="headerTextoFallback" style="font-weight: bold; font-size: 20px; color: white;">${dadosOficina.nome ? dadosOficina.nome.toUpperCase() : 'ALDINEICAR'}</span>`;
 }
 }

function atualizarInputsOficina() {
 document.getElementById('oficinaNome').value = dadosOficina.nome || 'ALDINEICAR';
 document.getElementById('oficinaCnpj').value = dadosOficina.cnpj || '';
 document.getElementById('oficinaEnd').value = dadosOficina.end || '';
 document.getElementById('oficinaCep').value = dadosOficina.cep || '';
 document.getElementById('oficinaFone').value = dadosOficina.fone || '';
 document.getElementById('oficinaEmail').value = dadosOficina.email || '';
 document.getElementById('oficinaPix').value = dadosOficina.pix || '';
 try {
   var mpEl = document.getElementById('oficinaMpToken');
   if (mpEl) mpEl.value = '';
   var st = document.getElementById('oficinaMpStatus');
   if (dadosOficina && dadosOficina.mp_access_token) {
     window.__mpBackup = {
       mp_access_token: dadosOficina.mp_access_token,
       mp_refresh_token: dadosOficina.mp_refresh_token,
       mp_user_id: dadosOficina.mp_user_id,
       mp_token_expires_at: dadosOficina.mp_token_expires_at,
       mp_loja_ativo: true
     };
   }
   if (typeof atualizarUIMercadoPagoOficina === 'function') atualizarUIMercadoPagoOficina();
 } catch (eMp) {}
 document.getElementById('oficinaProfissao').value = dadosOficina.profissao || 'pintor';
 var wa = document.getElementById('oficinaWhatsapp');
 var ig = document.getElementById('oficinaInstagram');
 var mp = document.getElementById('oficinaMaps');
 if (wa) wa.value = dadosOficina.whatsapp || dadosOficina.fone || '';
 if (ig) ig.value = dadosOficina.instagram || '';
 if (mp) mp.value = dadosOficina.maps_url || '';
 if (typeof renderServicosVitrineAdmin === 'function') renderServicosVitrineAdmin();

 const preview = document.getElementById('previewLogoModal');
 if (dadosOficina.logoBase64 && preview) {
 preview.innerHTML = `<img src="${dadosOficina.logoBase64}" style="max-height:50px; margin-top:5px; border-radius:5px;">`;
 } else if (preview) {
 preview.innerHTML = '';
 }
 }

async function salvarDadosOficina() {
 const profissaoAnterior = dadosOficina.profissao || 'pintor';
 const novaProfissao = document.getElementById('oficinaProfissao').value;

 if (usuarioAtualId) {
 localStorage.setItem(`materiais_${profissaoAnterior}_${usuarioAtualId}`, JSON.stringify(materiais));
 }

 dadosOficina.nome = document.getElementById('oficinaNome').value;
 dadosOficina.cnpj = document.getElementById('oficinaCnpj').value;
 dadosOficina.end = document.getElementById('oficinaEnd').value;
 dadosOficina.cep = document.getElementById('oficinaCep').value;
 dadosOficina.fone = document.getElementById('oficinaFone').value;
 dadosOficina.email = document.getElementById('oficinaEmail').value;
 dadosOficina.pix = document.getElementById('oficinaPix').value;
 try {
   // token só via OAuth — não sobrescreve ao salvar dados da oficina
   dadosOficina.mp_loja_ativo = !!(dadosOficina.mp_access_token && String(dadosOficina.mp_access_token).indexOf('APP_USR-') === 0);
 } catch (eMp2) {}
 dadosOficina.profissao = novaProfissao;

 if (profissaoAnterior !== novaProfissao) {

 const rascunhoNovaProf = localStorage.getItem(`materiais_${novaProfissao}_${usuarioAtualId}`);

 if (rascunhoNovaProf) {

 materiais = JSON.parse(rascunhoNovaProf);
 categoriaAtual = 'Todos';
 } else {

 if (confirm("Você alterou o Ramo de Atuação! Deseja carregar a lista de materiais padrão recomendada para esta nova área?")) {
 const config = configuracoesProfissoes[novaProfissao];
 materiais = JSON.parse(JSON.stringify(config.materiais));
 categoriaAtual = 'Todos';
 }
 }
 }

 atualizarLogoHeader();
 fecharModalOficina();
 renderCategoriasETelas();
 render();
 configurarResumoPorProfissao();
 mostrarToast("Configurações profissionais salvas com sucesso!");

 salvarFallbackLocal();
 await salvarNoBanco(false, true);
 }

function abrirModalOficina() {
 if (typeof atualizarInputsOficina === 'function') atualizarInputsOficina();
 if (typeof carregarHoraAlarmeAgendaUI === 'function') carregarHoraAlarmeAgendaUI();
 animAbrirModal(document.getElementById('modalOficina'), 'flex');
}

function fecharModalOficina() {
 animFecharModal(document.getElementById('modalOficina'));
}

