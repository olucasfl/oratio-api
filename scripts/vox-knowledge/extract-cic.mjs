#!/usr/bin/env node
/*
 Extrai o Catecismo da Igreja Católica (PDF do app: public/catecismo.pdf) para a base de consulta do Vox.
 USO (saída fora do Git — texto com direitos autorais):
   pdftotext -layout catecismo.pdf cic.txt
   node scripts/vox-knowledge/extract-cic.mjs cic.txt vox-knowledge-data/cic
 Gera cic-01.sql … (reexecutáveis), records.json e relatorio.txt (parágrafos que o PDF não traz).
*/
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { parseCic, toSqlChunks } from "./parsers.mjs"

const [cicPath, outDir = "vox-knowledge-data/cic"] = process.argv.slice(2)
if (!cicPath) {
  console.error("uso: node extract-cic.mjs <cic.txt> [pasta-de-saida]")
  process.exit(1)
}
const { records, missing, anomalias } = parseCic(readFileSync(cicPath, "utf8"))
mkdirSync(outDir, { recursive: true })
writeFileSync(`${outDir}/records.json`, JSON.stringify(records, null, 1))
const faixas = []
for (const n of missing) {
  const f = faixas[faixas.length - 1]
  if (f && f[1] === n - 1) f[1] = n
  else faixas.push([n, n])
}
const rel = [
  `CIC: ${records.length} parágrafos de 2865.`,
  `Ausentes (o PDF não traz ou o número está errado nele): ${faixas.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(", ") || "nenhum"}`,
  ...anomalias.map((a) => `Anomalia: ${a}`),
].join("\n")
writeFileSync(`${outDir}/relatorio.txt`, rel + "\n")
toSqlChunks(records).forEach((sql, i) => writeFileSync(`${outDir}/cic-${String(i + 1).padStart(2, "0")}.sql`, sql.replace("(bloco", "(Catecismo, bloco")))
console.log(rel)
