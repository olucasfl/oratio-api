/*
 Validador numérico de citações. Não prova que a citação está certa — pega as impossíveis:
 um número que não existe na obra (CIC 1–2865, CDC 1–1752, IGMR 1–399). Serve para registrar
 em log (métrica de alucinação) e para a suíte de perguntas-ouro; não altera a resposta.
*/
export interface CitationProblem {
  obra: 'CIC' | 'CDC' | 'IGMR'
  numero: number
  trecho: string
}

const LIMITES = { CIC: 2865, CDC: 1752, IGMR: 399 } as const

export function findInvalidCitations(text: string): CitationProblem[] {
  const out: CitationProblem[] = []
  const push = (obra: keyof typeof LIMITES, raw: string, trecho: string) => {
    const n = Number(raw)
    if (!Number.isFinite(n) || n < 1 || n > LIMITES[obra]) out.push({ obra, numero: n, trecho })
  }
  // Catecismo: "CIC 1234", "Catecismo, 1234", "Catecismo §1234", "CIC §§ 1234-1236"
  for (const m of text.matchAll(/\b(?:CIC|Catecismo(?: da Igreja Cat[óo]lica)?)\s*(?:,|n[º°o.]?|§§?)?\s*(\d{1,5})/g)) push('CIC', m[1], m[0])
  // Código de Direito Canônico: "cân. 1248", "cânon 1248", "can. 1248 §1", "cc. 1248"
  for (const m of text.matchAll(/\bc[âa]n(?:on|one)?s?\.?\s*(\d{1,5})/gi)) push('CDC', m[1], m[0])
  // IGMR: "IGMR 372", "IGMR n. 372"
  for (const m of text.matchAll(/\bIGMR\s*(?:,)?\s*(?:n[º°o.]?\s*)?(\d{1,5})/g)) push('IGMR', m[1], m[0])
  return out
}
