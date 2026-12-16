import { describe, expect, it } from 'vitest';
import { ritmoDoMes } from './ritmo.js';
import { planilhaCsv } from './planilha.js';
import { ESTADO_INICIAL, type Estado } from './tipos.js';

const base = (): Estado => {
  const e = ESTADO_INICIAL();
  e.config.renda = 3000;
  return e;
};

describe('ritmoDoMes', () => {
  it('não opina sem dados suficientes', () => {
    expect(ritmoDoMes(base(), '2026-12-03')).toBeNull();
    const e = base();
    e.lancamentos = [{ id: 'a', descricao: 'x', valor: 10, data: '2026-12-02', categoria: 'Outros' }];
    expect(ritmoDoMes(e, '2026-12-10')).toBeNull();
  });
  it('avisa risco quando o ritmo estoura o mês', () => {
    const e = base();
    e.lancamentos = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => ({ id: `l${d}`, descricao: 'x', valor: 200, data: `2026-12-${String(d).padStart(2, '0')}`, categoria: 'Outros' }));
    const r = ritmoDoMes(e, '2026-12-10');
    expect(r?.nivel).toBe('risco');
    expect(r?.diaQueAcaba).not.toBeNull();
    expect(r!.sobraNoFim).toBeLessThan(0);
  });
  it('fica ok quando o ritmo é baixo', () => {
    const e = base();
    e.lancamentos = [1, 3, 5, 7, 9].map((d) => ({ id: `l${d}`, descricao: 'x', valor: 10, data: `2026-12-${String(d).padStart(2, '0')}`, categoria: 'Outros' }));
    expect(ritmoDoMes(e, '2026-12-10')?.nivel).toBe('ok');
  });
});

describe('planilhaCsv', () => {
  it('gera cabeçalho, BOM, vírgula decimal e escapa ponto e vírgula', () => {
    const e = base();
    e.lancamentos = [{ id: 'a', descricao: 'Pão; leite', valor: 12.5, data: '2026-12-02', categoria: 'Alimentação' }];
    e.receitas = [{ id: 'r', descricao: 'Salário', valor: 3000, data: '2026-12-01', tipo: 'salario' }];
    const c = planilhaCsv(e);
    expect(c.startsWith('﻿Data;Tipo')).toBe(true);
    expect(c).toContain('02/12/2026;Gasto;"Pão; leite";Alimentação;;-12,50');
    expect(c).toContain('01/12/2026;Receita;Salário;;;3000,00');
  });
});

import { diaQueMaisGasta } from './ritmo.js';
describe('diaQueMaisGasta', () => {
  it('não inventa padrão sem histórico', () => {
    expect(diaQueMaisGasta(base(), '2026-12-16')).toBeNull();
  });
  it('acha o dia com pico claro (sextas)', () => {
    const e = base();
    const l: Estado['lancamentos'] = [];
    // sextas de outubro a dezembro de 2026 com gasto alto, outros dias com gasto baixo
    for (let i = 0; i < 56; i++) {
      const d = new Date(Date.UTC(2026, 11, 16) - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      l.push({ id: `x${i}`, descricao: 'x', valor: d.getUTCDay() === 5 ? 200 : 15, data: iso, categoria: 'Outros' });
    }
    e.lancamentos = l;
    const r = diaQueMaisGasta(e, '2026-12-16');
    expect(r?.dia).toBe('sexta');
    expect(r!.pct).toBeGreaterThan(40);
  });
});
