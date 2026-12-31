import { expect, it } from 'vitest';
import { sentidoDoNumero as s } from './destaqueNumeros';

it('a cor do número segue a palavra mais perto dele', () => {
  expect(s('R$ 4.800', 'nov/26: entrou ', ', saiu R$ 2.640')).toBe('pos');
  expect(s('R$ 2.640', 'nov/26: entrou R$ 4.800, saiu ', '')).toBe('neg');
  expect(s('R$ 82', 'Hoje ainda dá para gastar ', '.')).toBe('pos');
  expect(s('R$ 480', 'Faltam R$ 13.344, guardando ', ' por mês')).toBe('pos');
  expect(s('R$ 184', '', ' com multa e juros estimados')).toBe('neg');
  expect(s('R$ 748', 'Você gastou ', ' no dia a dia')).toBe('neg');
});
it('negativo é sempre vermelho, mesmo em "livre"', () => {
  expect(s('-R$ 1.778', 'Livre neste mês, já separando as contas: ', '')).toBe('neg');
});
it('zero e saída de extrato ficam neutros', () => {
  expect(s('R$ 0', 'Dá para gastar hoje', '')).toBe('neu');
  expect(s('R$ 100', 'depois sobram R$ 2.890−', '')).toBe('neu');
  expect(s('144%', '', ' da renda já comprometida')).toBe('neu');
});
it('gasto menor é bom, gasto maior é ruim', () => {
  expect(s('42%', 'Seus gastos do dia a dia estão ', ' menores que em nov/26')).toBe('pos');
  expect(s('44%', 'Seus gastos do dia a dia estão ', ' maiores que em nov/26')).toBe('neg');
});
it('datas e prazos não viram alerta nem festa', () => {
  expect(s('6 dez', 'Guardado', ' · Reserva')).toBe('neu');
  expect(s('dia 15', 'vence ', '')).toBe('neu');
  expect(s('29/06/2027', 'guardou até ', '')).toBe('neu');
  expect(s('6 meses', 'aguentar ', ' sem renda')).toBe('neu');
  expect(s('3 dias', 'atrasada há ', '')).toBe('neg');
});
