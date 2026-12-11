import { describe, expect, it } from 'vitest';
import { ferramentaVisivel, lerModo, modoBasico } from './modoSimples';

describe('modo simples', () => {
  it('o básico mostra contas, dívidas e receitas, e esconde o resto sem apagar', () => {
    const m = modoBasico();
    expect(ferramentaVisivel('contas', m)).toBe(true);
    expect(ferramentaVisivel('dividas', m)).toBe(true);
    expect(ferramentaVisivel('lancamentos', m)).toBe(true);
    expect(ferramentaVisivel('investir', m)).toBe(false);
    expect(ferramentaVisivel('orcamento', m)).toBe(false);
    expect(ferramentaVisivel('cartao', m)).toBe(false);
  });
  it('mostrar tudo deixa cada ferramenta no lugar', () => {
    expect(ferramentaVisivel('investir', { tipo: 'completo' })).toBe(true);
  });
  it('a escolha da pessoa guarda só as partes marcadas', () => {
    const m = lerModo(() => JSON.stringify({ tipo: 'escolha', areas: ['contas', 'receitas', 'nao-existe'] }));
    expect(ferramentaVisivel('contas', m)).toBe(true);
    expect(ferramentaVisivel('lancamentos', m)).toBe(true);
    expect(ferramentaVisivel('dividas', m)).toBe(false);
  });
  it('chave vazia ou quebrada mostra tudo', () => {
    expect(lerModo(() => null)).toEqual({ tipo: 'completo' });
    expect(lerModo(() => '{')).toEqual({ tipo: 'completo' });
  });
});
