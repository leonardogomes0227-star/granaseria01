// Junta os lançamentos do servidor (WhatsApp e o que o site mandou) ao estado do app, sem contar duas vezes.
// Puro: o site usa para importar, e o bot do WhatsApp usa para calcular com os mesmos números do painel.
import { arred } from './datas.js';
import { categoriaDoSite, categoriaDoWhatsApp, ehCategoriaDoWhatsApp } from './categoriasWa.js';
import type { Aporte, Estado, Lancamento, OrigemAporte, Receita } from './tipos.js';

export interface EntradaServidor { id: number; kind: 'out' | 'in'; amount: number; category: string; description: string; created_at: string }

export function mesclarDoServidor(e: Estado, entradas: EntradaServidor[]): Estado {
  const saidas = entradas.filter((x) => x.kind === 'out' && x.category !== 'Guardado' && x.amount > 0);
  const guardados = entradas.filter((x) => x.kind === 'out' && x.category === 'Guardado' && x.amount > 0);
  const vistosL = new Set(e.lancamentos.map((l) => l.serverId));
  const vistosA = new Set(e.aportes.map((a) => a.id));
  // o gasto que o próprio site acabou de mandar volta na lista: em vez de duplicar, ele só ganha o id de lá
  const sem = e.lancamentos.filter((l) => l.serverId === undefined);
  const adotados = new Map<string, number>(); // id local -> id do servidor
  const novos: Lancamento[] = [];
  for (const x of saidas) {
    if (vistosL.has(x.id)) continue;
    const data = x.created_at.slice(0, 10);
    const categoria = categoriaDoSite(x.category, x.description);
    const ja = sem.find((l) => !adotados.has(l.id) && l.data === data && arred(l.valor) === arred(x.amount) && categoriaDoWhatsApp(l.categoria) === x.category && (l.descricao || l.categoria) === (x.description || x.category));
    if (ja) { adotados.set(ja.id, x.id); continue; }
    novos.push({ id: `srv-${x.id}`, serverId: x.id, descricao: x.description || x.category, valor: arred(x.amount), data, categoria });
  }
  const vistosR = new Set(e.receitas.map((r) => r.serverId));
  const semR = e.receitas.filter((r) => r.serverId === undefined);
  const adotadosR = new Map<string, number>();
  const receitas: Receita[] = [];
  for (const x of entradas.filter((y) => y.kind === 'in' && y.amount > 0 && !vistosR.has(y.id))) {
    const data = x.created_at.slice(0, 10);
    const ja = semR.find((r) => !adotadosR.has(r.id) && r.data === data && arred(r.valor) === arred(x.amount));
    if (ja) { adotadosR.set(ja.id, x.id); continue; }
    receitas.push({ id: `srv-in-${x.id}`, serverId: x.id, descricao: x.description || x.category || 'Receita', valor: arred(x.amount), data, tipo: /sal[aá]rio|holerite|pagamento mensal/i.test(`${x.description} ${x.category}`) ? ('salario' as const) : ('extra' as const) });
  }
  const aportes: Aporte[] = guardados.filter((x) => !vistosA.has(`srv-${x.id}`)).map((x) => ({ id: `srv-${x.id}`, data: x.created_at.slice(0, 10), valor: arred(x.amount), origem: 'manual' as OrigemAporte }));
  // o que já veio antes com nome do WhatsApp (Alimentação, Moradia) passa a usar o nome do site, para somar com o que foi anotado aqui
  const traduz = (l: Lancamento): Lancamento => (l.serverId !== undefined && ehCategoriaDoWhatsApp(l.categoria) ? { ...l, categoria: categoriaDoSite(l.categoria, l.descricao) } : l);
  const lancamentos = [...e.lancamentos.map((l) => { const id = adotados.get(l.id); return traduz(id !== undefined ? { ...l, serverId: id } : l); }), ...novos];
  const receitasTodas = [...e.receitas.map((r) => { const id = adotadosR.get(r.id); return id !== undefined ? { ...r, serverId: id } : r; }), ...receitas];
  const mudou = novos.length || aportes.length || receitas.length || adotados.size || adotadosR.size || lancamentos.some((l, i) => i < e.lancamentos.length && l !== e.lancamentos[i]);
  return mudou ? { ...e, lancamentos, receitas: receitasTodas, aportes: [...e.aportes, ...aportes] } : e;
}
