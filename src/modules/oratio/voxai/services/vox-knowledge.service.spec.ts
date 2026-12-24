import { VoxKnowledgeService } from './vox-knowledge.service';

const row = { documento: 'CDC', ref: 'can. 1248', ordem: 1248, contexto: 'Dos tempos sagrados', texto: 'Cumpre o preceito de participar na Missa.', fonte: 'Fonte de teste' };

describe('VoxKnowledgeService', () => {
  it('carrega uma vez e responde sem voltar ao banco', async () => {
    const findMany = jest.fn().mockResolvedValue([row]);
    const svc = new VoxKnowledgeService({ voxKnowledge: { findMany } } as any);
    expect(await svc.sectionFor('cân. 1248')).toContain('can. 1248');
    await svc.sectionFor('cân. 1248');
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(await svc.has('CDC', 1248)).toBe(true);
    expect(await svc.has('CDC', 5)).toBe(false);
  });

  it('tabela ausente (db push pendente) não derruba o Vox', async () => {
    const findMany = jest.fn().mockRejectedValue(new Error('relation "VoxKnowledge" does not exist'));
    const svc = new VoxKnowledgeService({ voxKnowledge: { findMany } } as any);
    expect(await svc.sectionFor('cân. 1248')).toBe('');
    expect(await svc.has('CDC', 1248)).toBeNull();
    await svc.sectionFor('de novo');
    expect(findMany).toHaveBeenCalledTimes(1); // não martela o banco: espera 10 min
  });

  it('tabela vazia devolve seção vazia', async () => {
    const svc = new VoxKnowledgeService({ voxKnowledge: { findMany: jest.fn().mockResolvedValue([]) } } as any);
    expect(await svc.sectionFor('cân. 1248')).toBe('');
  });
});
