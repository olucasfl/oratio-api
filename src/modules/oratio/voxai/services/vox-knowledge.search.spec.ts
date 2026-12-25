import { buildIndex, formatKnowledgeSection, parseExplicitRefs, search, type KnowledgeRecord } from './vox-knowledge.search';

// Texto SINTÉTICO (não é o código oficial): só exercita a mecânica de busca.
const rec = (documento: string, ordem: number, texto: string, contexto = 'Contexto'): KnowledgeRecord => ({
  documento,
  ref: documento === 'CDC' ? `can. ${ordem}` : documento === 'CIC' ? `CIC ${ordem}` : `IGMR ${ordem}`,
  ordem,
  contexto,
  texto,
  fonte: 'Fonte de teste',
});

const records = [
  rec('CDC', 1248, 'Cumpre o preceito de participar na Missa quem assiste à celebração no dia festivo ou na tarde do dia antecedente.', 'Dos tempos sagrados'),
  rec('CDC', 874, 'Para assumir o múnus de padrinho requer-se ter completado dezasseis anos e ter recebido o batismo.', 'Do batismo'),
  rec('CDC', 919, 'Quem vai receber a Eucaristia abstenha-se de qualquer comida e bebida pelo espaço de uma hora.', 'Da Eucaristia'),
  rec('IGMR', 372, 'As Missas rituais são proibidas nos domingos do Advento, da Quaresma e da Páscoa e nas solenidades.', 'Missas rituais'),
  rec('IGMR', 11, 'O Concílio de Trento reconheceu o valor catequético da celebração em língua vernácula.', 'Proêmio'),
];
records.push(
  { documento: 'BIBLIA', ref: 'São João 14', ordem: 3014, contexto: 'Novo Testamento > São João', fonte: 'Fonte de teste',
    texto: '[1] Não se perturbe o vosso coração.\n[5] Disse Tomé.\n[6] Jesus lhe respondeu: Eu sou o caminho, a verdade e a vida.\n[7] Se me conhecêsseis.' },
  rec('CIC', 1030, 'Os que morrem na graça e na amizade de Deus, mas não de todo purificados, sofrem uma purificação.', 'Purgatório'),
);
const idx = buildIndex(records);

describe('vox-knowledge.search', () => {
  it('reconhece referências explícitas em várias grafias', () => {
    expect(parseExplicitRefs('o que diz o cân. 1248?')).toEqual([{ documento: 'CDC', ordem: 1248 }]);
    expect(parseExplicitRefs('cânon 874 e can 919')).toEqual([
      { documento: 'CDC', ordem: 874 },
      { documento: 'CDC', ordem: 919 },
    ]);
    expect(parseExplicitRefs('IGMR n. 372')).toEqual([{ documento: 'IGMR', ordem: 372 }]);
    expect(parseExplicitRefs('Instrução Geral do Missal Romano, 372')).toEqual([{ documento: 'IGMR', ordem: 372 }]);
  });

  it('reconhece referência ao Catecismo', () => {
    expect(parseExplicitRefs('o que diz o CIC 1234?')).toEqual([{ documento: 'CIC', ordem: 1234 }]);
    expect(parseExplicitRefs('Catecismo, §2558')).toEqual([{ documento: 'CIC', ordem: 2558 }]);
    expect(parseExplicitRefs('parágrafo 1030 do Catecismo')).toEqual([{ documento: 'CIC', ordem: 1030 }]);
    expect(parseExplicitRefs('Catecismo 9999')).toEqual([]);
  });

  it('busca o versículo da Bíblia por referência e recorta só os versículos pedidos', () => {
    const [h] = search(idx, 'O que diz Jo 14,6?');
    expect(h.rec.ref).toBe('São João 14,6');
    expect(h.rec.texto).toContain('caminho, a verdade e a vida');
    expect(h.rec.texto).not.toContain('Tomé');
    const [r] = search(idx, 'Jo 14,6-7');
    expect(r.rec.texto).toContain('[7]');
  });

  it('a Bíblia não entra na busca por assunto', () => {
    expect(search(idx, 'Jesus caminho verdade vida')).toEqual([]);
  });

  it('acha o Catecismo por número', () => {
    expect(search(idx, 'o que diz o CIC 1030?')[0].rec.ref).toBe('CIC 1030');
  });

  it('ignora número fora da obra (cânon 9999, IGMR 500)', () => {
    expect(parseExplicitRefs('cân. 9999 e IGMR 500')).toEqual([]);
  });

  it('devolve o trecho exato quando há referência explícita', () => {
    const hits = search(idx, 'O que diz o cânon 1248?');
    expect(hits[0].rec.ref).toBe('can. 1248');
    expect(hits[0].explicit).toBe(true);
  });

  it('busca por assunto e entende "baptismo/batismo" e sinônimos', () => {
    const hits = search(idx, 'Quem pode ser padrinho de batismo?', { minScore: 1 });
    expect(hits[0].rec.ref).toBe('can. 874');
  });

  it('não devolve nada para conversa sem assunto normativo', () => {
    expect(search(idx, 'oi tudo bem?')).toEqual([]);
    expect(search(idx, 'o que é a graça de Deus?')).toEqual([]);
  });

  it('formata a seção com a regra de só citar o que está nela', () => {
    const section = formatKnowledgeSection(search(idx, 'cân. 1248'));
    expect(section).toContain('FONTES CONSULTADAS');
    expect(section).toContain('can. 1248');
    expect(section).toContain('somente');
  });

  it('seção vazia quando não há trechos', () => {
    expect(formatKnowledgeSection([])).toBe('');
  });

  it('corta trechos longos', () => {
    const longo = buildIndex([rec('CDC', 1, 'palavra '.repeat(500))]);
    const section = formatKnowledgeSection(search(longo, 'cân. 1'));
    expect(section).toContain('[…]');
  });

  it('passagem da Bíblia vem com a dica do botão (ref com %20); outras fontes não', () => {
    const bib = { rec: { documento: 'BIBLIA', ref: 'São Mateus 11', ordem: 1, contexto: 'Bíblia', fonte: 'Bíblia Ave-Maria', texto: '[28] Vinde a mim' }, score: Infinity, explicit: true } as any;
    const cdc = { rec: { documento: 'CDC', ref: 'can. 1248', ordem: 1248, contexto: 'x', fonte: 'Código', texto: 'Cumpre o preceito.' }, score: 9, explicit: false } as any;
    const t = formatKnowledgeSection([bib, cdc]);
    expect(t).toContain('oratio:biblia?ref=São%20Mateus%2011');
    expect(t.match(/botão desta passagem/g)).toHaveLength(1);
  });
});
