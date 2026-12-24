/*
 Etapa 1 do "modo norma": um analista lê SÓ as fontes recuperadas e devolve, em JSON, o que elas dizem e o que
 NÃO dizem. A etapa 2 (a resposta ao usuário) é escrita a partir dessa análise. Separar "entender" de "escrever"
 é o que permite a um modelo pequeno errar muito menos — e dá para CONFERIR POR CÓDIGO que cada citação existe
 nas fontes (verifyQuotes), coisa que não se faz com um texto livre.
*/

export interface NormAnalysis {
  trechos: { ref: string; citacao: string }[]
  nao_diz: string[]
  sustentada: string
  tem_resposta: boolean
}

export const ANALYST_SYSTEM = `Você é um analista de normas da Igreja Católica. Recebe uma PERGUNTA e FONTES (trechos oficiais). Use EXCLUSIVAMENTE as fontes: nenhum conhecimento externo.
Responda SOMENTE com um JSON, sem texto fora dele, neste formato:
{
 "trechos": [ { "ref": "<referência exatamente como aparece em ###>", "citacao": "<frase COPIADA LITERALMENTE da fonte, sem alterar nenhuma palavra>" } ],
 "nao_diz": [ "<condição, exigência, exceção ou proibição que a pergunta supõe e que NENHUMA fonte afirma>" ],
 "sustentada": "<UMA frase com a única conclusão que as citações sustentam literalmente; vazio se nenhuma>",
 "tem_resposta": true|false
}
Regras: (1) cada "citacao" deve ser cópia exata de um trecho; no máximo 4 citações, as mais diretas à pergunta. (2) Se a pergunta depende de algo que as fontes não tratam, isso vai em "nao_diz" e "tem_resposta" é false. (3) Não deduza, não una fontes de assuntos diferentes, não complete com o que "costuma ser".`

export function buildAnalystUser(question: string, sourcesSection: string): string {
  return `PERGUNTA:\n${question}\n\nFONTES:${sourcesSection}`
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()

export function parseAnalysis(raw: string): NormAnalysis | null {
  try {
    const m = raw.match(/\{[\s\S]*\}/)
    if (!m) return null
    const j = JSON.parse(m[0])
    const trechos = Array.isArray(j.trechos)
      ? j.trechos
          .filter((t: any) => t && typeof t.ref === 'string' && typeof t.citacao === 'string')
          .map((t: any) => ({ ref: t.ref, citacao: t.citacao }))
      : []
    return {
      trechos,
      nao_diz: Array.isArray(j.nao_diz) ? j.nao_diz.filter((x: any) => typeof x === 'string') : [],
      sustentada: typeof j.sustentada === 'string' ? j.sustentada : '',
      tem_resposta: j.tem_resposta === true,
    }
  } catch {
    return null
  }
}

/** Mantém só as citações que existem, palavra por palavra, no texto da fonte de mesma referência. */
export function verifyQuotes(
  analysis: NormAnalysis,
  sources: { ref: string; texto: string }[],
): NormAnalysis {
  const byRef = new Map(sources.map((s) => [norm(s.ref), norm(s.texto)]))
  const trechos = analysis.trechos.filter((t) => {
    const full = byRef.get(norm(t.ref))
    const q = norm(t.citacao).replace(/^[«"“]|[»"”]$/g, '')
    return !!full && q.length >= 12 && full.includes(q)
  })
  // Sem citação verificada não há "resposta sustentada": descarta a conclusão do analista.
  return trechos.length
    ? { ...analysis, trechos }
    : { ...analysis, trechos, sustentada: '', tem_resposta: false }
}

export function formatAnalysisForPrompt(a: NormAnalysis): string {
  const linhas: string[] = []
  if (a.trechos.length) {
    linhas.push('Citações VERIFICADAS (conferidas literalmente nas fontes):')
    for (const t of a.trechos) linhas.push(`- ${t.ref}: "${t.citacao}"`)
  } else {
    linhas.push('Nenhuma citação das fontes responde diretamente à pergunta.')
  }
  if (a.nao_diz.length) {
    linhas.push('As fontes NÃO afirmam:')
    for (const n of a.nao_diz) linhas.push(`- ${n}`)
  }
  linhas.push(
    a.sustentada
      ? `Conclusão que as citações sustentam literalmente: ${a.sustentada}`
      : 'As fontes consultadas não decidem a questão: diga isso e oriente o pároco.',
  )
  return `

ANÁLISE VERIFICADA DAS FONTES (feita antes desta resposta; é a ÚNICA base das suas afirmações normativas):
${linhas.join('\n')}
Escreva a resposta a partir desta análise. Não afirme exigência, exceção ou proibição que não esteja nas citações verificadas. Se a análise diz que as fontes não decidem, diga exatamente isso.`
}
