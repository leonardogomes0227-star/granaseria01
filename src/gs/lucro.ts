// Lucro para quem tem renda que varia (autônomo, freelancer, comissão, bico, app...): opcional, para qualquer profissão.
// O que entrou menos o custo para ganhar (transporte, material, ferramenta, taxas...). Pura e testada.

import { arred, somaDias } from './datas.js';
import type { Estado } from './tipos.js';

const normaliza = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** O que, pelo nome, costuma ser custo para trabalhar. A pessoa corrige no gasto (trabalho: true/false). */
const PALAVRAS_TRABALHO = /\b(gasolina|combustivel|etanol|alcool|diesel|gnv|abasteci\w*|oleo|pneu\w*|calibr\w*|manutenc\w*|revisao|mecanic\w*|pecas?|corrente|freio\w*|lavagem|lava jato|estacionament\w*|pedagio\w*|seguro (?:da |do )?(?:moto|carro)|(?:aluguel|parcela|financiamento) (?:da |do |de )?(?:moto|carro)|bau|capacete|ferramentas?|materia(?:l|is)|insumos?|embalagens?|maquininha|taxa (?:do|da) app|ipva|licenciamento|multa)\b/;

export const ehGastoDeTrabalho = (l: { descricao: string; categoria?: string; trabalho?: boolean }): boolean =>
  l.trabalho ?? PALAVRAS_TRABALHO.test(normaliza(`${l.descricao} ${l.categoria ?? ''}`));

export interface Lucro { ganhos: number; custos: number; lucro: number; qtdGanhos: number; qtdCustos: number }

/** De `de` até `ate` (inclusive, AAAA-MM-DD). */
export function lucroNoPeriodo(e: Estado, de: string, ate: string): Lucro {
  const dentro = (d: string) => d >= de && d <= ate;
  const g = e.receitas.filter((r) => dentro(r.data));
  const c = e.lancamentos.filter((l) => dentro(l.data) && ehGastoDeTrabalho(l));
  const ganhos = arred(g.reduce((t, r) => t + r.valor, 0));
  const custos = arred(c.reduce((t, l) => t + l.valor, 0));
  return { ganhos, custos, lucro: arred(ganhos - custos), qtdGanhos: g.length, qtdCustos: c.length };
}
export const lucroDoDia = (e: Estado, hoje: string) => lucroNoPeriodo(e, hoje, hoje);
/** Os últimos 7 dias, contando hoje. */
export const lucroDaSemana = (e: Estado, hoje: string) => lucroNoPeriodo(e, somaDias(hoje, -6), hoje);
