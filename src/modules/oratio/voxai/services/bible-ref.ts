/*
 Referências bíblicas em texto livre ("Jo 14,6", "Sl 23", "1Cor 13,4-7", "São João 3:16") → livro/capítulo/versículos.
 Livros e abreviações iguais aos do frontend (src/utils/voxLinks.ts), na ordem do JSON da Bíblia Ave-Maria.
*/

export const LIVROS = [
  'Gênesis', 'Êxodo', 'Levítico', 'Números', 'Deuteronômio', 'Josué', 'Juízes', 'Rute', 'I Samuel', 'II Samuel',
  'I Reis', 'II Reis', 'I Crônicas', 'II Crônicas', 'Esdras', 'Neemias', 'Tobias', 'Judite', 'Ester', 'Jó',
  'Salmos', 'I Macabeus', 'II Macabeus', 'Provérbios', 'Eclesiastes', 'Cântico dos Cânticos', 'Sabedoria',
  'Eclesiástico', 'Isaías', 'Jeremias', 'Lamentações', 'Baruc', 'Ezequiel', 'Daniel', 'Oséias', 'Joel', 'Amós',
  'Abdias', 'Jonas', 'Miquéias', 'Naum', 'Habacuc', 'Sofonias', 'Ageu', 'Zacarias', 'Malaquias',
  'São Mateus', 'São Marcos', 'São Lucas', 'São João', 'Atos dos Apóstolos', 'Romanos', 'I Coríntios',
  'II Coríntios', 'Gálatas', 'Efésios', 'Filipenses', 'Colossenses', 'I Tessalonicenses', 'II Tessalonicenses',
  'I Timóteo', 'II Timóteo', 'Tito', 'Filêmon', 'Hebreus', 'São Tiago', 'I São Pedro', 'II São Pedro',
  'I São João', 'II São João', 'III São João', 'São Judas', 'Apocalipse',
] as const

const ABREV: Record<string, string> = {
  gn: 'Gênesis', ex: 'Êxodo', lv: 'Levítico', nm: 'Números', dt: 'Deuteronômio', js: 'Josué', jz: 'Juízes',
  rt: 'Rute', '1sm': 'I Samuel', '2sm': 'II Samuel', '1rs': 'I Reis', '2rs': 'II Reis', '1cr': 'I Crônicas',
  '2cr': 'II Crônicas', esd: 'Esdras', ne: 'Neemias', tb: 'Tobias', jt: 'Judite', est: 'Ester', sl: 'Salmos',
  '1mc': 'I Macabeus', '2mc': 'II Macabeus', pr: 'Provérbios', ecl: 'Eclesiastes', ct: 'Cântico dos Cânticos',
  sb: 'Sabedoria', eclo: 'Eclesiástico', sr: 'Eclesiástico', is: 'Isaías', jr: 'Jeremias', lm: 'Lamentações',
  br: 'Baruc', ez: 'Ezequiel', dn: 'Daniel', os: 'Oséias', jl: 'Joel', am: 'Amós', ab: 'Abdias', jn: 'Jonas',
  mq: 'Miquéias', na: 'Naum', hab: 'Habacuc', sf: 'Sofonias', ag: 'Ageu', zc: 'Zacarias', ml: 'Malaquias',
  mt: 'São Mateus', mc: 'São Marcos', lc: 'São Lucas', jo: 'São João', at: 'Atos dos Apóstolos', rm: 'Romanos',
  '1cor': 'I Coríntios', '2cor': 'II Coríntios', gl: 'Gálatas', ef: 'Efésios', fl: 'Filipenses', cl: 'Colossenses',
  '1ts': 'I Tessalonicenses', '2ts': 'II Tessalonicenses', '1tm': 'I Timóteo', '2tm': 'II Timóteo', tt: 'Tito',
  fm: 'Filêmon', hb: 'Hebreus', tg: 'São Tiago', '1pd': 'I São Pedro', '2pd': 'II São Pedro', '1jo': 'I São João',
  '2jo': 'II São João', '3jo': 'III São João', jd: 'São Judas', ap: 'Apocalipse',
}

function chave(texto: string): string {
  let t = texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\./g, '').trim()
  t = t.replace(/\bsao\b/g, ' ').trim() // antes do numeral: "I São Pedro" e "1 Pedro" dão a mesma chave
  t = t.replace(/^(iii|ii|i)\s+/, (_m, r: string) => String(r.length))
  return t.replace(/\s+/g, '')
}

let indice: Map<string, string> | null = null
function indiceDeLivros(): Map<string, string> {
  if (indice) return indice
  const m = new Map<string, string>()
  for (const nome of LIVROS) m.set(chave(nome), nome)
  for (const [a, nome] of Object.entries(ABREV)) m.set(a, nome)
  m.set('jo', 'São João')
  m.set('joao', 'São João')
  m.set('cantares', 'Cântico dos Cânticos')
  m.set('cantico', 'Cântico dos Cânticos')
  m.set('atos', 'Atos dos Apóstolos')
  m.set('siracida', 'Eclesiástico')
  indice = m
  return m
}

export function resolverLivro(texto: string): string | null {
  if (texto.trim().toLowerCase() === 'jó') return 'Jó' // "Jo" sem acento é o Evangelho
  return indiceDeLivros().get(chave(texto)) ?? null
}

export interface BibleRef {
  livro: string
  capitulo: number
  de?: number
  ate?: number
}

/*
 Procura referências em texto livre. Exige o versículo, ou o capítulo com nome de livro de 4+ letras
 (evita "os 5 pães" → Oséias 5). Aceita "Jo 14,6", "Jo 14:6-8", "1 Cor 13,4", "Sl 23", "Salmo 23".
*/
const NUM = String.raw`(\d{1,3})(?:\s*[,:]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?(?!\d)`
// livros numerados ("1Cor", "2 Tm", "I Coríntios") primeiro: senão "Leia 1Cor 13" vira "Leia 1"
const RE_NUMERADO = new RegExp(String.raw`(?<![\p{L}\d])((?:[123]|I{1,3})\s?[A-Za-zÀ-ÿ]{2,12}\.?)\s*` + NUM, 'gu')
const RE_SIMPLES = new RegExp(String.raw`(?<![\p{L}\d])((?:São\s+)?[A-Za-zÀ-ÿ]{2,20}\.?(?:\s+dos\s+[A-Za-zÀ-ÿ]+)?)\s*` + NUM, 'gu')

/* O app usa a numeração dos Salmos da edição Ave-Maria (Vulgata: "O Senhor é meu pastor" = Sl 22), diferente
   da que o povo e o próprio Vox conhecem (Sl 23). Não buscar salmo por número evita citar o salmo errado. */
const SEM_BUSCA = new Set(['Salmos'])

export function findBibleRefs(texto: string, max = 3): BibleRef[] {
  const out: BibleRef[] = []
  const vistos = new Set<number>()
  for (const re of [RE_NUMERADO, RE_SIMPLES]) {
    for (const m of texto.matchAll(re)) {
      if (vistos.has(m.index!)) continue
      const nomeBruto = m[1].replace(/\.$/, '')
      const livro = resolverLivro(nomeBruto === 'Salmo' ? 'Salmos' : nomeBruto)
      if (!livro || SEM_BUSCA.has(livro)) continue
      const temVersiculo = m[3] !== undefined
      if (!temVersiculo && nomeBruto.replace(/[^A-Za-zÀ-ÿ]/g, '').length < 4) continue
      const ref: BibleRef = { livro, capitulo: Number(m[2]) }
      if (temVersiculo) {
        ref.de = Number(m[3])
        if (m[4] !== undefined && Number(m[4]) > ref.de) ref.ate = Number(m[4])
      }
      if (!out.some((r) => r.livro === ref.livro && r.capitulo === ref.capitulo && r.de === ref.de && r.ate === ref.ate)) {
        out.push(ref)
        for (let i = m.index!; i < m.index! + m[0].length; i++) vistos.add(i)
      }
      if (out.length >= max) return out
    }
  }
  return out
}
