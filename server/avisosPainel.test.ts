import { describe, expect, it } from 'vitest';
import { avisosDaMudanca } from './avisosPainel';

const AGORA = new Date('2026-11-20T15:00:00Z');
const base = (pag: Record<string, unknown>, saldoDivida = 2500) => ({
  'grana-seria:v1': JSON.stringify({
    schemaVersion: 99, config: { renda: 4000, onboardingFeito: true },
    gastosFixos: [{ id: 'f1', nome: 'Aluguel', valor: 1200, diaVencimento: 5, categoria: 'Casa', pagamentos: pag, criadaEm: '2026-11-01' }, { id: 'f2', nome: 'Luz', valor: 140, diaVencimento: 20, categoria: 'Casa', pagamentos: {}, criadaEm: '2026-11-01' }],
    dividas: [{ id: 'd1', nome: 'Cartão Nubank', saldo: saldoDivida, jurosMensal: 0, parcelaMinima: 100, pagamentos: saldoDivida === 0 ? [{ data: '2026-11-20', valor: 2500 }] : [] }],
  }),
});

describe('avisos do que acontece no painel', () => {
  it('conta paga no app vira aviso, com o que ainda falta', () => {
    const l = avisosDaMudanca(base({}), base({ '2026-11': { valorPago: 1200, pagoEm: '2026-11-20' } }), AGORA);
    expect(l.join(' ')).toMatch(/Aluguel.* paga pelo app/);
    expect(l.join(' ')).toContain('Ainda falta pagar');
  });
  it('dívida quitada vira aviso', () => {
    expect(avisosDaMudanca(base({}), base({}, 0), AGORA).join(' ')).toContain('quitada');
  });
  it('sem mudança, ou primeira sincronização, não avisa nada', () => {
    expect(avisosDaMudanca(base({}), base({}), AGORA)).toEqual([]);
    expect(avisosDaMudanca({}, base({ '2026-11': { valorPago: 1200, pagoEm: '2026-11-20' } }), AGORA)).toEqual([]);
  });
});
