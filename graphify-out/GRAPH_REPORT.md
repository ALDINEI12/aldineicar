# Graph Report - site  (2026-12-29)

## Corpus Check
- 134 files · ~113,038 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 990 nodes · 1866 edges · 72 communities (37 shown, 35 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- eletrica.js
- agenda.js
- 97-novo-layout.js
- 34-tema.js
- vitrine.js
- dashboard.js
- loja.js
- editor-pdf.js
- eletrica-projetos.js
- fotos.js
- funcoes-duplicadas-removidas.js
- build.mjs
- tema.js
- gastos.js
- balcao.js
- cadastro.js
- 31-editor-pdf.js
- orcamento.js
- revisoes.js
- historico.js
- autenticacao.js
- notificacoes.js
- 01-utilitarios.js
- pix.js
- utilitarios.js
- clientes.js
- manifest.json
- oficina.js
- index.ts
- admin.js
- 20-vitrine.js
- combustivel.js
- dados.js
- assinatura.js
- mercadopago.js
- vendas.js
- vercel.json
- navegacao.js
- construirDocumentoPDF
- 00b-eventos.js
- auth.js
- 12-dashboard.js
- 14-vitrine.js
- 30-dashboard.js
- 02-dados.js
- 17-loja.js
- 21-dashboard.js

## God Nodes (most connected - your core abstractions)
1. `eleDesenhar()` - 22 edges
2. `eleMudou()` - 19 edges
3. `renderGastosOficina()` - 17 edges
4. `renderAgenda()` - 14 edges
5. `ele3DAtualizar()` - 13 edges
6. `pdfEdPreview()` - 13 edges
7. `renderHistorico()` - 13 edges
8. `calcularDadosPorPeriodo()` - 11 edges
9. `ele3D()` - 11 edges
10. `eleComando()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `bind()` --indirect_call--> `corrigirCalendarioEscuro()`  [INFERRED]
  src/js/boot/29-tema.js → src/js/modulos/tema.js

## Import Cycles
- None detected.

## Communities (72 total, 35 thin omitted)

### Community 0 - "eletrica.js"
Cohesion: 0.05
Nodes (91): ele3D(), ele3DAcao(), ele3DArrasta(), ele3DAtualizar(), ele3DCard(), ele3DDentro(), ele3DPainel(), ele3DSalvar() (+83 more)

### Community 1 - "agenda.js"
Cohesion: 0.06
Nodes (79): abrirMiniOrcamentosAgenda(), abrirModalNovoAgendamento(), agdAtivo(), agdAvisoCarga(), _agdDataHora(), agdDias(), agdGarantirCampoDuracao(), _agendamentoEHoje() (+71 more)

### Community 2 - "97-novo-layout.js"
Cohesion: 0.43
Nodes (4): inicio(), login(), montar(), passos()

### Community 3 - "34-tema.js"
Cohesion: 0.08
Nodes (56): add(), agregados(), atualizar(), bolhas(), calc(), campo(), capa(), card() (+48 more)

### Community 6 - "vitrine.js"
Cohesion: 0.07
Nodes (49): abrirFormServico(), abrirModalOrcamentoCliente(), abrirVitrinePublica(), adicionarServicoVitrine(), agendarServicoVitrine(), alternarVitrineAberta(), aplicarContatosVitrinePublica(), aplicarTextosVitrinePublica() (+41 more)

### Community 12 - "dashboard.js"
Cohesion: 0.09
Nodes (35): abrirJanelaStatusDash(), abrirResumoFinanceiroToast(), atualizarDashMobileUI(), _isoAddDays(), _nomeDiaSemana(), _tituloAgenda(), atualizarSubtelaResumoFinanceiro(), calcularDadosPorPeriodo() (+27 more)

### Community 13 - "loja.js"
Cohesion: 0.11
Nodes (33): atualizarUIStatusLojaPix(), cadastrarProdutoLoja(), carregarLojaVendaPendente(), carregarProdutosDaLoja(), carregarProdutosLoja(), confirmarPendentesLojaPix(), confirmarVendaLojaMP(), deletarProduto() (+25 more)

### Community 17 - "editor-pdf.js"
Cohesion: 0.15
Nodes (33): pdfEdAba(), pdfEdAbrir(), pdfEdAddItem(), pdfEdBaixar(), pdfEdBaixarSeguro(), pdfEdCarregarFonte(), pdfEdCfgKey(), pdfEdChavePix() (+25 more)

### Community 19 - "eletrica-projetos.js"
Cohesion: 0.12
Nodes (30): abrirEletrica(), ELE_STATUS, ELE_STATUS_COR, eleAvisos(), eleAvisosCard(), eleBanco, eleChaveP(), eleEtiquetas() (+22 more)

### Community 20 - "fotos.js"
Cohesion: 0.14
Nodes (32): abrirLightboxFoto(), adicionarFotosArquivos(), apagarFotoStorageSeExistir(), aplicarPreviewFotoServico(), dataUrlParaBlob(), extensaoMime(), extrairPathStorage(), fecharLightboxFoto() (+24 more)

### Community 28 - "funcoes-duplicadas-removidas.js"
Cohesion: 0.09
Nodes (10): alternarVitrineAberta(), cadastrarProdutoLoja(), carregarProdutosLoja(), fecharModal(), fecharModalEspecifico(), fecharModalProduto(), filtrarProdutosLoja(), renderizarProdutosLoja() (+2 more)

### Community 29 - "build.mjs"
Cohesion: 0.09
Nodes (20): assets, css(), DEBUG, escrever(), html, incluir(), juntoJs, ler() (+12 more)

### Community 30 - "tema.js"
Cohesion: 0.10
Nodes (15): bind(), alternarTemaApp(), aplicarTema(), appGarantirEstilosExtra(), corrigirBotoesTemaEscuro(), corrigirCalendarioEscuro(), corrigirVitrineEscuro(), definirTemaApp() (+7 more)

### Community 31 - "gastos.js"
Cohesion: 0.18
Nodes (25): cancelarEdicaoGasto(), gstAbrirForm(), gstAdicionarPadrao(), gstCartao(), gstConfirmarNova(), gstCriarModelo(), gstEstaPago(), gstFecharForm() (+17 more)

### Community 36 - "balcao.js"
Cohesion: 0.17
Nodes (25): abrirNovaVenda(), abrirReciboVenda(), ajustarEstoque(), alterarHistorico(), balcaoCarrinho, balcaoItens(), balcaoLinhas(), balcaoProdutos (+17 more)

### Community 37 - "cadastro.js"
Cohesion: 0.20
Nodes (23): atualizarUITaxaCadastro(), buscarPagamentoMercadoPagoPorReferencia(), cadastroIrParaCriarConta(), carregarSignupPendente(), confirmarPagamentoECriarConta(), criarPreferenciaMercadoPago(), escolherInitPointMercadoPago(), handleSignup() (+15 more)

### Community 40 - "31-editor-pdf.js"
Cohesion: 0.18
Nodes (20): addEccAndInterleave(), alignPos(), applyMask(), criar(), dataURL(), drawCodewords(), drawFormat(), formatBitsValue() (+12 more)

### Community 41 - "orcamento.js"
Cohesion: 0.14
Nodes (14): atualizarFolha(), atualizarResumo(), carregarParaEditar(), compartilharListaMateriais(), deletarMaterial(), editarMaterial(), filtrarCategoria(), limparResumo() (+6 more)

### Community 42 - "revisoes.js"
Cohesion: 0.21
Nodes (22): abrirRevisoes(), desenharListaRevisoes(), desenharRevisoes(), REV_SERVICOS, revAvisar(), revCaixa(), revDataBR(), revDias() (+14 more)

### Community 52 - "historico.js"
Cohesion: 0.22
Nodes (16): carregarMaisHistorico(), deletarHistorico(), renderHistorico(), SV_CORES, svAbrir(), svAvancar(), svBarraEtapas(), svData() (+8 more)

### Community 57 - "autenticacao.js"
Cohesion: 0.18
Nodes (12): abrirEsqueciSenha(), ativarMenuAdminSePermitido(), handleLogin(), isEmailAdmin(), lerErroAuthNaUrl(), mostrarTelaEsqueciSenha(), mostrarTelaNovaSenha(), mostrarTelaRecuperacaoSenha() (+4 more)

### Community 58 - "notificacoes.js"
Cohesion: 0.28
Nodes (16): alternarNotificacoes(), atualizarBotaoNotifUI(), coletarIdsNotificaveis(), copiarWebhookInfo(), dispararNotificacaoBrowser(), iniciarMonitorNotificacoes(), iniciarRealtimeWebhook(), notificacoesAtivas() (+8 more)

### Community 61 - "01-utilitarios.js"
Cohesion: 0.12
Nodes (14): clientes, configuracoesProfissoes, dadosOficina, fotosAgendamentoCliente, fotosOrcamentoAtual, gastosOficina, historico, LIB_CDN (+6 more)

### Community 66 - "pix.js"
Cohesion: 0.20
Nodes (10): desenharQrSimples(), gerarPayloadPix(), gerarPayloadPixSimples(), gerarPixSimplesERegistrar(), pixCampo(), pixCRC16(), pixMontarPayload(), pixTexto() (+2 more)

### Community 70 - "utilitarios.js"
Cohesion: 0.22
Nodes (10): abrirConfirmacao(), animAbrirModal(), animFecharModal(), carregarScriptOnce(), confirmarAcaoExclusao(), ensureChartJS(), ensureQRCode(), fecharConfirmacao() (+2 more)

### Community 77 - "clientes.js"
Cohesion: 0.26
Nodes (8): cliAbrir(), cliAvatar(), cliFicha(), cliServicos(), cliVoltar(), deletarCliente(), normalizarCidadePasta(), renderClientes()

### Community 78 - "manifest.json"
Cohesion: 0.15
Nodes (12): background_color, description, display, icons, id, lang, name, orientation (+4 more)

### Community 82 - "oficina.js"
Cohesion: 0.33
Nodes (11): abrirModalOficina(), atualizarInputsOficina(), atualizarLogoHeader(), cfgAbrir(), cfgAtualizar(), cfgIniciar(), cfgPendencias(), cfgValor() (+3 more)

### Community 85 - "index.ts"
Cohesion: 0.22
Nodes (7): consultarFipe(), FERR_FIPE, FERR_WEB, fj(), LIMITE_DIARIO, norm(), PERMITIDAS

### Community 86 - "admin.js"
Cohesion: 0.29
Nodes (7): adminAcaoConta(), adminFiltrarLista(), adminLimparStorageUsuario(), adminRenderLista(), adminToggleManutencao(), carregarPainelAdmin(), carregarStorageAdmin()

### Community 92 - "20-vitrine.js"
Cohesion: 0.36
Nodes (7): abaAtual(), bind(), bloqueadoPeloAlvo(), isMobile(), onCancel(), onEnd(), onStart()

### Community 100 - "combustivel.js"
Cohesion: 0.50
Nodes (8): cbDec(), cbExcluir(), cbLista(), cbNum(), cbResumo(), cbSalvar(), cbViagem(), desenharCombustivel()

### Community 101 - "dados.js"
Cohesion: 0.47
Nodes (7): atualizarStatusRedeVisual(), carregarDadosDoUsuario(), __flushSalvarNuvem(), prepararPayloadLocal(), salvarFallbackLocal(), salvarNoBanco(), salvarNoBancoAgora()

### Community 107 - "assinatura.js"
Cohesion: 0.52
Nodes (5): formatarDataBRISO(), garantirVencimentoInicial(), obterMetaUsuario(), processarRetornoAssinatura(), verificarAvisoAssinatura()

### Community 110 - "vendas.js"
Cohesion: 0.47
Nodes (3): confirmarPagamentoVenda(), deletarVendaPorIndice(), renderizarListaVendasExclusiva()

### Community 113 - "vercel.json"
Cohesion: 0.33
Nodes (5): buildCommand, headers, installCommand, outputDirectory, $schema

### Community 115 - "construirDocumentoPDF"
Cohesion: 0.70
Nodes (3): construirDocumentoPDF(), ensureJsPDF(), gerarPDFdoResumo()

## Knowledge Gaps
- **35 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hdrAtualizarBotoes()` connect `tema.js` to `34-tema.js`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `eletrica.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05307709906199954 - nodes in this community are weakly interconnected._
- **Why does `v94Estilos()` connect `tema.js` to `34-tema.js`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Should `agenda.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05847781369379959 - nodes in this community are weakly interconnected._
- **Should `34-tema.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07868852459016394 - nodes in this community are weakly interconnected._
- **Should `vitrine.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07402031930333818 - nodes in this community are weakly interconnected._
- **Should `dashboard.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09302325581395349 - nodes in this community are weakly interconnected._