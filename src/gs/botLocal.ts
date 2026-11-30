// O Midas com o cérebro do bot do WhatsApp: as mesmas respostas (contas, dívidas, "paguei o aluguel", "posso comprar X",
// mês, saldo, hoje, últimos), calculadas aqui no aparelho com os dados do painel. Assim o cliente tem um bot ativo no site
// mesmo que o WhatsApp esteja com problema, e o que ele faz aqui já aparece no painel (é o mesmo estado).
import { handleText, type BotDeps } from '../../server/whatsapp/bot';
import { APP_KEY, comandoApp, linhaPodeHoje, podeComprar, rodarApp } from '../../server/whatsapp/appbot';
import { intencao } from '../../server/whatsapp/intencoes';
import { parseMessage } from '../../server/whatsapp/parse';
import { categoriaDoWhatsApp } from './categoriasWa';
import { migrar } from './migracao';
import { atualizar } from './store';
import type { Estado } from './tipos';

/** Só estas perguntas passam pelo bot: gravar gasto e entrada continua com o Midas (que tem o botão Desfazer). */
const CONSULTAS = new Set(['today', 'yesterday', 'recent', 'week', 'month', 'methods', 'incomes', 'balance']);

/** O texto do WhatsApp (*negrito*, _itálico_) vira texto simples, sem links para fora do app. */
export function limpar(t: string): string {
  return t
    .split('\n').filter((l) => !/granaseria\.com\.br/.test(l)).join('\n')
    .replace(/\*([^*\n]+)\*/g, '$1').replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?]|$)/g, '$1$2')
    .replace(/ ?\(mande painel\)/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

function depsLocais(e: Estado, perfil: Record<string, string>): BotDeps {
  const em = (data: string) => new Date(`${data}T12:00:00-03:00`).toISOString();
  const gastos = e.lancamentos.map((l, i) => ({ id: i + 1, phone: 'app', amount: l.valor, category: categoriaDoWhatsApp(l.categoria), description: l.descricao, payment_method: l.forma ?? null, created_at: em(l.data) }));
  const ganhos = e.receitas.map((r, i) => ({ id: i + 1, phone: 'app', amount: r.valor, source: r.tipo === 'salario' ? 'Salário' : 'Renda extra', description: r.descricao, created_at: em(r.data) }));
  return {
    insertExpense: async () => false,
    deleteLastExpense: async () => null,
    listExpensesSince: async (_p, desde) => gastos.filter((x) => new Date(x.created_at) >= desde),
    listIncomesSince: async (_p, desde) => ganhos.filter((x) => new Date(x.created_at) >= desde),
    disponivel: (_g, _i, agora) => linhaPodeHoje(perfil, [], agora),
  };
}

/** null = não é comigo (segue o Midas de sempre). */
export async function respostaDoBot(texto: string, e: Estado, agora = new Date(), aplicar: (novo: Estado) => void = (n) => { atualizar(() => n); }): Promise<{ texto: string } | null> {
  const perfil = { [APP_KEY]: JSON.stringify(e) };
  const app = comandoApp(texto);
  if (app?.kind === 'comprar') return { texto: limpar(podeComprar(perfil, [], agora, app.item, app.valor)) };
  if (app && app.kind !== 'pode') {
    const r = rodarApp(app, perfil, agora);
    if (!r) return null; // "paguei 35 no mercado" é gasto, não conta
    if (r.perfil?.[APP_KEY]) aplicar(migrar(JSON.parse(r.perfil[APP_KEY])));
    return { texto: limpar(r.reply) };
  }
  if (CONSULTAS.has(parseMessage(texto).kind)) {
    const r = await handleText({ id: `app-${Date.now()}`, phone: 'app', text: texto }, { ...depsLocais(e, perfil), now: () => agora });
    return r ? { texto: limpar(r) } : null;
  }
  const quer = intencao(texto);
  const t = quer?.out.map((o) => ('text' in o ? o.text : '')).join('\n') ?? '';
  if (/cancelar ou pedir reembolso|É só escrever o gasto|dinheiro que entrou/.test(t)) return { texto: limpar(t) };
  return null;
}
