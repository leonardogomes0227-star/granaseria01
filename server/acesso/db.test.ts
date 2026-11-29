import { describe, expect, it } from 'vitest';
import { normalizarFone } from './db';

describe('normalizarFone', () => {
  it('aceita celular com e sem 55, com máscara', () => {
    expect(normalizarFone('(67) 99999-1234')).toBe('5567999991234');
    expect(normalizarFone('+55 67 99999-1234')).toBe('5567999991234');
    expect(normalizarFone('5567999991234')).toBe('5567999991234');
  });
  it('põe o nono dígito quando faltar', () => {
    expect(normalizarFone('67 9999-1234')).toBe('5567999991234');
  });
  it('recusa o que não parece celular', () => {
    expect(normalizarFone('')).toBeNull();
    expect(normalizarFone('1234')).toBeNull();
    expect(normalizarFone('(67) 3321-1234')).toBeNull();
    expect(normalizarFone('(07) 99999-1234')).toBeNull();
  });
});

import { afterEach } from 'vitest';
import { assinarConvite, codigoDoConvite } from './db';

describe('convite assinado', () => {
  afterEach(() => { delete process.env.CONVITE_SECRET; delete process.env.ADMIN_SECRET; });
  it('o código de indicação sozinho não vale como convite', () => {
    process.env.CONVITE_SECRET = 'segredo-de-teste';
    expect(codigoDoConvite('ABC234')).toBeNull();
  });
  it('o convite assinado vale e devolve o código', () => {
    process.env.CONVITE_SECRET = 'segredo-de-teste';
    const c = assinarConvite('ABC234')!;
    expect(c).toMatch(/^ABC234\.[a-f0-9]{16}$/);
    expect(codigoDoConvite(c)).toBe('ABC234');
  });
  it('assinatura de outro código, alterada ou com outro segredo não vale', () => {
    process.env.CONVITE_SECRET = 'segredo-de-teste';
    const c = assinarConvite('ABC234')!;
    expect(codigoDoConvite(c.replace('ABC234', 'XYZ789'))).toBeNull();
    expect(codigoDoConvite(c.slice(0, -1) + (c.endsWith('0') ? '1' : '0'))).toBeNull();
    process.env.CONVITE_SECRET = 'outro';
    expect(codigoDoConvite(c)).toBeNull();
  });
  it('sem segredo configurado, nenhum convite vale', () => {
    expect(assinarConvite('ABC234')).toBeNull();
    expect(codigoDoConvite('ABC234.0123456789abcdef')).toBeNull();
  });
});
