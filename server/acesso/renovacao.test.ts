import { describe, expect, it } from 'vitest';
import { janelaDeRenovacao, precisaDeEmpurrao } from './renovacao.js';

describe('avisos automáticos', () => {
  it('a janela de renovação cobre exatamente 24h, daqui a 3 dias', () => {
    const j = janelaDeRenovacao(new Date('2026-12-10T12:00:00Z'));
    expect(j.de).toBe('2026-12-12T12:00:00.000Z');
    expect(j.ate).toBe('2026-12-13T12:00:00.000Z');
  });
  it('só empurra quem está 3 dias parado e não foi avisado nesta semana', () => {
    expect(precisaDeEmpurrao({ ultimaAtividade: '2026-12-10T10:00:00Z', ultimoAviso: null, hojeISO: '2026-12-12' })).toBe(false);
    expect(precisaDeEmpurrao({ ultimaAtividade: '2026-12-08T10:00:00Z', ultimoAviso: null, hojeISO: '2026-12-12' })).toBe(true);
    expect(precisaDeEmpurrao({ ultimaAtividade: '2026-12-01T10:00:00Z', ultimoAviso: '2026-12-09', hojeISO: '2026-12-12' })).toBe(false);
    expect(precisaDeEmpurrao({ ultimaAtividade: null, ultimoAviso: '2026-12-01', hojeISO: '2026-12-12' })).toBe(true);
  });
});
