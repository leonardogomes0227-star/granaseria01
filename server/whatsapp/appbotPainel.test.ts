// WhatsApp e painel com o mesmo número: "quanto posso gastar", "posso comprar" e frases do dia a dia.
import { describe, expect, it } from 'vitest';
import { comandoApp, linhaPodeHoje, paraEntradas, podeComprar, podeGastar } from './appbot';
import { parseMessage } from './parse';
import { detalheDisponivel } from '../../src/gs/selectores';
import { mesclarDoServidor } from '../../src/gs/mesclar';
import { migrar } from '../../src/gs/migracao';

const AGORA = new Date('2026-11-20T15:00:00Z');
const app = {
  schemaVersion: 99,
  config: { renda: 4000, onboardingFeito: true, nome: 'Leo', horasMes: 220, avisos: { antecedenciaDias: 2, horario: '09:00' }, reservaPct: 10 },
  lancamentos: [{ id: 'a', descricao: 'Pizza', valor: 70, categoria: 'Lazer', data: '2026-11-02' }],
  receitas: [],
  gastosFixos: [{ id: 'f1', nome: 'Aluguel', valor: 1200, diaVencimento: 5, categoria: 'Casa', pagamentos: {}, criadaEm: '2026-11-01' }],
  dividas: [],
};
const perfil = { 'grana-seria:v1': JSON.stringify(app) };
const doZap = paraEntradas([{ id: 7, amount: 35, category: 'Alimentação', description: 'mercado', created_at: '2026-11-20T12:00:00Z' }], []);

describe('WhatsApp e painel: o mesmo número', () => {
  it('"quanto posso gastar" usa a conta do painel, somando o que foi anotado no WhatsApp', () => {
    const painel = detalheDisponivel(mesclarDoServidor(migrar(app), doZap), '2026-11', '2026-11-20');
    const msg = podeGastar(perfil, doZap, AGORA);
    expect(msg).toContain(`R$ ${Math.floor(painel.porDia).toLocaleString('pt-BR')}`);
    expect(msg).toContain('Gastos do dia a dia já anotados: R$ 105,00'); // 70 do app + 35 do WhatsApp
    expect(linhaPodeHoje(perfil, doZap, AGORA)).toContain('mesmo número do seu painel');
  });
  it('o que o site já mandou para o servidor não conta duas vezes', () => {
    const doSite = paraEntradas([{ id: 9, amount: 70, category: 'Lazer', description: 'Pizza', created_at: '2026-11-02T12:00:00Z' }], []);
    expect(podeGastar(perfil, doSite, AGORA)).toContain('Gastos do dia a dia já anotados: R$ 70,00');
  });
  it('sem renda no app: usa o que entrou e saiu, e pede a renda quando não há nada', () => {
    expect(podeGastar({}, [], AGORA)).toContain('preciso saber quanto você ganha');
    expect(podeGastar({}, paraEntradas([], [{ id: 1, amount: 1100, source: 'Salário', description: 'salário', created_at: '2026-11-05T12:00:00Z' }]), AGORA)).toContain('Hoje dá para gastar');
  });
  it('"posso comprar": diz se cabe, com o nome como a pessoa escreveu', () => {
    const c = comandoApp('posso comprar um tênis de 300?');
    expect(c).toEqual({ kind: 'comprar', item: 'tênis', valor: 300 });
    expect(podeComprar(perfil, doZap, AGORA, 'tênis', 300)).toContain('Cabe');
    expect(podeComprar(perfil, doZap, AGORA, 'TV', 9000)).toContain('Não cabe');
  });
  it('entende o jeito que as pessoas falam', () => {
    for (const f of ['quanto posso gastar', 'tô sem dinheiro', 'quanto sobra', 'da pra gastar hoje']) expect(comandoApp(f)?.kind, f).toBe('pode');
    for (const f of ['tenho conta atrasada', 'o que vence hoje', 'meus boletos']) expect(comandoApp(f)?.kind, f).toBe('contas');
    expect(comandoApp('quando fico livre das dividas')?.kind).toBe('dividas');
    for (const f of ['cadê meu dinheiro', 'como tô esse mês', 'resumo do mês']) expect(parseMessage(f).kind, f).toBe('month');
    expect(parseMessage('quanto eu gastei hoje').kind).toBe('today');
    for (const f of ['o que você faz', 'me ajuda', 'como eu anoto']) expect(parseMessage(f).kind, f).toBe('help');
  });
});
