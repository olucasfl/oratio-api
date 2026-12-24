#!/usr/bin/env node
/*
 Bíblia (Ave-Maria, JSON do app) → base de consulta do Vox, um registro por capítulo.
 USO (saída fora do Git — texto com direitos autorais):
   node scripts/vox-knowledge/extract-biblia.mjs ../oratio/src/data/bibliaAveMaria.json vox-knowledge-data/biblia
*/
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { parseBiblia, toSqlChunks } from "./parsers.mjs"

const [jsonPath, outDir = "vox-knowledge-data/biblia"] = process.argv.slice(2)
if (!jsonPath) {
  console.error("uso: node extract-biblia.mjs <bibliaAveMaria.json> [pasta-de-saida]")
  process.exit(1)
}
const { records, livros } = parseBiblia(JSON.parse(readFileSync(jsonPath, "utf8")))
mkdirSync(outDir, { recursive: true })
writeFileSync(`${outDir}/records.json`, JSON.stringify(records))
const rel = `Bíblia: ${livros} livros, ${records.length} capítulos.`
writeFileSync(`${outDir}/relatorio.txt`, rel + "\n")
// blocos maiores (≈400 KB): a Bíblia tem ~4,5 MB
toSqlChunks(records, 400_000).forEach((sql, i) => writeFileSync(`${outDir}/biblia-${String(i + 1).padStart(2, "0")}.sql`, sql.replace("(bloco", "(Bíblia, bloco")))
console.log(rel)
