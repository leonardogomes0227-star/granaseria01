import { describe, expect, it } from 'vitest';
import { ehConversa, parseMessage } from '../../server/whatsapp/parse';
import { intencao } from '../../server/whatsapp/intencoes';
import { comandoApp } from '../../server/whatsapp/appbot';
import { responderLocal } from './assistenteLocal';
import { ESTADO_INICIAL } from './tipos';

const HOJE = '2026-12-11';
const estado = () => {
  const e = ESTADO_INICIAL();
  e.config.renda = 4000;
  e.config.onboardingFeito = true;
  e.gastosFixos = [{ id: 'luz', nome: 'Luz', valor: 180, diaVencimento: 10, categoria: 'Luz', pagamentos: {}, criadaEm: '2026-11-01' }];
  return e;
};

type Espera = 'gasto' | 'entrada' | 'saldo' | 'planos' | 'acesso' | 'investir' | 'meta' | 'comprar' | 'ajuda' | 'conta';

/** Frases reais, com gíria e erro de digitação. Pergunta, meta e acesso nunca são gasto. */
const FRASES: { t: string; espera: Espera }[] = [
  { t: 'mercado 35', espera: 'gasto' },
  { t: 'gastei 18,50 no uber', espera: 'gasto' },
  { t: 'ifood 42 no pix', espera: 'gasto' },
  { t: 'gasolina 200', espera: 'gasto' },
  { t: 'farmacia 30', espera: 'gasto' },
  { t: 'netflix 55', espera: 'gasto' },
  { t: 'almoço 30 ontem', espera: 'gasto' },
  { t: 'uber 20, almoço 35', espera: 'gasto' },
  { t: 'cinquenta reais no mercado', espera: 'gasto' },
  { t: 'dois mil reais de aluguel', espera: 'gasto' },
  { t: 'paguei 35 no mercado', espera: 'gasto' },
  { t: 'comprei tenis 250', espera: 'gasto' },
  { t: 'shopee 80 no pix', espera: 'gasto' },
  { t: 'padaria 12', espera: 'gasto' },
  { t: 'recebi 200 de freela', espera: 'entrada' },
  { t: 'caiu 3000 de salário', espera: 'entrada' },
  { t: 'salário 3000', espera: 'entrada' },
  { t: 'saldo', espera: 'saldo' },
  { t: 'qual meu saldo', espera: 'saldo' },
  { t: 'qual o meu saldo', espera: 'saldo' },
  { t: 'meu saldo', espera: 'saldo' },
  { t: 'quanto eu tenho', espera: 'saldo' },
  { t: 'ql meu saldo', espera: 'saldo' },
  { t: 'planos', espera: 'planos' },
  { t: 'preços', espera: 'planos' },
  { t: 'quanto custa', espera: 'planos' },
  { t: 'quanto custa o app', espera: 'planos' },
  { t: 'ver planos', espera: 'planos' },
  { t: 'quais os planos', espera: 'planos' },
  { t: 'quero assinar', espera: 'planos' },
  { t: 'não recebi o acesso', espera: 'acesso' },
  { t: 'nao recebi o acesso', espera: 'acesso' },
  { t: 'paguei e não liberou', espera: 'acesso' },
  { t: 'paguei e nao liberou', espera: 'acesso' },
  { t: 'comprei e não entrou', espera: 'acesso' },
  { t: 'pagamento não caiu', espera: 'acesso' },
  { t: 'não consigo entrar', espera: 'acesso' },
  { t: 'paguei com outro email', espera: 'acesso' },
  { t: 'como investir', espera: 'investir' },
  { t: 'cmo investir', espera: 'investir' },
  { t: 'onde investir', espera: 'investir' },
  { t: 'onde investir 500', espera: 'investir' },
  { t: 'quero investir 1000', espera: 'investir' },
  { t: 'me ensina a investir', espera: 'investir' },
  { t: 'quero juntar 5 mil pra viagem', espera: 'meta' },
  { t: 'qro juntar 5 mil pra viagem', espera: 'meta' },
  { t: 'quero juntar dinheiro', espera: 'meta' },
  { t: 'juntar 3000 para a reserva', espera: 'meta' },
  { t: 'quero guardar 200 por mês', espera: 'meta' },
  { t: 'posso comprar celular 2000', espera: 'comprar' },
  { t: 'posso comprar um celular de 2000', espera: 'comprar' },
  { t: 'será que cabe um tênis de 400', espera: 'comprar' },
  { t: 'vale a pena comprar isso 800', espera: 'comprar' },
  { t: 'quero comprar um notebook 3500', espera: 'comprar' },
  { t: 'ajuda', espera: 'ajuda' },
  { t: 'me ajuda', espera: 'ajuda' },
  { t: 'menu', espera: 'ajuda' },
  { t: 'não sei usar', espera: 'ajuda' },
  { t: 'o que você faz', espera: 'ajuda' },
  { t: 'contas', espera: 'conta' },
  { t: 'paguei o aluguel', espera: 'conta' },
  { t: 'paguei 120 de luz', espera: 'conta' },
  { t: 'quitei a internet', espera: 'conta' },
];

function classe(t: string): Espera {
  const i = intencao(t);
  const tx = i ? i.out.map((o) => ('text' in o ? o.text : '')).join(' ') : '';
  if (/Planos do Grana/i.test(tx)) return 'planos';
  if (/Seu acesso depois de pagar/i.test(tx)) return 'acesso';
  if (/não libero/i.test(tx)) return 'acesso';
  if (/Como investir/i.test(tx)) return 'investir';
  if (/meta, não um gasto/i.test(tx)) return 'meta';
  const app = comandoApp(t);
  if (app?.kind === 'contas') return 'conta';
  if (app?.kind === 'pagou' && /\b(luz|energia|agua|internet|aluguel|condominio|iptu|gas)\b/.test(t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''))) return 'conta';
  if (app?.kind === 'comprar' || app?.kind === 'pode') return 'comprar';
  const cmd = parseMessage(t);
  if (cmd.kind === 'balance') return 'saldo';
  if (cmd.kind === 'income') return 'entrada';
  if (cmd.kind === 'expense' || cmd.kind === 'multi') return 'gasto';
  if (cmd.kind === 'help') return 'ajuda';
  const local = responderLocal(t, estado(), HOJE).texto;
  if (/acesso usa o mesmo e-mail/i.test(local)) return 'acesso';
  if (/não libero/i.test(local)) return 'acesso';
  if (/mensal é/i.test(local)) return 'planos';
  if (/aba Investir|Abrir Investir/i.test(local)) return 'investir';
  if (/é uma meta/i.test(local)) return 'meta';
  if (/não anotei nada/i.test(local) && /compr/i.test(local)) return 'comprar';
  if (/saldo|sobram/i.test(local)) return 'saldo';
  if (/próximo passo/i.test(local)) return 'ajuda';
  return 'ajuda';
}

describe('frases do Midas (app e WhatsApp)', () => {
  it('cobre dezenas de jeitos de falar, com gíria e erro', () => {
    expect(FRASES.length).toBeGreaterThanOrEqual(50);
    for (const f of FRASES) expect(classe(f.t), f.t).toBe(f.espera);
  });

  it('pergunta, intenção e meta nunca viram lançamento', () => {
    for (const f of FRASES) {
      if (f.espera === 'gasto' || f.espera === 'entrada') continue;
      const cmd = parseMessage(f.t);
      expect(cmd.kind === 'expense' || cmd.kind === 'multi', f.t).toBe(false);
    }
    expect(ehConversa('onde investir 500')).toBe(true);
    expect(ehConversa('mercado 35')).toBe(false);
    expect(ehConversa('paguei 120 de luz')).toBe(false);
  });

  it('no app, cada frase termina com um próximo passo', () => {
    const e = estado();
    for (const f of FRASES) {
      const r = responderLocal(f.t, e, HOJE);
      expect(r.texto.trim().length, f.t).toBeGreaterThan(15);
      expect(r.links?.length || r.ir, f.t).toBeTruthy();
    }
  });
});
