import { describe, expect, it } from 'vitest';
import { PALAVRA_ZERAR, palavraZerarConfere } from './zerarDados';

describe('começar do zero', () => {
  it('só a palavra ZERAR confirma', () => {
    expect(PALAVRA_ZERAR).toBe('ZERAR');
    expect(palavraZerarConfere(' zerar ')).toBe(true);
    expect(palavraZerarConfere('LIMPAR')).toBe(false);
    expect(palavraZerarConfere('')).toBe(false);
  });
});
