import { Injectable, Logger } from "@nestjs/common"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { PrismaService } from "src/prisma/prisma.service"
import {
  buildIndex,
  formatKnowledgeSection,
  search,
  type KnowledgeHit,
  type KnowledgeIndex,
  type KnowledgeRecord,
} from "./vox-knowledge.search"

/* Catecismo e Bíblia vivem no repositório (data/vox-knowledge/*.json), não no banco: pesam muito e o
   banco é pequeno. O Código de Direito Canônico e a IGMR (direitos autorais) continuam só no banco. */
export const ARQUIVOS_CONHECIMENTO = ["cic.json", "biblia.json"]

export function carregarArquivos(dir = join(process.cwd(), "data", "vox-knowledge"), logger?: Logger): KnowledgeRecord[] {
  const out: KnowledgeRecord[] = []
  for (const nome of ARQUIVOS_CONHECIMENTO) {
    const caminho = join(dir, nome)
    try {
      if (!existsSync(caminho)) {
        logger?.warn(`Arquivo de conhecimento ausente: ${nome}`)
        continue
      }
      out.push(...(JSON.parse(readFileSync(caminho, "utf8")) as KnowledgeRecord[]))
    } catch (err: any) {
      logger?.warn(`Falha ao ler ${nome}: ${err?.message ?? err}`)
    }
  }
  return out
}

/*
 Base de consulta do Vox (Código de Direito Canônico, IGMR…). O texto fica na tabela VoxKnowledge
 (Supabase) — nunca no Git, por direitos autorais. Carrega uma vez, indexa em memória (~1,5 MB) e
 consulta sem ir ao banco a cada pergunta.

 Falha de forma segura: se a tabela não existe ainda (db push pendente) ou está vazia, o Vox segue
 funcionando como antes, só sem a seção "FONTES CONSULTADAS".
*/
@Injectable()
export class VoxKnowledgeService {
  private readonly logger = new Logger(VoxKnowledgeService.name)
  private index: KnowledgeIndex | null = null
  private loading: Promise<KnowledgeIndex | null> | null = null
  private retryAt = 0

  constructor(private prisma: PrismaService) {}

  private async load(): Promise<KnowledgeIndex | null> {
    if (this.index) return this.index
    if (Date.now() < this.retryAt) return null
    if (!this.loading) {
      this.loading = (async () => {
        try {
          const doBanco = (await this.prisma.voxKnowledge.findMany({
            // CIC e BIBLIA vêm dos arquivos; linhas deles que sobrarem no banco são ignoradas
            where: { documento: { notIn: ["CIC", "BIBLIA"] } },
            select: { documento: true, ref: true, ordem: true, contexto: true, texto: true, fonte: true },
          })) as KnowledgeRecord[]
          const rows = [...doBanco, ...carregarArquivos(undefined, this.logger)]
          if (!rows.length) {
            this.retryAt = Date.now() + 10 * 60_000
            return null
          }
          this.index = buildIndex(rows)
          this.logger.log(`Base de consulta carregada: ${rows.length} trechos`)
          return this.index
        } catch (err: any) {
          this.retryAt = Date.now() + 10 * 60_000
          this.logger.warn(`Base de consulta indisponível: ${err?.message ?? err}`)
          return null
        } finally {
          this.loading = null
        }
      })()
    }
    return this.loading
  }

  /** Trechos recuperados para a pergunta (vazio quando não há base ou nada relevante). Nunca lança. */
  async hitsFor(question: string, limit?: number): Promise<KnowledgeHit[]> {
    try {
      const idx = await this.load()
      return idx ? search(idx, question, limit ? { limit } : {}) : []
    } catch (err: any) {
      this.logger.warn(`Falha ao consultar a base: ${err?.message ?? err}`)
      return []
    }
  }

  /** Seção pronta para o prompt ("" quando não há base ou nada relevante). Nunca lança. */
  async sectionFor(question: string): Promise<string> {
    try {
      const idx = await this.load()
      if (!idx) return ""
      return formatKnowledgeSection(search(idx, question))
    } catch (err: any) {
      this.logger.warn(`Falha ao consultar a base: ${err?.message ?? err}`)
      return ""
    }
  }

  /** Para a validação de citações: o cânon/parágrafo citado existe na base? */
  async has(documento: "CDC" | "IGMR", ordem: number): Promise<boolean | null> {
    const idx = await this.load()
    return idx ? idx.byKey.has(`${documento}:${ordem}`) : null
  }
}
