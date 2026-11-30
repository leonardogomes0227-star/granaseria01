import { describe, expect, it } from 'vitest';
import { respostaDoBot, limpar } from './botLocal';
import { migrar } from './migracao';
import type { Estado } from './tipos';

const AGORA = new Date('2026-11-20T15:00:00Z');
const estado = (): Estado => migrar({
  schemaVersion: 99, config: { renda: 4000, onboardingFeito: true, nome: 'Leo' },
  lancamentos: [{ id: 'a', descricao: 'Mercado', valor: 320, categoria: 'Mercado', data: '2026-11-02' }, { id: 'b', descricao: 'Uber', valor: 48, categoria: 'Transporte', data: '2026-11-20' }],
  receitas: [{ id: 'r1', descricao: 'Salário', valor: 4000, data: '2026-11-01', tipo: 'salario' }],
  gastosFixos: [{ id: 'f1', nome: 'Aluguel', valor: 1200, diaVencimento: 5, categoria: 'Casa', pagamentos: {}, criadaEm: '2026-11-01' }],
  dividas: [{ id: 'd1', nome: 'Cartão Nubank', saldo: 2500, jurosMensal: 12, parcelaMinima: 200, pagamentos: [] }],
});

describe('Midas com o cérebro do bot', () => {
  it('"paguei o aluguel" marca a conta como paga de verdade', async () => {
    let novo: Estado | null = null;
    const r = await respostaDoBot('paguei o aluguel', estado(), AGORA, (n) => { novo = n; });
    expect(r?.texto).toContain('marcada como paga');
    expect(Object.keys((novo as Estado | null)?.gastosFixos[0].pagamentos ?? {}).length).toBe(1);
  });
  it('contas e dívidas mostram a lista completa', async () => {
    expect((await respostaDoBot('contas', estado(), AGORA))?.texto).toContain('Aluguel');
    expect((await respostaDoBot('dívidas', estado(), AGORA))?.texto).toContain('Cartão Nubank');
  });
  it('"posso comprar" diz se cabe, sem pedir para mandar "painel"', async () => {
    const r = await respostaDoBot('posso comprar um tênis de 300', estado(), AGORA);
    expect(r?.texto).toMatch(/Cabe|Não cabe|Agora não cabe/);
    expect(r?.texto).not.toContain('painel');
  });
  it('mês, saldo, hoje e últimos usam os gastos do painel', async () => {
    expect((await respostaDoBot('mês', estado(), AGORA))?.texto).toContain('Para onde foi');
    expect((await respostaDoBot('saldo', estado(), AGORA))?.texto).toContain('Saldo do mês');
    expect((await respostaDoBot('hoje', estado(), AGORA))?.texto).toContain('Uber');
    expect((await respostaDoBot('últimos', estado(), AGORA))?.texto).toContain('Mercado');
  });
  it('gastar e receber continuam com o Midas (não é comigo), e o texto sai limpo', async () => {
    expect(await respostaDoBot('gastei 35 no mercado', estado(), AGORA)).toBeNull();
    expect(await respostaDoBot('recebi 200 de extra', estado(), AGORA)).toBeNull();
    expect(limpar('✅ *Aluguel* marcada _agora_\n👉 https://granaseria.com.br/painel?t=x')).toBe('✅ Aluguel marcada agora');
  });
});
