/* ======================================================================
   Inicialização — Vitrine pública e modo cliente
   (instruções executadas na ordem original do script)
   ====================================================================== */

/* patch: carregarDadosOficinaVitrine usa Edge */
(function(){
  var orig = typeof carregarDadosOficinaVitrine === 'function' ? carregarDadosOficinaVitrine : null;
  window.carregarDadosOficinaVitrine = async function(idOficina) {
    try {
      var data = await buscarDadosVitrinePublica(idOficina);
      var of = data.dados_oficina || {};
      if (typeof aplicarContatosVitrinePublica === 'function') aplicarContatosVitrinePublica(of);
      if (typeof aplicarTextosVitrinePublica === 'function') aplicarTextosVitrinePublica(of);
      if (typeof renderServicosVitrinePublica === 'function') renderServicosVitrinePublica(of.servicos_vitrine || []);
      if (typeof preencherSelectServicosCliente === 'function') preencherSelectServicosCliente(of.servicos_vitrine || []);
      window.__dispClienteCache = of.disponibilidade || null;
      window.__oficinaVitrineCache = of;
      return of;
    } catch (e) {
      console.warn('[vitrine] edge falhou, fallback:', e);
      if (orig) return orig(idOficina);
      return {};
    }
  };
})();

(function(){
  var orig = typeof carregarProdutosVitrinePublica === 'function' ? carregarProdutosVitrinePublica : null;
  window.carregarProdutosVitrinePublica = async function(idOficina) {
    var containerVitrine = document.getElementById('vitrine-publica-cliente');
    var filtrosBox = document.getElementById('filtros-vitrine-publica');
    if (!containerVitrine) return;
    if (typeof idOficinaVitrinePublica !== 'undefined') idOficinaVitrinePublica = idOficina;
    containerVitrine.innerHTML = '<p style="color:#a1a1aa;grid-column:1/-1;text-align:center;padding:24px;">Carregando produtos...</p>';
    if (filtrosBox) filtrosBox.innerHTML = '';
    try {
      var data = await buscarDadosVitrinePublica(idOficina);
      var oficina = data.dados_oficina || {};
      if (typeof aplicarTextosVitrinePublica === 'function') aplicarTextosVitrinePublica(oficina);
      if (typeof aplicarContatosVitrinePublica === 'function') aplicarContatosVitrinePublica(oficina);
      if (oficina.vitrine_aberta === false) {
        if (typeof mostrarVitrinePublicaFechada === 'function') {
          mostrarVitrinePublicaFechada(oficina);
        }
        return;
      }
      if (typeof liberarVitrinePublicaUI === 'function') liberarVitrinePublicaUI();
      produtosVitrinePublicaCache = data.produtos || [];
      var cats = [];
      if (Array.isArray(oficina.categorias_loja)) cats = oficina.categorias_loja.slice();
      produtosVitrinePublicaCache.forEach(function(p) {
        var c = (p.categoria || 'Geral').trim();
        if (c && cats.indexOf(c) < 0) cats.push(c);
      });
      if (!cats.length) cats = ['Geral'];
      window.__catsVitrinePublica = cats;
      if (typeof renderFiltrosVitrinePublica === 'function') renderFiltrosVitrinePublica(cats);
      if (typeof renderVitrinePublicaFiltrada === 'function') renderVitrinePublicaFiltrada();
      if (typeof bindFiltrosVitrinePublica === 'function') bindFiltrosVitrinePublica();
    } catch (err) {
      console.error('Erro vitrine pública:', err);
      if (orig) return orig(idOficina);
      containerVitrine.innerHTML = '<p style="color:#e11d48;grid-column:1/-1;text-align:center;">Erro ao carregar produtos.</p>';
    }
  };
})();

(function(){
  var orig = typeof enviarOrcamentoCliente === 'function' ? enviarOrcamentoCliente : null;
  window.enviarOrcamentoCliente = async function() {
    var nome = (document.getElementById('cliOrcNome') && document.getElementById('cliOrcNome').value || '').trim();
    var telefone = (document.getElementById('cliOrcTelefone') && document.getElementById('cliOrcTelefone').value || '').trim();
    var veiculo = (document.getElementById('cliOrcVeiculo') && document.getElementById('cliOrcVeiculo').value || '').trim();
    var desc = (document.getElementById('cliOrcDescricao') && document.getElementById('cliOrcDescricao').value || '').trim();
    var dataAg = document.getElementById('cliOrcData') ? document.getElementById('cliOrcData').value : '';
    var horaAg = document.getElementById('cliOrcHora') ? document.getElementById('cliOrcHora').value : '';
    var selServ = document.getElementById('cliOrcServico');
    var servId = selServ ? selServ.value : '';
    var servOpt = selServ && selServ.selectedIndex >= 0 ? selServ.options[selServ.selectedIndex] : null;
    var servNome = servOpt ? (servOpt.getAttribute('data-nome') || '').trim() : '';
    var servPreco = servOpt ? parseFloat(servOpt.getAttribute('data-preco') || '0') : 0;
    if (!nome || !telefone) { alert('Preencha Nome e Telefone!'); return; }
    if ((!servId || servId === 'outro') && !desc) { alert('Selecione o tipo de serviço ou descreva o que precisa!'); return; }
    if (!dataAg || !horaAg) { alert('Escolha data e horário do agendamento!'); return; }
    if (!idOficinaDaLojaAtual) { alert('Identificador da oficina ausente.'); return; }
    try {
      var fotos = (typeof fotosAgendamentoCliente !== 'undefined' && fotosAgendamentoCliente.length) ? fotosAgendamentoCliente.slice() : [];
      await enviarAgendamentoPublicoEdge({
        office_id: idOficinaDaLojaAtual,
        nome: nome,
        telefone: telefone,
        veiculo: veiculo,
        descricao: desc,
        data: dataAg,
        hora: horaAg,
        servico_nome: (servNome && servId !== 'outro' ? servNome : (desc || servNome || 'Serviço')),
        servico_preco: servId && servId !== 'outro' ? servPreco : 0,
        fotos: fotos
      });
      alert('Agendamento enviado com sucesso! A oficina entrará em contato.');
      if (typeof fecharModalOrcamentoCliente === 'function') fecharModalOrcamentoCliente();
      if (document.getElementById('cliOrcNome')) document.getElementById('cliOrcNome').value = '';
      if (document.getElementById('cliOrcTelefone')) document.getElementById('cliOrcTelefone').value = '';
      if (document.getElementById('cliOrcVeiculo')) document.getElementById('cliOrcVeiculo').value = '';
      if (document.getElementById('cliOrcDescricao')) document.getElementById('cliOrcDescricao').value = '';
      if (typeof limparFotosAgendamento === 'function') limparFotosAgendamento();
    } catch (e) {
      console.error(e);
      alert('Não foi possível enviar o agendamento: ' + (e.message || e));
    }
  };
})();

/* ===== Auth extra: e-mail único, recuperar senha, admin ===== */
var AUTH_EMAIL_EXISTE_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/auth-email-existe';

var ADMIN_LISTAR_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/admin-listar-oficinas';

var ADMIN_ACAO_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/admin-acao-conta';

var ADMIN_SISTEMA_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/admin-sistema';

var ASSINATURA_PAGAR_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/assinatura-pagar';

var ASSINATURA_CONFIRMAR_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/assinatura-confirmar';

var ASSINATURA_VALOR_MENSAL = 15;

var ADMIN_STORAGE_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/admin-storage';

var LOJA_CRIAR_PREF_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/loja-criar-preferencia';

var LOJA_CONFIRMAR_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/loja-confirmar-venda';

var MP_OAUTH_INICIAR_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/mp-oauth-iniciar';

var MP_OAUTH_DESCONECTAR_URL = 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/mp-oauth-desconectar';

/** Coloque SEU e-mail de admin aqui (minúsculo). Também configure secret ADMIN_EMAILS no Supabase. */
var ADMIN_EMAILS_FRONT = ['nbdynei707@gmail.com'];

