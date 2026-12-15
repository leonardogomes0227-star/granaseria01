import { describe, expect, it } from 'vitest';
import { textoBomDia } from './bomDia';
import { semSaudacao } from './whatsapp/intencoes';

const AGORA = new Date('2026-11-19T11:00:00Z'); // 8h em Brasília, dia 19
const app = {
  schemaVersion: 99,
  config: { renda: 4000, onboardingFeito: true, nome: 'Leo', horasMes: 220, avisos: { antecedenciaDias: 2, horario: '09:00' }, reservaPct: 10 },
  lancamentos: [], receitas: [],
  gastosFixos: [
    { id: 'f1', nome: 'Aluguel', valor: 1200, diaVencimento: 5, categoria: 'Casa', pagamentos: {}, criadaEm: '2026-11-01' },
    { id: 'f2', nome: 'Luz', valor: 140, diaVencimento: 20, categoria: 'Casa', pagamentos: {}, criadaEm: '2026-11-01' },
  ],
  dividas: [],
};
const perfil = { 'grana-seria:v1': JSON.stringify(app) };

describe('bom dia no WhatsApp', () => {
  it('diz quanto pode gastar e as contas atrasadas e as que vencem amanhã', () => {
    const t = textoBomDia(perfil, [], AGORA, 'Leo');
    expect(t).toContain('Bom dia, Leo');
    expect(t).toMatch(/Hoje você pode gastar \*R\$\s[\d.]+\*/);
    expect(t).toContain('Atrasada: Aluguel');
    expect(t).toContain('Vence amanhã: Luz');
    expect(t).toContain('parar resumo diário');
  });
  it('avisa da fatura do cartão que vence e do limite quase no fim', () => {
    const comCartao = { ...app, cartao: { limite: 1000, usado: 850, fechaDia: 10, venceDia: 21 } };
    const t = textoBomDia({ 'grana-seria:v1': JSON.stringify(comCartao) }, [], AGORA, 'Leo');
    expect(t).toContain('fatura do cartão');
    expect(t).toContain('vence em 2 dias');
    expect(t).toContain('85% do limite');
  });
  it('sem cartão ou com a fatura longe, não fala de cartão', () => {
    expect(textoBomDia(perfil, [], AGORA, 'Leo')).not.toContain('cartão');
    const longe = { ...app, cartao: { limite: 1000, usado: 100, fechaDia: 3, venceDia: 10 } };
    expect(textoBomDia({ 'grana-seria:v1': JSON.stringify(longe) }, [], AGORA, 'Leo')).not.toContain('fatura do cartão');
  });
  it('sem renda, pede a renda em vez de inventar um número', () => {
    expect(textoBomDia({}, [], AGORA)).toContain('quanto você ganha');
  });
  it('os pedidos de ligar e desligar são entendidos', () => {
    for (const f of ['resumo diário', 'Resumo diario', 'quero resumo diário', 'ligar aviso diário', 'me avisa todo dia']) expect(semSaudacao(f)).toMatch(/diario|todo dia/);
  });
});
