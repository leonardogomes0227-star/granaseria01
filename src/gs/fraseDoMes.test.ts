import { describe, expect, it } from 'vitest';
import { fraseDoMes } from './fraseDoMes';

describe('frase do mês no painel', () => {
  it('número negativo explica que gastou a mais, sem escrever sobrou menos', () => {
    const f = fraseDoMes(-2024);
    expect(f.principal).toBe('Você gastou R$ 2.024 a mais do que entrou neste mês.');
    expect(f.principal).not.toMatch(/sobrou -/);
    expect(f.dica).toMatch(/segurar/);
    expect(f.rota).toBe('/plano/cortar');
  });
  it('número positivo diz o que sobrou', () => {
    expect(fraseDoMes(300).principal).toBe('Do que entrou neste mês, sobrou R$ 300.');
    expect(fraseDoMes(0).principal).toMatch(/já foi usado/);
    expect(fraseDoMes(null).principal).toMatch(/quanto você ganha/);
  });
});
