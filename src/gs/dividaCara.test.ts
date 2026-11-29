import { describe, expect, it } from 'vitest';
import { ESTADO_INICIAL, type Estado } from './tipos';
import { colchaoComDivida, guardarNoMes, reservaPausadaPorDivida } from './selectores';

const MES = '2026-11';
const base = (): Estado => {
  const e = ESTADO_INICIAL();
  e.config = { ...e.config, renda: 4000, onboardingFeito: true, reservaPct: 10 };
  e.gastosFixos = [{ id: 'a', nome: 'Aluguel', valor: 1000, diaVencimento: 10, categoria: 'Casa', pagamentos: {}, criadaEm: '2026-11-01' }];
  return e;
};
const cartao = { id: 'c', nome: 'Cartão', saldo: 3000, jurosMensal: 12, parcelaMinima: 300, pagamentos: [], tipo: 'rotativa' as const };
const guardado = (e: Estado, v: number) => { e.aportes = [{ id: 'x', data: '2026-10-01', valor: v, origem: 'reserva' }]; };

describe('reserva com dívida cara', () => {
  it('sem dívida, guarda os 10% normalmente', () => {
    const e = base(); guardado(e, 2000);
    expect(guardarNoMes(e, MES)).toBe(400);
  });
  it('com dívida cara e sem colchão, ainda guarda até ter o colchão', () => {
    const e = base(); e.dividas = [cartao]; guardado(e, 200);
    expect(colchaoComDivida(e, MES)).toBe(1000);
    expect(reservaPausadaPorDivida(e, MES)).toBe(false);
    expect(guardarNoMes(e, MES)).toBe(400);
  });
  it('com dívida cara e colchão pronto, para de mandar guardar: o dinheiro vai para a dívida', () => {
    const e = base(); e.dividas = [cartao]; guardado(e, 1000);
    expect(reservaPausadaPorDivida(e, MES)).toBe(true);
    expect(guardarNoMes(e, MES)).toBe(0);
  });
  it('dívida barata (financiamento a 0,9% ao mês) não pausa a reserva', () => {
    const e = base(); e.dividas = [{ ...cartao, jurosMensal: 0.9, tipo: 'parcelada' }]; guardado(e, 1000);
    expect(reservaPausadaPorDivida(e, MES)).toBe(false);
    expect(guardarNoMes(e, MES)).toBe(400);
  });
  it('colchão mínimo de R$ 500 quando não há contas fixas', () => {
    const e = base(); e.gastosFixos = []; e.dividas = [cartao];
    expect(colchaoComDivida(e, MES)).toBe(500);
  });
});
