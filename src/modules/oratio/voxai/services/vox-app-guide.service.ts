import { Injectable, Logger } from "@nestjs/common"
import { PrismaService } from "src/prisma/prisma.service"

export interface PrayerCategoryInfo {
  name: string
  slug: string
  titles: string[]
}

const MAX_TITLES_POR_CATEGORIA = 15
const MAX_CHARS = 5000

/*
 Catálogo das orações que EXISTEM na biblioteca do app (categorias e títulos), montado a partir do banco.
 O Vox usa isto para indicar uma oração real e abrir a categoria certa — nunca para recitar o texto da oração
 (RULES §3: oração não se escreve de memória). Só dados do banco; nenhum texto de oração entra aqui.
*/
export function formatPrayerCatalog(cats: PrayerCategoryInfo[]): string {
  const validas = cats.filter((c) => c.slug && /^[a-z0-9-]{1,80}$/.test(c.slug) && c.titles.length > 0)
  if (!validas.length) return ""
  const linhas: string[] = []
  let total = 0
  for (const c of validas) {
    const titulos = c.titles.slice(0, MAX_TITLES_POR_CATEGORIA).join("; ")
    const resto = c.titles.length - MAX_TITLES_POR_CATEGORIA
    const linha = `- ${c.name} (oratio:oracao?slug=${c.slug}): ${titulos}${resto > 0 ? `; e mais ${resto}` : ""}`
    if (total + linha.length > MAX_CHARS) break
    linhas.push(linha)
    total += linha.length
  }
  return `\n\nBIBLIOTECA DE ORAÇÕES DO APP (categorias reais, com os títulos que existem em cada uma). Para indicar uma oração, diga o NOME da oração e o link da categoria dela. Só indique orações que estejam nesta lista. NUNCA escreva o texto da oração: o texto está no app, e o link leva até ele.\n${linhas.join("\n")}`
}

@Injectable()
export class VoxAppGuideService {
  private readonly logger = new Logger(VoxAppGuideService.name)
  private cache: { texto: string; ate: number } | null = null

  constructor(private prisma: PrismaService) {}

  /** Seção de orações para o prompt. Cache de 10 min; nunca lança (sem banco, o Vox só fica sem o catálogo). */
  async prayerCatalog(): Promise<string> {
    if (this.cache && Date.now() < this.cache.ate) return this.cache.texto
    try {
      const rows = await this.prisma.prayerCategory.findMany({
        select: { name: true, slug: true, prayers: { select: { title: true }, orderBy: { title: "asc" } } },
        orderBy: { name: "asc" },
      })
      const texto = formatPrayerCatalog(
        rows.map((r) => ({ name: r.name, slug: r.slug, titles: r.prayers.map((p) => p.title) })),
      )
      this.cache = { texto, ate: Date.now() + 10 * 60 * 1000 }
      return texto
    } catch (err: any) {
      this.logger.warn(`Catálogo de orações indisponível: ${err?.message ?? err}`)
      this.cache = { texto: "", ate: Date.now() + 60 * 1000 }
      return ""
    }
  }
}
