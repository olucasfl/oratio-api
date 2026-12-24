import { VoxAppGuideService, formatPrayerCatalog } from './vox-app-guide.service';

describe('formatPrayerCatalog', () => {
  it('lista categorias reais com títulos e o link da categoria', () => {
    const t = formatPrayerCatalog([{ name: 'Proteção', slug: 'protecao', titles: ['Oração A', 'Oração B'] }]);
    expect(t).toContain('Proteção (oratio:oracao?slug=protecao): Oração A; Oração B');
    expect(t).toContain('NUNCA escreva o texto da oração');
  });
  it('ignora categoria vazia ou com slug inválido', () => {
    expect(formatPrayerCatalog([
      { name: 'Vazia', slug: 'vazia', titles: [] },
      { name: 'Ruim', slug: 'Slug Ruim!', titles: ['x'] },
    ])).toBe('');
  });
  it('limita títulos por categoria e o tamanho total', () => {
    const muitos = Array.from({ length: 40 }, (_, i) => `Oração ${i}`);
    const t = formatPrayerCatalog([{ name: 'Grande', slug: 'grande', titles: muitos }]);
    expect(t).toContain('e mais 25');
    const cats = Array.from({ length: 200 }, (_, i) => ({ name: `Cat ${i}`, slug: `cat-${i}`, titles: muitos }));
    expect(formatPrayerCatalog(cats).length).toBeLessThan(6000);
  });
});

describe('VoxAppGuideService.prayerCatalog', () => {
  it('lê do banco, guarda em cache e nunca lança', async () => {
    const findMany = jest.fn().mockResolvedValue([{ name: 'Proteção', slug: 'protecao', prayers: [{ title: 'Oração A' }] }]);
    const svc = new VoxAppGuideService({ prayerCategory: { findMany } } as any);
    expect(await svc.prayerCatalog()).toContain('protecao');
    await svc.prayerCatalog();
    expect(findMany).toHaveBeenCalledTimes(1);
    const quebrado = new VoxAppGuideService({ prayerCategory: { findMany: jest.fn().mockRejectedValue(new Error('sem tabela')) } } as any);
    expect(await quebrado.prayerCatalog()).toBe('');
  });
});
