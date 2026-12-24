#!/usr/bin/env node
/*
 Extrai o texto do Código de Direito Canônico (versão portuguesa) e da Instrução Geral do Missal
 Romano (IGMR) em registros { documento, ref, contexto, texto, fonte } para a base de consulta do Vox.

 USO (os PDFs e as saídas NÃO vão para o Git: têm direitos autorais):
   pdftotext -layout codex-iuris-canonici_po.pdf cdc.txt
   pdftotext -layout instrucao-geral-do-missal-romano.pdf igmr.txt
   node scripts/vox-knowledge/extract.mjs cdc.txt igmr.txt vox-knowledge-data

 Gera em <saida>/: records.json, relatorio.txt e import-NN.sql (blocos para colar no Supabase).
*/
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { parseCdc, parseIgmr, toSqlChunks } from "./parsers.mjs"

const [cdcPath, igmrPath, outDir = "vox-knowledge-data"] = process.argv.slice(2)
if (!cdcPath || !igmrPath) {
  console.error("uso: node extract.mjs <cdc.txt> <igmr.txt> [pasta-de-saida]")
  process.exit(1)
}

const cdc = parseCdc(readFileSync(cdcPath, "utf8"))
const igmr = parseIgmr(readFileSync(igmrPath, "utf8"))
const records = [...cdc.records, ...igmr.records]

mkdirSync(outDir, { recursive: true })
writeFileSync(`${outDir}/records.json`, JSON.stringify(records, null, 1))
writeFileSync(
  `${outDir}/relatorio.txt`,
  [
    `CDC: ${cdc.records.length} cânones (esperado 1752). Faltando: ${cdc.missing.join(", ") || "nenhum"}`,
    `IGMR: ${igmr.records.length} números (esperado 399). Faltando: ${igmr.missing.join(", ") || "nenhum"}`,
  ].join("\n") + "\n",
)
toSqlChunks(records).forEach((sql, i) => writeFileSync(`${outDir}/import-${String(i + 1).padStart(2, "0")}.sql`, sql))
console.log(readFileSync(`${outDir}/relatorio.txt`, "utf8"))
