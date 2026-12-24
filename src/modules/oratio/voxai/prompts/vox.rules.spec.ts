import { VOX_CITATION_RULES, capHistory, pickTemperature } from './vox.rules';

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
  });
});
