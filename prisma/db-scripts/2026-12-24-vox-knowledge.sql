-- =============================================================================
-- 2026-12-24 — VoxKnowledge (base de consulta do Vox: Código de Direito Canônico e IGMR)
-- Plano: docs/tasks/novas-features-e-melhorias.md §9.2b (Confiabilidade doutrinária)
--
-- CLASSIFICAÇÃO: 100% ADITIVA. UMA tabela nova. Nenhuma tabela ou coluna existente muda.
--
-- Este projeto NÃO tem prisma/migrations (ARCHITECTURE.md §2/§8). O AGENTE NÃO EXECUTA —
-- quem roda é o humano.
--
-- COMO APLICAR (uma das duas, não as duas):
--   a) `npx prisma db push && npx prisma generate`  (recomendado)
--   b) executar o PASSO 1 abaixo à mão e depois `npx prisma generate`.
--   Antes: confira que DATABASE_URL/DIRECT_URL apontam para o banco que você quer
--   (por padrão apontam para PRODUÇÃO).
--
-- DEPOIS: importar o CONTEÚDO com os arquivos import-01.sql … import-09.sql gerados por
--   `node scripts/vox-knowledge/extract.mjs` (ver scripts/vox-knowledge/README.md). Esses arquivos
--   NÃO estão no Git (texto com direitos autorais). São reexecutáveis (ON CONFLICT).
-- =============================================================================

-- PASSO 1 — criar a tabela
CREATE TABLE "VoxKnowledge" (
  "id"        TEXT         NOT NULL,
  "documento" TEXT         NOT NULL,
  "ref"       TEXT         NOT NULL,
  "ordem"     INTEGER      NOT NULL,
  "contexto"  TEXT         NOT NULL,
  "texto"     TEXT         NOT NULL,
  "fonte"     TEXT         NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VoxKnowledge_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "VoxKnowledge_documento_ref_key" ON "VoxKnowledge"("documento", "ref");
CREATE INDEX "VoxKnowledge_documento_ordem_idx" ON "VoxKnowledge"("documento", "ordem");

-- PASSO 2 — conferência depois de importar (esperado: CDC 1752, IGMR 399)
-- SELECT documento, count(*) FROM "VoxKnowledge" GROUP BY documento;
-- SELECT ref, left(texto, 120) FROM "VoxKnowledge" WHERE ref IN ('can. 1248', 'IGMR 372');

-- ROLLBACK (comentado)
-- DROP TABLE "VoxKnowledge";
