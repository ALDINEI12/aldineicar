// Supabase Edge Function: leilao-ia
// Assistente do comprador de leilão. Usa os dados do usuário + Tabela FIPE + pesquisa de preço na web.
// Secrets (Supabase > Edge Functions > Secrets):
//   ANTHROPIC_API_KEY   chave da API da Anthropic
//   ANTHROPIC_MODEL     (opcional) nome do modelo; padrão: claude-sonnet-5-5
//   ALLOWED_ORIGINS     (recomendado) domínios do seu site, separados por vírgula.
//                       Ex.: https://meusite.com.br,https://www.meusite.com.br
//                       Se não definir, aceita qualquer origem ("*").
//   IA_LIMITE_DIARIO    (opcional) perguntas por usuário por dia; padrão 30
// Antes de publicar: rode supabase/sql/ia_uso.sql (tabela do limite diário).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PERMITIDAS = (Deno.env.get("ALLOWED_ORIGINS") ?? "*").split(",").map((x) => x.trim()).filter(Boolean);
function cors(req: Request) {
  const origem = req.headers.get("Origin") ?? "";
  const liberaTodas = PERMITIDAS.includes("*");
  const permitida = liberaTodas ? "*" : (PERMITIDAS.includes(origem) ? origem : PERMITIDAS[0]);
  return {
    "Access-Control-Allow-Origin": permitida,
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}
const LIMITE_DIARIO = Number(Deno.env.get("IA_LIMITE_DIARIO") ?? 30);
const LIMITE_CONTEXTO = 60000; // caracteres do JSON de contexto
const FIPE = "https://fipe.parallelum.com.br/api/v2";

const SISTEMA = `Você é o assistente de um comprador de veículos em leilão que revende os lotes.
Responda em português do Brasil, direto e curto.
- Para falar dos lotes, custos e lucros do usuário, use SOMENTE os dados de "contexto"; cite números e nomes de lote.
- Para preço de referência de um veículo, use a ferramenta consultar_fipe. Para preço de mercado (anúncios, revenda, peças, guincho, funilaria), use a pesquisa na web e diga de onde veio e a data.
- A FIPE é referência, não garantia: veículo de leilão, recuperado ou com sinistro costuma vender abaixo dela. Diga isso quando comparar.
- Nunca invente preço. Se a consulta falhar, diga que falhou.
- Se o contexto trouxer "_aviso_dados_reduzidos", diga que só os registros mais recentes foram considerados.
- Em decisão de lance, mostre a conta: lance, comissão, custos, revenda, margem e lance máximo.
- Lembre de conferir no edital débitos, documentação e condição antes de dar o lance.`;

const FERR_FIPE = {
  name: "consultar_fipe",
  description: "Consulta o preço médio na Tabela FIPE de um veículo (marca, modelo e ano).",
  input_schema: {
    type: "object",
    properties: {
      tipo: { type: "string", enum: ["cars", "motorcycles", "trucks"], description: "padrão: cars" },
      marca: { type: "string", description: "Ex.: Chevrolet" },
      modelo: { type: "string", description: "Ex.: Onix 1.0 LT" },
      ano: { type: "integer", description: "Ano-modelo, ex.: 2018" },
    },
    required: ["marca", "modelo", "ano"],
  },
};
const FERR_WEB = { type: "web_search_20250305", name: "web_search", max_uses: 4 };

// Reduz o contexto sem quebrar o JSON: em vez de cortar o texto no meio, vai pela
// metade nas listas (mantendo os itens do fim = mais recentes) até caber no limite.
function compactarContexto(ctx: unknown): string {
  let obj: any;
  try { obj = JSON.parse(JSON.stringify(ctx ?? {})); } catch { obj = {}; }
  let s = JSON.stringify(obj);
  let reduziu = false;
  for (let rodada = 0; rodada < 12 && s.length > LIMITE_CONTEXTO; rodada++) {
    let mudou = false;
    const reduzir = (o: any) => {
      if (!o || typeof o !== "object" || Array.isArray(o)) return;
      for (const k of Object.keys(o)) {
        const v = o[k];
        if (Array.isArray(v) && v.length > 5) { o[k] = v.slice(-Math.ceil(v.length / 2)); mudou = true; }
        else if (v && typeof v === "object") reduzir(v);
      }
    };
    reduzir(obj);
    if (!mudou) break;
    reduziu = true;
    if (obj && typeof obj === "object") obj._aviso_dados_reduzidos = true;
    s = JSON.stringify(obj);
  }
  if (s.length > LIMITE_CONTEXTO) return JSON.stringify({ _aviso_dados_reduzidos: true, aviso: "contexto grande demais; dados omitidos" });
  return s;
}

const norm = (s: string) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

async function fj(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error("FIPE respondeu " + r.status);
  return r.json();
}

async function consultarFipe(a: any): Promise<string> {
  try {
    const tipo = ["cars", "motorcycles", "trucks"].includes(a.tipo) ? a.tipo : "cars";
    const marcas = await fj(`${FIPE}/${tipo}/brands`);
    const m = marcas.find((x: any) => norm(x.name) === norm(a.marca)) ?? marcas.find((x: any) => norm(x.name).includes(norm(a.marca)));
    if (!m) return "Marca não encontrada na FIPE: " + a.marca;
    const modelos = await fj(`${FIPE}/${tipo}/brands/${m.code}/models`);
    const q = norm(a.modelo);
    let cand = modelos.filter((x: any) => norm(x.name) === q);
    if (!cand.length) cand = modelos.filter((x: any) => q.split(/\s+/).every((p) => norm(x.name).includes(p)));
    if (!cand.length) return "Modelo não encontrado. Tente um nome mais curto.";
    if (cand.length > 1) {
      return "Vários modelos combinam. Chame de novo com um destes nomes exatos: " + cand.slice(0, 15).map((x: any) => x.name).join(" | ");
    }
    const anos = await fj(`${FIPE}/${tipo}/brands/${m.code}/models/${cand[0].code}/years`);
    const y = anos.find((x: any) => String(x.name).startsWith(String(a.ano)));
    if (!y) return "Ano não disponível. Anos existentes: " + anos.map((x: any) => x.name).join(", ");
    const p = await fj(`${FIPE}/${tipo}/brands/${m.code}/models/${cand[0].code}/years/${y.code}`);
    return JSON.stringify({ marca: p.brand, modelo: p.model, ano: p.modelYear, combustivel: p.fuel, preco: p.price, codigoFipe: p.codeFipe, mesReferencia: p.referenceMonth });
  } catch (e) {
    return "Falha ao consultar a FIPE: " + String((e as Error).message ?? e);
  }
}

Deno.serve(async (req) => {
  const CORS = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const json = (o: unknown, status = 200) =>
    new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ erro: "não autorizado" }, 401);

    let corpo: any;
    try { corpo = await req.json(); } catch { return json({ erro: "corpo da requisição inválido" }, 400); }
    const { pergunta, historico, contexto } = corpo ?? {};
    if (!pergunta || typeof pergunta !== "string") return json({ erro: "pergunta vazia" }, 400);
    if (pergunta.length > 4000) return json({ erro: "pergunta muito longa (máx. 4000 caracteres)" }, 400);
    const chave = Deno.env.get("ANTHROPIC_API_KEY");
    if (!chave) return json({ erro: "ANTHROPIC_API_KEY não configurada" }, 500);

    // Limite diário por usuário (protege o custo da API). Tabela: supabase/sql/ia_uso.sql
    const inicioDia = new Date(); inicioDia.setUTCHours(0, 0, 0, 0);
    const { count, error: erroCont } = await sb.from("ia_uso")
      .select("id", { count: "exact", head: true }).gte("criado_em", inicioDia.toISOString());
    if (erroCont) return json({ erro: "limite diário não configurado: rode supabase/sql/ia_uso.sql (" + erroCont.message + ")" }, 500);
    if ((count ?? 0) >= LIMITE_DIARIO) {
      return json({ erro: `Limite diário de ${LIMITE_DIARIO} perguntas à IA atingido. Tente novamente amanhã.` }, 429);
    }
    const { error: erroUso } = await sb.from("ia_uso").insert({});
    if (erroUso) return json({ erro: "não foi possível registrar o uso: " + erroUso.message }, 500);

    const msgs: any[] = (Array.isArray(historico) ? historico : [])
      .filter((m: any) => m && typeof m.t === "string" && m.t)
      .slice(-12)
      .map((m: any) => ({ role: m.r === "user" ? "user" : "assistant", content: String(m.t).slice(0, 3000) }));
    while (msgs.length && msgs[msgs.length - 1].role === "user") msgs.pop();
    while (msgs.length && msgs[0].role !== "user") msgs.shift();
    msgs.push({
      role: "user",
      content: "DADOS DO USUÁRIO (JSON):\n" + compactarContexto(contexto) + "\n\nPERGUNTA: " + pergunta,
    });

    const modelo = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-sonnet-5-5";
    let tools: any[] = [FERR_FIPE, FERR_WEB];
    let texto = "";

    for (let i = 0; i < 7; i++) {
      let r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": chave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: modelo, max_tokens: 1500, system: SISTEMA, tools, messages: msgs }),
      });
      let d = await r.json();
      const msgErro = String(d?.error?.message ?? "");
      const webIndisponivel = (r.status === 400 || r.status === 403) && /web.?search|tool/i.test(msgErro);
      if (!r.ok && tools.length > 1 && webIndisponivel) {
        // pesquisa na web não habilitada na conta: segue só com a FIPE
        // (outros erros, como limite de uso ou instabilidade, NÃO caem aqui e são informados)
        tools = [FERR_FIPE];
        r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "x-api-key": chave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
          body: JSON.stringify({ model: modelo, max_tokens: 1500, system: SISTEMA, tools, messages: msgs }),
        });
        d = await r.json();
      }
      if (!r.ok) return json({ erro: d?.error?.message ?? "falha na IA" }, 502);

      const blocos = d.content ?? [];
      texto = blocos.filter((b: any) => b.type === "text").map((b: any) => b.text).join("").trim();
      msgs.push({ role: "assistant", content: blocos });

      const usos = blocos.filter((b: any) => b.type === "tool_use");
      if (d.stop_reason === "tool_use" && usos.length) {
        const res = [];
        for (const t of usos) {
          res.push({ type: "tool_result", tool_use_id: t.id, content: t.name === "consultar_fipe" ? await consultarFipe(t.input ?? {}) : "ferramenta desconhecida" });
        }
        msgs.push({ role: "user", content: res });
        continue;
      }
      if (d.stop_reason === "pause_turn") continue;
      break;
    }
    return json({ resposta: texto || "Não consegui montar a resposta." });
  } catch (e) {
    return json({ erro: String((e as Error).message ?? e) }, 500);
  }
});
