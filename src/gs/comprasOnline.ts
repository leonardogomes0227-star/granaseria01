// Compras online: quanto a pessoa gasta em lojas da internet, onde mais gasta e o que ainda vem de parcela.
// Puro (sem navegador nem banco): o app e o bot do WhatsApp usam a MESMA conta, em cima dos lançamentos do estado.
// Como a gente sabe que foi online? Pelo nome da loja na descrição (Shopee, Amazon...) ou por palavras como "online" e "frete".

import { arred, mesDe, somaMes } from './datas.js';
import type { Estado, Lancamento } from './tipos.js';

const sem = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

/** [nome bonito, o que procurar no texto sem acento e em minúsculas] */
export const LOJAS: [string, RegExp][] = [
  ['Shopee', /\bshopee\b/],
  ['Amazon', /\bamazon\b/],
  ['Mercado Livre', /\bmercado ?livre\b/],
  ['Shein', /\bshein\b/],
  ['AliExpress', /\bali ?express\b/],
  ['Temu', /\btemu\b/],
  ['Magalu', /\b(magalu|magazine ?luiza)\b/],
  ['Americanas', /\bamericanas\b/],
  ['Casas Bahia', /\bcasas ?bahia\b/],
  ['Kabum', /\bkabum\b/],
  ['Netshoes', /\bnetshoes\b/],
  ['Submarino', /\bsubmarino\b/],
  ['Shoptime', /\bshoptime\b/],
  ['Dafiti', /\bdafiti\b/],
  ['Zattini', /\bzattini\b/],
  ['Ponto Frio', /\bponto ?frio\b/],
  ['Fast Shop', /\bfast ?shop\b/],
  ['Nuvemshop', /\bnuvem ?shop\b/],
];
const GENERICO = /\b(online|on line|pela internet|na internet|no site|pelo site|pelo app|no app|e-?commerce|frete|marketplace)\b/;
const DELIVERY = /\b(ifood|i food|rappi|99 ?food|keeta|ubereats|uber eats|delivery)\b/;

export type Tipo = { tipo: 'loja'; loja: string } | { tipo: 'delivery' } | null;

/** Esse gasto foi numa loja online? Devolve a loja (ou "Outras lojas online"). */
export function classificar(l: Pick<Lancamento, 'descricao'>): Tipo {
  const t = sem(l.descricao);
  for (const [nome, re] of LOJAS) if (re.test(t)) return { tipo: 'loja', loja: nome };
  if (DELIVERY.test(t)) return { tipo: 'delivery' };
  if (GENERICO.test(t)) return { tipo: 'loja', loja: 'Outras lojas online' };
  return null;
}

export interface PorLoja { loja: string; total: number; qtd: number }
export interface ResumoOnline {
  mes: string;
  total: number;
  qtd: number;
  media: number;
  maior: Lancamento | null;
  porLoja: PorLoja[];
  anterior: { total: number; qtd: number };
  /** quanto subiu (+) ou desceu (-) em relação ao mês passado, em %; null se não tinha nada no mês passado */
  variacao: number | null;
  delivery: { total: number; qtd: number };
  /** quanto do que foi gasto no mês foi em compras online, em % (null se não gastou nada) */
  pctDoGasto: number | null;
  ultimas: Lancamento[];
  /** os últimos 6 meses (o atual por último) */
  porMes: { mes: string; total: number }[];
  /** parcelas de compras online que ainda vão cair no cartão */
  parcelas: { porMes: number; aindaFalta: number; qtd: number };
}

function somar(ls: Lancamento[]) {
  const lojas = new Map<string, PorLoja>();
  let total = 0;
  let qtd = 0;
  let maior: Lancamento | null = null;
  let dTotal = 0;
  let dQtd = 0;
  for (const l of ls) {
    const c = classificar(l);
    if (!c) continue;
    if (c.tipo === 'delivery') { dTotal += l.valor; dQtd++; continue; }
    total += l.valor; qtd++;
    if (!maior || l.valor > maior.valor) maior = l;
    const x = lojas.get(c.loja) ?? { loja: c.loja, total: 0, qtd: 0 };
    x.total += l.valor; x.qtd++;
    lojas.set(c.loja, x);
  }
  const porLoja = [...lojas.values()].map((x) => ({ ...x, total: arred(x.total) })).sort((a, b) => b.total - a.total);
  return { total: arred(total), qtd, maior, porLoja, delivery: { total: arred(dTotal), qtd: dQtd } };
}

export function resumoOnline(e: Pick<Estado, 'lancamentos' | 'cartao'>, mes: string): ResumoOnline {
  const doMes = e.lancamentos.filter((l) => mesDe(l.data) === mes && l.valor > 0);
  const atual = somar(doMes);
  const ant = somar(e.lancamentos.filter((l) => mesDe(l.data) === somaMes(mes, -1) && l.valor > 0));
  const gastoTotal = doMes.reduce((t, l) => t + l.valor, 0);
  const porMes = Array.from({ length: 6 }, (_, i) => {
    const m = somaMes(mes, i - 5);
    return { mes: m, total: m === mes ? atual.total : somar(e.lancamentos.filter((l) => mesDe(l.data) === m && l.valor > 0)).total };
  });
  let pMes = 0, pFalta = 0, pQtd = 0;
  for (const p of e.cartao?.parcelados ?? []) {
    const c = classificar({ descricao: p.descricao });
    if (c?.tipo !== 'loja' || p.restantes <= 0) continue;
    pMes += p.parcela; pFalta += p.parcela * p.restantes; pQtd++;
  }
  return {
    mes,
    total: atual.total,
    qtd: atual.qtd,
    media: atual.qtd ? arred(atual.total / atual.qtd) : 0,
    maior: atual.maior,
    porLoja: atual.porLoja,
    anterior: { total: ant.total, qtd: ant.qtd },
    variacao: ant.total > 0 ? Math.round(((atual.total - ant.total) / ant.total) * 100) : null,
    delivery: atual.delivery,
    pctDoGasto: gastoTotal > 0 ? Math.round((atual.total / gastoTotal) * 100) : null,
    ultimas: doMes.filter((l) => classificar(l)?.tipo === 'loja').sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5),
    porMes,
    parcelas: { porMes: arred(pMes), aindaFalta: arred(pFalta), qtd: pQtd },
  };
}

/** Uma frase que diz o que importa, sem número solto. */
export function frase(r: ResumoOnline): string {
  if (r.qtd === 0) return 'Nenhuma compra online anotada este mês.';
  const topo = r.porLoja[0];
  const quanto = r.variacao === null ? '' : r.variacao > 0 ? ` Isso é ${r.variacao}% a mais que no mês passado.` : r.variacao < 0 ? ` Isso é ${Math.abs(r.variacao)}% a menos que no mês passado.` : ' Igual ao mês passado.';
  return `${r.qtd} ${r.qtd === 1 ? 'compra' : 'compras'}, a maior parte em ${topo.loja}.${quanto}`;
}

export interface UsoLimite { pct: number; restante: number; estado: 'ok' | 'perto' | 'passou' }
/** Quanto do limite já foi: "perto" a partir de 80%, "passou" quando ultrapassa. */
export function usoDoLimite(total: number, limite: number): UsoLimite {
  const pct = limite > 0 ? Math.round((total / limite) * 100) : 0;
  return { pct, restante: arred(limite - total), estado: total > limite ? 'passou' : pct >= 80 ? 'perto' : 'ok' };
}
