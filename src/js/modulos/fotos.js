/* ======================================================================
   Fotos: upload, armazenamento e exibição
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function limparFotoProduto() {
 const hidden = document.getElementById('prodImgUrl');
 const file = document.getElementById('prodImgFile');
 const prev = document.getElementById('prodImgPreview');
 const antiga = hidden ? hidden.value : '';
 if (hidden) hidden.value = '';
 if (file) file.value = '';
 if (prev) {
 prev.style.backgroundImage = '';
 prev.classList.remove('tem-foto');
 prev.innerHTML = '📷 Toque para escolher da galeria';
 }
 if (antiga) {
 apagarFotoStorageSeExistir(antiga).catch(function(){});
 }
}

function mostrarPreviewProduto(dataUrl) {
 const prev = document.getElementById('prodImgPreview');
 const hidden = document.getElementById('prodImgUrl');
 if (hidden) hidden.value = dataUrl || '';
 if (!prev) return;
 if (dataUrl) {
 prev.textContent = '';
 prev.style.backgroundImage = dataUrl ? ('url("' + String(dataUrl).replace(/"/g, '%22') + '")') : '';
 prev.classList.add('has-img');
 } else {
 limparFotoProduto();
 }
}

function dataUrlParaBlob(dataUrl) {
 try {
 var parts = String(dataUrl).split(',');
 var mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
 var bin = atob(parts[1] || '');
 var arr = new Uint8Array(bin.length);
 for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
 return new Blob([arr], { type: mime });
 } catch (e) {
 return null;
 }
}

function extensaoMime(mime) {
 if (!mime) return 'jpg';
 if (mime.indexOf('png') >= 0) return 'png';
 if (mime.indexOf('webp') >= 0) return 'webp';
 return 'jpg';
}

async function uploadFotoOficina(dataUrl, pasta) {
 if (!dataUrl || typeof dataUrl !== 'string') return dataUrl || '';
 if (/^https?:\/\//i.test(dataUrl)) {
   // já é URL: limpa ?v= legado
   return String(dataUrl).split('?')[0];
 }
 if (!dataUrl.startsWith('data:')) return dataUrl;
 if (!usuarioAtualId || !supabaseClient || !supabaseClient.storage) return dataUrl;
 if (!navigator.onLine) return dataUrl;

 try {
 var blob = dataUrlParaBlob(dataUrl);
 if (!blob || !blob.size) {
   console.warn('[Storage] blob vazio');
   return dataUrl;
 }
 var contentType = blob.type || 'image/jpeg';
 if (contentType.indexOf('heic') >= 0 || contentType.indexOf('heif') >= 0) {
   contentType = 'image/jpeg';
 }
 // sempre JPEG no storage (mais compatível)
 if (contentType.indexOf('jpeg') < 0 && contentType.indexOf('jpg') < 0) {
   // blob já veio do canvas jpeg na maioria dos casos
   if (contentType.indexOf('png') < 0 && contentType.indexOf('webp') < 0) {
     contentType = 'image/jpeg';
   }
 }
 var ext = extensaoMime(contentType);
 var pastaSegura = String(pasta || 'geral').replace(/[^a-z0-9_\-]/gi, '');
 var nome = usuarioAtualId + '/' + pastaSegura + '/' + Date.now() + '_' + Math.floor(Math.random() * 1e6) + '.' + ext;

 var up = await supabaseClient.storage
   .from(STORAGE_BUCKET_FOTOS)
   .upload(nome, blob, {
     contentType: contentType,
     upsert: true,
     cacheControl: '3600'
   });

 if (up.error) {
   console.warn('[Storage] upload falhou:', up.error.message || up.error);
   nome = usuarioAtualId + '/' + pastaSegura + '/' + Date.now() + '_' + Math.floor(Math.random() * 1e9) + '.' + ext;
   up = await supabaseClient.storage.from(STORAGE_BUCKET_FOTOS).upload(nome, blob, {
     contentType: contentType,
     upsert: false,
     cacheControl: '3600'
   });
   if (up.error) {
     console.warn('[Storage] 2ª tentativa falhou, mantém dataURL:', up.error.message || up.error);
     return dataUrl;
   }
 }

 var pathFinal = (up.data && up.data.path) ? up.data.path : nome;

 // 1) tenta URL pública
 var pub = supabaseClient.storage.from(STORAGE_BUCKET_FOTOS).getPublicUrl(pathFinal);
 var url = pub && pub.data && pub.data.publicUrl;
 if (url) url = String(url).split('?')[0];

 // 2) testa se a pública responde (400 = bucket privado ou arquivo inválido)
 var publicaOk = false;
 if (url) {
   try {
     var head = await fetch(url, { method: 'GET', mode: 'cors', cache: 'no-store' });
     if (head.ok) {
       publicaOk = true;
     } else {
       console.warn('[Storage] URL pública HTTP', head.status, url);
     }
   } catch (eFetch) {
     console.warn('[Storage] fetch pública falhou', eFetch);
   }
 }

 if (publicaOk) return url;

 // 3) fallback: signed URL longa (1 ano) — funciona com bucket privado
 try {
   var signed = await supabaseClient.storage
     .from(STORAGE_BUCKET_FOTOS)
     .createSignedUrl(pathFinal, 60 * 60 * 24 * 365);
   if (signed && signed.data && signed.data.signedUrl) {
     console.warn('[Storage] usando signed URL (torne o bucket público para URLs permanentes)');
     return signed.data.signedUrl;
   }
   if (signed && signed.error) console.warn('[Storage] signed:', signed.error.message || signed.error);
 } catch (eSig) {
   console.warn('[Storage] signed erro', eSig);
 }

 // 4) último recurso: dataURL (fica no JSON, pesado, mas a foto não some)
 console.warn('[Storage] mantendo dataURL — rode SQL-STORAGE-PUBLIC-FOTOS.sql');
 return dataUrl;
 } catch (e) {
 console.warn('[Storage] erro:', e);
 return dataUrl;
 }
}

function isDataUrlImagem(v) {
 return typeof v === 'string' && v.indexOf('data:image') === 0;
}

function isUrlStorageOficina(v) {
 if (!v || typeof v !== 'string') return false;
 if (v.indexOf('http') !== 0) return false;
 return v.indexOf('/storage/v1/object/public/' + STORAGE_BUCKET_FOTOS + '/') >= 0
 || v.indexOf('/storage/v1/object/sign/' + STORAGE_BUCKET_FOTOS + '/') >= 0
 || (v.indexOf(STORAGE_BUCKET_FOTOS) >= 0 && v.indexOf('supabase') >= 0);
}

function extrairPathStorage(url) {
 try {
 if (!url || typeof url !== 'string') return null;
 var marker = '/object/public/' + STORAGE_BUCKET_FOTOS + '/';
 var i = url.indexOf(marker);
 if (i < 0) {
 marker = '/object/sign/' + STORAGE_BUCKET_FOTOS + '/';
 i = url.indexOf(marker);
 }
 if (i < 0) return null;
 var path = decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
 return path || null;
 } catch (e) {
 return null;
 }
}

async function apagarFotoStorageSeExistir(url) {
 try {
 if (!isUrlStorageOficina(url)) return false;
 if (!supabaseClient || !supabaseClient.storage || !usuarioAtualId) return false;
 var path = extrairPathStorage(url);
 if (!path) return false;

 if (path.indexOf(usuarioAtualId + '/') !== 0) {
 console.warn('[Storage] recusou apagar path de outro usuário');
 return false;
 }
 var res = await supabaseClient.storage.from(STORAGE_BUCKET_FOTOS).remove([path]);
 if (res.error) {
 console.warn('[Storage] falha ao apagar:', res.error.message || res.error);
 return false;
 }
 console.log('[Storage] arquivo removido:', path);
 return true;
 } catch (e) {
 console.warn('[Storage] erro ao apagar:', e);
 return false;
 }
}

async function migrarFotosBase64ParaStorage() {
 if (__migracaoFotosRodando) return;
 if (!usuarioAtualId || !navigator.onLine) return;
 if (!supabaseClient || !supabaseClient.storage) return;
 __migracaoFotosRodando = true;
 var mudou = false;
 var migradas = 0;
 try {

 if (dadosOficina && isDataUrlImagem(dadosOficina.logoBase64)) {
 var logoUrl = await uploadFotoOficina(dadosOficina.logoBase64, 'logo');
 if (logoUrl && logoUrl !== dadosOficina.logoBase64 && !isDataUrlImagem(logoUrl)) {
 dadosOficina.logoBase64 = logoUrl;
 mudou = true;
 migradas++;
 if (typeof atualizarLogoHeader === 'function') atualizarLogoHeader();
 }
 }

 if (dadosOficina && Array.isArray(dadosOficina.servicos_vitrine)) {
 for (var s = 0; s < dadosOficina.servicos_vitrine.length; s++) {
 var serv = dadosOficina.servicos_vitrine[s];
 if (!serv) continue;
 var foto = serv.foto || serv.imagem || serv.imagem_url;
 if (isDataUrlImagem(foto)) {
 var u = await uploadFotoOficina(foto, 'servicos');
 if (u && !isDataUrlImagem(u)) {
 if (serv.foto !== undefined) serv.foto = u;
 if (serv.imagem !== undefined) serv.imagem = u;
 if (serv.imagem_url !== undefined) serv.imagem_url = u;
 if (serv.foto === undefined && serv.imagem === undefined) serv.foto = u;
 mudou = true;
 migradas++;
 }
 }
 }
 }

 if (Array.isArray(historico)) {
 var limite = Math.min(historico.length, 30);
 for (var h = 0; h < limite; h++) {
 var item = historico[h];
 if (!item || !Array.isArray(item.fotos) || !item.fotos.length) continue;
 for (var f = 0; f < item.fotos.length && f < 4; f++) {
 if (isDataUrlImagem(item.fotos[f])) {
 var uf = await uploadFotoOficina(item.fotos[f], 'orcamentos');
 if (uf && !isDataUrlImagem(uf)) {
 item.fotos[f] = uf;
 mudou = true;
 migradas++;
 }
 }
 }
 }
 }

 try {
 var pr = await supabaseClient
 .from('produtos_loja')
 .select('id, imagem_url')
 .eq('user_id', usuarioAtualId);
 if (pr.data && pr.data.length) {
 for (var p = 0; p < pr.data.length; p++) {
 var prod = pr.data[p];
 if (!prod || !isDataUrlImagem(prod.imagem_url)) continue;
 var up = await uploadFotoOficina(prod.imagem_url, 'produtos');
 if (up && !isDataUrlImagem(up)) {
 await supabaseClient.from('produtos_loja').update({ imagem_url: up }).eq('id', prod.id);
 migradas++;
 mudou = true;
 }
 }
 if (typeof carregarProdutosDaLoja === 'function') carregarProdutosDaLoja();
 else if (typeof carregarProdutosLoja === 'function') carregarProdutosLoja();
 }
 } catch (ep) {
 console.warn('[Storage] migração produtos:', ep);
 }

 if (mudou) {
 if (typeof salvarNoBanco === 'function') {
 try { await salvarNoBanco(true, true); } catch (es) {
 try { await salvarNoBanco(true); } catch (e2) {}
 }
 }
 if (typeof mostrarToast === 'function' && migradas > 0) {
 mostrarToast(migradas + ' foto(s) antiga(s) enviada(s) ao Storage.', 'sucesso');
 }
 }
 } catch (e) {
 console.warn('[Storage] migração:', e);
 } finally {
 __migracaoFotosRodando = false;
 }
}

function redimensionarImagemArquivo(file, maxLado, qualidade) {
 maxLado = maxLado || 900;
 qualidade = (qualidade == null ? 0.72 : qualidade);
 return new Promise(function(resolve, reject) {
 if (!file || !file.type || file.type.indexOf('image/') !== 0) {
 reject(new Error('Arquivo inválido'));
 return;
 }

 const reader = new FileReader();
 reader.onerror = function() { reject(new Error('Falha ao ler imagem')); };
 reader.onload = function() {
 const img = new Image();
 img.onload = function() {
 let w = img.width || 1;
 let h = img.height || 1;
 const precisaReduzir = (w > maxLado || h > maxLado || (file.size && file.size > 220000));
 if (!precisaReduzir && file.type === 'image/jpeg' && file.size && file.size < 180000) {
 resolve(reader.result);
 return;
 }
 if (w > maxLado || h > maxLado) {
 if (w > h) { h = Math.round(h * (maxLado / w)); w = maxLado; }
 else { w = Math.round(w * (maxLado / h)); h = maxLado; }
 }

 w = Math.max(1, Math.round(w));
 h = Math.max(1, Math.round(h));
 const canvas = document.createElement('canvas');
 canvas.width = w;
 canvas.height = h;
 const ctx = canvas.getContext('2d');
 if (ctx) {
 ctx.fillStyle = '#ffffff';
 ctx.fillRect(0, 0, w, h);
 ctx.drawImage(img, 0, 0, w, h);
 }
 let out = canvas.toDataURL('image/jpeg', qualidade);

 if (out.length > 900000) out = canvas.toDataURL('image/jpeg', 0.58);
 if (out.length > 900000) out = canvas.toDataURL('image/jpeg', 0.45);
 resolve(out);
 };
 img.onerror = function() { reject(new Error('Imagem inválida')); };
 img.src = reader.result;
 };
 reader.readAsDataURL(file);
 });
}

async function onProdImgFileChange(input) {
 const file = input && input.files && input.files[0];
 if (!file) return;
 try {
 if (typeof mostrarToast === 'function') mostrarToast('Processando foto...', 'aviso');
 const dataUrl = await redimensionarImagemArquivo(file, 900, 0.72);
 if (typeof mostrarToast === 'function') mostrarToast('Enviando foto...', 'aviso');
 const hid = document.getElementById('prodImgUrl');
 const antiga = hid ? hid.value : '';
 const urlFinal = await uploadFotoOficina(dataUrl, 'produtos');
 mostrarPreviewProduto(urlFinal);
 if (antiga && antiga !== urlFinal) {
 try { await apagarFotoStorageSeExistir(antiga); } catch (e) {}
 }
 if (typeof mostrarToast === 'function') mostrarToast('Foto pronta!', 'sucesso');
 } catch (e) {
 console.error(e);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível usar esta imagem.', 'erro');
 else alert('Não foi possível usar esta imagem.');
 limparFotoProduto();
 }
}

function renderFotosPreview(containerId, lista, onRemoveName) {
 const box = document.getElementById(containerId);
 if (!box) return;
 if (!lista || !lista.length) { box.innerHTML = ''; return; }
 box.innerHTML = lista.map(function(src, i) {
 return '<div class="foto-thumb">'
 + '<img src="' + src + '" alt="Foto ' + (i + 1) + '" onclick="abrirLightboxFoto(this.src)">'
 + '<button type="button" class="foto-thumb-del" title="Remover" onclick="' + onRemoveName + '(' + i + ')">×</button>'
 + '</div>';
 }).join('');
}

function renderFotosOrcamento() {
 renderFotosPreview('fotosOrcamentoPreview', fotosOrcamentoAtual, 'removerFotoOrcamento');
}

function renderFotosAgendamento() {
 renderFotosPreview('fotosAgendamentoPreview', fotosAgendamentoCliente, 'removerFotoAgendamento');
}

function removerFotoOrcamento(i) {
 if (i < 0 || i >= fotosOrcamentoAtual.length) return;
 var removida = fotosOrcamentoAtual[i];
 fotosOrcamentoAtual.splice(i, 1);
 if (removida) apagarFotoStorageSeExistir(removida).catch(function(){});
 renderFotosOrcamento();
}

function removerFotoAgendamento(i) {
 if (i < 0 || i >= fotosAgendamentoCliente.length) return;
 var removida = fotosAgendamentoCliente[i];
 fotosAgendamentoCliente.splice(i, 1);
 if (removida) apagarFotoStorageSeExistir(removida).catch(function(){});
 renderFotosAgendamento();
}

function limparFotosOrcamento() {
 fotosOrcamentoAtual = [];
 const inp = document.getElementById('fotosOrcamentoFile');
 if (inp) inp.value = '';
 renderFotosOrcamento();
}

function limparFotosAgendamento() {
 fotosAgendamentoCliente = [];
 const inp = document.getElementById('fotosAgendamentoFile');
 if (inp) inp.value = '';
 renderFotosAgendamento();
}

async function adicionarFotosArquivos(files, listaRef, renderFn, maxFotos, pastaStorage) {
 maxFotos = maxFotos || MAX_FOTOS_SERVICO || 4;
 pastaStorage = pastaStorage || 'orcamentos';
 if (!files || !files.length) return;
 const restantes = maxFotos - listaRef.length;
 if (restantes <= 0) {
 if (typeof mostrarToast === 'function') mostrarToast('Máximo de ' + maxFotos + ' fotos.', 'aviso');
 else alert('Máximo de ' + maxFotos + ' fotos.');
 return;
 }
 const arr = Array.from(files).slice(0, restantes);
 try {
 if (typeof mostrarToast === 'function') mostrarToast('Processando foto(s)...', 'aviso');
 for (let i = 0; i < arr.length; i++) {
 const file = arr[i];
 if (!file || !file.type || file.type.indexOf('image/') !== 0) continue;
 const dataUrl = await redimensionarImagemArquivo(file, 800, 0.65);
 const urlFinal = await uploadFotoOficina(dataUrl, pastaStorage);
 listaRef.push(urlFinal);
 }
 renderFn();
 if (typeof mostrarToast === 'function') mostrarToast('Foto(s) adicionada(s)!', 'sucesso');
 } catch (e) {
 console.error(e);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível usar esta imagem.', 'erro');
 else alert('Não foi possível usar esta imagem.');
 }
}

async function onFotosOrcamentoChange(input) {
 await adicionarFotosArquivos(input && input.files, fotosOrcamentoAtual, renderFotosOrcamento, MAX_FOTOS_SERVICO, 'orcamentos');
 if (input) input.value = '';
}

async function onFotosAgendamentoChange(input) {
 await adicionarFotosArquivos(input && input.files, fotosAgendamentoCliente, renderFotosAgendamento, MAX_FOTOS_SERVICO, 'agendamentos');
 if (input) input.value = '';
}

function abrirLightboxFoto(src) {
 if (!src) return;
 let lb = document.getElementById('foto-lightbox');
 if (!lb) {
 lb = document.createElement('div');
 lb.id = 'foto-lightbox';
 lb.className = 'foto-lightbox';
 lb.innerHTML = '<button type="button" class="foto-lightbox-fechar" onclick="fecharLightboxFoto()">Fechar</button><img alt="Foto ampliada">';
 lb.addEventListener('click', function(e) { if (e.target === lb) fecharLightboxFoto(); });
 document.body.appendChild(lb);
 }
 const img = lb.querySelector('img');
 if (img) img.src = src;
 lb.classList.add('aberto');
}

function fecharLightboxFoto() {
 const lb = document.getElementById('foto-lightbox');
 if (lb) lb.classList.remove('aberto');
}

function limparFotoServicoVitrine() {
 var hid = document.getElementById('servVitrineFoto');
 var prev = document.getElementById('servVitrineFotoPreview');
 var file = document.getElementById('servVitrineFotoFile');
 var antiga = hid ? hid.value : '';
 if (hid) hid.value = '';
 if (file) file.value = '';
 if (prev) {
 prev.innerHTML = '📷 Toque para escolher da galeria';
 prev.classList.remove('tem-foto');
 prev.style.backgroundImage = '';
 }
 if (antiga) {
 apagarFotoStorageSeExistir(antiga).catch(function(){});
 }
}

function aplicarPreviewFotoServico(dataUrl) {
 var hid = document.getElementById('servVitrineFoto');
 var prev = document.getElementById('servVitrineFotoPreview');
 if (hid) hid.value = dataUrl || '';
 if (!prev) return;
 if (dataUrl) {
 prev.innerHTML = '';
 prev.classList.add('tem-foto');
 prev.style.backgroundImage = dataUrl ? ('url("' + String(dataUrl).replace(/"/g, '%22') + '")') : '';
 } else {
 limparFotoServicoVitrine();
 }
}

async function onServVitrineFotoChange(input) {
 var file = input && input.files && input.files[0];
 if (!file) return;
 if (!file.type || file.type.indexOf('image/') !== 0) {
 if (typeof mostrarToast === 'function') mostrarToast('Selecione uma imagem.', 'aviso');
 return;
 }
 try {
 if (typeof mostrarToast === 'function') mostrarToast('Processando foto...', 'aviso');
 var dataUrl;
 if (typeof redimensionarImagemArquivo === 'function') {
 dataUrl = await redimensionarImagemArquivo(file, 1200, 0.78);
 } else {
 dataUrl = await new Promise(function(resolve, reject) {
 var r = new FileReader();
 r.onload = function() { resolve(r.result); };
 r.onerror = reject;
 r.readAsDataURL(file);
 });
 }
 if (typeof mostrarToast === 'function') mostrarToast('Enviando foto...', 'aviso');
 var hidAnt = document.getElementById('servVitrineFoto');
 var antiga = hidAnt ? hidAnt.value : '';
 var urlFinal = await uploadFotoOficina(dataUrl, 'servicos');
 aplicarPreviewFotoServico(urlFinal);
 if (antiga && antiga !== urlFinal) {
 try { await apagarFotoStorageSeExistir(antiga); } catch (e) {}
 }
 if (typeof mostrarToast === 'function') mostrarToast('Foto pronta!', 'sucesso');
 } catch (e) {
 console.error(e);
 if (typeof mostrarToast === 'function') mostrarToast('Não foi possível usar esta imagem.', 'erro');
 }
 if (input) input.value = '';
}

function normalizarUrlFoto(u) {
  if (!u || typeof u !== 'string') return '';
  u = u.trim();
  if (!u || u === 'null' || u === 'undefined') return '';
  // remove cache-buster legado ?v=123 que gera 400 em alguns casos
  if (u.indexOf('http') === 0 && u.indexOf('?') > 0) {
    try {
      var only = u.split('?')[0];
      // mantém token de signed URL (?token=) — só remove ?v=
      if (/[?&]v=\d+/.test(u) && u.indexOf('token=') < 0) u = only;
    } catch (e) {}
  }
  return u;
}

function urlFotoValida(u) {
  u = normalizarUrlFoto(u);
  if (!u) return false;
  if (u.indexOf('data:image') === 0) return u.length > 32;
  if (/^https?:\/\//i.test(u)) return true;
  if (u.indexOf('/') >= 0 && u.indexOf(' ') < 0) return true; // path storage
  return false;
}

/** Monta URL pública do bucket fotos-oficina */
function resolverUrlFoto(u) {
  u = normalizarUrlFoto(u);
  if (!u) return '';
  if (u.indexOf('data:image') === 0) return u;
  if (/^https?:\/\//i.test(u)) {
    // limpa cache-buster quebrado e força path public
    try {
      var abs = new URL(u);
      // corrige /object/sign/ para /object/public/ quando for bucket fotos
      if (abs.pathname.indexOf('/storage/v1/object/sign/fotos-oficina/') >= 0) {
        abs.pathname = abs.pathname.replace('/object/sign/', '/object/public/');
        abs.search = '';
      }
      return abs.toString();
    } catch (e) {
      return u;
    }
  }
  // path relativo: userId/pasta/arquivo.jpg
  if (typeof supabaseUrl === 'string' && supabaseUrl) {
    var path = u.replace(/^\//, '');
    if (path.indexOf('fotos-oficina/') === 0) path = path.slice('fotos-oficina/'.length);
    return String(supabaseUrl).replace(/\/$/, '') + '/storage/v1/object/public/fotos-oficina/' + path.split('/').map(function(p) {
      return encodeURIComponent(p);
    }).join('/');
  }
  return u;
}

function htmlImgProduto(url, dark) {
  var ph = dark ? IMG_PLACEHOLDER_DARK : IMG_PLACEHOLDER_LOJA;
  var src = resolverUrlFoto(url);
  if (!urlFotoValida(src)) src = ph;
  var bg = dark ? '#1f2937' : '#f1f5f9';
  var safe = String(src).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return '<img src="' + safe + '" alt="" loading="lazy" decoding="async" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:8px;background:' + bg + ';" onerror="window.__retryFoto&&window.__retryFoto(this)">';
}

function htmlImgServicoPublico(url, nomeEsc) {
  var src = resolverUrlFoto(url);
  var ph = IMG_PLACEHOLDER_DARK;
  if (!urlFotoValida(src)) {
    return '<div class="vt-servico-foto"><img src="' + ph + '" alt="' + (nomeEsc || '') + '"></div>';
  }
  var safe = String(src).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return '<div class="vt-servico-foto"><img src="' + safe + '" alt="' + (nomeEsc || '') + '" loading="lazy" decoding="async" onerror="window.__retryFoto&&window.__retryFoto(this)"></div>';
}

