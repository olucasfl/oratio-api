import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { VoxKnowledgeService, carregarArquivos } from './vox-knowledge.service';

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

  it('carrega Catecismo e Bíblia dos arquivos do repositório', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vox-'));
    const r = { documento: 'CIC', ref: 'CIC 1', ordem: 1, contexto: 'x', texto: 'Deus, infinitamente perfeito.', fonte: 'f' };
    writeFileSync(join(dir, 'cic.json'), JSON.stringify([r]));
    expect(carregarArquivos(dir)).toEqual([r]); // biblia.json ausente: ignora sem lançar
  });

  it('arquivo corrompido não derruba o carregamento', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vox-'));
    writeFileSync(join(dir, 'cic.json'), '{não é json');
    expect(carregarArquivos(dir)).toEqual([]);
  });

  it('o banco não é consultado por CIC/BIBLIA (vêm dos arquivos)', async () => {
    const findMany = jest.fn().mockResolvedValue([row]);
    const svc = new VoxKnowledgeService({ voxKnowledge: { findMany } } as any);
    await svc.sectionFor('cân. 1248');
    expect(findMany.mock.calls[0][0].where).toEqual({ documento: { notIn: ['CIC', 'BIBLIA'] } });
  });
});
