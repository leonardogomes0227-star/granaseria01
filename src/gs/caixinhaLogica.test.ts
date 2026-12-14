import { describe, expect, it } from 'vitest';
import { aliquotaIR, porPrazo, simularCaixinha } from './caixinhaLogica';

describe('caixinha', () => {
  it('alíquota regressiva por dias', () => {
    expect([aliquotaIR(30), aliquotaIR(181), aliquotaIR(361), aliquotaIR(721)]).toEqual([0.225, 0.2, 0.175, 0.15]);
  });
  it('R$ 1.000 por 12 meses a 100% do CDI (10% a.a.): bruto 1.100, IR 17,5% do rendimento', () => {
    const r = simularCaixinha({ inicial: 1000, mensal: 0, meses: 12, pctCdi: 100, cdiAnualPct: 10 })!;
    expect(r.bruto).toBeCloseTo(1100, 0);
    expect(r.ir).toBeCloseTo(17.5, 0);
    expect(r.liquido).toBeCloseTo(1082.5, 0);
    expect(r.rendimentoLiquido).toBeCloseTo(82.5, 0);
  });
  it('isento não paga imposto', () => {
    const r = simularCaixinha({ inicial: 1000, mensal: 0, meses: 12, pctCdi: 100, cdiAnualPct: 10, isento: true })!;
    expect(r.ir).toBe(0);
    expect(r.liquido).toBeCloseTo(1100, 0);
  });
  it('depósito mensal soma ao guardado', () => {
    const r = simularCaixinha({ inicial: 0, mensal: 100, meses: 6, pctCdi: 100, cdiAnualPct: 10 })!;
    expect(r.guardado).toBe(600);
    expect(r.liquido).toBeGreaterThan(600);
  });
  it('sem dados válidos devolve null', () => {
    expect(simularCaixinha({ inicial: 0, mensal: 0, meses: 6, pctCdi: 100, cdiAnualPct: 10 })).toBeNull();
    expect(simularCaixinha({ inicial: 100, mensal: 0, meses: 0, pctCdi: 100, cdiAnualPct: 10 })).toBeNull();
    expect(simularCaixinha({ inicial: 100, mensal: 0, meses: 6, pctCdi: 100, cdiAnualPct: 0 })).toBeNull();
  });
  it('esperar mais rende mais', () => {
    const l = porPrazo({ inicial: 1000, mensal: 0, pctCdi: 100, cdiAnualPct: 10 });
    expect(l.length).toBe(5);
    expect(l[4].r.liquido).toBeGreaterThan(l[0].r.liquido);
  });
});
