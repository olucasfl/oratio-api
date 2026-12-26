import { streakFromDays } from './streak-from-days';

describe('streakFromDays', () => {
  it('conta os dias seguidos até hoje', () => {
    expect(streakFromDays(['2026-12-24', '2026-12-25', '2026-12-26'], '2026-12-26')).toBe(3);
  });
  it('hoje ainda sem registro: a sequência segue viva desde ontem', () => {
    expect(streakFromDays(['2026-12-24', '2026-12-25'], '2026-12-26')).toBe(2);
  });
  it('buraco quebra a contagem; dias antigos separados não entram', () => {
    expect(streakFromDays(['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-24', '2026-12-25', '2026-12-26'], '2026-12-26')).toBe(3);
  });
  it('sem hoje nem ontem: zero; atravessa virada de mês/ano', () => {
    expect(streakFromDays(['2026-12-20'], '2026-12-26')).toBe(0);
    expect(streakFromDays(['2026-12-31', '2027-01-01', '2027-01-02'], '2027-01-02')).toBe(3);
  });
});
