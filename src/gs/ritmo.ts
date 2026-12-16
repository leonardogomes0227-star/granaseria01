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
