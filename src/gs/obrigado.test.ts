import { describe, expect, it } from 'vitest';
import { AVISO_OBRIGADO, BOTAO_WHATSAPP_OBRIGADO, PASSOS_OBRIGADO, acessoLiberadoPelaPagina } from './Obrigado';

describe('página de obrigado', () => {
  it('manda entrar pelo e-mail da compra e não promete o WhatsApp em poucos minutos', () => {
    expect(AVISO_OBRIGADO).toMatch(/e-mail da compra/);
    expect(AVISO_OBRIGADO).toMatch(/não libera o app/);
    expect(AVISO_OBRIGADO).toMatch(/24 horas/);
    expect(AVISO_OBRIGADO).not.toMatch(/poucos minutos/);
    expect(PASSOS_OBRIGADO[0].titulo).toMatch(/e-mail da compra/);
    expect(PASSOS_OBRIGADO.some((p) => /e-mail/i.test(p.texto))).toBe(true);
    expect(BOTAO_WHATSAPP_OBRIGADO).toMatch(/Pedir o link no WhatsApp/);
    expect(BOTAO_WHATSAPP_OBRIGADO).not.toMatch(/24 horas|já falei/i);
    expect(AVISO_OBRIGADO).toMatch(/mesmo que você nunca tenha falado/);
  });

  it('parâmetro na URL nunca libera acesso', () => {
    for (const busca of ['', '?status=paid', '?email=ana@exemplo.com&approved=1', '?token=abc&entrada=1']) {
      expect(acessoLiberadoPelaPagina(busca)).toBe(false);
    }
  });
});
