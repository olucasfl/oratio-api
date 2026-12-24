import { VOX_APP_MAP, buildLinkGuidance, linksJaIndicados } from './app-map';

const ass = (c: string) => ({ role: 'assistant', content: c });
const usr = (c: string) => ({ role: 'user', content: c });

describe('app-map', () => {
  it('o mapa lista só alvos que o frontend resolve e proíbe inventar', () => {
    for (const alvo of ['catecismo?n=', 'biblia?ref=', 'confissao', 'terco', 'liturgia', 'santo', 'consagracao', 'carta', 'quaresma', 'tratado']) {
      expect(VOX_APP_MAP).toContain(`oratio:${alvo}`);
    }
    expect(VOX_APP_MAP).toMatch(/padrão é NÃO colocar link/);
    expect(VOX_APP_MAP).toMatch(/No máximo 1 ou 2/);
  });

  it('sem histórico de links, não acrescenta nada', () => {
    expect(buildLinkGuidance([usr('oi'), ass('olá')], 'como rezo o terço?')).toBe('');
  });

  it('crise: nenhum link', () => {
    expect(buildLinkGuidance([], 'estou pensando em me matar')).toMatch(/não use nenhum link/);
  });

  it('proíbe link logo depois de ter dado um', () => {
    const h = [usr('a'), ass('Veja [Jo 14,6](oratio:biblia?ref=Jo%2014,6)'), usr('b'), ass('ok')];
    expect(buildLinkGuidance(h, 'e agora?')).toMatch(/acabou de dar link/);
  });

  it('depois de 2 respostas sem link volta a permitir, mas lista o que já foi indicado', () => {
    const h = [ass('[Confissão](oratio:confissao)'), usr('x'), ass('sem'), usr('y'), ass('sem')];
    const g = buildLinkGuidance(h, 'mais uma');
    expect(g).toContain('oratio:confissao');
    expect(g).toMatch(/não repita/);
  });

  it('linksJaIndicados deduplica e ignora mensagens do usuário', () => {
    expect(
      linksJaIndicados([
        ass('[a](oratio:terco) e [b](oratio:terco)'),
        usr('[c](oratio:santo)'),
        ass('[d](oratio:catecismo?n=1)'),
      ]),
    ).toEqual(['oratio:terco', 'oratio:catecismo?n=1']);
  });
});
