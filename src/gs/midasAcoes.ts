// O Midas agindo, não só respondendo: "mercado 35", "uber 18,50, almoço 30", "recebi 3000 de salário" viram lançamentos
// de verdade, sempre com "Desfazer". Usa o mesmo entendimento de frases do assistente do WhatsApp (sem IA, sem rede).

import { parseMessage } from '../../server/whatsapp/parse';
import { comandoApp } from '../../server/whatsapp/appbot';
import { getEstado } from './store';
import { criarMeta, darBaixa, desfazerBaixa, removerLancamento, removerMeta, removerReceita, restaurarLancamento, restaurarReceita, salvarLancamento, salvarReceita } from './acoes';
import { brl, somaDias } from './datas';
import { comentarioDoGasto } from './midasDicas';
import type { Lancamento, Receita } from './tipos';

export interface AcaoDoMidas {
  texto: string;
  links?: { titulo: string; rota: string }[];
  desfazer?: () => void;
}

const LIMITE = 1_000_000;
const sem = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const combinaNome = (nome: string, alvo: string) => {
  const n = sem(nome);
  return n.length >= 3 && (n.includes(alvo) || alvo.includes(n) || alvo.split(' ').filter((p) => p.length > 2).every((p) => n.includes(p)));
};
const CONTA_FIXA = /\b(luz|energia|eletric|agua|internet|wifi|aluguel|condominio|iptu|gas)\b/;

/** "paguei 120 de luz" marca a conta fixa. Não cria um lançamento por cima. */
function pagarContaPelaFrase(alvo: string, valor: number | null, hoje: string): AcaoDoMidas | null {
  const a = sem(alvo);
  const e = getEstado();
  const contas = e.gastosFixos.filter((g) => combinaNome(g.nome, a) || combinaNome(g.categoria, a));
  if (contas.length > 1) return { texto: `Achei mais de uma conta (${contas.map((c) => c.nome).join(', ')}). Diga o nome inteiro, por exemplo "paguei ${contas[0].nome}". Não anotei um gasto novo.`, links: [{ titulo: 'Ver contas', rota: '/pagar' }] };
  if (contas.length === 0) {
    if (!CONTA_FIXA.test(a)) return null;
    return { texto: `Não achei uma conta de "${alvo}" para marcar como paga, então não anotei um gasto. Cadastre a conta e eu dou baixa na próxima.`, links: [{ titulo: 'Cadastrar conta', rota: '/pagar?nova=1' }] };
  }
  const c = contas[0];
  const mes = hoje.slice(0, 7);
  const ja = c.pagamentos[mes];
  if (ja) return { texto: `${c.nome} já estava paga neste mês (${brl(ja.valorPago)}). Não anotei de novo.`, links: [{ titulo: 'Ver contas', rota: '/pagar' }] };
  const v = valor ?? c.valor;
  if (!darBaixa(c.id, mes, v, hoje)) return null;
  return {
    texto: `Marquei ${c.nome} como paga (${brl(v)}). Não criei um gasto novo.`,
    links: [{ titulo: 'Ver contas', rota: '/pagar' }],
    desfazer: () => desfazerBaixa(c.id, mes),
  };
}

/** Entende a frase e faz a ação. Devolve null quando não é um comando (aí o Midas só responde a pergunta). */
export function agirPorFrase(frase: string, hoje: string): AcaoDoMidas | null {
  const doApp = comandoApp(frase.trim());
  if (doApp?.kind === 'pagou') {
    const pago = pagarContaPelaFrase(doApp.alvo, doApp.valor, hoje);
    if (pago) return pago;
  }
  if (doApp?.kind === 'criarMeta' && doApp.valor && doApp.nome) {
    const id = criarMeta({ nome: doApp.nome, alvo: doApp.valor });
    if (!id) return { texto: 'Não consegui criar a meta agora. Abra Metas e confirme por lá. Não anotei um gasto.', links: [{ titulo: 'Abrir metas', rota: '/guardar#metas' }] };
    const nome = doApp.nome;
    const valor = doApp.valor;
    return { texto: `Criei a meta ${nome} de ${brl(valor)}. Isso não entrou como gasto.`, links: [{ titulo: 'Ver metas', rota: '/guardar#metas' }], desfazer: () => removerMeta(id) };
  }
  const cmd = parseMessage(frase.trim());

  if (cmd.kind === 'expense' || cmd.kind === 'multi') {
    const itens = cmd.kind === 'expense' ? [{ amount: cmd.amount, category: cmd.category, description: cmd.description, method: cmd.method }] : cmd.items;
    const data = somaDias(hoje, -Math.min(30, Math.max(0, cmd.daysAgo ?? 0)));
    const feitos: Lancamento[] = [];
    for (const i of itens) {
      if (!(i.amount > 0) || i.amount > LIMITE) continue;
      const antes = new Set(getEstado().lancamentos.map((l) => l.id));
      if (!salvarLancamento({ descricao: i.description, valor: i.amount, data, categoria: i.category, forma: i.method })) continue;
      const novo = getEstado().lancamentos.find((l) => !antes.has(l.id));
      if (novo) feitos.push(novo);
    }
    if (feitos.length === 0) return { texto: 'Não consegui anotar esse. Escreva assim: "mercado 35" ou "uber 18,50".' };
    const total = feitos.reduce((t, l) => t + l.valor, 0);
    const resumo = feitos.length === 1 ? `Anotei ${brl(total)} em ${feitos[0].categoria}${feitos[0].descricao && feitos[0].descricao !== feitos[0].categoria ? ` (${feitos[0].descricao})` : ''}` : `Anotei ${feitos.length} gastos, ${brl(total)} no total`;
    const quando = data === hoje ? '' : ` em ${data.slice(8, 10)}/${data.slice(5, 7)}`;
    const comentario = comentarioDoGasto(getEstado(), hoje, feitos[feitos.length - 1]);
    return {
      texto: `${resumo}${quando}. ${comentario ?? ''}`.trim(),
      links: [{ titulo: 'Ver lançamentos', rota: '/lancamentos' }],
      desfazer: () => feitos.forEach((l) => removerLancamento(l.id)),
    };
  }

  if (cmd.kind === 'income') {
    if (!(cmd.amount > 0) || cmd.amount > LIMITE) return null;
    const tipo: Receita['tipo'] = /sal[aá]rio/i.test(`${cmd.source} ${cmd.description}`) ? 'salario' : 'extra';
    const antes = new Set(getEstado().receitas.map((r) => r.id));
    if (!salvarReceita({ descricao: cmd.description, valor: cmd.amount, data: hoje, tipo })) return { texto: 'Não consegui anotar essa entrada. Tente: "recebi 3000 de salário".' };
    const nova = getEstado().receitas.find((r) => !antes.has(r.id));
    return {
      texto: `Anotei a entrada de ${brl(cmd.amount)}${tipo === 'salario' ? ' (salário)' : ''}. O "quanto posso gastar" já considera isso.`,
      links: [{ titulo: 'Ver lançamentos', rota: '/lancamentos' }],
      desfazer: nova ? () => removerReceita(nova.id) : undefined,
    };
  }

  if (cmd.kind === 'undo') {
    const ultimo = [...getEstado().lancamentos].pop();
    if (!ultimo) return { texto: 'Não tem nenhum gasto para desfazer.' };
    removerLancamento(ultimo.id);
    return { texto: `Desfiz o último gasto: ${brl(ultimo.valor)} em ${ultimo.categoria}.`, desfazer: () => restaurarLancamento(ultimo) };
  }

  return null;
}

/** Só para os testes e para o botão "Desfazer" de entradas: devolve a receita apagada. */
export const refazerReceita = restaurarReceita;
