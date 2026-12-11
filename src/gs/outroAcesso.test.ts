import { describe, expect, it } from 'vitest';
import { mensagemOutroAcesso, TEXTO_BOT_OUTRO_ACESSO } from './outroAcesso';

describe('paguei com outro e-mail', () => {
  it('monta a mensagem com os dados e não libera acesso', () => {
    const m = mensagemOutroAcesso({ emailCompra: 'compra@exemplo.com', emailLogin: 'entra@exemplo.com', foneCompra: '67999991234', foneLogin: '' });
    expect(m).toMatch(/compra@exemplo.com/);
    expect(m).toMatch(/entra@exemplo.com/);
    expect(m).toMatch(/67999991234/);
    expect(m).toMatch(/não informado/);
    expect(m).toMatch(/comprovante/);
    expect(m).toMatch(/não libera o app/);
    expect(m).not.toMatch(/liberei|acesso liberado/i);
  });
  it('o bot também não libera', () => {
    expect(TEXTO_BOT_OUTRO_ACESSO).toMatch(/não libero/);
    expect(TEXTO_BOT_OUTRO_ACESSO).toMatch(/na mão/);
    expect(TEXTO_BOT_OUTRO_ACESSO).toMatch(/e-mail da compra/i);
  });
});
