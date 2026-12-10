import { describe, expect, it } from 'vitest';
import { classificar, frase, resumoOnline } from './comprasOnline';
import { ESTADO_INICIAL } from './tipos';
import type { Estado, Lancamento } from './tipos';

const l = (id: string, descricao: string, valor: number, data: string): Lancamento => ({ id, descricao, valor, data, categoria: 'Compras' });
const est = (lancamentos: Lancamento[], parcelados: Estado['cartao'] = null as never): Pick<Estado, 'lancamentos' | 'cartao'> => ({ lancamentos, cartao: parcelados ?? ESTADO_INICIAL().cartao });

describe('classificar', () => {
  it('acha a loja pelo nome, com ou sem acento e em maiúsculas', () => {
    expect(classificar({ descricao: 'Shopee fone' })).toEqual({ tipo: 'loja', loja: 'Shopee' });
    expect(classificar({ descricao: 'AMAZON prime' })).toEqual({ tipo: 'loja', loja: 'Amazon' });
    expect(classificar({ descricao: 'mercado livre capa celular' })).toEqual({ tipo: 'loja', loja: 'Mercado Livre' });
    expect(classificar({ descricao: 'Magazine Luiza geladeira' })).toEqual({ tipo: 'loja', loja: 'Magalu' });
    expect(classificar({ descricao: 'compra online tênis' })).toEqual({ tipo: 'loja', loja: 'Outras lojas online' });
  });
  it('separa delivery e não confunde mercado de bairro com loja online', () => {
    expect(classificar({ descricao: 'iFood lanche' })).toEqual({ tipo: 'delivery' });
    expect(classificar({ descricao: 'mercado 35' })).toBeNull();
    expect(classificar({ descricao: 'Uber 18' })).toBeNull();
    expect(classificar({ descricao: 'padaria' })).toBeNull();
  });
});

describe('resumoOnline', () => {
  const lanc = [
    l('1', 'Shopee fone', 80, '2026-10-03'),
    l('2', 'Shopee capinha', 30, '2026-10-10'),
    l('3', 'Amazon livro', 90, '2026-10-12'),
    l('4', 'iFood', 40, '2026-10-12'),
    l('5', 'mercado 35', 35, '2026-10-12'),
    l('6', 'Shein roupa', 100, '2026-09-20'),
    l('7', 'Shopee', 100, '2026-09-02'),
  ];
  it('soma o mês, por loja, média e maior compra', () => {
    const r = resumoOnline(est(lanc), '2026-10');
    expect(r.total).toBe(200);
    expect(r.qtd).toBe(3);
    expect(r.media).toBeCloseTo(66.67, 1);
    expect(r.maior?.descricao).toBe('Amazon livro');
    expect(r.porLoja.map((x) => [x.loja, x.total, x.qtd])).toEqual([['Shopee', 110, 2], ['Amazon', 90, 1]]);
    expect(r.delivery).toEqual({ total: 40, qtd: 1 });
    expect(r.pctDoGasto).toBe(Math.round((200 / 275) * 100));
  });
  it('compara com o mês passado e mostra os 6 meses', () => {
    const r = resumoOnline(est(lanc), '2026-10');
    expect(r.anterior).toEqual({ total: 200, qtd: 2 });
    expect(r.variacao).toBe(0);
    expect(r.porMes).toHaveLength(6);
    expect(r.porMes[5]).toEqual({ mes: '2026-10', total: 200 });
    expect(r.porMes[4]).toEqual({ mes: '2026-09', total: 200 });
    expect(r.porMes[0].total).toBe(0);
    const mais = resumoOnline(est([l('a', 'Shopee', 150, '2026-10-01'), l('b', 'Shopee', 100, '2026-09-01')]), '2026-10');
    expect(mais.variacao).toBe(50);
    expect(frase(mais)).toContain('50% a mais');
  });
  it('sem compras online: tudo zero e uma frase simples', () => {
    const r = resumoOnline(est([l('x', 'mercado', 50, '2026-10-02')]), '2026-10');
    expect(r.total).toBe(0);
    expect(r.variacao).toBeNull();
    expect(r.maior).toBeNull();
    expect(frase(r)).toContain('Nenhuma compra online');
  });
  it('soma as parcelas de lojas online que ainda vão cair no cartão', () => {
    const cartao = { ...ESTADO_INICIAL().cartao!, limite: 1000, usado: 0, fechaDia: 5, venceDia: 12, parcelados: [
      { id: 'p1', descricao: 'Magalu TV', parcela: 150, restantes: 6 },
      { id: 'p2', descricao: 'Shopee celular', parcela: 100, restantes: 0 },
      { id: 'p3', descricao: 'Dentista', parcela: 200, restantes: 3 },
    ] };
    const r = resumoOnline({ lancamentos: [], cartao }, '2026-10');
    expect(r.parcelas).toEqual({ porMes: 150, aindaFalta: 900, qtd: 1 });
  });
});

import { usoDoLimite } from './comprasOnline';
import { migrar } from './migracao';
describe('limite mensal de compras online', () => {
  it('diz quanto já foi e quando está perto ou passou', () => {
    expect(usoDoLimite(100, 400)).toEqual({ pct: 25, restante: 300, estado: 'ok' });
    expect(usoDoLimite(330, 400)).toEqual({ pct: 83, restante: 70, estado: 'perto' });
    expect(usoDoLimite(450, 400)).toEqual({ pct: 113, restante: -50, estado: 'passou' });
    expect(usoDoLimite(400, 400).estado).toBe('perto');
  });
  it('o limite sobrevive ao salvar e carregar, e lixo é ignorado', () => {
    const e = { ...ESTADO_INICIAL(), config: { ...ESTADO_INICIAL().config, limiteOnline: 300 } };
    expect(migrar(JSON.parse(JSON.stringify(e))).config.limiteOnline).toBe(300);
    expect(migrar({ ...e, config: { ...e.config, limiteOnline: -5 } }).config.limiteOnline).toBeUndefined();
    expect(migrar({ ...e, config: { ...e.config, limiteOnline: 'abc' } }).config.limiteOnline).toBeUndefined();
  });
});
