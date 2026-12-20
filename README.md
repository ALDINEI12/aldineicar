# ALDINEICAR — projeto reorganizado

Mesmo sistema de antes, agora em arquivos pequenos e separados por assunto. O que vai para
o servidor é a pasta **`dist/`** (já gerada, pronta para subir).

## Como usar

```bash
npm install          # uma vez (instala só o esbuild)
npm run build        # gera dist/ (minificado)
npm run build:debug  # gera dist/ legível, para depurar no navegador
npm run serve        # builda e abre um servidor local
```

**Vercel:** envie o projeto inteiro (não só `dist/`). O `vercel.json` já define `npm run build` e a saída `dist`. Se o projeto já foi criado no Vercel, em Settings > Build and Output Settings confira que o Output Directory está vazio ou `dist`.

Outra hospedagem: envie **o conteúdo de `dist/`** para o seu hospedagem (a raiz do site).
Todo `build` gera nomes novos (`app.<hash>.js`) e um novo cache do service worker sozinho:
**não precisa mais mudar `aldineicar-v99` na mão**, e ninguém fica preso em versão antiga.

## Estrutura

```
src/
├── index.html              esqueleto da página (inclui os pedaços de partials/)
├── partials/               HTML por tela
│   ├── abas/               dashboard, vendas, agenda, materiais, clientes, vitrine,
│   │                       loja, historico, admin, gastos, pdfeditor
│   ├── modais/             modais do sistema
│   ├── app/                cabeçalho, menu lateral, resumo do orçamento
│   └── login.html, vitrine-publica.html, resumo-financeiro.html, navegacao-inferior.html ...
├── css/
│   ├── estilo/             estilo base, na ordem de ordem.json (01..18)
│   ├── tema/               tema "chão de oficina" (carrega DEPOIS do estilo)
│   └── visual/             visual "app de celular" (carrega por último; ver docs/VISUAL.md)
├── js/
│   ├── modulos/            só funções, uma pasta por assunto (agenda.js, loja.js, ...)
│   ├── boot/               o que roda ao carregar (variáveis, listeners, "remendos"), em ordem
│   └── ordem.json          ordem de carregamento (módulos primeiro, depois boot)
└── public/                 manifest.json, sw.template.js, icons/ (PNG)
supabase/
├── functions/leilao-ia/    Edge Function da IA (versão melhorada)
└── sql/                    ia_uso.sql (limite diário) e verificar_rls.sql (diagnóstico)
docs/                       funções duplicadas removidas, auth.js legado, problemas conhecidos
```

### Onde mexer

| Quero mexer em... | Arquivo |
|---|---|
| Agenda / calendário / alarmes | `src/js/modulos/agenda.js` + `src/partials/abas/agenda.html` |
| Loja e produtos | `src/js/modulos/loja.js` + `abas/loja.html` |
| Dashboard / resumo financeiro | `src/js/modulos/dashboard.js` + `abas/dashboard.html` |
| Login, recuperar senha | `src/js/modulos/autenticacao.js`, `cadastro.js` |
| PDF e editor de PDF | `modulos/pdf.js`, `modulos/editor-pdf.js` |
| Cores / tema | `src/css/tema/01-tokens.css` |

### Regras importantes

1. **Nova função** → coloque no módulo do assunto. Módulos só devem ter `function ...`.
2. **Código que roda ao carregar** (listener, `const`, `let`, patch) → arquivos de `src/js/boot/`.
   **Não reordene** os arquivos de `boot/` nem o `ordem.json`: o sistema tem "remendos" em
   cadeia (ex.: `mostrarAba` é reembrulhada várias vezes) e a **ordem é o que garante o mesmo
   comportamento**.
3. **Por que não é `import/export`?** O HTML usa `onclick="funcao()"` e o código troca funções
   em tempo de execução, então tudo precisa continuar global. Isso é de propósito (ver abaixo).
4. Variáveis de estado (`let usuarioAtualId`, `materiais`...) estão em `boot/01-utilitarios.js`.

## O que foi feito (e como foi conferido)

- **HTML** dividido em 28 partes; a remontagem é idêntica ao original (verificado byte a byte).
- **CSS** dividido em 17 + 12 arquivos; as regras continuam **na mesma ordem** (verificado:
  CSS minificado antes e depois é idêntico).
- **JS** (13 mil linhas, 454 funções) dividido em 24 módulos + 36 arquivos de inicialização (34 do original, mais um que antecipa as variáveis `var` e o registro do service worker).
  Removidas **27 funções duplicadas** (40 cópias antigas): em JavaScript a última declaração
  sempre vencia, então as antigas nunca rodavam. Estão guardadas em
  `docs/funcoes-duplicadas-removidas.js`.
- **Teste de equivalência** (navegador simulado): o código novo e o original foram carregados
  lado a lado e comparados — mesmos 545 nomes globais, **código-fonte idêntico nas 454 funções**,
  mesmo HTML resultante e mesmas mensagens de console. Isso confirma a estrutura, mas **não
  substitui testar o sistema de verdade** (login, pagamento, loja, PDF) antes de publicar.
- **Service worker**: lista de arquivos e nome do cache gerados no build.
- **Manifest**: ícones PNG reais (192, 512 e maskable separado) + ícone do iOS.
- **Fontes**: removido o bloco `/cf-fonts/...` (injetado pelo Cloudflare); agora usa Google Fonts.
- **Removido**: `mostrarSecao()` (código morto, ninguém chamava) e os dois `<script>` inline
  (o registro do service worker virou `js/boot/99-pwa-registrar-sw.js`).
- **Edge Function `leilao-ia`**: CORS por domínio (`ALLOWED_ORIGINS`), limite diário por usuário
  (`IA_LIMITE_DIARIO`, padrão 30), contexto reduzido sem quebrar o JSON, fallback sem pesquisa
  web só quando o erro é mesmo de ferramenta indisponível, modelo padrão `claude-sonnet-5-5`
  (troque pelo secret `ANTHROPIC_MODEL` se preferir outro).

## Passos manuais (eu não tenho acesso ao seu Supabase)

1. **Antes de publicar a função da IA**, rode `supabase/sql/ia_uso.sql` no SQL Editor.
2. Defina o secret `ALLOWED_ORIGINS` com o endereço do seu site.
3. Rode `supabase/sql/verificar_rls.sql` e confira: RLS ligado em `user_data`, `produtos_loja`
   e demais tabelas, sem políticas "abertas" para `anon`. O login em si é feito pelo Supabase;
   quem protege os dados são as políticas de RLS.
4. As outras ~17 Edge Functions que o site chama (`pix-webhook`, `mp-criar-preferencia`,
   `admin-*`, `vitrine-*`...) não estavam nos arquivos enviados. Coloque cada uma em
   `supabase/functions/<nome>/` para manter tudo num lugar só.
5. Confira `docs/PROBLEMAS-CONHECIDOS.md` (as 13 cores corrigidas e dois botões que já chamavam funções inexistentes).

## Segunda etapa: cores e eventos

- **Cores do CSS**: 13 valores inválidos (`var(--surface)7ed`) corrigidos; ver `docs/PROBLEMAS-CONHECIDOS.md`.
  Mudança visível: esses elementos agora mostram o fundo claro que era a intenção, com versão
  suave no modo escuro (`css/estilo/18-escuro-tons-suaves.css`).
- **onclick → data-acao**: 130 handlers do HTML (cliques, change, input e keyup) foram trocados
  por `data-acao`/`data-args`, tratados por `src/js/boot/00b-eventos.js`. Veja `docs/EVENTOS.md`.
  Conferido com teste automático: 218 eventos disparados no site original e no novo, com
  resultado idêntico (chamadas, argumentos, console, erros e estado da tela).
- Nova função `cadastroIrParaCriarConta()` (era um `if/else` dentro de um `onclick`).

## O que NÃO foi feito, e por quê

- **44 `onclick` do HTML e ~136 dentro de textos montados pelo JS continuam como estavam**:
  o menu é identificado pelo JS lendo o atributo `onclick`, alguns botões são reatribuídos por
  `.onclick = ...` e o CSS/JS localiza outros por `[onclick*="..."]`. Detalhes e como migrar
  depois em `docs/EVENTOS.md`.
- **Não virou `import/export` (ES modules)**: 454 funções compartilham estado global e são
  chamadas pelo HTML. Dá para migrar tela por tela depois.
- **Nenhuma regra de negócio foi alterada.**
