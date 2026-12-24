/* Parsers puros (sem I/O) — testados em parsers.spec.mjs com texto sintético. */

export const FONTE_CDC = "Código de Direito Canónico, versão portuguesa (Conferência Episcopal Portuguesa, 1983)"
export const FONTE_IGMR = "Instrução Geral do Missal Romano, 3ª edição típica, tradução para o Brasil (2002)"

/* "tradi-\nção" -> "tradição"; demais quebras viram espaço. */
export function joinLines(lines) {
  let out = ""
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (/[A-Za-zÀ-ÿ]-$/.test(out) && /^[a-zà-ÿ]/.test(line)) out = out.slice(0, -1) + line
    else out = out ? `${out} ${line}` : line
  }
  return out.replace(/\s+/g, " ").trim()
}

const ROMANO = "(?:[IVXLC]+|ÚNICA|UNICA)"
const RE_NIVEL = new RegExp(`^\\s*(LIVRO|PARTE|TÍTULO|CAPÍTULO|SECÇÃO|SECÇÂO|ARTIGO)\\s+(${ROMANO})\\s*$`)

/*
 Cabeçalho corrente de cada página: "LIV. IV — Do múnus ... 215" (páginas ímpares) ou "4  LIV. I — Das normas gerais"
 (pares), seguido de uma 2ª linha "PARTE III — ..." / "TIT. I — ...". Some com as duas.
*/
const RE_CAB1 = /^\f?\s*(?:\d{1,3}\s+)?LIV\.\s+[IVX]+\s+[—–]/
const RE_CAB2 = /^\s*(?:PARTE|SECÇÃO|SECÇÂO|TIT\.|CAP\.|ART\.|TÍTULO|CAPÍTULO|ARTIGO)\s+[IVXLC0-9]+\s*[—–]/
function limparPaginas(texto) {
  const linhas = texto.split("\n")
  const out = []
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i].replace(/\f/g, "")
    if (RE_CAB1.test(linhas[i])) {
      if (RE_CAB2.test(linhas[i + 1] ?? "")) i++
      continue
    }
    out.push(l)
  }
  return out
}

export function parseCdc(texto) {
  const linhas = limparPaginas(texto)
  const records = []
  const nivel = {}
  const vistos = new Set() // o fim do volume repete "Cân. N" numa tabela de concordância: vale a 1ª ocorrência
  let atual = null

  const fechar = () => {
    if (!atual) return
    const corpo = joinLines(atual.linhas).replace(/§\s*l\./g, "§ 1.").replace(/\s§\s*(\d+)\./g, "\n§ $1.")
    records.push({
      documento: "CDC",
      ref: `can. ${atual.n}`,
      ordem: atual.n,
      contexto: Object.values(nivel).filter(Boolean).join(" > "),
      texto: corpo,
      fonte: FONTE_CDC,
    })
    atual = null
  }

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i]
    // Depois do cân. 1752 vêm os APÊNDICES (legislação complementar) e o índice: fora do Código.
    if (/^\s*APÊNDICES\s*$/.test(linha) && vistos.has(1752)) break
    const h = linha.match(RE_NIVEL)
    if (h) {
      fechar()
      const nome = []
      let j = i + 1
      while (j < linhas.length && nome.length < 2) {
        const t = linhas[j].trim()
        if (!t) { if (nome.length) break; j++; continue }
        if (/^(Cân\.|LIVRO|PARTE|TÍTULO|CAPÍTULO|SECÇÃO|ARTIGO)/.test(t) || /[a-zà-ÿ]{3}/.test(t) && !/^[A-ZÀ-ÚÇ\s,.\-—'’“”()]+$/.test(t)) break
        nome.push(t); j++
      }
      const rotulo = h[1][0] + h[1].slice(1).toLowerCase()
      nivel[h[1]] = `${rotulo} ${h[2]}${nome.length ? " — " + nome.join(" ") : ""}`
      const ordem = ["LIVRO", "PARTE", "TÍTULO", "SECÇÃO", "SECÇÂO", "CAPÍTULO", "ARTIGO"]
      for (const k of Object.keys(nivel)) if (ordem.indexOf(k) > ordem.indexOf(h[1])) delete nivel[k]
      i = j - 1
      continue
    }
    const c = linha.match(/^\s*Cân\.?\s*([0-9lIO]{1,4})\s*[—–]\s*(.*)$/)
    const num = c ? Number(c[1].replace(/[lI]/g, "1").replace(/O/g, "0")) : 0
    if (c && num >= 1 && num <= 1752 && !vistos.has(num)) {
      vistos.add(num)
      fechar()
      atual = { n: num, linhas: [c[2]] }
      continue
    }
    if (atual) atual.linhas.push(linha)
  }
  fechar()

  const have = new Set(records.map((r) => r.ordem))
  const missing = []
  for (let n = 1; n <= 1752; n++) if (!have.has(n)) missing.push(n)
  return { records, missing }
}

export function parseIgmr(texto) {
  const linhas = texto
    .split("\n")
    .filter((l) => !/^\s*\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}\s+MISSAL ROMANO\s*$/.test(l) && !/^\s*about:blank/.test(l) && !/^\s*\d+\/\d+\s*$/.test(l))
    .map((l) => l.replace(/\f/g, ""))
  const records = []
  let contexto = ""
  let atual = null

  const fechar = () => {
    if (!atual) return
    records.push({
      documento: "IGMR",
      ref: `IGMR ${atual.n}`,
      ordem: atual.n,
      contexto,
      texto: joinLines(atual.linhas),
      fonte: FONTE_IGMR,
    })
    atual = null
  }

  for (const linha of linhas) {
    const cap = linha.match(/^\s*(CAPÍTULO\s+[IVXLC]+|PROÊMIO)\s*$/)
    if (cap) { fechar(); contexto = cap[1]; continue }
    const n = linha.match(/^\s{0,14}(\d{1,3})(?:\.\s+|\s{3,})(\S.*)$/)
    if (n && Number(n[1]) <= 399 && (!atual || (Number(n[1]) > atual.n && Number(n[1]) <= atual.n + 3) || Number(n[1]) === 1)) {
      fechar()
      atual = { n: Number(n[1]), linhas: [n[2]] }
      continue
    }
    if (atual) atual.linhas.push(linha)
  }
  fechar()

  const have = new Set(records.map((r) => r.ordem))
  const missing = []
  for (let n = 1; n <= 399; n++) if (!have.has(n)) missing.push(n)
  return { records, missing }
}

const dq = (s) => `$vox$${s}$vox$`

/* Blocos de ~150 KB para caber no editor SQL do Supabase. Reexecutável (ON CONFLICT). */
export function toSqlChunks(records, maxBytes = 150_000) {
  const chunks = []
  let rows = []
  let size = 0
  const flush = () => {
    if (!rows.length) return
    chunks.push(
      `-- Importação da base de consulta do Vox (bloco ${chunks.length + 1}). Reexecutável.\n` +
        `INSERT INTO "VoxKnowledge" (id, documento, ref, ordem, contexto, texto, fonte) VALUES\n${rows.join(",\n")}\n` +
        `ON CONFLICT (documento, ref) DO UPDATE SET ordem = EXCLUDED.ordem, contexto = EXCLUDED.contexto, texto = EXCLUDED.texto, fonte = EXCLUDED.fonte;\n`,
    )
    rows = []
    size = 0
  }
  for (const r of records) {
    if (/\$vox\$/.test(r.texto + r.contexto)) throw new Error(`delimitador reservado dentro de ${r.ref}`)
    const row = `(gen_random_uuid()::text, ${dq(r.documento)}, ${dq(r.ref)}, ${r.ordem}, ${dq(r.contexto)}, ${dq(r.texto)}, ${dq(r.fonte)})`
    if (size + row.length > maxBytes) flush()
    rows.push(row)
    size += row.length
  }
  flush()
  return chunks
}
