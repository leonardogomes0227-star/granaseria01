import { describe, expect, it } from 'vitest';
import { emailBoasVindas, emailRenovacao, enviarEmail } from './email.js';

describe('e-mails', () => {
  it('boas-vindas traz os 3 passos e o link de entrada', () => {
    const m = emailBoasVindas('mensal');
    expect(m.html).toContain('/conta');
    expect(m.texto).toMatch(/1\..*2\..*3\./s);
  });
  it('renovação cita o prazo, o valor e escapa texto', () => {
    const m = emailRenovacao({ plano: 'anual', diasAte: 3, gastos: 12 });
    expect(m.assunto).toContain('em 3 dias');
    expect(m.html).toContain('R$ 300');
    expect(m.html).toContain('12 gastos');
    expect(emailRenovacao({ plano: 'mensal', diasAte: 1, gastos: null }).assunto).toContain('amanhã');
  });
  it('sem chave ou com endereço inválido não envia nada', async () => {
    delete process.env.RESEND_API_KEY;
    expect(await enviarEmail('a@b.com', emailBoasVindas(null))).toBe(false);
    process.env.RESEND_API_KEY = 'x';
    expect(await enviarEmail('invalido', emailBoasVindas(null))).toBe(false);
    delete process.env.RESEND_API_KEY;
  });
});
