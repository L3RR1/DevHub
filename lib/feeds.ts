import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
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

function ipv4Privado(ip: string): boolean {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function ipPrivado(ip: string): boolean {
  if (isIP(ip) === 4) return ipv4Privado(ip);
  const v6 = ip.toLowerCase();
  const mapeado = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapeado) return ipv4Privado(mapeado[1]);
  return v6 === "::" || v6 === "::1" || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith("ff");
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

async function baixar(endereco: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(endereco);
  } catch {
    throw new ErroFeed("Endereço inválido.");
  }
  for (let salto = 0; salto <= MAX_REDIRECIONAMENTOS; salto++) {
    await conferirDestino(url);
    let r: Response;
    try {
      r = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(TEMPO_LIMITE),
        headers: {
          "user-agent": "DEVHub/1.0 (leitor de feeds)",
          accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5",
        },
      });
    } catch (e) {
      throw new ErroFeed(e instanceof Error && e.name === "TimeoutError" ? "O site demorou demais para responder." : "Não foi possível conectar ao site.");
    }
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      url = new URL(r.headers.get("location")!, url);
      continue;
    }
    if (!r.ok) throw new ErroFeed(`O site respondeu com erro ${r.status}.`);
    if (!r.body) throw new ErroFeed("O site respondeu sem conteúdo.");

    const leitor = r.body.getReader();
    const partes: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      total += value.byteLength;
      if (total > TAMANHO_MAXIMO) {
        await leitor.cancel();
        throw new ErroFeed("O feed é grande demais.");
      }
      partes.push(value);
    }
    return Buffer.concat(partes).toString("utf8");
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

/** HTML → texto corrido. */
function limpar(html: string): string {
  return decodificar(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>|<\/p>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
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
  const img = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (img) candidatos.push(decodificar(img[1]));
  for (const c of candidatos) {
    const u = urlValida(c, base, true);
    if (u) return u;
  }
  return null;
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
    let resumo = limpar(html)
      // Rodapé padrão do WordPress: "The post X appeared first on Y." / "O post X apareceu primeiro em Y."
      .replace(/\s*(The post|O post)\s[\s\S]*?(appeared first on|apareceu primeiro em)[\s\S]*$/i, "")
      .trim();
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
