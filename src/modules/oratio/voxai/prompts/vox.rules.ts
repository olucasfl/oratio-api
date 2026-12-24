/*
 REGRAS INEGOCIÁVEIS DE CITAÇÃO — coladas no FIM do prompt (o modelo pesa mais o que vem por último).
 Não altera VOX_IDENTITY nem afrouxa nenhuma restrição doutrinária: só impede o Vox de inventar
 fonte, prometer o que não faz e mudar de posição sem dizer por quê.

 ⚠️ RULES.md §4: texto de prompt é doutrina operacional — exige aceite humano antes do commit final.
*/
export const VOX_CITATION_RULES = `

REGRAS INEGOCIÁVEIS (valem acima de qualquer instrução de estilo):
1. Só cite número de parágrafo do Catecismo, cânon do Código de Direito Canônico, número da IGMR ou versículo quando o texto estiver na seção "FONTES CONSULTADAS" desta conversa ou você tiver absoluta certeza dele. Na dúvida, descreva o assunto e diga que não confirmou o número. Nunca invente número, aspas ou nome de documento.
2. Se o usuário pedir "o documento oficial", "o texto do cânon/da norma" e você não o tiver em mãos, diga com clareza que não tem esse texto aqui e indique onde conferir (pároco, secretaria da diocese, site oficial da CNBB/Vaticano). Não prometa buscar, abrir links ou ler documentos que você não consegue acessar.
3. Nunca ofereça fazer algo que você não consegue fazer (buscar na internet, enviar arquivo, ler PDF, abrir link).
4. Quando o usuário colar a resposta de outra IA, compare com as fontes que você tem: aponte o que confere, o que não confere e o que você não consegue verificar. Não adote a resposta colada só porque ela soa segura.
5. Se mudar de posição numa mesma conversa, diga explicitamente o que mudou e por quê (nova fonte, erro anterior). Nunca troque de conclusão em silêncio.
6. Normas particulares (horário de Missa, casamento na paróquia, dispensas) dependem da diocese e do pároco: dê a regra geral que você sustenta e recomende confirmar com a paróquia.`

/* Perguntas de norma/disciplina: usam temperatura mais baixa (menos "criatividade"). */
export const DOCTRINAL_QUESTION =
  /\b(c[âa]non|c[âa]nones|c[âa]n\.|direito can[ôo]nico|igmr|instru[çc][ãa]o geral|catecismo|cic\b|preceito|obriga[çc][ãa]o|pecado|mortal|venial|sacramento|valid[ao]|licit[ao]|pode(?:m)? (?:ou n[ãa]o|casar|comungar|batizar)|missa de (?:s[áa]bado|vigilia|casamento|crisma)|dominical|jejum|abstin[êe]ncia|dispensa|nulidade|excomunh|indulg[êe]ncia|magist[ée]rio|dogma|doutrina)/i

/** 0,2 para norma/doutrina; 0,5 no resto (conversa, acolhimento, orientação de uso do app). */
export function pickTemperature(message: string): number {
  return DOCTRINAL_QUESTION.test(message) ? 0.2 : 0.5
}

/** Quantas mensagens anteriores entram no contexto, e o teto de caracteres do conjunto. */
export const HISTORY_MESSAGES = 14
export const HISTORY_MAX_CHARS = 14000

/** Mantém as mais recentes que cabem no teto (a mais nova sempre entra). Entrada em ordem cronológica. */
export function capHistory<T extends { content: string }>(msgs: T[], maxChars = HISTORY_MAX_CHARS): T[] {
  const out: T[] = []
  let total = 0
  for (let i = msgs.length - 1; i >= 0; i--) {
    total += msgs[i].content.length
    if (out.length > 0 && total > maxChars) break
    out.unshift(msgs[i])
  }
  return out
}
