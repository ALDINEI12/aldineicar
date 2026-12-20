/* ======================================================================
   Tema claro/escuro e ajustes de estilo
   (somente declarações de função: carregadas antes de tudo, como o
   hoisting do script original)
   ====================================================================== */

function obterTemaAtual() {
  try {
    var t = localStorage.getItem(TEMA_KEY);
    if (t === 'dark' || t === 'light') return t;
  } catch (e) {}
  return 'light';
}

function aplicarTema(tema) {
  tema = (tema === 'dark') ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', tema);
  try { localStorage.setItem(TEMA_KEY, tema); } catch (e) {}
  var btn = document.getElementById('btnToggleTema');
  if (btn) {
    btn.textContent = tema === 'dark' ? '☀️ Tema claro' : '🌙 Tema escuro';
  }
  var sel = document.getElementById('selectTemaApp');
  if (sel) sel.value = tema;
  // Limpa estilos inline claros residual quando muda tema
  try {
    if (tema === 'dark') {
      document.querySelectorAll('input, textarea, select').forEach(function(el) {
        var st = (el.getAttribute('style') || '').toLowerCase();
        if (st.indexOf('background:#f') >= 0 || st.indexOf('background: #f') >= 0 || st.indexOf('background:#fff') >= 0) {
          el.style.setProperty('background', '#111827', 'important');
          el.style.setProperty('color', '#f1f5f9', 'important');
          el.style.setProperty('border-color', '#3b4a63', 'important');
        }
      });
      if (typeof forcarLegibilidadeEscuro === 'function') setTimeout(forcarLegibilidadeEscuro, 30);
      if (typeof corrigirCalendarioEscuro === 'function') setTimeout(corrigirCalendarioEscuro, 40);
      if (typeof corrigirVitrineEscuro === 'function') setTimeout(corrigirVitrineEscuro, 40);
      if (typeof corrigirPainelResumoEscuro === 'function') setTimeout(corrigirPainelResumoEscuro, 40);
      if (typeof corrigirBotoesTemaEscuro === 'function') setTimeout(corrigirBotoesTemaEscuro, 40);
    } else {
      document.querySelectorAll('input, textarea, select').forEach(function(el) {
        el.style.removeProperty('background');
        el.style.removeProperty('color');
        el.style.removeProperty('border-color');
      });
    }
  } catch (eT) {}
}

function alternarTemaApp() {
  var atual = obterTemaAtual();
  aplicarTema(atual === 'dark' ? 'light' : 'dark');
  if (typeof mostrarToast === 'function') {
    mostrarToast(obterTemaAtual() === 'dark' ? 'Tema escuro ativado' : 'Tema claro ativado', 'sucesso');
  }
}

function definirTemaApp(tema) {
  aplicarTema(tema);
}

/* Corrige botões claros no tema escuro (inline styles) */
function corrigirPainelResumoEscuro() {
  try {
    if (document.documentElement.getAttribute('data-theme') !== 'dark') return;
    var resumo = document.querySelector('.resumo');
    if (!resumo) return;
    resumo.style.setProperty('background', '#111827', 'important');
    resumo.style.setProperty('color', '#f1f5f9', 'important');
    resumo.querySelectorAll('.resumo-total-item, .resumo-grupo, .resumo-grupo-body, .resumo-grupo > summary').forEach(function(el) {
      el.style.setProperty('background', '#1e293b', 'important');
      el.style.setProperty('color', '#f1f5f9', 'important');
      el.style.setProperty('border-color', '#334155', 'important');
    });
    resumo.querySelectorAll('label, span, p, small, h2, strong').forEach(function(el) {
      var c = window.getComputedStyle(el).color || '';
      var m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m && +m[1] < 80 && +m[2] < 80 && +m[3] < 80) {
        el.style.setProperty('color', '#e2e8f0', 'important');
      }
    });
    resumo.querySelectorAll('input, select, textarea').forEach(function(el) {
      el.style.setProperty('background', '#0f172a', 'important');
      el.style.setProperty('color', '#f8fafc', 'important');
      el.style.setProperty('border-color', '#475569', 'important');
    });
    // agenda nomes
    document.querySelectorAll('.ag-nome, .cal-nome-evt, .cal-num').forEach(function(el) {
      el.style.setProperty('color', '#f8fafc', 'important');
    });
    document.querySelectorAll('#cal-grid .cal-cell, button.cal-cell').forEach(function(el) {
      el.style.setProperty('background', '#151c2c', 'important');
      el.style.setProperty('color', '#f1f5f9', 'important');
      el.style.setProperty('border-color', '#334155', 'important');
    });
    document.querySelectorAll('.ag-item-main, .ag-item').forEach(function(el) {
      el.style.setProperty('background', '#151c2c', 'important');
      el.style.setProperty('color', '#f1f5f9', 'important');
      el.style.setProperty('border-color', '#334155', 'important');
    });
    // loja categorias
    document.querySelectorAll('#botoesCategoriasLoja button, .cat-loja-chip').forEach(function(el) {
      var isActive = el.classList.contains('active') || el.classList.contains('is-active');
      if (isActive) {
        el.style.setProperty('background', '#dc2626', 'important');
        el.style.setProperty('color', '#fff', 'important');
      } else {
        el.style.setProperty('background', '#1e293b', 'important');
        el.style.setProperty('color', '#f1f5f9', 'important');
        el.style.setProperty('border-color', '#475569', 'important');
      }
    });
  } catch (e) {}
}

function corrigirBotoesTemaEscuro() {
  try {
    if (document.documentElement.getAttribute('data-theme') !== 'dark') return;
    if (typeof corrigirPainelResumoEscuro === 'function') corrigirPainelResumoEscuro();
    if (typeof corrigirVitrineEscuro === 'function') corrigirVitrineEscuro();

    var nodes = document.querySelectorAll('button, .btn, [type="button"]');
    nodes.forEach(function(btn) {
      if (!btn || btn.closest('.bn-item') && btn.classList.contains('bn-item')) return;
      var st = (btn.getAttribute('style') || '').toLowerCase();
      var cs = window.getComputedStyle ? window.getComputedStyle(btn) : null;
      var bg = (cs && cs.backgroundColor) ? cs.backgroundColor : '';
      // rgb branco / quase branco / amarelo claro
      var isLight = false;
      if (bg) {
        var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (m) {
          var r = +m[1], g = +m[2], b = +m[3];
          if (r > 220 && g > 220 && b > 220) isLight = true;
          if (r > 240 && g > 200 && b < 120) isLight = true; // amarelo
        }
      }
      if (st.indexOf('background:#fff') >= 0 || st.indexOf('background: #fff') >= 0 ||
          st.indexOf('background:#f8') >= 0 || st.indexOf('background:#f1') >= 0 ||
          st.indexOf('background:#ffd') >= 0 || st.indexOf('background:white') >= 0) {
        isLight = true;
      }
      if (isLight) {
        btn.style.setProperty('background', '#334155', 'important');
        btn.style.setProperty('color', '#f8fafc', 'important');
        btn.style.setProperty('border-color', '#64748b', 'important');
      }
      // texto preto forçado
      var color = cs ? cs.color : '';
      if (color) {
        var mc = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (mc) {
          var r2 = +mc[1], g2 = +mc[2], b2 = +mc[3];
          if (r2 < 50 && g2 < 50 && b2 < 50) {
            btn.style.setProperty('color', '#f8fafc', 'important');
          }
        }
      }
    });
  } catch (e) {}
}

function corrigirCalendarioEscuro() {
  try {
    if (document.documentElement.getAttribute('data-theme') !== 'dark') return;
    var cells = document.querySelectorAll('#cal-grid .cal-cell, #cal-grid button.cal-cell');
    cells.forEach(function(el) {
      el.style.setProperty('background', '#1e293b', 'important');
      el.style.setProperty('background-color', '#1e293b', 'important');
      el.style.setProperty('background-image', 'none', 'important');
      el.style.setProperty('color', '#f8fafc', 'important');
      el.style.setProperty('border-color', '#475569', 'important');
      if (el.classList.contains('cal-cell-hoje')) {
        el.style.setProperty('background', '#172554', 'important');
        el.style.setProperty('border-color', '#3b82f6', 'important');
      }
      if (el.classList.contains('cal-cell-sel')) {
        el.style.setProperty('background', '#1e293b', 'important');
        el.style.setProperty('border-color', '#f87171', 'important');
      }
    });
    document.querySelectorAll('#cal-grid .cal-num, #cal-grid .cal-nome-evt').forEach(function(el) {
      el.style.setProperty('color', '#f8fafc', 'important');
    });
    document.querySelectorAll('#cal-grid .cal-badge-pend').forEach(function(el) {
      el.style.setProperty('background', '#854d0e', 'important');
      el.style.setProperty('color', '#fef3c7', 'important');
    });
    document.querySelectorAll('#cal-grid .cal-badge-conc').forEach(function(el) {
      el.style.setProperty('background', '#065f46', 'important');
      el.style.setProperty('color', '#a7f3d0', 'important');
    });
    document.querySelectorAll('#cal-grid .cal-badge-canc').forEach(function(el) {
      el.style.setProperty('background', '#9f1239', 'important');
      el.style.setProperty('color', '#fecdd3', 'important');
    });
    var wrap = document.querySelector('#aba-agenda .cal-wrap');
    if (wrap) {
      wrap.style.setProperty('background', '#0f172a', 'important');
      wrap.style.setProperty('border-color', '#334155', 'important');
    }
  } catch (e) {}
}

function corrigirVitrineEscuro() {
  try {
    if (document.documentElement.getAttribute('data-theme') !== 'dark') return;
    var root = document.getElementById('aba-vitrine');
    if (!root) return;
    root.querySelectorAll('input, textarea, select').forEach(function(el) {
      el.style.setProperty('background', '#0f172a', 'important');
      el.style.setProperty('color', '#f8fafc', 'important');
      el.style.setProperty('border-color', '#475569', 'important');
    });
    root.querySelectorAll('.grupo-card, .grupo-card-body, .grupo-card-head, .grupo-card-summary, summary, .servico-admin-item, .loja-link-box').forEach(function(el) {
      el.style.setProperty('background', '#151c2c', 'important');
      el.style.setProperty('color', '#f1f5f9', 'important');
      el.style.setProperty('border-color', '#334155', 'important');
    });
    root.querySelectorAll('label, p, span, small, h2, h3, strong').forEach(function(el) {
      var cs = window.getComputedStyle(el);
      var bg = cs.backgroundColor || '';
      // don't touch badges with intentional color if needed
      el.style.setProperty('color', '#e2e8f0', 'important');
    });
    root.querySelectorAll('.btn-loja-sec, .btn-loja-toggle, .btn-page-action, .btn-cat-add').forEach(function(el) {
      el.style.setProperty('background', '#334155', 'important');
      el.style.setProperty('color', '#f8fafc', 'important');
    });
    root.querySelectorAll('.btn-loja-prim').forEach(function(el) {
      el.style.setProperty('background', '#dc2626', 'important');
      el.style.setProperty('color', '#fff', 'important');
    });
  } catch (e) {}
}

function forcarLegibilidadeEscuro() {
  if (document.documentElement.getAttribute('data-theme') !== 'dark') return;
  try {
    // texto quase preto -> branco
    document.querySelectorAll('h1,h2,h3,h4,label,p,span,strong,b,small,td,th,li,div,a,button').forEach(function(el) {
      if (!el || !el.style) return;
      // skip bottom nav icons handled by class
      var cs = window.getComputedStyle(el);
      if (!cs) return;
      var c = cs.color || '';
      var m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        var r = +m[1], g = +m[2], b = +m[3];
        // dark/gray text on dark bg
        if (r < 100 && g < 100 && b < 100) {
          el.style.setProperty('color', '#ffffff', 'important');
        } else if (r < 140 && g < 140 && b < 150 && r > 80) {
          el.style.setProperty('color', '#e2e8f0', 'important');
        }
      }
      var bg = cs.backgroundColor || '';
      var mb = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (mb) {
        var r2 = +mb[1], g2 = +mb[2], b2 = +mb[3];
        if (r2 > 230 && g2 > 230 && b2 > 230) {
          el.style.setProperty('background', '#1a2234', 'important');
          el.style.setProperty('background-color', '#1a2234', 'important');
        }
      }
    });
    // calendar force
    document.querySelectorAll('#cal-grid .cal-cell, #cal-grid button.cal-cell').forEach(function(el) {
      el.style.setProperty('background', '#1a2234', 'important');
      el.style.setProperty('color', '#ffffff', 'important');
      el.style.setProperty('border-color', '#2d3a4f', 'important');
    });
    document.querySelectorAll('#cal-grid .cal-num, #cal-grid .cal-nome-evt, .ag-nome').forEach(function(el) {
      el.style.setProperty('color', el.classList.contains('cal-nome-evt') ? '#fde68a' : '#ffffff', 'important');
    });
  } catch (e) {}
}

function svGarantirEstilos() {
 if (document.getElementById('sv-estilos')) return;
 const st = document.createElement('style');
 st.id = 'sv-estilos';
 st.textContent = `
.sv-busca{width:100%;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:15px;margin-bottom:10px}
.sv-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:10px;margin-bottom:6px;-webkit-overflow-scrolling:touch}
.sv-chip{flex:0 0 auto;padding:8px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:13px;font-weight:600;white-space:nowrap}
.sv-chip b{opacity:.6;margin-left:2px}
.sv-chip.ativo{background:#dc2626;border-color:#dc2626;color:#fff}
.sv-chip.ativo b{opacity:.9}
.sv-card{background:var(--surface);border:1px solid var(--line);border-left:5px solid #94a3b8;border-radius:14px;margin:0 0 8px;overflow:hidden;color:var(--ink)}
.sv-card.status-confirmado{border-left-color:#2563eb}
.sv-card.status-execucao{border-left-color:#f59e0b}
.sv-card.status-pronto{border-left-color:#10b981}
.sv-card.status-pago{border-left-color:#7c3aed}
.sv-row{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;cursor:pointer}
.sv-row::-webkit-details-marker{display:none}
.sv-info{display:flex;flex-direction:column;gap:2px;min-width:0}
.sv-nome{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sv-sub{font-size:12.5px;color:var(--muted);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sv-dir{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:0 0 auto}
.sv-valor{font-size:15px}
.sv-dir .badge-status{font-size:11px;padding:3px 8px}
.sv-body{padding:4px 14px 14px;border-top:1px dashed var(--line)}
.sv-fin{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}
.sv-fin div{background:var(--bg-2);border-radius:10px;padding:8px;display:flex;flex-direction:column}
.sv-fin span{font-size:11px;color:var(--muted)}
.sv-fin .pos b{color:#059669}.sv-fin .neg b{color:#dc2626}
.sv-label{display:block;font-size:12px;color:var(--muted);margin:10px 0 4px}
.sv-body .select-status-inline{width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink)}
.sv-acoes{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px;margin-top:10px}
.sv-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:9px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg-2);color:var(--ink);font-size:13px;font-weight:600;text-decoration:none}
.sv-azul{background:#2563eb;border-color:#2563eb;color:#fff}
.sv-verde{background:#16a34a;border-color:#16a34a;color:#fff}
.sv-vermelho{background:transparent;border-color:#fecaca;color:#dc2626}
.cli-card{display:flex;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;margin:0 0 8px;color:var(--ink)}
.cli-avatar{flex:0 0 42px;height:42px;border-radius:50%;background:#dc2626;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px}
.cli-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.cli-info b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cli-qtd{font-size:11px;color:#2563eb;font-weight:700;margin-top:2px}
.cli-acoes{display:flex;gap:6px;flex:0 0 auto}
.cli-acoes .sv-btn{width:38px;height:38px;padding:0}
@media (max-width:420px){.cli-card{flex-wrap:wrap}.cli-acoes{width:100%;justify-content:flex-end}}
`;
 document.head.appendChild(st);
}

function gstGarantirEstilos() {
 if (document.getElementById('gst-estilos')) return;
 const st = document.createElement('style');
 st.id = 'gst-estilos';
 st.textContent = '.gst-resumo{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px}'
 + '.gst-resumo div{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;color:var(--ink)}'
 + '.gst-resumo span{font-size:11.5px;color:var(--muted)}.gst-resumo b{font-size:15px}'
 + '.gst-secao{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;margin:0 0 14px;color:var(--ink)}'
 + '.gst-secao-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px}'
 + '.gst-pend{font-size:12px;font-weight:700;color:#d97706;background:rgba(217,119,6,.12);padding:3px 8px;border-radius:999px}'
 + '.gst-ok{font-size:12px;font-weight:700;color:#059669;background:rgba(5,150,105,.12);padding:3px 8px;border-radius:999px}'
 + '.gst-dica{font-size:13px;color:var(--muted);margin-bottom:10px}'
 + '.gst-largo{width:100%;margin-top:6px}'
 + '.gst-fixa{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--line);border-left:4px solid #d97706;border-radius:12px;margin-bottom:8px}'
 + '.gst-fixa.paga{border-left-color:#059669}'
 + '.gst-fixa-info{flex:1;min-width:0;display:flex;flex-direction:column}'
 + '.gst-fixa-valor{display:flex;align-items:center;gap:4px;flex:0 0 auto}'
 + '.gst-fixa-valor span{font-size:13px;color:var(--muted)}'
 + '.gst-fixa-valor input{width:96px;padding:9px 8px;border-radius:10px;border:1px solid var(--line);background:var(--bg-2);color:var(--ink);font-weight:700;text-align:right}'
 + '.gst-x{flex:0 0 auto;border:none;background:transparent;color:var(--muted);font-size:16px;padding:6px}'
 + '.gst-titulo{font-weight:700;margin:4px 0 8px;color:var(--ink)}'
 + '.gst-card{border-left-color:#dc2626}.gst-neg{color:#dc2626}'
 + '.gst-check{display:flex;align-items:center;gap:8px;font-size:14px;margin:8px 0 10px;color:var(--ink);cursor:pointer}'
 + '.gst-check input{width:18px;height:18px}';
 document.head.appendChild(st);
}

function calGarantirEstilos() {
 if (document.getElementById('cal-estilos-foco')) return;
 const st = document.createElement('style');
 st.id = 'cal-estilos-foco';
 st.textContent = '.cal-kpi-btn{cursor:pointer;transition:transform .15s ease,box-shadow .15s ease}'
 + '.cal-kpi-foco{box-shadow:0 0 0 2.5px #dc2626 !important;transform:translateY(-2px)}'
 + '@keyframes calPulsaPend{0%,100%{box-shadow:0 0 0 0 rgba(217,119,6,.55)}50%{box-shadow:0 0 0 6px rgba(217,119,6,0)}}'
 + '.cal-foco-pend{background:rgba(217,119,6,.22) !important;border-color:#d97706 !important;animation:calPulsaPend 1.5s ease-in-out infinite}'
 + '@keyframes calPulsaConc{0%,100%{box-shadow:0 0 0 0 rgba(5,150,105,.55)}50%{box-shadow:0 0 0 6px rgba(5,150,105,0)}}'
 + '.cal-foco-conc{background:rgba(5,150,105,.22) !important;border-color:#059669 !important;animation:calPulsaConc 1.5s ease-in-out infinite}'
 + '@keyframes calPulsaCanc{0%,100%{box-shadow:0 0 0 0 rgba(100,116,139,.55)}50%{box-shadow:0 0 0 6px rgba(100,116,139,0)}}'
 + '.cal-foco-canc{background:rgba(100,116,139,.22) !important;border-color:#64748b !important;animation:calPulsaCanc 1.5s ease-in-out infinite}'
 + '.cal-foco-todos{background:rgba(37,99,235,.18) !important;border-color:#2563eb !important;animation:calPulsaConc 1.6s ease-in-out infinite}'
 + '.gst-check-janela{}';
 document.head.appendChild(st);
}

function calGarantirEstilosCarga() {
 if (document.getElementById('cal-estilos-carga')) return;
 const st = document.createElement('style');
 st.id = 'cal-estilos-carga';
 st.textContent = '.cal-carga-1{background:rgba(250,204,21,.38) !important;border-color:#eab308 !important}'
 + '.cal-carga-2{background:rgba(249,115,22,.38) !important;border-color:#f97316 !important}'
 + '.cal-carga-3{background:rgba(220,38,38,.40) !important;border-color:#dc2626 !important}'
 + '.cal-badge-cont{background:rgba(15,23,42,.12);color:inherit}'
 + '#cal-legenda{display:flex;flex-wrap:wrap;gap:10px;font-size:12px;color:var(--muted);margin:0 0 8px}'
 + '#cal-legenda span{display:inline-flex;align-items:center;gap:5px}'
 + '#cal-legenda i{width:12px;height:12px;border-radius:4px;display:inline-block}'
 + '#cal-legenda .lg-1{background:#facc15}#cal-legenda .lg-2{background:#f97316}#cal-legenda .lg-3{background:#dc2626}';
 document.head.appendChild(st);
}

/* =====================================================================
   EXTRAS v88 — janela de status do dashboard, Editor de PDF, estilos
   ===================================================================== */
function appCores() {
  return { bg: 'var(--surface)', fg: 'var(--ink)', ln: 'var(--line)', mt: 'var(--muted)' };
}

function appEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}

function appBRL(v) { return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ','); }

function appGarantirEstilosExtra() {
  if (!document.head || document.getElementById('app-estilos-extra')) return;
  const st = document.createElement('style');
  st.id = 'app-estilos-extra';
  st.textContent = `
.dash-st{cursor:pointer;transition:transform .15s ease,box-shadow .15s ease}
.dash-st:active{transform:scale(.96)}
.dash-st:hover{box-shadow:0 6px 18px rgba(15,23,42,.12)}
/* Clientes centralizados no celular */
@media (max-width:600px){
 .cli-card{flex-direction:column !important;flex-wrap:nowrap !important;text-align:center;gap:8px;padding:14px 12px}
 .cli-info{width:100%;align-items:center}
 .cli-info .sv-sub{white-space:normal;text-align:center}
 .cli-info b{max-width:100%}
 .cli-acoes{width:100% !important;justify-content:center !important}
 .cli-acoes .sv-btn{width:44px;height:44px}
 #listaClientes,#cliBarra{max-width:520px;margin-left:auto;margin-right:auto}
}
/* Janela de status */
.st-item{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;padding:12px;margin-bottom:8px;border-radius:12px;background:transparent;border:1px solid var(--line)}
/* Editor de PDF */
.pe-tabs{display:none;gap:8px;margin:10px 0}
.pe-tabs button{flex:1;padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700}
.pe-tabs button.ativo{background:#dc2626;border-color:#dc2626;color:#fff}
.pe-grid{display:grid;grid-template-columns:minmax(300px,430px) 1fr;gap:16px;align-items:start;margin-top:12px}
.pe-prev-col{position:sticky;top:76px}
.pe-sec{background:var(--surface);border:1px solid var(--line);border-radius:14px;margin-bottom:10px;color:var(--ink)}
.pe-sec summary{padding:12px 14px;font-weight:700;cursor:pointer;list-style:none}
.pe-sec summary::-webkit-details-marker{display:none}
.pe-sec-body{padding:0 14px 14px;display:grid;gap:8px}
.pe-lab{font-size:12px;color:var(--muted);display:block;margin-bottom:3px}
.pe-in{width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg-2);color:var(--ink);font-size:14px;font-family:inherit}
.pe-in[type=color]{padding:2px;height:40px}
.pe-in[type=checkbox]{width:18px;height:18px;padding:0}
.pe-chk{display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer}
.pe-item{display:grid;grid-template-columns:1fr 100px 34px;gap:6px;align-items:center}
.pe-x{border:none;background:transparent;color:#dc2626;font-size:18px;padding:4px}
.pe-btn{padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg-2);color:var(--ink);font-weight:700;font-size:14px;width:100%}
.pe-btn-red{background:#dc2626;border-color:#dc2626;color:#fff}
.pe-soma{font-size:13px;color:var(--muted);text-align:right}
#pe-prev-wrap{position:relative;overflow:hidden;background:#cbd5e1;border-radius:12px;width:100%;min-height:200px}
.pe-papel{position:absolute;top:0;left:0;width:794px;min-height:1123px;background:#fff;color:#000;padding:57px;box-sizing:border-box;font-family:Helvetica,Arial,sans-serif;transform-origin:top left;line-height:1.35}
.pe-papel *{box-sizing:border-box}
@media (max-width:900px){
 .pe-tabs{display:flex}
 .pe-grid{grid-template-columns:1fr}
 .pe-prev-col{position:static}
 .pe-grid:not(.show-pv) .pe-prev-col{display:none}
 .pe-grid.show-pv .pe-form-col{display:none}
}
`;
  document.head.appendChild(st);
}

function gstGarantirEstilosOrg() {
  if (!document.head || document.getElementById('gst-estilos-org')) return;
  const st = document.createElement('style');
  st.id = 'gst-estilos-org';
  st.textContent = '.gst-topo{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.gst-topo h2{margin:0}'
    + '.gst-mes{display:flex;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap}'
    + '.gst-mes input{flex:1;min-width:130px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-align:center;font-weight:700;font-size:15px}'
    + '.gst-mes-btn{width:42px;height:42px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:22px;line-height:1}'
    + '.gst-mes-cont{width:100%;text-align:center;font-size:12.5px;color:var(--muted)}'
    + '#lista-gastos-oficina{margin-bottom:20px}'
    + '#gst-form-fundo.aberto{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2990}'
    + '#gst-form-card.aberto{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 24px));max-height:88vh;overflow:auto;z-index:3000;background:var(--surface);color:var(--ink);border-radius:18px;padding:18px 16px;box-shadow:0 20px 60px rgba(0,0,0,.35)}'
    + '.gst-form-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;font-size:17px}'
    + '.gst-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.gst-form-grid .full{grid-column:1/-1}'
    + '.gst-in{width:100%;padding:11px;border:1px solid var(--line);border-radius:10px;font-size:14px;background:var(--bg-2);color:var(--ink)}'
    + '.gst-lab{font-size:12px;color:var(--muted);display:block;margin-bottom:3px}'
    + '.gst-form-btns{display:flex;flex-wrap:wrap;gap:8px}.gst-form-btns .gst-check{flex:0 0 100%;margin:0 0 4px}'
    + '@media (max-width:480px){.gst-form-grid{grid-template-columns:1fr}.gst-resumo{grid-template-columns:1fr 1fr}.gst-resumo div:first-child{grid-column:1/-1}}';
  document.head.appendChild(st);
}

function hdrAppVisivel() {
  var app = document.getElementById('appContainer');
  if (!app) return false;
  try { return getComputedStyle(app).display !== 'none'; } catch (e) { return false; }
}

function hdrAtualizarBotoes() {
  if (!document.body) return;
  var h = document.querySelector('header');
  if (h && !document.getElementById('btnBarraOcultar')) {
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'btnBarraOcultar'; b.textContent = '▲';
    b.title = 'Ocultar a barra do topo'; b.setAttribute('aria-label', 'Ocultar a barra do topo');
    b.onclick = function () { hdrDefinir(true); };
    h.appendChild(b);
  }
  var m = document.getElementById('btnBarraMostrar');
  if (!m) {
    m = document.createElement('button');
    m.type = 'button'; m.id = 'btnBarraMostrar'; m.textContent = '▼ Barra';
    m.title = 'Mostrar a barra do topo'; m.setAttribute('aria-label', 'Mostrar a barra do topo');
    m.onclick = function () { hdrDefinir(false); };
    m.style.display = 'none';
    document.body.appendChild(m);
  }
  var oculto = document.documentElement.classList.contains('hdr-oculto');
  m.style.display = (oculto && hdrAppVisivel()) ? 'block' : 'none';
}

function hdrDefinir(oculto) {
  document.documentElement.classList.toggle('hdr-oculto', !!oculto);
  try { localStorage.setItem('aldineicar_hdr_oculto', oculto ? '1' : '0'); } catch (e) {}
  hdrAtualizarBotoes();
  try { window.dispatchEvent(new Event('resize')); } catch (e) {}
}

function v94Estilos() {
  if (!document.head || document.getElementById('estilos-v94')) return;
  var st = document.createElement('style');
  st.id = 'estilos-v94';
  st.textContent = `
/* ---------- barra do topo recolhível ---------- */
html.hdr-oculto { --header-h: 0px; }
html.hdr-oculto header, html.hdr-oculto body #appContainer > header { display: none !important; }
#btnBarraOcultar { flex: 0 0 auto; margin-left: 8px; width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.08); color: #fff; font-size: 13px; line-height: 1; cursor: pointer; }
#btnBarraMostrar { position: fixed; top: 6px; right: 8px; z-index: 190; padding: 7px 14px; border-radius: 999px; border: 1px solid rgba(255,255,255,.25); background: #12151a; color: #fff; font-size: 12px; font-weight: 700; box-shadow: 0 4px 14px rgba(0,0,0,.35); cursor: pointer; }
html.hdr-oculto .pe-prev-col { top: 12px; }

/* ---------- agenda: calendário que não estoura no celular ---------- */
.cal-wrap { max-width: 100%; overflow: hidden; }
#aba-agenda { max-width: 100%; overflow-x: hidden; }
.cal-grid, #cal-grid, .cal-weekdays { grid-template-columns: repeat(7, minmax(0, 1fr)) !important; }
.cal-cell { min-width: 0; max-width: 100%; overflow: hidden; }
.cal-cell-body { min-width: 0; }
@media (max-width: 700px) {
  .cal-grid, #cal-grid, .cal-weekdays { gap: 3px !important; }
  .cal-weekdays span { font-size: 9px !important; padding: 4px 0 !important; }
  .cal-cell { min-height: 54px !important; padding: 3px !important; border-radius: 8px !important; }
  .cal-cell-empty { min-height: 54px !important; }
  .cal-num { font-size: 11px !important; }
  .cal-cell-hoje .cal-num { width: 18px !important; height: 18px !important; font-size: 10px !important; }
  .cal-cell-body { flex-direction: column !important; flex-wrap: nowrap !important; align-items: stretch !important; gap: 2px !important; }
  .cal-nome-evt { display: none !important; }
  .cal-badge { font-size: 0 !important; line-height: 0 !important; padding: 0 !important; width: 100%; height: 5px; border-radius: 3px; display: block; }
  .cal-badge-pend { background: #f59e0b !important; }
  .cal-badge-conc { background: #10b981 !important; }
  .cal-badge-canc { background: #94a3b8 !important; }
  .cal-badge-cont { background: #64748b !important; }
  .cal-resumo-grid { display: flex !important; overflow-x: auto; gap: 8px; padding-bottom: 6px; -webkit-overflow-scrolling: touch; scrollbar-width: thin; }
  .cal-resumo-grid .cal-kpi { flex: 0 0 auto; min-width: 104px; }
  #cal-legenda { gap: 8px; font-size: 11px; }
}

/* ---------- Editor de PDF: seções em abas rolantes ---------- */
.pe-chips-wrap { position: sticky; top: 0; z-index: 4; background: var(--bg); padding: 2px 0 6px; margin: 0 0 8px; }
.pe-chips { margin: 0 !important; padding-bottom: 4px !important; }
.pe-painel { display: none; }
.pe-painel.ativo { display: block; }
.pe-ptit { font-size: 17px; margin: 4px 0 2px; color: var(--ink); }
.pe-ajuda { font-size: 13px; color: var(--muted); margin: 0 0 10px; }
.pe-painel .pe-sec-body { display: grid; gap: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 14px; margin-bottom: 12px; }

/* ---------- modo escuro: camada de segurança ---------- */
html[data-theme="dark"] input:not([type="checkbox"]):not([type="radio"]):not([type="color"]):not([type="range"]),
html[data-theme="dark"] select, html[data-theme="dark"] textarea { background-color: var(--bg-2) !important; color: var(--ink) !important; border-color: var(--line) !important; color-scheme: dark; }
html[data-theme="dark"] ::placeholder { color: var(--muted-2) !important; opacity: 1; }
html[data-theme="dark"] select option { background: #1a1e25; color: #f4f5f7; }
html[data-theme="dark"] :is([style*="background:white"], [style*="background: white"], [style*="background:#fff"], [style*="background: #fff"], [style*="background:#f1f5f9"], [style*="background: #f1f5f9"], [style*="background:#f8fafc"], [style*="background: #f8fafc"]):not([style*="#ffd"]):not([style*="#fff5"]):not([style*="#fff1"]):not(.pe-papel *) { background: var(--surface) !important; color: var(--ink) !important; }
html[data-theme="dark"] :is([style*="#fff5f5"], [style*="#fef2f2"], [style*="#fee2e2"]):not(.pe-papel *) { background: rgba(239, 68, 68, .16) !important; }
html[data-theme="dark"] :is([style*="color:#1e293b"], [style*="color:#0f172a"], [style*="color:#334155"], [style*="color:#333"], [style*="color:#111"], [style*="color: #1e293b"], [style*="color: #0f172a"], [style*="color: #333"], [style*="color: #111"]):not([style*="#ffd"]):not(.pe-papel *) { color: var(--ink) !important; }
html[data-theme="dark"] :is([style*="color:#475569"], [style*="color:#64748b"], [style*="color:#555"], [style*="color:#666"], [style*="color:#777"], [style*="color:#888"], [style*="color: #475569"], [style*="color: #64748b"], [style*="color: #666"], [style*="color: #888"]):not(.pe-papel *) { color: var(--muted) !important; }
html[data-theme="dark"] :is([style*="solid #e2e8f0"], [style*="solid #cbd5e1"], [style*="solid #ccc"], [style*="solid #ddd"], [style*="solid #fecdd3"]):not(.pe-papel *) { border-color: var(--line) !important; }
html[data-theme="dark"] .cal-weekdays span { color: var(--muted) !important; }
html[data-theme="dark"] .cal-badge-conc { background: rgba(16, 185, 129, .22); color: #6ee7b7; }
html[data-theme="dark"] .cal-badge-canc { background: rgba(239, 68, 68, .22); color: #fca5a5; }
html[data-theme="dark"] .cal-badge-pend { background: rgba(245, 158, 11, .22); color: #fcd34d; }
html[data-theme="dark"] .cal-nome-evt { background: rgba(124, 58, 237, .25); color: #c4b5fd; }
@media (max-width: 700px) {
  html[data-theme="dark"] .cal-badge-pend { background: #f59e0b !important; }
  html[data-theme="dark"] .cal-badge-conc { background: #10b981 !important; }
  html[data-theme="dark"] .cal-badge-canc { background: #94a3b8 !important; }
}
/* cores de carga e destaque do calendário vencem a regra antiga com #cal-grid */
html[data-theme="dark"] #cal-grid .cal-cell.cal-carga-1 { background: rgba(250, 204, 21, .34) !important; border-color: #eab308 !important; }
html[data-theme="dark"] #cal-grid .cal-cell.cal-carga-2 { background: rgba(249, 115, 22, .38) !important; border-color: #f97316 !important; }
html[data-theme="dark"] #cal-grid .cal-cell.cal-carga-3 { background: rgba(239, 68, 68, .42) !important; border-color: #ef4444 !important; }
html[data-theme="dark"] #cal-grid .cal-cell.cal-foco-pend { background: rgba(245, 158, 11, .42) !important; border-color: #f59e0b !important; }
html[data-theme="dark"] #cal-grid .cal-cell.cal-foco-conc { background: rgba(16, 185, 129, .40) !important; border-color: #10b981 !important; }
html[data-theme="dark"] #cal-grid .cal-cell.cal-foco-canc { background: rgba(148, 163, 184, .38) !important; border-color: #94a3b8 !important; }
html[data-theme="dark"] #cal-grid .cal-cell.cal-foco-todos { background: rgba(59, 130, 246, .36) !important; border-color: #3b82f6 !important; }
html[data-theme="dark"] #cal-grid .cal-cell.cal-cell-sel { border-color: #f87171 !important; box-shadow: 0 0 0 2px rgba(248, 113, 113, .35) !important; }
/* a folha do PDF continua branca com texto escuro, mesmo no modo escuro */
html[data-theme="dark"] .pe-papel { background: #ffffff !important; color: #000000 !important; }
html[data-theme="dark"] .pe-papel td { color: #000000 !important; }
html[data-theme="dark"] .pe-papel th { color: #ffffff !important; }
html[data-theme="dark"] .pe-papel img { background: #ffffff; }
html[data-theme="dark"] .pe-chips-wrap { background: var(--bg); }
html[data-theme="dark"] .pe-painel .pe-sec-body { background: var(--surface); border-color: var(--line); }
html[data-theme="dark"] .pe-ptit { color: var(--ink); }
html[data-theme="dark"] .pe-ajuda { color: var(--muted); }
`;
  document.head.appendChild(st);
}

/* exportações globais */
window.alternarTemaApp = alternarTemaApp;
window.definirTemaApp = definirTemaApp;
window.aplicarTema = aplicarTema;
window.corrigirPainelResumoEscuro = corrigirPainelResumoEscuro;
window.corrigirBotoesTemaEscuro = corrigirBotoesTemaEscuro;
window.corrigirCalendarioEscuro = corrigirCalendarioEscuro;
window.corrigirVitrineEscuro = corrigirVitrineEscuro;
window.forcarLegibilidadeEscuro = forcarLegibilidadeEscuro;
window.svGarantirEstilos = svGarantirEstilos;
window.calGarantirEstilosCarga = calGarantirEstilosCarga;
window.hdrDefinir = hdrDefinir;
