import { describe, expect, it } from 'vitest';
import { migrar } from './migracao';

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
