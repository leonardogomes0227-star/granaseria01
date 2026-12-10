import { describe, expect, it } from 'vitest';
import { migrar } from './migracao';
import { ehGastoDeTrabalho, lucroDaSemana, lucroDoDia } from './lucro';

const base = () => {
  const e = migrar(null);
  e.receitas = [
    { id: 'r1', descricao: 'corrida', valor: 80, data: '2026-12-10', tipo: 'extra' },
    { id: 'r2', descricao: 'entregas', valor: 120, data: '2026-12-10', tipo: 'extra' },
    { id: 'r3', descricao: 'entregas', valor: 100, data: '2026-12-06', tipo: 'extra' },
    { id: 'r4', descricao: 'velha', valor: 999, data: '2026-11-20', tipo: 'extra' },
  ];
  e.lancamentos = [
    { id: 'l1', descricao: 'Gasolina', valor: 50, data: '2026-12-10', categoria: 'Transporte' },
    { id: 'l2', descricao: 'Mercado', valor: 200, data: '2026-12-10', categoria: 'Mercado' },
    { id: 'l3', descricao: 'Óleo da moto', valor: 30, data: '2026-12-07', categoria: 'Transporte' },
    { id: 'l4', descricao: 'Lanche', valor: 25, data: '2026-12-10', categoria: 'Comida', trabalho: true },
    { id: 'l5', descricao: 'Gasolina da moto da irmã', valor: 40, data: '2026-12-10', categoria: 'Transporte', trabalho: false },
  ];
  return e;
};

describe('lucro de quem tem renda que varia', () => {
  it('adivinha pelo nome e respeita o que a pessoa marcou', () => {
    expect(ehGastoDeTrabalho({ descricao: 'Gasolina', categoria: 'Transporte' })).toBe(true);
    expect(ehGastoDeTrabalho({ descricao: 'Mercado', categoria: 'Mercado' })).toBe(false);
    expect(ehGastoDeTrabalho({ descricao: 'Lanche', trabalho: true })).toBe(true);
    expect(ehGastoDeTrabalho({ descricao: 'Gasolina', trabalho: false })).toBe(false);
  });
  it('dia: entrou menos custo do trabalho (mercado não entra)', () => {
    expect(lucroDoDia(base(), '2026-12-10')).toMatchObject({ ganhos: 200, custos: 75, lucro: 125 });
  });
  it('7 dias: conta só do dia 4 ao 10 e soma tudo igual ao dia a dia', () => {
    const s = lucroDaSemana(base(), '2026-12-10');
    expect(s).toMatchObject({ ganhos: 300, custos: 105, lucro: 195 });
  });
  it('pode dar prejuízo', () => {
    const e = migrar(null);
    e.lancamentos = [{ id: 'x', descricao: 'Gasolina', valor: 60, data: '2026-12-10', categoria: 'Transporte' }];
    expect(lucroDoDia(e, '2026-12-10').lucro).toBe(-60);
  });
});

describe('o funil do mês fecha no mesmo número do "quanto posso gastar"', () => {
  it('com renda que varia: base + ganhos extras', async () => {
    const { painelVidro } = await import('./painelVidro');
    const { detalheDisponivel } = await import('./selectores');
    const e = migrar(null);
    e.config.renda = 3000; e.config.rendaVariavel = true;
    e.receitas = [{ id: 'r', descricao: 'freela', valor: 500, data: '2026-12-03', tipo: 'extra' }];
    e.lancamentos = [{ id: 'l', descricao: 'Mercado', valor: 400, data: '2026-12-04', categoria: 'Mercado' }];
    const f = painelVidro(e, '2026-12-10').funil!;
    expect(f.passos[f.passos.length - 1].valor).toBe(detalheDisponivel(e, '2026-12-10'.slice(0, 7), '2026-12-10').livre);
  });
});
