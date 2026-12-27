// Gera a pasta dist/ (é ela que vai para o servidor).
//   npm run build         -> arquivos minificados
//   npm run build:debug   -> JS/CSS legíveis (para depurar)
import { build, transform } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DEBUG = process.argv.includes("--debug");
const SRC = "src", DIST = "dist";
const ler = (f) => fs.readFileSync(f, "utf8");
const hash = (t) => crypto.createHash("sha1").update(t).digest("hex").slice(0, 8);
const escrever = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// ---------- CSS: junta os arquivos na ordem de ordem.json ----------
async function css(pasta, nome) {
  const ordem = JSON.parse(ler(`${SRC}/css/${pasta}/ordem.json`));
  const junto = ordem.map((f) => `/* ${pasta}/${f} */\n` + ler(`${SRC}/css/${pasta}/${f}`)).join("\n");
  const { code } = await transform(junto, { loader: "css", minify: !DEBUG });
  const arq = DEBUG ? `${nome}.css` : `${nome}.${hash(code)}.css`;
  escrever(`${DIST}/${arq}`, code);
  return arq;
}
const cssEstilo = await css("estilo", "estilo");
const cssTema = await css("tema", "tema");
const cssVisual = await css("visual", "visual");   // visual novo (app de celular); para voltar ao antigo, remova o <link> dele

// ---------- JS: concatena na ordem (módulos primeiro, depois a inicialização) ----------
// Obs.: NÃO usa bundle/IIFE de propósito: o código depende de funções globais
// (onclick="..." no HTML), então tudo precisa continuar no escopo global.
const ordemJs = JSON.parse(ler(`${SRC}/js/ordem.json`));
const juntoJs = ordemJs.map((f) => `/* ---- ${f} ---- */\n` + ler(`${SRC}/js/${f}`)).join("\n;\n");
const jsFinal = DEBUG
  ? juntoJs
  : (await transform(juntoJs, { minifyWhitespace: true, minifyIdentifiers: true, minifySyntax: false, legalComments: "none" })).code;
const jsArq = DEBUG ? "app.js" : `app.${hash(jsFinal)}.js`;
escrever(`${DIST}/${jsArq}`, jsFinal);

// ---------- HTML: resolve <!--@include ...--> e troca os nomes dos arquivos ----------
const incluir = (t) => t.replace(/<!--@include ([^>]+?)-->/g, (_, p) => incluir(ler(`${SRC}/${p.trim()}`)));
let html = incluir(ler(`${SRC}/index.html`))
  .replace("{{CSS_ESTILO}}", cssEstilo).replace("{{CSS_TEMA}}", cssTema).replace("{{CSS_VISUAL}}", cssVisual).replace("{{JS_APP}}", jsArq);
escrever(`${DIST}/index.html`, html);

// ---------- arquivos públicos (manifest, ícones) ----------
fs.cpSync(`${SRC}/public/icons`, `${DIST}/icons`, { recursive: true });
fs.copyFileSync(`${SRC}/public/manifest.json`, `${DIST}/manifest.json`);
fs.copyFileSync(`${SRC}/public/celta.bin`, `${DIST}/celta.bin`);
['uno', 'palio', 'onix'].forEach(n => fs.copyFileSync(`${SRC}/public/carro_${n}.bin`, `${DIST}/carro_${n}.bin`));
fs.copyFileSync(`${SRC}/public/three.min.js`, `${DIST}/three.min.js`);

// ---------- service worker ----------
const assets = ["./", "./index.html", "./manifest.json", `./${cssEstilo}`, `./${cssTema}`, `./${cssVisual}`, `./${jsArq}`,
  "./icons/icon-192.png", "./icons/icon-512.png"];
const cacheNome = "aldineicar-" + hash(html + cssEstilo + cssTema + cssVisual + jsArq);
escrever(`${DIST}/sw.js`, ler(`${SRC}/public/sw.template.js`)
  .replace("__CACHE_NAME__", cacheNome).replace("__ASSETS__", JSON.stringify(assets, null, 2)));

const kb = (f) => (fs.statSync(`${DIST}/${f}`).size / 1024).toFixed(0) + " KB";
console.log(`${DEBUG ? "[debug] " : ""}dist/ pronto:`);
for (const f of ["index.html", cssEstilo, cssTema, cssVisual, jsArq, "sw.js", "manifest.json"]) console.log("  ", f.padEnd(28), kb(f));
console.log("   cache do service worker:", cacheNome);
