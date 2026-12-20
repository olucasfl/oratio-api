import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ActivityService {
  private readonly logger = new Logger(ActivityService.name);

  constructor(private prisma: PrismaService) {}

  private getBrazilDateString(date: Date = new Date()): string {
    return date.toLocaleDateString("en-CA", {
      timeZone: "America/Sao_Paulo"
    })
  }

  /*
   * Início (00:00 de Brasília) do dia de ONTEM. Quem entrou pela última vez
   * antes disso não entrou nem ontem nem hoje: a sequência quebrou.
   * Brasília não tem horário de verão, então o offset fixo -03:00 é seguro.
   */
  getStartOfYesterdayBrazil(now: Date = new Date()): Date {
    const today = this.getBrazilDateString(now)
    const [y, m, d] = today.split('-').map(Number)
    const ymd = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10)
    return new Date(`${ymd}T00:00:00-03:00`)
  }

  /*
   * Todo dia às 00:00 de Brasília: zera a streak de quem NÃO entrou nem
   * ontem nem hoje. Quem entrou ontem (streak verdadeira) não é tocado, e
   * quem voltar depois recomeça em 1 pelo updateLoginStreak.
   */
  @Cron('0 0 * * *', { timeZone: 'America/Sao_Paulo' })
  async resetBrokenStreaks(): Promise<number> {
    try {
      const cutoff = this.getStartOfYesterdayBrazil()
      const { count } = await this.prisma.spiritualStats.updateMany({
        where: {
          prayerStreak: { gt: 0 },
          OR: [{ lastLoginDate: { lt: cutoff } }, { lastLoginDate: null }],
        },
        data: { prayerStreak: 0 },
      })
      this.logger.log(`Streaks quebradas zeradas: ${count}`)
      return count
    } catch (err) {
      this.logger.error('Falha ao zerar streaks quebradas', err as Error)
      return 0
    }
  }

  async updateLoginStreak(userId: string) {

    const today = this.getBrazilDateString()

    const stats = await this.prisma.spiritualStats.findUnique({
      where: { userId }
    })

    let newStreak = 1 // 🔥 sempre começa em 1 ao logar

    if (stats) {

      const currentStreak = stats.prayerStreak || 0

      if (stats.lastLoginDate) {

        const last = this.getBrazilDateString(new Date(stats.lastLoginDate))

        const diff = Math.floor(
          (new Date(today).getTime() - new Date(last).getTime()) /
          (1000 * 60 * 60 * 24)
        )

        if (diff === 1) {
          // 🔥 continua sequência
          newStreak = currentStreak + 1
        }
        else if (diff === 0) {
          // 🔥 mesmo dia → não muda
          return
        }
        else {
          // ❄️ quebrou → mas ao entrar vira 1
          newStreak = 1
        }

      }

    }

    await this.prisma.spiritualStats.upsert({
      where: { userId },
      update: {
        prayerStreak: newStreak,
        lastLoginDate: new Date()
      },
      create: {
        userId,
        prayerStreak: 1,
        lastLoginDate: new Date()
      }
    })
  }

  async log(userId: string, type: string, action: string) {

    const result = await this.prisma.userActivity.create({
      data: {
        userId,
        type,
        action,
      },
    })

    if (type === "LOGIN") {
      await this.updateLoginStreak(userId)
    }

    return result
  }
}