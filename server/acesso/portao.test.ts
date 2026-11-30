import { afterEach, describe, expect, it } from 'vitest';
import { barrarFone, barrarToken, foneCanonico, naListaDoDono } from './portao';

afterEach(() => { for (const k of ['ACESSO_MODO', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ALLOWED_NUMBERS']) delete process.env[k]; });

describe('portão do servidor', () => {
  it('o mesmo número em qualquer formato vira um só (com/sem 55, com/sem nono dígito)', () => {
    expect(foneCanonico('(67) 99999-1234')).toBe('5567999991234');
    expect(foneCanonico('556799991234')).toBe('5567999991234');
    expect(foneCanonico('5567999991234')).toBe('5567999991234');
  });
  it('desligado (ACESSO_MODO=aberto) não barra ninguém', async () => {
    process.env.ACESSO_MODO = 'aberto';
    expect(await barrarFone('5567999991234')).toBeNull();
    expect(await barrarToken(new Request('https://x.test', { headers: { authorization: 'Bearer abc' } }))).toBeNull();
  });
  it('o número do dono (ALLOWED_NUMBERS) passa em qualquer formato', () => {
    process.env.ALLOWED_NUMBERS = '67 99999-1234, 11988887777';
    expect(naListaDoDono('556799991234')).toBe(true);
    expect(naListaDoDono('5521977776666')).toBe(false);
  });
});
