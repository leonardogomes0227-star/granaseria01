import { describe, expect, it } from 'vitest';
import { ESTADO_INICIAL, type Estado } from './tipos';
import { adiantadoNoMes, detalheDisponivel, pagoAntesDoMes } from './selectores';

const base = (): Estado => {
  const e = ESTADO_INICIAL();
  e.config = { ...e.config, renda: 5000, onboardingFeito: true, reservaPct: 0, reservaMensal: 0 };
  e.gastosFixos = [{ id: 'alu', nome: 'Aluguel', valor: 1400, diaVencimento: 10, categoria: 'Casa', pagamentos: {}, criadaEm: '2026-01-01' }];
  return e;
};
const linha = (e: Estado, mes: string, hoje: string, id: string) => detalheDisponivel(e, mes, hoje).linhas.find((l) => l.id === id)?.valor ?? 0;

describe('adiantar a conta do mês que vem', () => {
  it('pagou a de novembro e adiantou a de dezembro, em novembro', () => {
    const e = base();
    e.gastosFixos[0].pagamentos = { '2026-11': { valorPago: 1400, pagoEm: '2026-11-05' }, '2026-12': { valorPago: 1400, pagoEm: '2026-11-05' } };
    expect(adiantadoNoMes(e, '2026-11')).toBe(1400);
    expect(pagoAntesDoMes(e, '2026-12')).toBe(1400);
    // novembro: sai a deste mês e a adiantada
    expect(linha(e, '2026-11', '2026-11-20', 'fixos')).toBe(1400);
    expect(linha(e, '2026-11', '2026-11-20', 'adiantadas')).toBe(1400);
    // dezembro: a conta já foi paga com o dinheiro de novembro, não sai de novo
    expect(linha(e, '2026-12', '2026-12-02', 'fixos')).toBe(0);
    expect(linha(e, '2026-12', '2026-12-02', 'adiantadas')).toBe(0);
  });
  it('sem adiantar, nada muda', () => {
    const e = base();
    e.gastosFixos[0].pagamentos = { '2026-11': { valorPago: 1400, pagoEm: '2026-11-05' } };
    expect(adiantadoNoMes(e, '2026-11')).toBe(0);
    expect(linha(e, '2026-11', '2026-11-20', 'fixos')).toBe(1400);
    expect(linha(e, '2026-12', '2026-12-02', 'fixos')).toBe(1400);
  });
  it('o total do pode gastar soma igual nos dois meses, com ou sem adiantar', () => {
    const sem = base();
    sem.gastosFixos[0].pagamentos = { '2026-11': { valorPago: 1400, pagoEm: '2026-11-05' } };
    const com = base();
    com.gastosFixos[0].pagamentos = { '2026-11': { valorPago: 1400, pagoEm: '2026-11-05' }, '2026-12': { valorPago: 1400, pagoEm: '2026-11-05' } };
    const total = (e: Estado) => detalheDisponivel(e, '2026-11', '2026-11-20').livre + detalheDisponivel(e, '2026-12', '2026-12-02').livre;
    expect(total(com)).toBe(total(sem));
    expect(detalheDisponivel(com, '2026-11', '2026-11-20').livre).toBe(detalheDisponivel(sem, '2026-11', '2026-11-20').livre - 1400);
  });
});
