# Eventos: do `onclick="..."` para `data-acao`

## Como ficou

130 botões/campos do HTML trocaram `onclick="funcao('a', this)"` por atributos de dados:

```html
<!-- antes -->  <button onclick="alterarStatus(3, 'pago', this)">
<!-- agora -->  <button data-acao="alterarStatus" data-args='[3,"pago",{"$":"this"}]'>
```

Quem executa é `src/js/boot/00b-eventos.js` (um único listener por tipo de evento no `document`).

| Evento | Atributos |
|---|---|
| click  | `data-acao`, `data-args` |
| change | `data-acao-change`, `data-args-change` |
| input  | `data-acao-input`, `data-args-input` |
| keyup  | `data-acao-keyup`, `data-args-keyup` |

Argumentos: texto, número, `true/false/null`, `{"$":"this"}` (o elemento), `{"$":"this.value"}`,
`{"$":"event"}`. Ação especial `@clicar` com um id abre/clica em outro elemento (usada nos
botões que abrem o seletor de foto).

Comportamento preservado (testado): ordem de chamada com elementos aninhados (de dentro para
fora), `stopPropagation()` dentro da ação, erro numa ação não impede as seguintes, a função é
procurada pelo nome **no momento do clique** (os "remendos" que trocam funções continuam valendo).

## O que continua com `onclick="..."` (de propósito) — 44 no HTML + os do JS

| Onde | Por quê |
|---|---|
| Menu lateral, barra inferior e "mais" (38) | `mostrarAba()` e `aplicarMenuSomenteAdmin()` descobrem o botão certo lendo `getAttribute('onclick')`. |
| Botões com `abrirModalOficina`, `gerarPixSimplesERegistrar`, `enviarWhatsApp` | O JS/CSS os localiza por seletor `[onclick*="..."]`. |
| `btnSignupContinuar`, `btnSignupConfirmarPagamento`, `btn-toggle-notif` | O JS troca o handler com `.onclick = ...`; com `data-acao` os dois rodariam. |
| ~136 `onclick` dentro de textos HTML montados pelo JS | Convertê-los exige reescrever os templates, um a um. |

Para migrar o menu depois: troque a leitura de `getAttribute('onclick')` em `mostrarAba` (arquivo
`modulos/navegacao.js`) e `aplicarMenuSomenteAdmin` (`modulos/admin.js`) por `data-aba`, que os
botões já têm, e só então converta os botões.

## Dois botões que já estavam quebrados (não alterei)

Em `partials/modais/modal-compra-produto.html`: `oninput="calcularTotalCompra()"` e
`onclick="fecharModalCompra()"` chamam funções que **não existem** (o script define
`calcularTotalCompraDinamica` e `fecharModalCompraDinamica`). Esse modal parece ter sido
substituído pelo "dinâmico"; se ainda for usado, o botão Fechar dele não funciona.
