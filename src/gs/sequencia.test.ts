import { describe, expect, it } from 'vitest';
import { diasSeguidos } from './sequencia';

const l = (data: string) => ({ id: data, descricao: 'x', valor: 1, categoria: 'Outros', data });
describe('sequência de dias anotando', () => {
  it('conta os dias seguidos até hoje', () => {
    expect(diasSeguidos({ lancamentos: [l('2026-11-28'), l('2026-11-29'), l('2026-11-30')], receitas: [] }, '2026-11-30')).toEqual({ dias: 3, anotouHoje: true });
  });
  it('se hoje ainda não anotou, a de ontem segue valendo', () => {
    expect(diasSeguidos({ lancamentos: [l('2026-11-28'), l('2026-11-29')], receitas: [] }, '2026-11-30')).toEqual({ dias: 2, anotouHoje: false });
  });
  it('um dia sem anotar quebra a sequência', () => {
    expect(diasSeguidos({ lancamentos: [l('2026-11-26'), l('2026-11-30')], receitas: [] }, '2026-11-30')).toEqual({ dias: 1, anotouHoje: true });
    expect(diasSeguidos({ lancamentos: [], receitas: [] }, '2026-11-30')).toEqual({ dias: 0, anotouHoje: false });
  });
});
