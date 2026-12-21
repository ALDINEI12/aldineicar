# Visual "app de celular" (direção F)

Fica em `src/css/visual/` e vira um arquivo separado no build (`visual.<hash>.css`), carregado
**depois** do estilo e do tema. Para voltar ao visual anterior, apague a linha
`<link rel="stylesheet" href="{{CSS_VISUAL}}">` do `src/index.html` (e rode `npm run build`).

| Arquivo | O que faz |
|---|---|
| `01-tokens-app.css` | Cores claras suaves, cantos de 16px e sombras leves (só no modo claro). No celular, cabeçalho e barra inferior ficam claros; no computador o menu lateral continua escuro. |
| `02-cabecalho-e-barra-inferior.css` | Cabeçalho claro, busca arredondada, barra inferior com ícone de linha e item ativo em vermelho. Define também a classe `.ico` (ícones SVG). |
| `03-icones-e-atalhos.css` | Ícones de linha nos atalhos do dashboard (Resumo financeiro, + Agendamento, + Orçamento) e no menu lateral. |

- **Modo escuro**: não foi alterado. Todas as regras de cor ficam em `html:not([data-theme="dark"])`.
- **Ícones**: SVGs de linha da biblioteca Tabler (licença MIT), embutidos no HTML. Para trocar um
  ícone, substitua o `<svg class="ico">` por outro; a cor vem do texto (`currentColor`).
- **Atalhos**: são os botões `.dash-qa` que já existiam no dashboard; só trocaram os emojis por ícones.

## Agenda: cartão "Próximo atendimento" (ideia E)
- Fica no topo da aba Agenda (`<div id="agenda-proximo">` em `partials/abas/agenda.html`) e é desenhado por
  `renderProximoAtendimento()` em `js/modulos/agenda.js`; o estilo está em `css/visual/04-proximo-atendimento.css`.
- **Qual atendimento aparece:** se houver um "Em Execução", ele; senão o próximo da fila (até 30 min depois do
  horário ainda conta como "agora"). Concluídos, pagos e cancelados não entram.
- **Botão principal segue o status:** Agendado → *Confirmar*, Confirmado → *Iniciar*, Em Execução → *Concluir*
  (usa `alterarStatusAgendamento`, a mesma função dos botões antigos). Ligar e WhatsApp só aparecem se o cliente
  tiver telefone.
- **"Depois":** os 3 seguintes; tocar abre aquele dia no calendário. Atrasados viram um aviso "N atendimentos
  atrasados · ver".
- Atualiza sozinho a cada minuto com a aba aberta (`js/boot/98-proximo-atendimento.js`).
- O restante da Agenda (resumo, calendário, lista do dia, bloqueio) continua como estava.

## Ainda com o visual antigo (próximas etapas)
Tela de login, menu "Mais" (emojis) e o interior das abas
(materiais, agenda, clientes, loja, vitrine, gastos...).
