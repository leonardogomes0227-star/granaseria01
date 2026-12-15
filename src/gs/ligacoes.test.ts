import { describe, expect, it } from 'vitest';
import { FERRAMENTAS } from './registroFerramentas';
import { PRINCIPAIS, PROXIMOS } from './ligacoes';

const ids = new Set(FERRAMENTAS.map((f) => f.id));
describe('ligações entre ferramentas', () => {
  it('todo id citado existe no registro', () => {
    const citados = [...Object.values(PRINCIPAIS).flat(), ...Object.keys(PROXIMOS), ...Object.values(PROXIMOS).flat()];
    expect(citados.filter((i) => !ids.has(i))).toEqual([]);
  });
  it('as principais ficam na área certa e nenhum passo seguinte aponta para si mesmo', () => {
    for (const [area, lista] of Object.entries(PRINCIPAIS)) for (const id of lista) expect(FERRAMENTAS.find((f) => f.id === id)?.area).toBe(area);
    for (const [id, l] of Object.entries(PROXIMOS)) expect(l).not.toContain(id);
  });
});
