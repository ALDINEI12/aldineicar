/* ======================================================================
   Inicialização — Utilitários gerais (carregar libs, formatação, toasts, modais base)
   (instruções executadas na ordem original do script)
   ====================================================================== */

const supabaseUrl = 'https://nhqipyzikujszddoxlir.supabase.co';

const supabaseKey = 'sb_publishable_PRTUmHIzf0pbq09qn9RwvQ_DZQowl4D';

let supabaseClient = null;

try {
 if (typeof supabase !== 'undefined' && supabase.createClient) {
 supabaseClient = supabase.createClient(supabaseUrl, supabaseKey, {
 auth: {
 detectSessionInUrl: true,
 persistSession: true,
 autoRefreshToken: true,
 flowType: 'implicit'
 }
 });
 } else {
 console.error('Supabase SDK não carregou. Verifique a conexão com a internet/CDN.');
 }
 } catch (e) {
 console.error('Erro ao iniciar Supabase:', e);
 }

window.__pendenteRecuperacaoSenha = false;

(function detectarRecuperacaoCedo() {
  try {
    var u = new URL(window.location.href);
    var h = window.location.hash || '';
    if (u.searchParams.get('recuperar') === '1'
      || u.searchParams.get('type') === 'recovery'
      || u.searchParams.get('token_hash')
      || h.indexOf('type=recovery') >= 0
      || (h.indexOf('access_token') >= 0 && h.indexOf('type=recovery') >= 0)
      || h.indexOf('type=recovery') >= 0) {
      window.__pendenteRecuperacaoSenha = true;
    }
    // recovery token in hash type=
    if (h.indexOf('type=recovery') >= 0) window.__pendenteRecuperacaoSenha = true;
  } catch (e) {}
})();

const TAXA_CADASTRO = {
 ativo: true,
 valor: 15,
 metodo: 'mercadopago',
 descricao: 'Plano mensal ALDINEICAR (R$ 15/mês)',

mercadoPago: {
    accessToken: '',
    publicKey: 'APP_USR-b5678a25-4640-41a8-815d-aae44a6391bc',

    sandbox: false,   // ← força PRODUÇÃO no front
    preferenceProxyUrl: 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/mp-criar-preferencia',
    statusProxyUrl: 'https://nhqipyzikujszddoxlir.supabase.co/functions/v1/mp-status-pagamento'
},

 pixChave: '59907544000184',
 pixNome: 'ALDINEI BATISTA ROCHA FILHO',
 pixCidade: 'SATIRO DIAS'
};

let __signupPendente = null;

const SIGNUP_PENDING_KEY = 'aldineicar_signup_pendente';

const LIB_CDN = {
 jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
 chartjs: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
 qrcode: 'https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js'
};

const __libLoadPromises = {};

const formatarData = (dataStr) => {
 if (!dataStr) return '--/--/----';

 return dataStr;
};

let usuarioAtualId = null;

let materiais = [];

let historico = [];

let clientes = [];

let maoObraItens = [];

let gastosOficina = [];

let dadosOficina = {
 nome: 'ALDINEICAR',
 cnpj: '',
 end: '',
 cep: '',
 fone: '',
 email: '',
 pix: '11684388538',
 logoBase64: '',
 profissao: 'pintor',
 whatsapp: '',
 instagram: '',
 maps_url: '',
 servicos_vitrine: [],
 servicos_vitrine: []
 };

let categoriaAtual = 'Todos';

let categoriaLojaAtual = 'Todos';

let produtosLoja = [];

let acaoConfirmada = null;

let fotosOrcamentoAtual = [];

const HISTORICO_PAGE_SIZE = 25;

let historicoLimiteExibicao = HISTORICO_PAGE_SIZE;

let fotosAgendamentoCliente = [];

const MAX_FOTOS_SERVICO = 4;

const configuracoesProfissoes = {
 pintor: {
 nome: "Pintura Automotiva",
 labelSecao: "VEÍCULO",
 categorias: ['Todos', 'Primer', 'Tintas', 'Verniz', 'Massa', 'Thinner', 'Acessórios'],
 materiais: [
 {nome:'Primer PU',valor:25,qtd:0,cat:'Primer'},
 {nome:'Verniz PU',valor:65,qtd:0,cat:'Verniz'},
 {nome:'Massa Poliéster',valor:30,qtd:0,cat:'Massa'},
 {nome:'Preto Ninja',valor:55,qtd:0,cat:'Tintas'}
 ]
 },
 mecanico: {
 nome: "Mecânica Geral",
 labelSecao: "VEÍCULO",
 categorias: ['Todos', 'Óleos/Fluidos', 'Filtros', 'Suspensão', 'Freios', 'Motor', 'Peças'],
 materiais: [
 {nome:'Óleo Motor 5W30 (Litro)',valor:45,qtd:0,cat:'Óleos/Fluidos'},
 {nome:'Filtro de Óleo',valor:35,qtd:0,cat:'Filtros'},
 {nome:'Jogo de Pastilhas de Freio',valor:120,qtd:0,cat:'Freios'},
 {nome:'Vela de Ignição',valor:25,qtd:0,cat:'Motor'}
 ]
 },
 eletricista: {
 nome: "Elétrica Profissional",
 labelSecao: "EQUIPAMENTO",
 categorias: ['Todos', 'Fiação', 'Fusíveis/Relés', 'Iluminação', 'Conectores', 'Isolantes'],
 materiais: [
 {nome:'Fita Isolante 20m',valor:12,qtd:0,cat:'Isolantes'},
 {nome:'Fusível Lâmina 10A',valor:1.50,qtd:0,cat:'Fusíveis/Relés'},
 {nome:'Relé Auxiliar 4 Pinos',valor:22,qtd:0,cat:'Fusíveis/Relés'},
 {nome:'Fio Flexível 2.5mm (Metro)',valor:4,qtd:0,cat:'Fiação'},
 {nome:'Lâmpada H7 Halógena',valor:35,qtd:0,cat:'Iluminação'}
 ]
 },
 leiloeiro: {
 nome: "Comprador de leilão",
 labelSecao: "LOTE",
 categorias: ['Todos'],
 materiais: [],
 categorias: ['Todos'],
 materiais: []
 },
 funileiro: {
 nome: "Funilaria e Chaparia",
 labelSecao: "VEÍCULO",
 categorias: ['Todos', 'Chaparia', 'Solda', 'Abrasivos', 'Massas', 'Ferramentas'],
 materiais: [
 {nome:'Chapa de Aço Galv.',valor:80,qtd:0,cat:'Chaparia'},
 {nome:'Arame p/ Solda MIG (Kg)',valor:45,qtd:0,cat:'Solda'},
 {nome:'Disco de Corte 4.5',valor:7,qtd:0,cat:'Abrasivos'},
 {nome:'Massa Plástica',valor:18,qtd:0,cat:'Massas'}
 ]
 }
 };

const materiaisPadrao = [
 {nome:'Primer PU',valor:25,qtd:0,cat:'Primer'},
 {nome:'Verniz PU',valor:65,qtd:0,cat:'Verniz'},
 {nome:'Massa Poliéster',valor:30,qtd:0,cat:'Massa'},
 {nome:'Preto Ninja',valor:55,qtd:0,cat:'Tintas'}
 ];

