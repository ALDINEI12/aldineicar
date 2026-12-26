/* ======================================================================
   Inicialização — Tema claro/escuro e ajustes de estilo
   (instruções executadas na ordem original do script)
   ====================================================================== */

document.addEventListener('DOMContentLoaded', function () { hdrAtualizarBotoes(); setInterval(hdrAtualizarBotoes, 1500); });

v94Estilos();

document.addEventListener('DOMContentLoaded', v94Estilos);

/* ===== v96 — Profissão: Leiloeiro (comprador de leilão) =====
   Fluxo: Leilão -> Lotes -> Lote (fotos, custos, lucro). Só a aba Leilões. */
(function () {
  'use strict';
  var ABA = 'aba-leilao';
  var ST = ['A observar', 'Arrematado', 'Pago', 'Em reparo', 'Pronto', 'Vendido', 'Descartado'];
  var COR = { 'A observar': '#2563eb', 'Arrematado': '#d97706', 'Pago': '#059669', 'Em reparo': '#9333ea', 'Pronto': '#0f766e', 'Vendido': '#15803d', 'Descartado': '#64748b' };
  var CUSTOS = [['mecanica', '🔧 Mecânica'], ['pintura', '🎨 Pintura'], ['transporte', '🚚 Transporte']];
  var TODOS = null;
  var tab = 'lotes', fLei = '', fSt = 'Todos', busca = '', atual = null;

  function D() {
    if (typeof dadosOficina === 'undefined' || !dadosOficina) return { leiloes: [], cfg: {}, gastos: [] };
    var l = dadosOficina.leilao;
    if (!l || typeof l !== 'object') l = dadosOficina.leilao = {};
    if (!Array.isArray(l.leiloes)) l.leiloes = [];
    if (!Array.isArray(l.gastos)) l.gastos = [];
    if (!l.cfg) l.cfg = {};
    if (l.cfg.comPct == null) l.cfg.comPct = 5;
    if (l.cfg.taxaDoc == null) l.cfg.taxaDoc = 0;
    if (l.cfg.margem == null) l.cfg.margem = 20;
    if (!l.seq) l.seq = {};
    return l;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    v = String(v == null ? '' : v).trim().replace(/[^\d.,-]/g, '');
    if (!v) return 0;
    if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(v); return isFinite(n) ? n : 0;
  }
  function fmt(n) { return (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function dt(iso) { if (!iso) return '—'; var p = String(iso).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; }
  function hojeIso() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function uid() { return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function toast(m, t) { if (typeof mostrarToast === 'function') mostrarToast(m, t); }
  function salvar() { try { if (typeof salvarNoBanco === 'function') salvarNoBanco(true); } catch (e) {} }
  function lei(id) { return D().leiloes.filter(function (x) { return x.id === id; })[0]; }
  function lt(id) { if (TODOS) { var a = TODOS.filter(function (x) { return x.id === id; })[0]; if (a) return a; } var l, i, arr = D().leiloes; for (i = 0; i < arr.length; i++) { l = (arr[i].lotes || []).filter(function (x) { return x.id === id; })[0]; if (l) return l; } return null; }
  function lotesDe(l) { return (l && l.lotes) || []; }
  function todosLotes() { var out = [], a = D().leiloes; a.forEach(function (x) { (x.lotes || []).forEach(function (l) { l.leilaoId = x.id; out.push(l); }); }); return out; }
  function exp(l) { return l.dataArremate || l.criado || ''; }
  function cur() { return atual ? lt(atual) : null; }

  /* ---------- fotos ---------- */
  function fotos(l) { if (!Array.isArray(l.fotos)) l.fotos = []; return l.fotos; }
  function urlFoto(u) {
    u = String(u == null ? '' : u).trim();
    if (!u) return '';
    if (typeof resolverUrlFoto === 'function') { try { var r = resolverUrlFoto(u); if (r) return r; } catch (e) {} }
    return u;
  }
  function renderFotosLote() {
    var el = document.getElementById('lq_fotos'); if (!el) return;
    var lo0 = cur(), f = lo0 ? fotos(lo0) : [];
    if (!f.length) { el.innerHTML = '<div class="lq-s" style="padding:10px 0">Nenhuma foto ainda.</div>'; return; }
    el.innerHTML = '<div class="lq-gal">' + f.map(function (u, i) {
      return '<div class="lq-th"><img src="' + esc(urlFoto(u)) + '" alt="Foto do lote" onclick="leilVerFoto(\'' + lo0.id + '\',' + i + ')"><button type="button" class="lq-thx" onclick="leilTirarFoto(\'' + lo0.id + '\',' + i + ')">✕</button></div>';
    }).join('') + '</div>';
  }
  window.leilFotosChange = function (input) {
    if (!input || !input.files || !input.files.length || !cur()) return;
    var arr = Array.prototype.slice.call(input.files, 0, 8);
    input.value = '';
    toast('Processando foto(s)...', 'aviso');
    (async function () {
      for (var i = 0; i < arr.length; i++) {
        var file = arr[i];
        if (!file || String(file.type).indexOf('image/') !== 0) continue;
        var durl = '';
        try { if (typeof redimensionarImagemArquivo === 'function') durl = await redimensionarImagemArquivo(file, 1000, 0.72); } catch (e) { durl = ''; }
        if (!durl) continue;
        try { if (typeof uploadFotoOficina === 'function') durl = await uploadFotoOficina(durl, 'leiloes'); } catch (e) {}
        var lo = cur(); if (lo) fotos(lo).push(durl);
      }
      salvar(); renderFotosLote(); toast('Foto(s) adicionada(s).');
    })();
  };
  window.leilTirarFoto = function (id, i) {
    var l = lt(id); if (!l) return;
    var u = fotos(l)[i];
    if (u && typeof apagarFotoStorageSeExistir === 'function') { try { apagarFotoStorageSeExistir(u); } catch (e) {} }
    fotos(l).splice(i, 1); salvar(); renderFotosLote();
  };
  window.leilVerFoto = function (id, i) {
    var l = lt(id); if (!l) return; var f = fotos(l); if (!f.length) return;
    window.__lqFotos = f.slice(); window.__lqIdx = i;
    var o = document.getElementById('lq-foto'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'lq-foto'; o.className = 'lqf-lb';
    o.innerHTML = '<button type="button" class="lq-lbx" onclick="leilFecharFoto()">✕</button><img id="lq_fimg" alt="Foto do lote"><div class="lq-lbn"><button type="button" class="lq-lbb" onclick="leilFotoNav(-1)">‹</button><span id="lq_fcont"></span><button type="button" class="lq-lbb" onclick="leilFotoNav(1)">›</button></div>';
    document.body.appendChild(o);
    leilPintaFoto();
  };
  function leilPintaFoto() {
    var f = window.__lqFotos || [], i = window.__lqIdx || 0;
    var img = document.getElementById('lq_fimg'), c = document.getElementById('lq_fcont');
    if (img) img.src = urlFoto(f[i]);
    if (c) c.textContent = (i + 1) + ' / ' + f.length;
  }
  window.leilFotoNav = function (d) {
    var f = window.__lqFotos || []; if (!f.length) return;
    window.__lqIdx = ((window.__lqIdx || 0) + d + f.length) % f.length;
    leilPintaFoto();
  };
  window.leilFecharFoto = function () { var o = document.getElementById('lq-foto'); if (o) o.remove(); };

  /* ---------- cálculo ---------- */
  function calc(l) {
    var cfg = D().cfg, c = l.custos || {};
    var base = num(l.arremate) + num(l.comissao) + num(l.taxaDoc) + num(l.outros);
    var mc = num(c.mecanica), pt = num(c.pintura), tr = num(c.transporte);
    var invest = base + mc + pt + tr;
    var rev = num(l.revenda), venda = num(l.vendaValor);
    var lucro = rev - invest;
    var m = (l.margem != null && l.margem !== '') ? num(l.margem) : num(cfg.margem);
    var cm = (l.comPct != null && l.comPct !== '') ? num(l.comPct) : num(cfg.comPct);
    var lanceMax = (rev / (1 + m / 100)) - num(l.taxaDoc) - num(l.outros) - mc - pt - tr;
    lanceMax = lanceMax / (1 + cm / 100);
    return {
      mc: mc, pt: pt, tr: tr, base: base, invest: invest, rev: rev, lucro: lucro,
      margem: invest > 0 ? lucro / invest * 100 : 0, lanceMax: Math.max(0, lanceMax),
      vendido: l.status === 'Vendido' && venda > 0, lucroReal: venda - invest, venda: venda, m: m, cm: cm
    };
  }
  window.leilCalc = calc;

  function lancarDespesa(l, valor, desc) {
    if (valor <= 0) return;
    var d = D();
    var reg = { id: uid(), data: hojeIso(), categoria: 'Leilões', valor: valor, descricao: desc };
    d.gastos.push(reg);
    if (typeof gastosOficina !== 'undefined' && Array.isArray(gastosOficina)) gastosOficina.push(reg);
  }
  function removerDespesaDoLote(l) {
    var d = D(); if (!l.despesaIds || !l.despesaIds.length) return;
    d.gastos = d.gastos.filter(function (g) { return l.despesaIds.indexOf(g.id) < 0; });
    try { if (typeof gastosOficina !== 'undefined' && Array.isArray(gastosOficina)) { gastosOficina = gastosOficina.filter(function (g) { return l.despesaIds.indexOf(g.id) < 0; }); window.gastosOficina = gastosOficina; } } catch (e) {}
    l.despesaIds = [];
  }

  /* ---------- estilo ---------- */
  function estilo() {
    if (document.getElementById('leil-css')) return;
    var s = document.createElement('style'); s.id = 'leil-css';
    s.textContent = [
      '.only-leilao{display:none!important}',
      'body.prof-leiloeiro .only-leilao{display:flex!important}',
      'body.prof-leiloeiro #aba-dashboard,body.prof-leiloeiro #aba-agenda,body.prof-leiloeiro #aba-historico,body.prof-leiloeiro #aba-clientes,body.prof-leiloeiro #aba-vendas,body.prof-leiloeiro #aba-gastos,body.prof-leiloeiro #aba-vitrine,body.prof-leiloeiro #aba-loja,body.prof-leiloeiro #aba-materiais,body.prof-leiloeiro #aba-pdfeditor{display:none!important}',
      'body.prof-leiloeiro .sidebar button,body.prof-leiloeiro .sidebar .side-item,body.prof-leiloeiro #bottom-nav .bn-item{display:none!important}',
      'body.prof-leiloeiro .sidebar [data-aba="leilao"],body.prof-leiloeiro .sidebar button[onclick*="abrirModalOficina"],body.prof-leiloeiro .sidebar .side-logout,body.prof-leiloeiro #bottom-nav [data-aba="leilao"],body.prof-leiloeiro #bottom-nav [data-aba="config"],body.prof-leiloeiro #bottom-nav [data-aba="sair"]{display:flex!important}',
      'body.prof-leiloeiro .sidebar .side-brand-txt span{display:none}',
      '.lq{max-width:980px;margin:0 auto;padding:4px 2px 90px}',
      '.lq-painel{background:linear-gradient(150deg,#14171c,#3a1518);color:#fff;border-radius:20px;padding:18px;margin-bottom:12px}.lq-painel small{display:block;color:#c9ced6;font-size:12px}.lq-painel strong{font-size:30px;color:#4ade80}.lq-painel>div{display:flex;justify-content:space-between;gap:8px;border-top:1px solid rgba(255,255,255,.18);margin-top:12px;padding-top:10px}.lq-painel b{display:block;font-size:17px}',
      '.lq-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}.lq-lista .lq-item{margin:0}',
      '.lq-carro small{display:block;color:var(--muted);font-size:12px}.lq-cab{display:flex;gap:12px}.lq-capa{width:84px;height:84px;flex:none;border-radius:14px;background:var(--bg-2);display:flex;align-items:center;justify-content:center;font-size:30px;overflow:hidden}.lq-capa img,.lq-foto img{width:100%;height:100%;object-fit:cover}.lq-carro em{display:inline-block;margin-top:6px;background:var(--lc);color:#fff;border-radius:20px;padding:2px 10px;font-size:12px;font-style:normal;font-weight:700}.lq-pe{display:flex;justify-content:space-between;border-top:1px solid var(--line);margin-top:10px;padding-top:8px}.lq-pe span:last-child{text-align:right}',
      '.lq-foto{height:180px;border-radius:18px;overflow:hidden;background:linear-gradient(135deg,#1f3a5f,#3b82a8);display:flex;align-items:center;justify-content:center;font-size:48px;margin-bottom:10px}.lq-passos{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:8px 0}.lq-passos i{height:8px;border-radius:4px;background:var(--line-2)}.lq-passos i.on{background:var(--ok)}',
      '.lq-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}',
      '.lq-top h2{font-size:22px}',
      '.lq-back{border:0;background:none;color:var(--brand);font-weight:800;font-size:14px;padding:6px 0;cursor:pointer}',
      '.lq-btn{border:0;border-radius:10px;padding:10px 14px;font-weight:700;font-size:14px;background:var(--brand);color:#fff;cursor:pointer}',
      '.lq-btn.sec{background:var(--surface);color:var(--ink);border:1px solid var(--line-2)}',
      '.lq-btn.ok{background:var(--ok)}',
      '.lq-btn.sm{padding:7px 10px;font-size:12.5px;border-radius:8px}',
      '.lq-tabs,.lq-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
      '.lq-tabs::-webkit-scrollbar,.lq-chips::-webkit-scrollbar{display:none}',
      '.lq-tab,.lq-chip{flex:0 0 auto;border:1px solid var(--line-2);background:var(--surface);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:700;font-size:13.5px;cursor:pointer;white-space:nowrap}',
      '.lq-tab.on,.lq-chip.on{background:var(--brand);border-color:var(--brand);color:#fff}',
      '.lq-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}',
      '.lq-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 14px;color:var(--ink)}',
      '.lq-k{font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);font-weight:700}',
      '.lq-v{font-size:21px;font-weight:800;margin-top:2px;word-break:break-word}',
      '.lq-h{font-size:15px;font-weight:800;margin:14px 0 8px;color:var(--ink)}',
      '.lq-item{background:var(--surface);border:1px solid var(--line);border-left:5px solid var(--lc,#64748b);border-radius:12px;padding:11px 13px;margin-bottom:9px;color:var(--ink);cursor:pointer}',
      '.lq-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}',
      '.lq-t{font-weight:800;font-size:15px;min-width:0;overflow-wrap:anywhere}',
      '.lq-s{font-size:12.5px;color:var(--muted);margin-top:2px;overflow-wrap:anywhere}',
      '.lq-badge{font-size:11.5px;font-weight:800;color:#fff;background:var(--lc,#64748b);border-radius:999px;padding:3px 10px;white-space:nowrap}',
      '.lq-vals{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;font-size:13px}',
      '.lq-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
      '.lq-in{width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--ink);font-size:15px}',
      '.lq-md .lq-lb,label.lq-lb{display:block;position:static;background:none;font-size:12px;font-weight:700;color:var(--muted);margin:10px 0 4px;line-height:1.3}',
      '.lq-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '.lq-empty{text-align:center;color:var(--muted);padding:26px 10px}',
      '.lq-ov{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px}',
      '.lq-md{background:var(--surface,#fff);opacity:1;color:var(--ink);border-radius:16px;width:min(560px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.4)}',
      '.lq-mh{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid var(--line);font-weight:800;font-size:17px}',
      '.lq-mb{padding:6px 16px 12px;overflow-y:auto}',
      '.lq-mf{display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-top:1px solid var(--line)}',
      '.lq-x{background:none;border:0;font-size:20px;color:var(--muted);cursor:pointer}',
      '.lq-res{background:var(--bg-2);border:1px dashed var(--line-2);border-radius:12px;padding:10px 12px;margin-top:10px;font-size:13.5px}',
      '.lq-res div{display:flex;justify-content:space-between;gap:10px;padding:3px 0}',
      '.lq-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px}',
      '.lq-th{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:var(--bg-2);border:1px solid var(--line)}',
      '.lq-th img{width:100%;height:100%;object-fit:cover;cursor:pointer;display:block}',
      '.lq-thx{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:999px;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:12px;cursor:pointer}',
      '.lqf-lb{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.9);display:flex;align-items:center;justify-content:center;flex-direction:column}',
      '.lqf-lb img{max-width:94vw;max-height:80vh;object-fit:contain}',
      '.lqf-x{position:absolute;top:12px;right:14px;background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:999px;width:38px;height:38px;font-size:18px;cursor:pointer}',
      '.lqf-n{display:flex;align-items:center;gap:16px;margin-top:14px;color:#fff;font-weight:700}',
      '.lqf-b{background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:10px;padding:8px 16px;font-size:20px;cursor:pointer}',
      '.lq-up{display:inline-block;padding:10px 14px;border:1px dashed var(--line-2);border-radius:10px;color:var(--ink);font-weight:700;font-size:14px;cursor:pointer;background:var(--bg-2)}',
      '@media(max-width:560px){.lq-2{grid-template-columns:1fr}.lq-top h2{font-size:19px}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------- modal ---------- */
  function fechar() { var o = document.getElementById('lq-ov'); if (o) o.remove(); }
  function modal(titulo, corpo, botoes) {
    fechar();
    var o = document.createElement('div'); o.id = 'lq-ov'; o.className = 'lq-ov';
    o.addEventListener('mousedown', function (e) { if (e.target === o) fechar(); });
    o.innerHTML = '<div class="lq-md"><div class="lq-mh"><span>' + titulo + '</span><button class="lq-x" type="button" onclick="leilFechar()">✕</button></div><div class="lq-mb" id="lq_mb">' + corpo + '</div><div class="lq-mf">' + (botoes || '') + '</div></div>';
    document.body.appendChild(o);
    try{var b=document.getElementById('bottom-nav');if(b&&b.nextSibling){document.body.insertBefore(o,b.nextSibling);}}catch(e){}
  }
  function confirma(msg, fn) {
    window.__leilConf = fn;
    modal('Confirmar', '<p style="padding:12px 0">' + esc(msg) + '</p>', '<button type="button" class="lq-btn sec" onclick="leilFechar()">Cancelar</button><button type="button" class="lq-btn" onclick="var f=window.__leilConf;leilFechar();if(f)f()">Excluir</button>');
  }
  function campo(lb, id, val, extra) { return '<label class="lq-lb" for="lq_' + id + '">' + lb + '</label><input class="lq-in" id="lq_' + id + '" type="text" value="' + esc(val == null ? '' : val) + '" ' + (extra || '') + '>'; }
  function v(id) { var e = document.getElementById('lq_' + id); return e ? e.value.trim() : ''; }
  function opts(lista, at) { return lista.map(function (o) { return '<option' + (o === at ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join(''); }

  /* ---------- raiz ---------- */
  function raiz() {
    var el = document.getElementById(ABA);
    if (!el) {
      var ref = document.getElementById('aba-gastos');
      if (!ref || !ref.parentNode) return null;
      el = document.createElement('div'); el.id = ABA; el.style.display = 'none';
      ref.parentNode.insertBefore(el, ref);
    }
    return el;
  }
  function render() {
    estilo();
    var el = raiz(); if (!el) return;
    TODOS = todosLotes();
    if (atual) {
      var a = lt(atual);
      if (!a) atual = null;
    }
    if (atual) { el.innerHTML = vLote(); if (document.getElementById('lq_fotos')) renderFotosLote(); }
    else {
      var T = [['leiloes', '🔨 Leilões'], ['lotes', '🚗 Todos os lotes'], ['resumo', '📊 Resumo'], ['ia', '🤖 Assistente']];
      var h = '<div class="lq"><div class="lq-top"><h2>🔨 Meus leilões</h2><button type="button" class="lq-btn" onclick="leilNovo()">＋ Novo leilão</button></div>';
      h += '<div class="lq-tabs">' + T.map(function (t) { return '<button type="button" class="lq-tab' + (tab === t[0] ? ' on' : '') + '" onclick="leilTab(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>';
      h += painelLeil() + (tab === 'resumo' ? vResumo() : tab === 'lotes' ? vLotes() : tab === 'ia' ? (typeof leilIAHtml === 'function' ? leilIAHtml() : '') : vLeiloes());
      el.innerHTML = h + '</div>';
    }
    el.style.display = 'block';
  }
  function card(k, val, cor) { return '<div class="lq-card"><div class="lq-k">' + k + '</div><div class="lq-v"' + (cor ? ' style="color:' + cor + '"' : '') + '>' + val + '</div></div>'; }

  function painelLeil() {
    var inv = 0, luc = 0, est = 0, vend = 0;
    (TODOS || []).forEach(function (l) { var c = calc(l); if (l.status === 'Descartado') return; if (c.vendido) { vend++; return; } inv += c.invest; luc += c.lucro; if (l.status !== 'A observar') est++; });
    return '<div class="lq-painel"><small>Lucro previsto em estoque</small><strong>' + fmt(luc) + '</strong><div><span><small>Investido</small><b>' + fmt(inv) + '</b></span><span><small>Em estoque</small><b>' + est + '</b></span><span><small>Vendidos</small><b>' + vend + '</b></span></div></div>';
  }
  function capa(l) {
    var f = fotos(l)[0], u = f ? urlFoto(typeof f === 'string' ? f : (f.url || f.src || f.path)) : '';
    return u ? '<img src="' + esc(u) + '" alt="" loading="lazy">' : '🚗';
  }
  function vResumo() {
    var L = TODOS || [], inv = 0, rev = 0, real = 0, vend = 0;
    L.forEach(function (l) {
      var c = calc(l);
      if (l.status !== 'Descartado') { inv += c.invest; rev += c.lucro; }
      if (c.vendido) { real += c.lucroReal; vend++; }
    });
    var h = '<div class="lq-grid">' + card('Investido em lotes', fmt(inv)) + card('Lucro possível', fmt(rev), rev >= 0 ? 'var(--ok)' : 'var(--brand)') + card('Lucro realizado', fmt(real), 'var(--ok)') + card('Lotes vendidos', vend + ' de ' + L.length) + '</div>';
    var porSt = ST.map(function (s) { return [s, L.filter(function (l) { return l.status === s; }).length]; }).filter(function (x) { return x[1]; });
    h += '<div class="lq-h">Lotes por situação</div>';
    h += porSt.length ? porSt.map(function (x) { return '<div class="lq-item" style="--lc:' + (COR[x[0]] || '#64748b') + '" onclick="leilFiltroSt(\'' + x[0] + '\');leilTab(\'lotes\')"><div class="lq-row"><div class="lq-t">' + x[0] + '</div><span class="lq-badge" style="--lc:' + (COR[x[0]] || '#64748b') + '">' + x[1] + '</span></div></div>'; }).join('') : '<div class="lq-empty">Nenhum lote cadastrado.</div>';
    h += '<div style="margin-top:14px"><button type="button" class="lq-btn sec" onclick="leilCfg()">⚙️ Comissão e margem padrão</button></div>';
    return h;
  }
  function vLeiloes() {
    var d = D();
    if (!d.leiloes.length) return '<div class="lq-empty">Nenhum leilão registrado. Toque em “＋ Novo leilão” e depois cadastre os lotes que você comprou.</div>';
    return d.leiloes.slice().sort(function (a, b) { return a.data < b.data ? 1 : -1; }).map(function (x) {
      var ls = lotesDe(x), inv = 0, rev = 0;
      ls.forEach(function (l) { var c = calc(l); inv += c.invest; rev += c.lucro; });
      return '<div class="lq-item" style="--lc:#2563eb" onclick="leilAbrirLei(\'' + x.id + '\')"><div class="lq-row"><div style="min-width:0"><div class="lq-t">' + esc(x.nome) + '</div><div class="lq-s">' + dt(x.data) + (x.local ? ' · ' + esc(x.local) : '') + (x.loteadora ? ' · ' + esc(x.loteadora) : '') + '</div></div><span class="lq-badge" style="--lc:#2563eb">' + ls.length + ' lote' + (ls.length === 1 ? '' : 's') + '</span></div>' +
        '<div class="lq-vals"><span>Investido: <b>' + fmt(inv) + '</b></span><span>Lucro possível: <b>' + fmt(rev) + '</b></span></div>' +
        '<div class="lq-acts" onclick="event.stopPropagation()"><button type="button" class="lq-btn sm" onclick="leilNovoLote(\'' + x.id + '\')">＋ Lote</button><button type="button" class="lq-btn sm sec" onclick="leilNovo(\'' + x.id + '\')">✏️</button><button type="button" class="lq-btn sm sec" onclick="leilExcluirLei(\'' + x.id + '\')">🗑️</button></div></div>';
    }).join('');
  }
  function vLotes() {
    var q = busca.toLowerCase();
    var ls = (TODOS || []).filter(function (l) {
      if (fLei && l.leilaoId !== fLei) return false;
      if (fSt !== 'Todos' && l.status !== fSt) return false;
      if (q && (String(l.desc) + ' ' + l.placa + ' ' + l.num).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return (exp(a) || '0') < (exp(b) || '0') ? 1 : -1; });
    var h = '<input class="lq-in" id="lq_busca" placeholder="🔎 Buscar lote, descrição ou placa" value="' + esc(busca) + '" oninput="leilBusca(this.value)" style="margin-bottom:8px">';
    h += '<select class="lq-in" onchange="leilFiltroLei(this.value)" style="margin-bottom:8px"><option value="">Todos os leilões</option>' + D().leiloes.map(function (x) { return '<option value="' + x.id + '"' + (x.id === fLei ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; }).join('') + '</select>';
    h += '<div class="lq-chips">' + ['Todos'].concat(ST).map(function (s) {
      var n = s === 'Todos' ? (TODOS || []).length : (TODOS || []).filter(function (l) { return l.status === s; }).length;
      return '<button type="button" class="lq-chip' + (fSt === s ? ' on' : '') + '" onclick="leilFiltroSt(\'' + s + '\')">' + s + ' (' + n + ')</button>';
    }).join('') + '</div>';
    h += ls.length ? '<div class="lq-lista">' + ls.map(itemLote).join('') + '</div>' : '<div class="lq-empty">Nenhum lote encontrado.</div>';
    return h;
  }
  function itemLote(l) {
    var c = calc(l), cor = COR[l.status] || '#64748b';
    return '<div class="lq-item lq-carro" style="--lc:' + cor + '" onclick="leilAbrirLote(\'' + l.id + '\')"><div class="lq-cab"><span class="lq-capa">' + capa(l) + '</span><span><b>' + esc(l.desc || 'Sem descrição') + '</b><small>' + esc([l.num ? 'Lote ' + l.num : '', l.placa].filter(Boolean).join(' · ')) + '</small><em>' + esc(l.status) + '</em></span></div>'
      + '<div class="lq-pe"><span><small>Investido</small><b>' + fmt(c.invest) + '</b></span><span><small>' + (c.vendido ? 'Lucro real' : 'Lucro previsto') + '</small><b>' + (c.vendido ? fmt(c.lucroReal) : c.rev > 0 ? fmt(c.lucro) : '—') + '</b></span></div></div>';
  }

  function vLote() {
    var l = cur(), c = calc(l), cor = COR[l.status] || '#64748b', leiNome = (lei(l.leilaoId) || {}).nome || '';
    var h = '<div class="lq"><button type="button" class="lq-back" onclick="leilFecharLote()">‹ Voltar</button>';
    h += '<div class="lq-top"><h2>' + (l.num ? 'Lote ' + esc(l.num) + ' · ' : '') + esc(l.desc || 'Lote') + '</h2><span class="lq-badge" style="--lc:' + cor + '">' + esc(l.status) + '</span></div>';
    h += '<div class="lq-s" style="margin-bottom:10px">' + (l.placa ? 'Placa ' + esc(l.placa) + ' · ' : '') + (l.ano ? esc(l.ano) + ' · ' : '') + (leiNome ? esc(leiNome) + ' · ' : '') + dt(exp(l)) + '</div>';
    var passos = ST.slice(0, 6), k = passos.indexOf(l.status);
    h += '<div class="lq-foto">' + capa(l) + '</div>';
    if (k >= 0) h += '<div class="lq-card"><small style="display:block">Etapa ' + (k + 1) + ' de 6</small><b>' + esc(l.status) + '</b><div class="lq-passos">' + passos.map(function (t, i) { return '<i' + (i <= k ? ' class="on"' : '') + '></i>'; }).join('') + '</div>'
      + (k < 5 ? '<button type="button" class="lq-btn" onclick="leilAvancar(\'' + l.id + '\',\'' + passos[k + 1] + '\')">Marcar como ' + passos[k + 1] + ' ›</button>' : '') + '</div>';
    h += '<div class="lq-h">📸 Fotos</div><div id="lq_fotos"></div>';
    h += '<div style="margin-top:8px"><label class="lq-up">📷 Adicionar fotos<input type="file" accept="image/*" multiple style="display:none" onchange="leilFotosChange(this)"></label></div>';
    h += '<div class="lq-h">💰 Custos do lote</div>';
    h += '<div class="lq-grid"><div class="lq-card"><div class="lq-k">🔧 Mecânica</div><div class="lq-v" style="font-size:16px">' + fmt(c.mc) + '</div></div><div class="lq-card"><div class="lq-k">🎨 Pintura</div><div class="lq-v" style="font-size:16px">' + fmt(c.pt) + '</div></div><div class="lq-card"><div class="lq-k">🚚 Transporte</div><div class="lq-v" style="font-size:16px">' + fmt(c.tr) + '</div></div><div class="lq-card"><div class="lq-k">Lance + taxas</div><div class="lq-v" style="font-size:16px">' + fmt(c.base) + '</div></div></div>';
    h += '<div class="lq-res"><div><span>Investido no lote</span><b>' + fmt(c.invest) + '</b></div><div><span>Revenda estimada</span><b>' + fmt(c.rev) + '</b></div><div><span>Lucro possível</span><b style="color:' + (c.lucro >= 0 ? 'var(--ok)' : 'var(--brand)') + '">' + fmt(c.lucro) + ' (' + c.margem.toFixed(1).replace('.', ',') + '%)</b></div><div><span>Lance máximo p/ margem de ' + String(c.m).replace('.', ',') + '%</span><b>' + fmt(c.lanceMax) + '</b></div>' + (c.vendido ? '<div style="border-top:1px solid var(--line-2);margin-top:4px;padding-top:6px"><span>Vendido por</span><b>' + fmt(c.venda) + '</b></div><div><span>Lucro real</span><b style="color:var(--ok)">' + fmt(c.lucroReal) + '</b></div>' : '') + '</div>';
    h += '<div class="lq-acts" style="margin-top:12px"><button type="button" class="lq-btn" onclick="leilCustos(\'' + l.id + '\')">💰 Editar custos</button><button type="button" class="lq-btn sec" onclick="leilRevenda(\'' + l.id + '\')">🏷️ Revenda / venda</button><button type="button" class="lq-btn sec" onclick="leilStatusLote(\'' + l.id + '\')">🔄 Situação</button><button type="button" class="lq-btn sec" onclick="leilNovoLote(\'' + (l.leilaoId || '') + '\',\'' + l.id + '\')">✏️ Dados</button><button type="button" class="lq-btn sec" onclick="leilWppLote(\'' + l.id + '\')">📱 Anunciar</button><button type="button" class="lq-btn sec" onclick="leilExcluirLote(\'' + l.id + '\')">🗑️</button></div>';
    if (l.obs) h += '<div class="lq-h">📝 Anotações</div><div class="lq-card" style="white-space:pre-wrap">' + esc(l.obs) + '</div>';
    return h + '</div>';
  }

  /* ---------- ações ---------- */
  window.leilFechar = fechar;
  window.leilTab = function (t) { tab = t; atual = null; render(); };
  window.leilBusca = function (s) { busca = s; var p = document.getElementById('lq_busca'), pos = p ? p.selectionStart : 0; render(); p = document.getElementById('lq_busca'); if (p) { p.focus(); try { p.setSelectionRange(pos, pos); } catch (e) {} } };
  window.leilFiltroLei = function (id) { fLei = id; render(); };
  window.leilFiltroSt = function (s) { fSt = s; render(); };
  window.leilAbrirLei = function (id) { fLei = id; fSt = 'Todos'; busca = ''; tab = 'lotes'; atual = null; render(); };
  window.leilAbrirLote = function (id) { atual = id; render(); window.scrollTo(0, 0); };
  window.leilFecharLote = function () { atual = null; render(); window.scrollTo(0, 0); };

  window.leilNovo = function (id) {
    var x = (id && lei(id)) || {};
    modal(id ? 'Editar leilão' : 'Novo leilão',
      campo('Nome / descrição *', 'nome', x.nome, 'placeholder="Ex.: Leilão Detran BA — outubro"') +
      '<div class="lq-2">' + campo('Data *', 'data', x.data || hojeIso(), 'type="date"') + campo('Hora', 'hora', x.hora, 'type="time"') + '</div>' +
      campo('Leiloeiro / plataforma', 'loteadora', x.loteadora) +
      campo('Local / pátio', 'local', x.local) + campo('Edital / link', 'edital', x.edital) +
      campo('Observações', 'obs', x.obs),
      '<button type="button" class="lq-btn sec" onclick="leilFechar()">Cancelar</button><button type="button" class="lq-btn" onclick="leilSalvarLei(\'' + (id || '') + '\')">Salvar</button>');
  };
  window.leilSalvarLei = function (id) {
    var nome = v('nome'); if (!nome) { toast('Informe o nome do leilão.', 'aviso'); return; }
    var d = D(), x = id ? lei(id) : null;
    if (!x) { x = { id: uid(), lotes: [], criado: hojeIso() }; d.leiloes.push(x); }
    x.nome = nome; x.data = v('data'); x.hora = v('hora'); x.loteadora = v('loteadora'); x.local = v('local'); x.edital = v('edital'); x.obs = v('obs');
    salvar(); fechar(); render(); toast('Leilão salvo.');
  };
  window.leilExcluirLei = function (id) {
    var n = lotesDe(lei(id)).length;
    confirma('Excluir este leilão' + (n ? ' e seus ' + n + ' lote(s)' : '') + '?', function () {
      var d = D();
      lotesDe(lei(id)).forEach(removerDespesaDoLote);
      d.leiloes = d.leiloes.filter(function (x) { return x.id !== id; });
      salvar(); render(); toast('Leilão excluído.');
    });
  };
  window.leilNovoLote = function (leiId, loteId) {
    var d = D();
    if (!d.leiloes.length) { toast('Registre um leilão antes de cadastrar lotes.', 'aviso'); leilNovo(); return; }
    var l = (loteId && lt(loteId)) || {};
    var lid = l.leilaoId || leiId || d.leiloes[0].id;
    modal(loteId ? 'Editar lote' : 'Novo lote',
      '<label class="lq-lb">Leilão *</label><select class="lq-in" id="lq_lei">' + d.leiloes.map(function (x) { return '<option value="' + x.id + '"' + (x.id === lid ? ' selected' : '') + '>' + esc(x.nome) + ' · ' + dt(x.data) + '</option>'; }).join('') + '</select>' +
      '<div class="lq-2">' + campo('Nº do lote', 'num', l.num) + campo('Placa / chassi', 'placa', l.placa) + '</div>' +
      '<div class="lq-2">' + campo('Marca / modelo', 'modelo', l.modelo) + campo('Ano', 'ano', l.ano) + '</div>' +
      campo('Descrição *', 'desc', l.desc, 'placeholder="Ex.: Onix 2018 – batida lateral"') +
      '<label class="lq-lb">Situação</label><select class="lq-in" id="lq_stl">' + opts(ST, l.status || 'A observar') + '</select>' +
      campo('Anotações (estado, débitos, peças…)', 'obs', l.obs),
      '<button type="button" class="lq-btn sec" onclick="leilFechar()">Cancelar</button><button type="button" class="lq-btn" onclick="leilSalvarLote(\'' + (loteId || '') + '\')">Salvar</button>');
  };
  window.leilSalvarLote = function (id) {
    var desc = v('desc'); if (!desc) { toast('Informe a descrição do lote.', 'aviso'); return; }
    var l = id ? lt(id) : null, leiDest = document.getElementById('lq_lei').value, era, dest;
    if (!l) {
      dest = lei(leiDest); if (!dest) return;
      l = { id: uid(), criado: hojeIso(), fotos: [], custos: {}, status: 'A observar' };
      dest.lotes = dest.lotes || []; dest.lotes.push(l);
    } else {
      era = l.leilaoId;
      if (era !== leiDest) {
        var de = lei(era), para = lei(leiDest);
        if (de && de.lotes) de.lotes = de.lotes.filter(function (x) { return x.id !== l.id; });
        if (para) { para.lotes = para.lotes || []; para.lotes.push(l); }
      }
    }
    l.leilaoId = leiDest; l.num = v('num'); l.placa = v('placa'); l.modelo = v('modelo'); l.ano = v('ano'); l.desc = desc; l.status = document.getElementById('lq_stl').value; l.obs = v('obs');
    salvar(); fechar(); fLei = leiDest; render(); toast('Lote salvo.');
  };
  window.leilExcluirLote = function (id) {
    confirma('Excluir este lote? Os custos lançados nele também saem dos gastos.', function () {
      var d = D();
      atual = null;
      d.leiloes.forEach(function (x) { if (x.lotes) x.lotes = x.lotes.filter(function (l) { return l.id !== id; }); });
      salvar(); render(); toast('Lote excluído.');
    });
  };
  window.leilAvancar = function (id, prox) { window.leilStatusLote(id); var sel = document.getElementById('lq_st'); if (sel) sel.value = prox; };
  window.leilStatusLote = function (id) {
    var l = lt(id); if (!l) return;
    modal('🔄 Situação do lote',
      '<label class="lq-lb">Situação</label><select class="lq-in" id="lq_st">' + opts(ST, l.status) + '</select>' +
      '<div class="lq-s" style="margin-top:8px">“Vendido” pede o valor da venda. “Arrematado” e “Pago” pedem o lance que você pagou.</div>',
      '<button type="button" class="lq-btn sec" onclick="leilFechar()">Cancelar</button><button type="button" class="lq-btn" onclick="leilSalvarStatus(\'' + id + '\')">Salvar</button>');
  };
  window.leilSalvarStatus = function (id) {
    var l = lt(id); if (!l) return;
    var s = document.getElementById('lq_st').value;
    l.status = s;
    if (s === 'Arrematado' || s === 'Pago' || s === 'Em reparo' || s === 'Pronto') { fechar(); render(); if (!num(l.arremate)) leilCustos(id); else toast('Situação atualizada.'); return; }
    if (s === 'Vendido') { fechar(); render(); if (!num(l.vendaValor)) leilRevenda(id); else toast('Situação atualizada.'); return; }
    salvar(); fechar(); render(); toast('Situação atualizada.');
  };
  window.leilCustos = function (id) {
    var l = lt(id); if (!l) return; var c = l.custos || {}, cfg = D().cfg, cm = (l.comPct != null && l.comPct !== '') ? l.comPct : cfg.comPct;
    modal('💰 Custos do lote — ' + esc(l.desc || ''),
      '<div class="lq-2">' + campo('Lance arrematado (R$) *', 'arr', l.arremate, 'inputmode="decimal" oninput="leilPrevCusto()"') + campo('Comissão do leiloeiro (%)', 'cmp', cm, 'inputmode="decimal" oninput="leilPrevCusto()"') + '</div>' +
      '<div class="lq-2">' + campo('Taxas e documentação (R$)', 'txd', l.taxaDoc, 'inputmode="decimal" oninput="leilPrevCusto()"') + campo('Outros custos (R$)', 'out', l.outros, 'inputmode="decimal" oninput="leilPrevCusto()"') + '</div>' +
      '<div class="lq-2">' + campo('🔧 Mecânica (R$)', 'mec', c.mecanica, 'inputmode="decimal" oninput="leilPrevCusto()"') + campo('🎨 Pintura (R$)', 'pin', c.pintura, 'inputmode="decimal" oninput="leilPrevCusto()"') + '</div>' +
      '<div class="lq-2">' + campo('🚚 Transporte (R$)', 'tra', c.transporte, 'inputmode="decimal" oninput="leilPrevCusto()"') + campo('Revenda estimada (R$)', 'rev', l.revenda, 'inputmode="decimal" oninput="leilPrevCusto()"') + '</div>' +
      campo('Detalhe dos serviços (opcional)', 'det', l.detalheCustos) +
      '<div id="lq_prevC"></div>',
      '<button type="button" class="lq-btn sec" onclick="leilFechar()">Cancelar</button><button type="button" class="lq-btn" onclick="leilSalvarCustos(\'' + id + '\')">Salvar</button>');
    leilPrevCusto();
  };
  window.leilPrevCusto = function () {
    var el = document.getElementById('lq_prevC'); if (!el) return;
    var c = calc({ arremate: v('arr'), comPct: v('cmp'), taxaDoc: v('txd'), outros: v('out'), revenda: v('rev'), margem: D().cfg.margem, custos: { mecanica: v('mec'), pintura: v('pin'), transporte: v('tra') } });
    el.innerHTML = '<div class="lq-res"><div><span>Comissão do leiloeiro</span><b>' + fmt(num(v('arr')) * num(v('cmp')) / 100) + '</b></div><div><span>Investido no lote</span><b>' + fmt(c.invest) + '</b></div><div><span>Lucro possível</span><b style="color:' + (c.lucro >= 0 ? 'var(--ok)' : 'var(--brand)') + '">' + fmt(c.lucro) + ' (' + c.margem.toFixed(0) + '%)</b></div></div>';
  };
  window.leilSalvarCustos = function (id) {
    var l = lt(id); if (!l) return;
    if (num(v('arr')) <= 0) { toast('Informe o lance arrematado.', 'aviso'); return; }
    l.arremate = num(v('arr')); l.comPct = num(v('cmp')); l.comissao = num(v('arr')) * num(v('cmp')) / 100;
    l.taxaDoc = num(v('txd')); l.outros = num(v('out')); l.revenda = num(v('rev')); l.detalheCustos = v('det');
    l.custos = { mecanica: num(v('mec')), pintura: num(v('pin')), transporte: num(v('tra')) };
    removerDespesaDoLote(l);
    var ids = [];
    CUSTOS.forEach(function (p) {
      var val = l.custos[p[0]];
      if (val > 0) { var antes = D().gastos.length; lancarDespesa(l, val, p[1] + ' — lote ' + (l.num || '') + ' ' + (l.desc || '').slice(0, 40)); var g = D().gastos[D().gastos.length - 1]; if (D().gastos.length > antes) ids.push(g.id); }
    });
    l.despesaIds = ids;
    if (l.status === 'A observar') l.status = 'Arrematado';
    if (!l.dataArremate) l.dataArremate = hojeIso();
    salvar(); fechar(); render(); toast('Custos salvos.');
  };
  window.leilRevenda = function (id) {
    var l = lt(id); if (!l) return;
    modal('🏷️ Revenda e venda',
      campo('Valor de revenda estimado (R$)', 'rev', l.revenda, 'inputmode="decimal"') +
      campo('Valor vendido (R$)', 'vv', l.vendaValor, 'inputmode="decimal"') +
      campo('Comprador', 'comp', l.comprador) + campo('Telefone do comprador', 'tel', l.telComprador),
      '<button type="button" class="lq-btn sec" onclick="leilFechar()">Cancelar</button><button type="button" class="lq-btn" onclick="leilSalvarRevenda(\'' + id + '\')">Salvar</button>');
  };
  window.leilSalvarRevenda = function (id) {
    var l = lt(id); if (!l) return;
    l.revenda = num(v('rev')); l.vendaValor = num(v('vv')); l.comprador = v('comp'); l.telComprador = v('tel');
    if (l.vendaValor > 0) { l.status = 'Vendido'; l.dataVenda = l.dataVenda || hojeIso(); }
    salvar(); fechar(); render(); toast('Revenda salva.');
  };
  window.leilWppLote = function (id) {
    var l = lt(id); if (!l) return; var c = calc(l), o = (typeof dadosOficina !== 'undefined' && dadosOficina) || {};
    var msg = '🚗 ' + (l.modelo || l.desc || 'Veículo') + (l.ano ? ' ' + l.ano : '') + (l.placa ? ' — placa ' + l.placa : '') + '\n' + (c.rev > 0 ? 'Valor: ' + fmt(c.rev) : '') + '\n' + (l.obs ? '\n' + l.obs + '\n' : '') + (o.nome ? '\n' + o.nome : '') + (o.fone ? ' · ' + o.fone : '');
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  };
  window.leilCfg = function () {
    var c = D().cfg;
    modal('⚙️ Padrões', campo('Comissão do leiloeiro (%)', 'c1', c.comPct, 'inputmode="decimal"') + campo('Taxas e documentação (R$)', 'c2', c.taxaDoc, 'inputmode="decimal"') + campo('Margem de lucro desejada (%)', 'c3', c.margem, 'inputmode="decimal"'),
      '<button type="button" class="lq-btn sec" onclick="leilFechar()">Cancelar</button><button type="button" class="lq-btn" onclick="leilSalvarCfg()">Salvar</button>');
  };
  window.leilSalvarCfg = function () { var c = D().cfg; c.comPct = num(v('c1')); c.taxaDoc = num(v('c2')); c.margem = num(v('c3')); salvar(); fechar(); render(); toast('Padrões salvos.'); };

  /* ---------- integração ---------- */
  window.leilRender = render;
  window.leilAplicarProfissao = function () {
    try {
      var p = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.profissao) || '';
      var on = p === 'leiloeiro';
      document.body.classList.toggle('prof-leiloeiro', on);
      var el = document.getElementById(ABA);
      if (el) el.style.display = (on && window.__abaAtual === 'leilao') ? 'block' : (el.style.display === 'block' && window.__abaAtual === 'leilao' ? 'block' : (on ? el.style.display : 'none'));
      var abas = document.querySelectorAll('body.prof-leiloeiro .sidebar [data-aba],body.prof-leiloeiro #bottom-nav [data-aba]');
      if (on && abas.length) {
        var temLeil = document.querySelector('body.prof-leiloeiro .sidebar [data-aba="leilao"]');
        if (temLeil && !temLeil.parentNode.querySelector('[data-aba="leilao"].side-item')) { }
      }
    } catch (e) {}
  };
  estilo();
  if (document.addEventListener) {
    document.addEventListener('DOMContentLoaded', window.leilAplicarProfissao);
    document.addEventListener('click', function (e) {
      var t = e.target;
      for (var i = 0; i < 6 && t; i++) {
        if (t.getAttribute && t.getAttribute('data-aba') === 'leilao') { tab = tab || 'leiloes'; render(); return; }
        t = t.parentNode;
      }
    });
    setInterval(function () {
      var p = '';
      try { p = (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.profissao) || ''; } catch (e) {}
      if (p && p !== window.__leilProf) { window.__leilProf = p; window.leilAplicarProfissao(); if (p === 'leiloeiro' && window.__abaAtual !== 'leilao') { try { if (typeof mostrarAba === 'function') mostrarAba('leilao'); } catch (e) {} } }
    }, 1000);
  }
})();

/* ===== v99 — Assistente IA do Leiloeiro =====
   Responde com base nos dados do próprio usuário (leilões, lotes, custos, vendas).
   Com o servidor "leilao-ia" publicado, usa IA de verdade. Sem ele, responde
   com um motor local que calcula direto dos seus dados. */
(function () {
  'use strict';
  var historico = [];

  function L() { return (typeof dadosOficina !== 'undefined' && dadosOficina && dadosOficina.leilao) || { leiloes: [], cfg: {} }; }
  function fm(n) { return (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function nn(v) { return (typeof leilCalc === 'function') ? v : v; }
  function nu(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    v = String(v == null ? '' : v).trim().replace(/[^\d.,-]/g, ''); if (!v) return 0;
    if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.');
    var x = parseFloat(v); return isFinite(x) ? x : 0;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  function lotes() {
    var out = [];
    (L().leiloes || []).forEach(function (x) {
      (x.lotes || []).forEach(function (l) {
        var c = leilCalc(l);
        out.push({
          leilao: x.nome, dataLeilao: x.data, num: l.num || '', desc: l.desc || '', modelo: l.modelo || '', ano: l.ano || '', placa: l.placa || '',
          status: l.status, arremate: nu(l.arremate), comissao: nu(l.comissao), taxas: nu(l.taxaDoc), outros: nu(l.outros),
          mecanica: c.mc, pintura: c.pt, transporte: c.tr, investido: c.invest, revenda: c.rev, lucroPossivel: c.rev > 0 ? c.lucro : null,
          margemPct: c.rev > 0 ? Math.round(c.margem * 10) / 10 : null, vendidoPor: nu(l.vendaValor) || null, lucroReal: c.vendido ? c.lucroReal : null,
          dataArremate: l.dataArremate || null, dataVenda: l.dataVenda || null, fotos: (l.fotos || []).length, anotacoes: l.obs || ''
        });
      });
    });
    return out;
  }
  function agregados(ls) {
    var a = { totalLotes: ls.length, investido: 0, lucroPossivel: 0, lucroRealizado: 0, vendidos: 0, emEstoque: 0 };
    ls.forEach(function (l) {
      if (l.status !== 'Descartado') { a.investido += l.investido; if (l.lucroPossivel != null) a.lucroPossivel += l.lucroPossivel; }
      if (l.lucroReal != null) { a.lucroRealizado += l.lucroReal; a.vendidos++; }
      if (['Arrematado', 'Pago', 'Em reparo', 'Pronto'].indexOf(l.status) >= 0) a.emEstoque++;
    });
    return a;
  }
  function contexto() {
    var ls = lotes().slice(0, 150);
    return { padroes: L().cfg || {}, resumo: agregados(ls), lotes: ls, leiloes: (L().leiloes || []).map(function (x) { return { nome: x.nome, data: x.data, local: x.local || '', lotes: (x.lotes || []).length }; }) };
  }
  window.leilIAContexto = contexto;

  /* ---------- motor local ---------- */
  function dias(iso) { if (!iso) return null; var d = new Date(iso + 'T00:00:00'); if (isNaN(d)) return null; return Math.floor((Date.now() - d.getTime()) / 86400000); }
  function nomeLote(l) { return (l.num ? 'Lote ' + l.num + ' · ' : '') + (l.desc || l.modelo || 'sem descrição') + ' (' + l.leilao + ')'; }
  function responderLocal(q) {
    var t = norm(q), ls = lotes(), a = agregados(ls), cfg = L().cfg || {};
    if (!ls.length) return 'Ainda não tenho dados. Registre um leilão e cadastre os lotes com custos e revenda; quanto mais você registrar, melhores ficam as respostas.';

    var nums = (String(q).match(/\d[\d.,]*/g) || []).map(nu).filter(function (n) { return n > 0; });
    if (/lance (maximo|max)|ate quanto|quanto posso (dar|pagar|ofertar)|posso dar de lance/.test(t) && nums.length) {
      var rev = nums[0], extra = nums[1] || 0, m = nu(cfg.margem) || 20, cm = nu(cfg.comPct) || 0;
      var max = (rev / (1 + m / 100) - extra - nu(cfg.taxaDoc)) / (1 + cm / 100);
      return 'Revendendo por ' + fm(rev) + (extra ? ', com ' + fm(extra) + ' de reparo e transporte' : '') + ', margem de ' + m + '% e comissão de ' + cm + '%, o lance máximo é **' + fm(Math.max(0, max)) + '**. Acima disso a margem fica abaixo de ' + m + '%.';
    }
    if (/melhor lote|maior lucro|mais lucrou|mais lucrativ/.test(t)) {
      var c = ls.filter(function (l) { return (l.lucroReal != null ? l.lucroReal : l.lucroPossivel) != null; }).sort(function (x, y) { return (y.lucroReal != null ? y.lucroReal : y.lucroPossivel) - (x.lucroReal != null ? x.lucroReal : x.lucroPossivel); }).slice(0, 3);
      if (!c.length) return 'Nenhum lote tem valor de revenda preenchido ainda, então não consigo comparar lucros.';
      return 'Os lotes com mais lucro:\n' + c.map(function (l, i) { var v = l.lucroReal != null ? l.lucroReal : l.lucroPossivel; return (i + 1) + '. ' + nomeLote(l) + ' — ' + fm(v) + (l.lucroReal != null ? ' (real)' : ' (possível)'); }).join('\n');
    }
    if (/prejuizo|pior lote|menos lucr|negativ/.test(t)) {
      var p = ls.filter(function (l) { var v = l.lucroReal != null ? l.lucroReal : l.lucroPossivel; return v != null && v < 0; });
      if (!p.length) return 'Nenhum lote está com prejuízo pelos números registrados.';
      return 'Lotes com prejuízo:\n' + p.map(function (l) { return '• ' + nomeLote(l) + ' — ' + fm(l.lucroReal != null ? l.lucroReal : l.lucroPossivel); }).join('\n');
    }
    if (/parado|estoque|nao vendi|sem vender|ainda nao|encalhad/.test(t)) {
      var e = ls.filter(function (l) { return ['Arrematado', 'Pago', 'Em reparo', 'Pronto'].indexOf(l.status) >= 0; });
      if (!e.length) return 'Você não tem lotes em estoque agora.';
      var cap = e.reduce(function (s, l) { return s + l.investido; }, 0);
      return 'Você tem **' + e.length + '** lote(s) em estoque, com ' + fm(cap) + ' investidos:\n' + e.map(function (l) { var d = dias(l.dataArremate); return '• ' + nomeLote(l) + ' — ' + l.status + (d != null ? ', há ' + d + ' dia(s)' : '') + ', investido ' + fm(l.investido); }).join('\n');
    }
    var cat = /mecanic/.test(t) ? 'mecanica' : /pintur/.test(t) ? 'pintura' : /transport|frete|guincho/.test(t) ? 'transporte' : '';
    if (cat && /(media|medio|gast|custo|quanto|total)/.test(t)) {
      var com = ls.filter(function (l) { return l[cat] > 0; });
      if (!com.length) return 'Nenhum lote tem custo de ' + cat + ' registrado.';
      var tot = com.reduce(function (s, l) { return s + l[cat]; }, 0);
      return 'Em ' + cat + ': total de **' + fm(tot) + '** em ' + com.length + ' lote(s), média de **' + fm(tot / com.length) + '** por lote.';
    }
    if (/vendid|vendas|lucro real|realizad/.test(t)) {
      var v = ls.filter(function (l) { return l.lucroReal != null; });
      if (!v.length) return 'Nenhum lote foi marcado como vendido ainda.';
      var ml = v.reduce(function (s, l) { return s + (l.margemPct != null ? l.margemPct : 0); }, 0) / v.length;
      return 'Você vendeu **' + v.length + '** lote(s), com lucro realizado de **' + fm(a.lucroRealizado) + '** (média de ' + fm(a.lucroRealizado / v.length) + ' por lote).';
    }
    var lei = (L().leiloes || []).filter(function (x) { return x.nome && t.indexOf(norm(x.nome)) >= 0; })[0];
    if (lei) {
      var ll = lotes().filter(function (l) { return l.leilao === lei.nome; }), aa = agregados(ll);
      return lei.nome + ': ' + ll.length + ' lote(s), investido ' + fm(aa.investido) + ', lucro possível ' + fm(aa.lucroPossivel) + ', lucro realizado ' + fm(aa.lucroRealizado) + '.';
    }
    if (/quanto (eu )?(investi|gastei)|investid|total|resumo|panorama|como estou|situacao/.test(t) || /lucro/.test(t)) {
      return 'Resumo geral:\n• Lotes: ' + a.totalLotes + ' (' + a.emEstoque + ' em estoque, ' + a.vendidos + ' vendidos)\n• Investido: ' + fm(a.investido) + '\n• Lucro possível: ' + fm(a.lucroPossivel) + '\n• Lucro realizado: ' + fm(a.lucroRealizado);
    }
    return 'Sei responder sobre os seus dados: resumo e lucro, melhor lote, prejuízos, estoque parado, vendidos, média de mecânica, pintura ou transporte, e lance máximo (ex.: “qual lance máximo se eu revender por 25000 e gastar 4000 de reparo?”). Para perguntas mais abertas, publique o servidor da IA (arquivo leilao-ia) que eu libero respostas completas.';
  }

  /* ---------- histórico salvo (vai junto com os dados da conta) ---------- */
  function raizL() {
    if (typeof dadosOficina === 'undefined' || !dadosOficina) return null;
    if (!dadosOficina.leilao || typeof dadosOficina.leilao !== 'object') dadosOficina.leilao = {};
    return dadosOficina.leilao;
  }
  function chat() { var r = raizL(); if (!r) return []; if (!Array.isArray(r.chat)) r.chat = []; return r.chat; }
  function gravar() {
    var c = chat(); if (c.length > 80) c.splice(0, c.length - 80);
    try { if (typeof salvarNoBanco === 'function') salvarNoBanco(true); } catch (e) {}
  }
  var pensando = false, bootHist = [];

  /* ---------- chamadas ao servidor ---------- */
  async function erroServidor(r) {
    var msg = (r.error && r.error.message) || 'falha';
    try { if (r.error && r.error.context && r.error.context.json) { var j = await r.error.context.json(); if (j && j.erro) msg = j.erro; } } catch (e) {}
    return new Error(msg);
  }
  async function perguntarServidor(q) {
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !supabaseClient.functions) throw new Error('sem servidor');
    var hist = chat().slice(-12).map(function (m) { return { r: m.r, t: m.t }; });
    var r = await supabaseClient.functions.invoke('leilao-ia', { body: { pergunta: q, historico: hist, contexto: contexto() } });
    if (r.error) throw await erroServidor(r);
    var txt = r.data && (r.data.resposta || r.data.answer);
    if (!txt) throw new Error('resposta vazia');
    return String(txt);
  }
  async function rodarBoot(instr) {
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !supabaseClient.functions) throw new Error('sem servidor');
    var r = await supabaseClient.functions.invoke('boot-dev', { body: { instrucao: instr, historico: bootHist.slice(-10) } });
    if (r.error) throw await erroServidor(r);
    var d = r.data || {};
    var txt = String(d.resposta || 'Sem resposta.');
    if (d.pr) txt += '\n\nPull Request: ' + d.pr;
    else if (d.commit) txt += '\n\nCommit: ' + d.commit;
    if (d.arquivos && d.arquivos.length) txt += '\nArquivos: ' + d.arquivos.join(', ');
    bootHist.push({ r: 'user', t: instr }); bootHist.push({ r: 'ia', t: String(d.resposta || '') });
    return txt;
  }
  var AJUDA_BOOT = '**/boot** — modo programador (só administrador).\nExemplos:\n• /boot corrige o botão Cancelar da compra na loja\n• /boot mostra o status do lote na lista com cor mais forte\nA IA lê o código, edita, faz commit numa branch nova e abre um Pull Request. Nada vai ao ar até você aprovar o merge no GitHub.';
  var RX_PRECO = /fipe|preco de mercado|valor de mercado|quanto vale|tabela|cotacao|media de preco|anuncio/;

  /* ---------- interface ---------- */
  function fmtMsg(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
  }
  function bolhas() {
    var m = chat().map(function (x) { return '<div class="ia-m ' + (x.r === 'user' ? 'u' : 'a') + '">' + fmtMsg(x.t) + '</div>'; }).join('');
    if (!m) m = '<div class="ia-m a">Olá! Pergunte sobre seus leilões, lotes, custos e lucros. Também consulto a <b>Tabela FIPE</b> e preços de mercado. Suas conversas ficam salvas.</div>';
    if (pensando) m += '<div class="ia-m a">…</div>';
    return m;
  }
  window.leilIAHtml = function () {
    estilo();
    var sug = ['Como estou no total?', 'Qual meu melhor lote?', 'Tenho lote parado?', 'FIPE de um Onix 2018'];
    return '<div class="ia-box"><div id="ia_msgs" class="ia-msgs">' + bolhas() + '</div>' +
      '<div class="lq-chips">' + sug.map(function (s) { return '<button type="button" class="lq-chip" onclick="leilIAEnviar(\'' + s.replace(/'/g, "\\'") + '\')">' + s + '</button>'; }).join('') +
      '<button type="button" class="lq-chip" onclick="leilIALimpar()">🧹 Limpar conversa</button></div>' +
      '<div class="ia-in"><input id="ia_q" class="lq-in" placeholder="Pergunte… ou use /boot" onkeydown="if(event.key===\'Enter\'){leilIAEnviar()}"><button type="button" class="lq-btn" onclick="leilIAEnviar()">Enviar</button></div></div>';
  };
  function estilo() {
    if (document.getElementById('ia-css')) return;
    var s = document.createElement('style'); s.id = 'ia-css';
    s.textContent = '.ia-box{display:flex;flex-direction:column;gap:8px}.ia-msgs{background:var(--bg-2);border:1px solid var(--line);border-radius:14px;padding:12px;min-height:240px;max-height:58vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px}.ia-m{max-width:88%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.4;overflow-wrap:anywhere}.ia-m.u{align-self:flex-end;background:var(--brand);color:#fff}.ia-m.a{align-self:flex-start;background:var(--surface);color:var(--ink);border:1px solid var(--line)}.ia-m a{color:inherit;text-decoration:underline}.ia-in{display:flex;gap:8px}.ia-in .lq-in{flex:1}';
    document.head.appendChild(s);
  }
  function atualizar() {
    var box = document.getElementById('ia_msgs'); if (!box) return;
    box.innerHTML = bolhas(); box.scrollTop = box.scrollHeight;
  }
  function add(r, t) { chat().push({ r: r, t: String(t).slice(0, 6000), ts: Date.now() }); }
  window.leilIALimpar = function () { var c = chat(); c.length = 0; gravar(); atualizar(); };
  window.leilIAEnviar = async function (txt) {
    if (pensando) return;
    var inp = document.getElementById('ia_q'), q = String(txt || (inp ? inp.value : '')).trim();
    if (!q) return;
    if (inp) inp.value = '';
    add('user', q); pensando = true; atualizar();
    var resp;
    try {
      if (/^\/boot(\s|$)/i.test(q)) {
        var instr = q.replace(/^\/boot\s*/i, '').trim();
        if (!window.__isAdmin) resp = 'O /boot é restrito ao administrador do sistema.';
        else if (!instr) resp = AJUDA_BOOT;
        else resp = await rodarBoot(instr);
      } else {
        try { resp = await perguntarServidor(q); }
        catch (e) {
          var t = norm(q);
          resp = RX_PRECO.test(t)
            ? 'Para consultar FIPE e preço de mercado preciso do servidor da IA, que não respondeu (' + (e && e.message ? e.message : 'sem conexão') + '). Confira se a função leilao-ia está publicada e se há internet.'
            : responderLocal(q);
        }
      }
    } catch (e) {
      resp = 'Não consegui concluir: ' + (e && e.message ? e.message : 'erro desconhecido');
    }
    pensando = false; add('ia', resp); gravar(); atualizar();
  };
  window.leilIALocal = responderLocal;
  estilo();
})();

