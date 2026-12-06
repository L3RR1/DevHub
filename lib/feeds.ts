import "server-only";
import http from "node:http";
import https from "node:https";
import { lookup as dnsLookup, type LookupAddress, type LookupOptions } from "node:dns";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { XMLParser } from "fast-xml-parser";

/** Leitura de feeds RSS 2.0, RSS 1.0 (RDF) e Atom, com proteções para URLs cadastradas pela tela. */

export interface ItemFeed {
  guid: string;
  titulo: string;
  link: string;
  resumo: string;
  imagem: string | null;
  publicadaEm: Date;
}

export interface FeedLido {
  titulo: string;
  site: string | null;
  idioma: "pt" | "en" | "es" | null;
  itens: ItemFeed[];
}

export class ErroFeed extends Error {}

const TEMPO_LIMITE = 12_000;
const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const MAX_REDIRECIONAMENTOS = 4;
const MAX_ITENS = 40;

/* ---------- Rede ---------- */

// Faixas que nunca são destino válido de um feed. O BlockList do Node também reconhece IPv4 escrito
// como IPv6 mapeado (::ffff:7f00:1 = 127.0.0.1), em qualquer notação, usando as regras IPv4.
const BLOQUEADOS = new BlockList();
for (const [rede, prefixo] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) BLOQUEADOS.addSubnet(rede, prefixo, "ipv4");
for (const [rede, prefixo] of [
  ["::", 96], // não especificado, loopback e IPv4 "compatível" (::a.b.c.d)
  ["64:ff9b::", 96], ["64:ff9b:1::", 48], ["100::", 64], ["2001::", 23],
  ["2001:db8::", 32], ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8],
] as const) BLOQUEADOS.addSubnet(rede, prefixo, "ipv6");

function ipPrivado(ip: string): boolean {
  const v = isIP(ip);
  if (v === 0) return true;
  return BLOQUEADOS.check(ip, v === 4 ? "ipv4" : "ipv6");
}

/** Só endereços públicos, http(s) e portas padrão: nada de rede interna. */
async function conferirDestino(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new ErroFeed("Use um endereço http ou https.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new ErroFeed("Porta não permitida.");
  if (url.username || url.password) throw new ErroFeed("Endereço com usuário e senha não é permitido.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  let enderecos: string[];
  try {
    enderecos = isIP(host) ? [host] : (await lookup(host, { all: true })).map((e) => e.address);
  } catch {
    throw new ErroFeed("Endereço não encontrado.");
  }
  if (enderecos.length === 0 || enderecos.some(ipPrivado)) throw new ErroFeed("Endereço de rede interna não é permitido.");
}

/**
 * Resolução de nomes usada na própria conexão: confere o endereço que vai ser realmente usado.
 * Sem isso, um DNS que responde um IP público na checagem e um interno na conexão (DNS rebinding)
 * passaria pelo filtro.
 */
function lookupSeguro(
  host: string,
  opcoes: LookupOptions,
  responder: (erro: Error | null, endereco?: string | LookupAddress[], familia?: number) => void,
) {
  dnsLookup(host, { ...opcoes, all: true }, (erro, enderecos: LookupAddress[]) => {
    if (erro) return responder(new ErroFeed("Endereço não encontrado."));
    if (enderecos.length === 0 || enderecos.some((e) => ipPrivado(e.address))) {
      return responder(new ErroFeed("Endereço de rede interna não é permitido."));
    }
    if (opcoes.all) responder(null, enderecos);
    else responder(null, enderecos[0].address, enderecos[0].family);
  });
}

interface Resposta {
  status: number;
  location: string | null;
  corpo: string;
}

function requisitar(url: URL): Promise<Resposta> {
  return new Promise((resolve, reject) => {
    const modulo = url.protocol === "https:" ? https : http;
    const req = modulo.request(
      url,
      {
        method: "GET",
        lookup: lookupSeguro as never,
        headers: {
          "user-agent": "DEVHub/1.0 (leitor de feeds)",
          accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status < 200 || status >= 300) {
          res.resume();
          return resolve({ status, location: res.headers.location ?? null, corpo: "" });
        }
        const partes: Buffer[] = [];
        let total = 0;
        res.on("data", (pedaco: Buffer) => {
          total += pedaco.length;
          if (total > TAMANHO_MAXIMO) return req.destroy(new ErroFeed("O feed é grande demais."));
          partes.push(pedaco);
        });
        res.on("end", () => resolve({ status, location: null, corpo: Buffer.concat(partes).toString("utf8") }));
      },
    );
    const limite = setTimeout(() => req.destroy(new ErroFeed("O site demorou demais para responder.")), TEMPO_LIMITE);
    req.on("close", () => clearTimeout(limite));
    req.on("error", (e) => reject(e instanceof ErroFeed ? e : new ErroFeed("Não foi possível conectar ao site.")));
    req.end();
  });
}

const REDIRECIONAMENTOS = new Set([301, 302, 303, 307, 308]);

async function baixar(endereco: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(endereco);
  } catch {
    throw new ErroFeed("Endereço inválido.");
  }
  for (let salto = 0; salto <= MAX_REDIRECIONAMENTOS; salto++) {
    await conferirDestino(url);
    const r = await requisitar(url);
    if (REDIRECIONAMENTOS.has(r.status) && r.location) {
      try {
        url = new URL(r.location, url);
      } catch {
        throw new ErroFeed("O site redirecionou para um endereço inválido.");
      }
      continue;
    }
    if (r.status < 200 || r.status >= 300) throw new ErroFeed(`O site respondeu com erro ${r.status}.`);
    if (!r.corpo) throw new ErroFeed("O site respondeu sem conteúdo.");
    return r.corpo;
  }
  throw new ErroFeed("Redirecionamentos demais.");
}

/* ---------- XML ---------- */

const LISTAS = new Set(["item", "entry", "link", "media:content", "media:thumbnail", "enclosure"]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  textNodeName: "#text",
  processEntities: true,
  htmlEntities: true,
  isArray: (nome) => LISTAS.has(nome),
});

type No = Record<string, unknown>;

function texto(v: unknown): string {
  if (v === undefined || v === null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return texto(v[0]);
  if (typeof v === "object") return texto((v as No)["#text"]);
  return "";
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

function decodificar(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENTIDADES[e.toLowerCase()] ?? m;
  });
}

const MAX_CAMPO = 20_000;

/**
 * Tira as tags em uma passada só (tempo linear). Regex com "<[^>]+>" ou "<script...?</script>" fica
 * quadrática quando o texto tem muitos "<" sem fechamento, e um feed hostil travaria o servidor.
 */
function semTags(html: string): string {
  const minusculo = html.toLowerCase();
  let saida = "";
  let i = 0;
  while (i < html.length) {
    const abre = html.indexOf("<", i);
    if (abre === -1) {
      saida += html.slice(i);
      break;
    }
    saida += html.slice(i, abre) + " ";
    const fecha = html.indexOf(">", abre);
    if (fecha === -1) break; // tag sem fim: descarta o resto
    const tag = minusculo.slice(abre + 1, Math.min(fecha, abre + 8));
    const bloco = tag.startsWith("script") ? "</script" : tag.startsWith("style") ? "</style" : null;
    if (bloco) {
      const fim = minusculo.indexOf(bloco, fecha);
      if (fim === -1) break;
      const fimTag = html.indexOf(">", fim);
      if (fimTag === -1) break;
      i = fimTag + 1;
    } else {
      i = fecha + 1;
    }
  }
  return saida;
}

/** HTML → texto corrido. */
function limpar(html: string): string {
  return decodificar(semTags(html.slice(0, MAX_CAMPO)))
    .replace(/\s+/g, " ")
    .trim();
}

function resumir(s: string, limite = 280): string {
  if (s.length <= limite) return s;
  const corte = s.slice(0, limite);
  return corte.slice(0, Math.max(corte.lastIndexOf(" "), limite - 40)).replace(/[\s,.;:–—-]+$/, "") + "…";
}

function urlValida(v: string, base?: string, soHttps = false): string | null {
  try {
    const u = new URL(v.trim(), base);
    if (soHttps ? u.protocol !== "https:" : u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

function imagemDo(item: No, html: string, base: string): string | null {
  const candidatos: string[] = [];
  for (const chave of ["media:content", "media:thumbnail"]) {
    for (const m of (item[chave] as No[] | undefined) ?? []) {
      const tipo = String(m["@type"] ?? m["@medium"] ?? "image");
      if (m["@url"] && /image/.test(tipo)) candidatos.push(String(m["@url"]));
    }
  }
  const grupo = item["media:group"] as No | undefined;
  for (const m of (grupo?.["media:content"] as No[] | undefined) ?? []) if (m["@url"]) candidatos.push(String(m["@url"]));
  for (const e of (item.enclosure as No[] | undefined) ?? []) {
    if (e["@url"] && /^image\//.test(String(e["@type"] ?? ""))) candidatos.push(String(e["@url"]));
  }
  const img = primeiraImagem(html.slice(0, MAX_CAMPO));
  if (img) candidatos.push(decodificar(img));
  for (const c of candidatos) {
    const u = urlValida(c, base, true);
    if (u) return u;
  }
  return null;
}

/** src da primeira <img>, em tempo linear (uma regex com [^>]+ fica quadrática em "<img" sem fechamento). */
function primeiraImagem(html: string): string | null {
  const minusculo = html.toLowerCase();
  let i = 0;
  for (;;) {
    const abre = minusculo.indexOf("<img", i);
    if (abre === -1) return null;
    const fecha = html.indexOf(">", abre);
    if (fecha === -1) return null;
    const src = html.slice(abre, fecha).match(/\ssrc=["']([^"']+)["']/i);
    if (src) return src[1];
    i = fecha + 1;
  }
}

/** Rodapé padrão do WordPress: "The post X appeared first on Y." / "O post X apareceu primeiro em Y." */
function semRodapeWordPress(texto: string): string {
  const minusculo = texto.toLowerCase();
  const fim = Math.max(minusculo.lastIndexOf("appeared first on"), minusculo.lastIndexOf("apareceu primeiro em"));
  if (fim === -1) return texto;
  const inicio = Math.max(minusculo.lastIndexOf("the post ", fim), minusculo.lastIndexOf("o post ", fim));
  return inicio === -1 ? texto : texto.slice(0, inicio).trim();
}

function data(v: string): Date {
  const t = Date.parse(v);
  return new Date(Number.isFinite(t) ? t : Date.now());
}

/**
 * Alguns feeds declaram o fuso errado e publicam horas no futuro. Se o item mais novo está adiantado,
 * desconta o mesmo número de horas de todos, preservando a ordem; o que sobrar no futuro vira "agora".
 */
function corrigirFuso(itens: ItemFeed[]) {
  const agora = Date.now();
  const adiantado = Math.max(0, ...itens.map((i) => i.publicadaEm.getTime() - agora));
  const horas = adiantado > 5 * 60_000 ? Math.ceil(adiantado / 3_600_000) : 0;
  for (const i of itens) {
    const t = i.publicadaEm.getTime() - horas * 3_600_000;
    i.publicadaEm = new Date(Math.min(t, agora));
  }
}

function idiomaDe(v: string): FeedLido["idioma"] {
  const l = v.toLowerCase().slice(0, 2);
  return l === "pt" || l === "en" || l === "es" ? l : null;
}

function linkAtom(links: No[] | undefined): string {
  if (!links) return "";
  const alt = links.find((l) => !l["@rel"] || l["@rel"] === "alternate") ?? links[0];
  return String(alt?.["@href"] ?? texto(alt));
}

export function interpretarFeed(xml: string, endereco: string): FeedLido {
  let doc: No;
  try {
    doc = parser.parse(xml) as No;
  } catch {
    throw new ErroFeed("O endereço não contém um feed RSS ou Atom válido.");
  }
  const rss = doc.rss as No | undefined;
  const rdf = doc["rdf:RDF"] as No | undefined;
  const atom = doc.feed as No | undefined;

  let titulo = "";
  let site: string | null = null;
  let idioma: FeedLido["idioma"] = null;
  let brutos: No[] = [];
  let ehAtom = false;

  if (rss?.channel || rdf) {
    const canal = ((rss?.channel ?? rdf?.channel) as No) ?? {};
    titulo = texto(canal.title);
    site = urlValida(texto((canal.link as unknown[] | undefined)?.find((l) => typeof l === "string") ?? canal.link), endereco);
    idioma = idiomaDe(texto(canal.language ?? canal["dc:language"]));
    brutos = ((rss ? canal.item : rdf?.item) as No[] | undefined) ?? [];
  } else if (atom) {
    ehAtom = true;
    titulo = texto(atom.title);
    site = urlValida(linkAtom(atom.link as No[] | undefined), endereco);
    idioma = idiomaDe(String(atom["@xml:lang"] ?? ""));
    brutos = (atom.entry as No[] | undefined) ?? [];
  } else {
    throw new ErroFeed("O endereço não contém um feed RSS ou Atom válido.");
  }

  const base = site ?? endereco;
  const itens: ItemFeed[] = [];
  for (const item of brutos.slice(0, MAX_ITENS * 2)) {
    const link = urlValida(ehAtom ? linkAtom(item.link as No[] | undefined) : texto(item.link) || texto(item.guid), base);
    const tituloItem = limpar(texto(item.title));
    if (!link || !tituloItem) continue;
    const html = texto(item.description) || texto(item.summary) || texto(item["content:encoded"]) || texto(item.content);
    let resumo = semRodapeWordPress(limpar(html));
    // Resumo que só repete o título (comum em feeds de esporte).
    if (resumo.startsWith(tituloItem)) resumo = resumo.slice(tituloItem.length).trim();
    resumo = resumir(resumo);
    // Agregadores (Hacker News) põem só metadados no resumo; alguns feeds mandam "null".
    if (/Comments URL:|Article URL:/.test(resumo) || /^(null|undefined)$/i.test(resumo) || resumo.length < 12) resumo = "";
    const quando = texto(item.pubDate) || texto(item.published) || texto(item.updated) || texto(item["dc:date"]);
    itens.push({
      guid: (texto(ehAtom ? item.id : item.guid) || link).slice(0, 500),
      titulo: resumir(tituloItem, 240),
      link,
      resumo,
      imagem: imagemDo(item, html + texto(item["content:encoded"]), base),
      publicadaEm: data(quando),
    });
  }
  corrigirFuso(itens);
  itens.sort((a, b) => b.publicadaEm.getTime() - a.publicadaEm.getTime());
  return { titulo: limpar(titulo), site, idioma, itens: itens.slice(0, MAX_ITENS) };
}

export async function lerFeed(endereco: string): Promise<FeedLido> {
  const xml = await baixar(endereco);
  return interpretarFeed(xml, endereco);
}
