# Base de consulta do Vox

O Vox consulta trechos oficiais (Código de Direito Canônico, IGMR) **antes** de responder, para citar
com número certo em vez de lembrar de memória.

**O texto NÃO vai para o Git** (tem direitos autorais; o repositório é público). Aqui só vivem o
código que extrai e o que busca. O texto fica na tabela `VoxKnowledge` do banco.

## Passo a passo (feito por um humano)

1. Criar a tabela: ver `prisma/db-scripts/2026-12-24-vox-knowledge.sql` (`db push` ou o SQL à mão).
2. Gerar os arquivos de importação, fora do Git (`vox-knowledge-data/` está no `.gitignore`):
   ```bash
   pdftotext -layout codex-iuris-canonici_po.pdf cdc.txt
   pdftotext -layout instrucao-geral-do-missal-romano.pdf igmr.txt
   node scripts/vox-knowledge/extract.mjs cdc.txt igmr.txt vox-knowledge-data
   ```
   O relatório esperado: `CDC: 1752 cânones … Faltando: nenhum` e `IGMR: 399 números … Faltando: nenhum`.
3. No Supabase (SQL Editor), colar e executar `import-01.sql` … `import-09.sql`, na ordem. São reexecutáveis.
4. Conferir: `SELECT documento, count(*) FROM "VoxKnowledge" GROUP BY documento;` → CDC 1752, IGMR 399.
5. Reiniciar o backend (a base é carregada em memória na primeira pergunta e não relida).

Sem a tabela (ou vazia), o Vox funciona como antes, só sem a seção "FONTES CONSULTADAS".

## Catecismo e Bíblia (mesma tabela)

```bash
pdftotext -layout catecismo.pdf cic.txt
node scripts/vox-knowledge/extract-cic.mjs cic.txt vox-knowledge-data/cic          # cic-01.sql …
node scripts/vox-knowledge/extract-biblia.mjs ../oratio/src/data/bibliaAveMaria.json vox-knowledge-data/biblia   # biblia-01.sql …
```
Importar os `.sql` no Supabase como os demais. Os relatórios (`relatorio.txt`) listam o que o PDF não traz.

> **Atualização:** Catecismo e Bíblia NÃO precisam ser importados no banco. Os `records.json` gerados por
> `extract-cic.mjs` e `extract-biblia.mjs` são copiados (em JSON compacto) para `data/vox-knowledge/cic.json` e
> `biblia.json`, que o backend lê do disco. Só CDC e IGMR usam a tabela.
