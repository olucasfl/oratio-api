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
  ressalvas: string[]
  tem_resposta: boolean
}

export const ANALYST_SYSTEM = `Você é um analista de normas da Igreja Católica. Recebe uma PERGUNTA e FONTES (trechos oficiais). Use EXCLUSIVAMENTE as fontes: nenhum conhecimento externo.
Responda SOMENTE com um JSON, sem texto fora dele, neste formato:
{
 "trechos": [ { "ref": "<referência exatamente como aparece em ###>", "citacao": "<frase COPIADA LITERALMENTE da fonte, sem alterar nenhuma palavra>" } ],
 "nao_diz": [ "<condição, exigência, exceção ou proibição que a pergunta supõe e que NENHUMA fonte afirma>" ],
 "sustentada": "<a RESPOSTA DIRETA ao CASO EXATO da pergunta, em UMA frase, começando por Sim, Não ou 'As fontes consultadas não decidem esta questão.' Só use Sim ou Não se as citações dizem isso literalmente para este caso>",
 "ressalvas": [ "<situação em que a resposta muda ou fica proibida SEGUNDO AS PRÓPRIAS FONTES (ex.: dias em que a IGMR proíbe Missa ritual); vazio se não houver>" ],
 "tem_resposta": true|false
}
Regras: (1) cada "citacao" deve ser cópia exata de um trecho; no máximo 4 citações, as mais diretas à pergunta. (2) Se a pergunta depende de algo que as fontes não tratam, isso vai em "nao_diz" e "tem_resposta" é false. (3) Não deduza, não una fontes de assuntos diferentes, não complete com o que "costuma ser". (4) PASSO OBRIGATÓRIO: antes de responder, compare o caso exato da pergunta (dia da semana, horário, tipo de celebração, tempo litúrgico) com o que cada citação PREVÊ. Se o caso da pergunta ficar FORA do que o texto prevê (por exemplo, o texto prevê 'o próprio dia festivo' ou 'a tarde do dia antecedente' e a pergunta fala de outro dia), a resposta é Não, citando o que o texto prevê. Nunca copie uma resposta genérica sem checar o caso. SEMPRE registre em "ressalvas" qualquer norma presente nas fontes que proíba ou restrinja o tipo de celebração em certos dias (ex.: IGMR 372 sobre Missas rituais), mesmo que a resposta direta seja Sim. Responda exatamente o que foi perguntado: NÃO suponha dia da semana, local ou circunstância que a pergunta não informou; se isso muda a resposta segundo as fontes, ponha em "ressalvas". (5) Se uma fonte diz que cumpre quem assiste à Missa "onde quer que se celebre em rito católico", isso vale para qualquer Missa em rito católico, e nenhuma fonte que não exclua expressamente um tipo de Missa permite excluí-lo.`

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
      ressalvas: Array.isArray(j.ressalvas) ? j.ressalvas.filter((x: any) => typeof x === 'string') : [],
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
      ? `RESPOSTA DIRETA (verificada): ${a.sustentada}`
      : 'As fontes consultadas não decidem a questão: diga isso e oriente o pároco.',
  )
  if (a.ressalvas.length) {
    linhas.push('Ressalvas segundo as próprias fontes:')
    for (const r of a.ressalvas) linhas.push(`- ${r}`)
  }
  return `

ANÁLISE VERIFICADA DAS FONTES (feita antes desta resposta; é a ÚNICA base das suas afirmações normativas):
${linhas.join('\n')}
Estruture a resposta em 4 partes e NADA além delas: (1) a RESPOSTA DIRETA acima, sem trocar o veredito; (2) os trechos citados, literais; (3) as ressalvas e o que as fontes não dizem; (4) uma linha mandando confirmar com o pároco. NÃO escreva parágrafo de orientação prática, consequência ou alternativa que não esteja nas citações (ex.: o que fazer no lugar da Missa), e cite SOMENTE referências (CIC, cânon, IGMR) que apareçam nas citações verificadas acima. Não afirme exigência, exceção ou proibição que não esteja nas citações verificadas, e não suponha dados que a pergunta não trouxe (dia, local). Se a análise diz que as fontes não decidem, diga exatamente isso.`
}


/*
 Etapa 0: o modelo forte decide O QUE BUSCAR. A busca por palavras só acha o que a pergunta menciona com as
 mesmas palavras do texto; o planejador traduz a pergunta em termos do vocabulário oficial e em referências
 prováveis. Referência errada não faz mal: a busca só a traz se existir, e o analista (etapa 1) diz se ela trata do
 assunto ou não.
*/
export const PLANNER_SYSTEM = `Você ajuda o assistente de um app católico (Oratio) a buscar, DENTRO do app, o que serve para responder à mensagem do usuário: Bíblia, Catecismo da Igreja Católica, Código de Direito Canônico, Instrução Geral do Missal Romano (IGMR) e a biblioteca de orações do app.
Responda SOMENTE com um JSON, sem texto fora dele:
{
 "termos": [ "<até 8 palavras do VOCABULÁRIO OFICIAL (ex.: preceito, matrimónio, vigília, Missa ritual, consolação)>" ],
 "referencias": [ "<até 5 referências para ler no app: passagem bíblica (ex.: Fl 4,6-7 · Mt 11,28-30 · 1Pd 5,7), parágrafo do Catecismo (CIC 2180), cânon (cân. 1248) ou IGMR 372>" ],
 "oracoes": [ "<até 2 TÍTULOS EXATOS da lista 'BIBLIOTECA DE ORAÇÕES DO APP', se houver uma que combine com a situação da pessoa>" ]
}
Regras: não responda à pergunta; só indique onde procurar. Se a pergunta envolve Missa ritual (casamento, batismo, exéquias, confirmação etc.), inclua IGMR 372 nas referências. Para quem conta uma dificuldade (medo, tristeza, luto, ansiedade, doença, decisão), indique 1 ou 2 passagens bíblicas que consolem ou orientem e, se houver, uma oração da lista. Não use Salmos nas referências. Só use títulos de oração que estejam na lista; se não houver, deixe "oracoes" vazio. Se não tiver certeza de uma referência, omita-a.`

export interface SearchPlan {
  termos: string[]
  referencias: string[]
  oracoes: string[]
}

export function parsePlan(raw: string): SearchPlan | null {
  try {
    const m = raw.match(/\{[\s\S]*\}/)
    if (!m) return null
    const j = JSON.parse(m[0])
    const lista = (x: unknown, max: number) =>
      Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string' && v.length < 100).slice(0, max) : []
    const plan = { termos: lista(j.termos, 8), referencias: lista(j.referencias, 5), oracoes: lista(j.oracoes, 2) }
    return plan.termos.length || plan.referencias.length || plan.oracoes.length ? plan : null
  } catch {
    return null
  }
}

/** Texto que se soma à pergunta para a busca (termos e referências). */
export function planToQuery(plan: SearchPlan): string {
  return [...plan.termos, ...plan.referencias].join(' ')
}
