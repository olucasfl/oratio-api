import { findBibleRefs, resolverLivro } from './bible-ref';

describe('bible-ref', () => {
  it('resolve livros e abreviações (Jo é o Evangelho; Jó só com acento)', () => {
    expect(resolverLivro('Jo')).toBe('São João');
    expect(resolverLivro('Jó')).toBe('Jó');
    expect(resolverLivro('1Cor')).toBe('I Coríntios');
    expect(resolverLivro('São João')).toBe('São João');
    expect(resolverLivro('Leia')).toBeNull();
  });

  it('acha referências com versículo e intervalo em texto livre', () => {
    expect(findBibleRefs('O que diz Jo 14,6?')).toEqual([{ livro: 'São João', capitulo: 14, de: 6 }]);
    expect(findBibleRefs('Leia 1Cor 13,4-7 hoje')).toEqual([{ livro: 'I Coríntios', capitulo: 13, de: 4, ate: 7 }]);
    expect(findBibleRefs('Mateus 5:3')).toEqual([{ livro: 'São Mateus', capitulo: 5, de: 3 }]);
  });

  it('não confunde número comum com capítulo ("os 5 pães")', () => {
    expect(findBibleRefs('tenho 5 pães e os 5 filhos')).toEqual([]);
  });

  it('não busca Salmos por número (numeração do app difere da usual)', () => {
    expect(findBibleRefs('Sl 23,1')).toEqual([]);
    expect(findBibleRefs('Salmo 23')).toEqual([]);
  });

  it('capítulo sem versículo só com nome de livro por extenso', () => {
    expect(findBibleRefs('Marcos 4')).toEqual([{ livro: 'São Marcos', capitulo: 4 }]);
    expect(findBibleRefs('Mc 4')).toEqual([]);
  });

  it('livro numerado por extenso, 1 Pedro, I Pedro, 2 João', () => {
    for (const txt of ['O que diz 1 Pedro 5,7?', 'O que diz I Pedro 5,7?']) {
      expect(findBibleRefs(txt)).toEqual([{ livro: 'I São Pedro', capitulo: 5, de: 7 }]);
    }
    expect(findBibleRefs('veja 2 João 1,6')).toEqual([{ livro: 'II São João', capitulo: 1, de: 6 }]);
    expect(findBibleRefs('O que diz Jo 14,6?')).toEqual([{ livro: 'São João', capitulo: 14, de: 6 }]);
  });
});
