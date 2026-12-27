/*
 Sequência de dias seguidos a partir dos dias em que a pessoa entrou no app
 ("YYYY-MM-DD", fuso de Brasília). Conta para trás a partir de HOJE; se hoje
 ainda não tem registro, a sequência continua viva desde ONTEM (acaba à meia-noite).
 É a mesma fonte das bolinhas da semana no Perfil — o número e as bolinhas
 não podem discordar. Só enxerga a janela recebida (alguns dias); quem tem
 sequência maior usa o contador guardado (`SpiritualStats.prayerStreak`).
*/
function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

export function streakFromDays(days: readonly string[], today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let run = 0;
  while (set.has(cursor)) {
    run++;
    cursor = addDays(cursor, -1);
  }
  return run;
}
