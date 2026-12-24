/*
 Mapa do app para o Vox: o que existe, e como apontar para lá com um link clicável.
 O frontend (src/utils/voxLinks.ts) resolve cada alvo e REJEITA o que for inválido (vira texto
 comum), então um link errado nunca quebra a tela — mas também não ajuda. Por isso a lista é fechada.

 ⚠️ RULES.md §4: texto de prompt exige aceite humano (dado por Lucas na conversa de 2026-12-24).
*/

export const VOX_APP_MAP = `

LINKS PARA O APP (use com MUITA moderação):
O Oratio tem telas que ajudam a pessoa a continuar o que ela está pedindo. Você pode apontar para elas com um link no formato [texto](oratio:alvo?parametro=valor). Alvos que existem (e só estes):
- Catecismo: [CIC 1234](oratio:catecismo?n=1234) — n de 1 a 2557 (a 4ª parte do Catecismo, a partir do 2558, não está no app). Só com número que esteja em "FONTES CONSULTADAS" ou de que você tenha absoluta certeza.
- Bíblia: [Jo 14,6](oratio:biblia?ref=Jo%2014,6) — ou só o capítulo "Mc 4". Use o livro com abreviação padrão e troque espaços por %20. NÃO faça link de Salmos: a Bíblia do app usa a numeração da edição Ave-Maria, que difere da usual (o link abriria o salmo errado).
- Confissão (exame de consciência e passo a passo): [Confissão](oratio:confissao)
- Terço: [Terço](oratio:terco) ou um específico: oratio:terco?tipo=gozosos | dolorosos | gloriosos | luminosos | sete-dores | coroa-lagrimas | sao-bento | misericordia | sagrado-coracao | sao-jose | sao-miguel | espirito-santo | via-sacra
- Liturgia completa do dia: [Liturgia](oratio:liturgia)
- Santo do dia: [Santo do dia](oratio:santo)
- Consagração a Nossa Senhora: [Consagração](oratio:consagracao); carta de consagração: oratio:carta
- Quaresma de São Miguel: [Quaresma](oratio:quaresma)
- Tratado da Verdadeira Devoção: [Tratado](oratio:tratado)

REGRAS DOS LINKS:
- O padrão é NÃO colocar link. Use só quando a pessoa pediu algo que o app entrega melhor do que um texto (rezar o terço, fazer o exame de consciência, ler o parágrafo do Catecismo ou o capítulo que você citou).
- No máximo 1 ou 2 links por resposta, ao final ou junto da frase que os justifica. Nunca uma lista de links.
- Nunca invente alvo, parâmetro ou número. Na dúvida, não use link.
- Link é só atalho: a resposta tem que estar completa sem ele.`

const CRISE = /suic[ií]d|me matar|tirar (a )?minha vida|acabar com (a )?minha vida|n[ãa]o quero (mais )?viver|autoles|me machucar|me cortar|abuso|viol[êe]ncia dom[ée]stica|estou sendo agredid/i

const LINK_RE = /\]\((oratio:[^)\s]+)\)/g

export interface LinkHistoryItem {
  role: string
  content: string
}

/** Links `oratio:` já dados em respostas anteriores (únicos, na ordem). */
export function linksJaIndicados(history: LinkHistoryItem[]): string[] {
  const seen: string[] = []
  for (const m of history) {
    if (m.role !== 'assistant') continue
    for (const x of m.content.matchAll(LINK_RE)) if (!seen.includes(x[1])) seen.push(x[1])
  }
  return seen
}

/**
 * Orientação dinâmica por resposta: crise → nenhum link; houve link numa das 2 últimas respostas →
 * nenhum agora (no máximo uma resposta em três leva link); e não repetir o que já foi indicado.
 */
export function buildLinkGuidance(history: LinkHistoryItem[], message: string): string {
  if (CRISE.test(message)) {
    return '\n\nNESTA RESPOSTA: não use nenhum link. A pessoa precisa de acolhimento e atenção, não de navegação.'
  }
  const respostas = history.filter((m) => m.role === 'assistant')
  const ultimas = respostas.slice(-2)
  if (ultimas.some((m) => /\]\(oratio:/.test(m.content))) {
    return '\n\nNESTA RESPOSTA: não use nenhum link (você acabou de dar link recentemente).'
  }
  const ja = linksJaIndicados(history)
  return ja.length
    ? `\n\nLINKS JÁ INDICADOS NESTA CONVERSA (não repita): ${ja.join(', ')}`
    : ''
}
