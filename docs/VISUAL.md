# Visual "app de celular" (direção F)

Fica em `src/css/visual/` e vira um arquivo separado no build (`visual.<hash>.css`), carregado
**depois** do estilo e do tema. Para voltar ao visual anterior, apague a linha
`<link rel="stylesheet" href="{{CSS_VISUAL}}">` do `src/index.html` (e rode `npm run build`).

| Arquivo | O que faz |
|---|---|
| `01-tokens-app.css` | Cores claras suaves, cantos de 16px e sombras leves (só no modo claro). No celular, cabeçalho e barra inferior ficam claros; no computador o menu lateral continua escuro. |
| `02-cabecalho-e-barra-inferior.css` | Cabeçalho claro, busca arredondada, barra inferior com ícone de linha e item ativo em vermelho. Define também a classe `.ico` (ícones SVG). |
| `03-atalhos.css` | Os quatro botões grandes da tela inicial (Agenda, Orçamento, Clientes, Resultado). |

- **Modo escuro**: não foi alterado. Todas as regras de cor ficam em `html:not([data-theme="dark"])`.
- **Ícones**: SVGs de linha da biblioteca Tabler (licença MIT), embutidos no HTML. Para trocar um
  ícone, substitua o `<svg class="ico">` por outro; a cor vem do texto (`currentColor`).
- **Atalhos**: em `src/partials/abas/dashboard.html`, bloco `<div class="atalhos">`. Cada botão usa
  `data-acao="mostrarAba" data-args='["agenda"]'`; troque o nome da aba para mudar o destino.

## Ainda com o visual antigo (próximas etapas)
Tela de login, menu "Mais" (emojis), menu lateral do computador, e o interior das abas
(materiais, agenda, clientes, loja, vitrine, gastos...).
