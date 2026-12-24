import { findInvalidCitations } from './citation-check';

describe('findInvalidCitations', () => {
  it('aceita números dentro dos limites das obras', () => {
    expect(findInvalidCitations('Veja o CIC 1234, o cân. 1248 §1 e a IGMR 372.')).toEqual([]);
  });

  it('pega número impossível de cada obra', () => {
    const bad = findInvalidCitations('Catecismo 9000; cân. 2100; IGMR 500; cânon 0');
    expect(bad.map((b) => `${b.obra}:${b.numero}`)).toEqual(['CIC:9000', 'CDC:2100', 'CDC:0', 'IGMR:500']);
  });

  it('não confunde número solto com citação', () => {
    expect(findInvalidCitations('Em 2024, 3000 pessoas foram à Missa.')).toEqual([]);
  });
});
