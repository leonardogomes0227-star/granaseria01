import { describe, it, expect } from 'vitest';
import { parseMessage } from './parse';


describe('renda por serviço (qualquer profissão)', () => {
  it('anota o ganho só com o nome do serviço', () => {
    expect(parseMessage('corrida 35 pix')).toMatchObject({ kind: 'income', amount: 35 });
    expect(parseMessage('entregas 120 hoje')).toMatchObject({ kind: 'income', amount: 120 });
    expect(parseMessage('diária 150')).toMatchObject({ kind: 'income', amount: 150 });
    expect(parseMessage('comissão 300')).toMatchObject({ kind: 'income', amount: 300 });
  });
  it('taxa de entrega e gasolina continuam sendo gasto', () => {
    expect(parseMessage('taxa de entrega 8')).toMatchObject({ kind: 'expense' });
    expect(parseMessage('gasolina 50')).toMatchObject({ kind: 'expense', category: 'Transporte' });
  });
});
