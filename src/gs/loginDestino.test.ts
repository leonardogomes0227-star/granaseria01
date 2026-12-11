import { describe, expect, it } from 'vitest';
import { caminhoInterno, urlDepoisDoLogin, voltouDoEmail } from './loginDestino';

describe('destino do link de e-mail', () => {
  it('cai na página inicial da mesma origem', () => {
    expect(urlDepoisDoLogin('https://www.granaseria.com.br')).toBe('https://www.granaseria.com.br/');
    expect(urlDepoisDoLogin('https://www.granaseria.com.br/conta?x=1')).toBe('https://www.granaseria.com.br/');
  });
  it('não abre outro site', () => {
    expect(urlDepoisDoLogin('https://evil.com')).toBe('https://evil.com/');
    expect(urlDepoisDoLogin('javascript:alert(1)')).toBe('https://www.granaseria.com.br/');
    expect(urlDepoisDoLogin('https://user:senha@www.granaseria.com.br')).toBe('https://www.granaseria.com.br/');
  });
  it('caminho guardado só vale se for deste site', () => {
    expect(caminhoInterno('/mes')).toBe('/mes');
    expect(caminhoInterno('/plano/dividas?nova=1')).toBe('/plano/dividas?nova=1');
    expect(caminhoInterno('//evil.com')).toBeNull();
    expect(caminhoInterno('https://evil.com')).toBeNull();
    expect(caminhoInterno('/\\evil.com')).toBeNull();
    expect(caminhoInterno('/%2F%2Fevil.com')).toBeNull();
    expect(caminhoInterno('/%5Cevil')).toBeNull();
  });
  it('reconhece a volta do link e ignora um code curto qualquer', () => {
    expect(voltouDoEmail(new URL('https://www.granaseria.com.br/#access_token=abc&type=magiclink'))).toBe(true);
    expect(voltouDoEmail(new URL('https://www.granaseria.com.br/?code=abcdefghijklmnopqrst'))).toBe(true);
    expect(voltouDoEmail(new URL('https://www.granaseria.com.br/?code=curto'))).toBe(false);
    expect(voltouDoEmail(new URL('https://www.granaseria.com.br/'))).toBe(false);
  });
});
