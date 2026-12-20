# Problemas encontrados na migração

## 1. Cores corrompidas no CSS — CORRIGIDO
13 declarações como `background: var(--surface)7ed;` eram inválidas e o navegador as ignorava.
Foram restauradas para `#fff7ed`, `#fff5f5`, `#fff7f7` e `#fffbeb` (o contexto confirma: são os
fundos claros de botões de excluir, chips de alerta, aviso de KPI e cartão de oficina bloqueada).

**Efeito visível:** esses elementos agora aparecem com o fundo rosado/alaranjado/amarelado que
era a intenção. No modo escuro, `css/estilo/18-escuro-tons-suaves.css` usa o mesmo tom com
transparência, para não surgir uma mancha clara. Se não gostar de algum, apague a linha
correspondente no arquivo de origem.

## 2. Botões que chamam funções inexistentes — NÃO alterado
`calcularTotalCompra()` e `fecharModalCompra()` em `partials/modais/modal-compra-produto.html`
(o script só tem as versões `...Dinamica`). Veja `docs/EVENTOS.md`.

## 3. Viewport bloqueia zoom
`maximum-scale=1.0, user-scalable=no` impede o usuário de ampliar a tela (acessibilidade).
Mantido como estava; avalie remover.
