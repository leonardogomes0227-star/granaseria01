// Ritmo do mês: no ritmo de gasto de hoje, o dinheiro livre dura até o fim do mês? Puro, com teste.
// Só devolve algo quando há dados suficientes (nunca inventa previsão com 1 lançamento).

import { diasNoMes, mesDe, somaDias } from './datas.js';
import { detalheDisponivel, totalVariaveis } from './selectores.js';
import type { Estado } from './tipos.js';

export interface Ritmo {
  mediaDia: number; // gasto do dia a dia por dia, desde o dia 1
  porDiaPermitido: number; // o que o app diz que dá para gastar por dia
  /** Dia (AAAA-MM-DD) em que o dinheiro livre acaba, se acabar antes do fim do mês. */
  diaQueAcaba: string | null;
  /** Quanto sobra (ou falta, se negativo) no fim do mês mantendo o ritmo. */
  sobraNoFim: number;
  nivel: 'ok' | 'atencao' | 'risco';
}

export function ritmoDoMes(e: Estado, hojeISO: string): Ritmo | null {
  const mes = mesDe(hojeISO);
  const dia = Number(hojeISO.slice(8, 10));
  const lanc = e.lancamentos.filter((l) => mesDe(l.data) === mes);
  if (dia < 5 || lanc.length < 3) return null;
  const disp = detalheDisponivel(e, mes, hojeISO);
  if (disp.modo === 'incompleto') return null;
  const gasto = totalVariaveis(e, mes);
  const mediaDia = gasto / dia;
  if (mediaDia <= 0) return null;
  // "livre" já desconta o que foi gasto até agora; o resto do mês consome no ritmo atual (hoje incluído).
  const restantes = diasNoMes(mes) - dia + 1;
  const livre = disp.livre;
  const sobraNoFim = Math.round(livre - mediaDia * restantes);
  let diaQueAcaba: string | null = null;
  if (sobraNoFim < 0) {
    const duram = livre > 0 ? Math.floor(livre / mediaDia) : 0;
    diaQueAcaba = somaDias(hojeISO, Math.min(duram, restantes - 1));
  }
  const nivel = sobraNoFim >= 0 ? (livre > 0 && sobraNoFim < livre * 0.1 ? 'atencao' : 'ok') : 'risco';
  return { mediaDia: Math.round(mediaDia), porDiaPermitido: disp.porDia, diaQueAcaba, sobraNoFim, nivel };
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const QUANDO = ['aos domingos', 'às segundas-feiras', 'às terças-feiras', 'às quartas-feiras', 'às quintas-feiras', 'às sextas-feiras', 'aos sábados'];

export interface DiaDaSemana {
  dia: string; // "sexta"
  fimDeSemana: boolean;
  quando: string; // "às sextas-feiras" / "aos sábados"
  pct: number; // % dos gastos dos últimos 60 dias que caem nesse dia
  media: number; // gasto médio nesse dia da semana
}

/** Em que dia da semana a pessoa mais gasta (últimos 60 dias). Só com histórico suficiente e uma diferença que vale mencionar. */
export function diaQueMaisGasta(e: Estado, hojeISO: string): DiaDaSemana | null {
  const desde = somaDias(hojeISO, -60);
  const lanc = e.lancamentos.filter((l) => l.data > desde && l.data <= hojeISO);
  if (lanc.length < 12) return null;
  const dias = new Set(lanc.map((l) => l.data));
  if (dias.size < 8) return null;
  const total = new Array<number>(7).fill(0);
  const ocorrencias = new Array<number>(7).fill(0);
  for (let i = 0; i < 60; i++) ocorrencias[new Date(`${somaDias(hojeISO, -i)}T12:00:00Z`).getUTCDay()]++;
  for (const l of lanc) total[new Date(`${l.data}T12:00:00Z`).getUTCDay()] += l.valor;
  const soma = total.reduce((t, v) => t + v, 0);
  if (soma <= 0) return null;
  const media = total.map((v, i) => (ocorrencias[i] ? v / ocorrencias[i] : 0));
  const mediaGeral = soma / 60;
  let melhor = 0;
  for (let i = 1; i < 7; i++) if (media[i] > media[melhor]) melhor = i;
  if (media[melhor] < mediaGeral * 1.4) return null; // sem pico claro, não inventa padrão
  return { dia: DIAS[melhor], quando: QUANDO[melhor], fimDeSemana: melhor === 0 || melhor === 6, pct: Math.round((total[melhor] / soma) * 100), media: Math.round(media[melhor]) };
}
