import { DOCTRINAL_QUESTION, VOX_CITATION_RULES, VOX_LITURGY_RULES, VOX_NORM_MODE, capHistory, isNormQuestion, pickTemperature } from './vox.rules';

describe('vox.rules', () => {
  it('usa temperatura baixa em pergunta de norma e média no resto', () => {
    expect(pickTemperature('Missa de sábado com liturgia de casamento vale como dominical?')).toBe(0.2);
    expect(pickTemperature('O que diz o cânon 1248?')).toBe(0.2);
    expect(pickTemperature('Estou ansioso, pode me ajudar a rezar?')).toBe(0.5);
  });

  it('capHistory mantém as mais recentes dentro do teto e sempre a última', () => {
    const msgs = [{ content: 'a'.repeat(100) }, { content: 'b'.repeat(100) }, { content: 'c'.repeat(100) }];
    expect(capHistory(msgs, 250).map((m) => m.content[0])).toEqual(['b', 'c']);
    expect(capHistory([{ content: 'x'.repeat(999) }], 10)).toHaveLength(1);
  });

  it('as regras proíbem inventar número e prometer o que não faz', () => {
    expect(VOX_CITATION_RULES).toMatch(/Nunca invente número/);
    expect(VOX_CITATION_RULES).toMatch(/Nunca ofereça/);
    expect(VOX_CITATION_RULES).toMatch(/TEXTO DE VERSÍCULO/);
    expect(VOX_CITATION_RULES).toMatch(/DÊ o botão na mesma resposta/);
  });

  it('modo norma só liga com fonte recuperada E pergunta de norma', () => {
    expect(isNormQuestion('Missa de sábado com liturgia de casamento vale como dominical?', true)).toBe(true);
    expect(isNormQuestion('Missa de sábado com liturgia de casamento vale como dominical?', false)).toBe(false);
    expect(isNormQuestion('Estou ansioso, pode me ajudar a rezar?', true)).toBe(false);
  });

  it('o modo norma proíbe concluir sem frase literal e manda dizer o que o texto não diz', () => {
    expect(VOX_NORM_MODE).toMatch(/O que as fontes não dizem/);
    expect(VOX_NORM_MODE).toMatch(/PROIBIDO dar um veredito diferente/);
    expect(VOX_NORM_MODE).toMatch(/RESPOSTA DIRETA/);
  });

  it('perguntas de casamento e Missa ritual entram no modo norma; conversa comum não', () => {
    expect(DOCTRINAL_QUESTION.test('Posso celebrar um casamento com Missa ritual num domingo da Quaresma?')).toBe(true);
    expect(DOCTRINAL_QUESTION.test('Qual oração é permitida no matrimônio?')).toBe(true);
    expect(DOCTRINAL_QUESTION.test('Estou com medo por causa do trabalho')).toBe(false);
    expect(DOCTRINAL_QUESTION.test('Quero fazer a consagração a Nossa Senhora')).toBe(false);
  });

  it('regras da liturgia: só o campo Liturgia, grau como está escrito e botões com data para outro dia', () => {
    expect(VOX_LITURGY_RULES).toMatch(/SOMENTE a que consta no campo "Liturgia"/);
    expect(VOX_LITURGY_RULES).toMatch(/EXATAMENTE como está escrito/);
    expect(VOX_LITURGY_RULES).toContain('oratio:liturgia?data=AAAA-MM-DD');
    expect(VOX_LITURGY_RULES).toContain('oratio:santo?data=AAAA-MM-DD');
    expect(VOX_LITURGY_RULES).toMatch(/Só para hoje/);
  });
});
