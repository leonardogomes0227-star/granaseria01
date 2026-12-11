import { afterEach, describe, expect, it } from 'vitest';
import { ESPERA_TENTATIVA_MS, TEXTO_TENTAR_DE_NOVO, TITULO_ACABOU_DE_PAGAR, msAteTentar, registrarTentativa, zerarTentativas } from './acesso';

afterEach(() => zerarTentativas());

describe('tentar de novo no paywall', () => {
  it('a primeira tentativa passa e a seguinte espera', () => {
    const agora = 1_000_000;
    expect(registrarTentativa(agora)).toBe(true);
    expect(registrarTentativa(agora + 1000)).toBe(false);
    expect(msAteTentar(agora + 1000)).toBe(ESPERA_TENTATIVA_MS - 1000);
    expect(registrarTentativa(agora + ESPERA_TENTATIVA_MS)).toBe(true);
  });
  it('o texto pede para esperar e não manda comprar primeiro', () => {
    expect(TITULO_ACABOU_DE_PAGAR).toMatch(/Acabou de pagar/);
    expect(TEXTO_TENTAR_DE_NOVO).toMatch(/tentar de novo/);
    expect(TEXTO_TENTAR_DE_NOVO).toMatch(/não libera o app/);
  });
});
