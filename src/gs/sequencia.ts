// Sequência de dias anotando: quantos dias seguidos, até hoje, a pessoa anotou pelo menos um gasto ou entrada.
// Se hoje ainda não anotou, a sequência de ontem continua valendo (dá tempo de anotar hoje).
import { somaDias } from './datas.js';
import type { Estado } from './tipos.js';

export function diasSeguidos(e: Pick<Estado, 'lancamentos' | 'receitas'>, hoje: string): { dias: number; anotouHoje: boolean } {
  const dias = new Set([...e.lancamentos.map((l) => l.data), ...e.receitas.map((r) => r.data)]);
  const anotouHoje = dias.has(hoje);
  let d = anotouHoje ? hoje : somaDias(hoje, -1);
  let n = 0;
  while (dias.has(d) && n < 3650) { n++; d = somaDias(d, -1); }
  return { dias: n, anotouHoje };
}
