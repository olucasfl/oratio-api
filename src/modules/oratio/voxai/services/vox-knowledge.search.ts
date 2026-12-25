import { findBibleRefs } from './bible-ref'

/*
 Busca sobre a base de consulta do Vox (Código de Direito Canônico, IGMR). 100% em memória e sem
 dependências: ~2.150 trechos cabem em ~1,5 MB. Duas vias:
  1. referência explícita ("cân. 1248", "IGMR 372") → devolve o trecho exato;
  2. por assunto → BM25 sobre radicais simples + sinônimos (casamento ≈ matrimônio…).
*/

export interface KnowledgeRecord {
  documento: string
  ref: string
  ordem: number
  contexto: string
  texto: string
  fonte: string
}

export interface KnowledgeHit {
  rec: KnowledgeRecord
  score: number
  explicit: boolean
}

/* minúsculas, sem acento e com a ortografia de Portugal aproximada à do Brasil (baptismo → batismo) */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/bapt/g, 'bat')
}

const STOP = new Set(
  ('a o as os um uma uns umas de do da dos das em no na nos nas por para com sem sob sobre ate entre e ou mas que se ' +
    'como quando onde qual quais quem quer ser sao foi era eh tem ter tinha pode podem poder deve devem dever ' +
    'mais menos muito muita muitos muitas isso isto esse essa esses essas este esta estes estas aquele aquela ' +
    'meu minha meus minhas seu sua seus suas nao sim ja so tambem ainda entao porque pois qualquer cada ' +
    'fazer faz fazem feito diz dizem existe existem conta contar vale valer pra pro num numa tudo bem ola obrigado obrigada').split(' '),
)

/* sinônimos de uso comum ↔ vocabulário dos documentos */
const SINONIMOS: Record<string, string[]> = {
  casamento: ['matrimonio', 'nupcias', 'ritual', 'rituais'],
  casar: ['matrimonio', 'rituais'],
  matrimonio: ['rituais'],
  crisma: ['confirmacao', 'rituais'],
  batizado: ['batismo', 'rituais'],
  batizar: ['batismo', 'rituais'],
  padrinho: ['padrinhos', 'batizando'],
  madrinha: ['padrinho'],
  padroeira: ['padroeiro', 'titular'],
  padre: ['sacerdote', 'presbitero'],
  igreja: ['templo'],
  confissao: ['penitencia'],
  confessar: ['penitencia'],
  comungar: ['comunhao', 'eucaristia'],
  missa: ['eucaristia', 'celebracao'],
  jejum: ['abstinencia'],
  sabado: ['vespera', 'tarde', 'antecedente', 'festivo'],
  dominical: ['domingo', 'preceito', 'festivo', 'antecedente'],
  domingo: ['preceito', 'festivo'],
  purgatorio: ['purificacao'],
  noite: ['tarde', 'vespera'],
  leituras: ['leitura', 'palavra'],
  obrigacao: ['preceito'],
  obrigatoria: ['preceito'],
  pecado: ['culpa'],
  divorcio: ['matrimonio', 'nulidade'],
}

/* radical simples: tira plural e corta em 6 letras (basta para recall em português) */
export function stem(t: string): string {
  let w = t
  if (w.length > 4 && w.endsWith('s')) w = w.slice(0, -1)
  return w.length > 6 ? w.slice(0, 6) : w
}

export function tokenize(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP.has(t))
    .map(stem)
}

interface Doc {
  rec: KnowledgeRecord
  tf: Map<string, number>
  len: number
}

export interface KnowledgeIndex {
  docs: Doc[]
  df: Map<string, number>
  avgLen: number
  byKey: Map<string, KnowledgeRecord>
}

export function buildIndex(records: KnowledgeRecord[]): KnowledgeIndex {
  const df = new Map<string, number>()
  const docs: Doc[] = []
  const byKey = new Map<string, KnowledgeRecord>()
  let total = 0
  for (const rec of records) {
    byKey.set(rec.documento === 'BIBLIA' ? `BIBLIA:${rec.ref}` : `${rec.documento}:${rec.ordem}`, rec)
    // A Bíblia só é consultada por referência explícita ("Jo 14,6"): fora da busca por assunto (ruído e custo).
    if (rec.documento === 'BIBLIA') continue
    const tf = new Map<string, number>()
    const toks = tokenize(`${rec.contexto} ${rec.texto}`)
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1)
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1)
    docs.push({ rec, tf, len: toks.length })
    total += toks.length
  }
  return { docs, df, avgLen: docs.length ? total / docs.length : 0, byKey }
}

/* "cân. 1248", "cânon 1248", "cann. 1248", "can 1248 §1", "IGMR 372", "IGMR n. 372", "Instrução Geral ... nº 372" */
export function parseExplicitRefs(question: string): { documento: 'CDC' | 'IGMR' | 'CIC'; ordem: number }[] {
  const q = normalize(question)
  const out: { documento: 'CDC' | 'IGMR' | 'CIC'; ordem: number }[] = []
  // Catecismo: "CIC 1234", "Catecismo 1234", "Catecismo, §1234", "parágrafo 1234 do Catecismo"
  for (const m of q.matchAll(/\b(?:cic|catecismo(?: da igreja catolica)?)\s*[,.:]?\s*(?:n[o.]?\s*|§§?\s*|paragrafo\s*)?(\d{1,4})\b/g)) {
    const n = Number(m[1])
    if (n >= 1 && n <= 2865) out.push({ documento: 'CIC', ordem: n })
  }
  for (const m of q.matchAll(/\bparagrafo\s*(\d{1,4})\s*do\s*catecismo/g)) {
    const n = Number(m[1])
    if (n >= 1 && n <= 2865) out.push({ documento: 'CIC', ordem: n })
  }
  for (const m of q.matchAll(/\bcan(?:on|one|ones|n)?s?\.?\s*(?:n[o.]?\s*)?(\d{1,4})\b/g)) {
    const n = Number(m[1])
    if (n >= 1 && n <= 1752) out.push({ documento: 'CDC', ordem: n })
  }
  for (const m of q.matchAll(/\bigmr\s*(?:,|-)?\s*(?:n[o.]?\s*)?(\d{1,3})\b/g)) {
    const n = Number(m[1])
    if (n >= 1 && n <= 399) out.push({ documento: 'IGMR', ordem: n })
  }
  for (const m of q.matchAll(/instrucao geral[^0-9]{0,40}?(?:n[o.]?\s*)?(\d{1,3})\b/g)) {
    const n = Number(m[1])
    if (n >= 1 && n <= 399) out.push({ documento: 'IGMR', ordem: n })
  }
  return out
}

const K1 = 1.2
const B = 0.75

export function search(
  index: KnowledgeIndex,
  question: string,
  opts: { limit?: number; minTerms?: number; minScore?: number } = {},
): KnowledgeHit[] {
  const { limit = 5, minTerms = 2, minScore = 9 } = opts
  const hits: KnowledgeHit[] = []
  const seen = new Set<string>()

  for (const r of parseExplicitRefs(question)) {
    const rec = index.byKey.get(`${r.documento}:${r.ordem}`)
    if (rec && !seen.has(rec.ref)) {
      seen.add(rec.ref)
      hits.push({ rec, score: Number.POSITIVE_INFINITY, explicit: true })
    }
  }

  for (const b of findBibleRefs(question)) {
    const cap = index.byKey.get(`BIBLIA:${b.livro} ${b.capitulo}`)
    if (!cap) continue
    const linhas = cap.texto.split('\n')
    const escolhidas =
      b.de === undefined
        ? linhas.slice(0, 12) // capítulo inteiro seria demais: os primeiros versículos
        : linhas.filter((l) => {
            const n = Number(l.match(/^\[(\d+)\]/)?.[1])
            return n >= b.de! && n <= (b.ate ?? b.de!)
          })
    if (!escolhidas.length) continue
    const ref = b.de === undefined ? `${b.livro} ${b.capitulo}` : `${b.livro} ${b.capitulo},${b.de}${b.ate ? `-${b.ate}` : ''}`
    if (seen.has(ref)) continue
    seen.add(ref)
    hits.push({ rec: { ...cap, ref, texto: escolhidas.join(' ').replace(/\[(\d+)\]\s*/g, '[$1] ') }, score: Number.POSITIVE_INFINITY, explicit: true })
  }

  const base = tokenize(question)
  const queryTerms = new Map<string, number>() // radical → peso
  for (const t of base) queryTerms.set(t, 1)
  for (const raw of normalize(question).split(/[^a-z0-9]+/)) {
    for (const syn of SINONIMOS[raw] ?? []) {
      const st = stem(syn)
      if (!queryTerms.has(st)) queryTerms.set(st, 0.6)
    }
  }
  if (!queryTerms.size) return hits.slice(0, limit)

  const N = index.docs.length
  const scored: KnowledgeHit[] = []
  for (const d of index.docs) {
    if (seen.has(d.rec.ref)) continue
    let score = 0
    let matched = 0
    for (const [t, w] of queryTerms) {
      const f = d.tf.get(t)
      if (!f) continue
      matched++
      const df = index.df.get(t) ?? 0
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5))
      score += w * idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + B * (d.len / (index.avgLen || 1)))))
    }
    if (matched >= minTerms && score >= minScore) scored.push({ rec: d.rec, score, explicit: false })
  }
  scored.sort((a, b) => b.score - a.score)
  return [...hits, ...scored].slice(0, limit)
}

const MAX_TRECHO = 1100

/* Trecho curto para o prompt (e, por tabela, para a resposta): nunca o documento inteiro. */
export function formatKnowledgeSection(hits: KnowledgeHit[]): string {
  if (!hits.length) return ''
  const blocos = hits.map((h) => {
    const t = h.rec.texto.length > MAX_TRECHO ? `${h.rec.texto.slice(0, MAX_TRECHO).trimEnd()} […]` : h.rec.texto
    const botao = h.rec.documento === 'BIBLIA' ? `\n(botão desta passagem: oratio:biblia?ref=${h.rec.ref.replace(/ /g, '%20')} — se citar só alguns versículos, acrescente ,v ou ,v-v ao final da ref)` : ''
    return `### ${h.rec.ref} — ${h.rec.fonte}\n(${h.rec.contexto})\n${t}${botao}`
  })
  return `

📚 FONTES CONSULTADAS (texto oficial, trechos recuperados para esta pergunta):
${blocos.join('\n\n')}

REGRAS DE USO DESTAS FONTES (OBRIGATÓRIAS):
- Cite número de cânon ou de parágrafo da IGMR **somente** se ele aparece acima. Cite pelo formato "${hits[0].rec.ref}".
- Quando citar, transcreva só o trecho que sustenta a resposta (curto) e diga a fonte.
- Se os trechos acima não respondem à pergunta, diga que não encontrou a norma na base consultada e recomende o pároco ou a diocese. Não complete com número de memória.
- Separe o que o texto diz literalmente do que é interpretação sua.
- Passagem bíblica acima é a da Bíblia do app: se for oferecer uma, copie o texto exato e dê o botão [ref](oratio:biblia?ref=...). A regra de "não encontrei a norma" vale só para perguntas de norma.
`
}
