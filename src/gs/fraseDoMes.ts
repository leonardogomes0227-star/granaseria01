import { brl0 } from './datas';

/** O que o painel diz sobre o mês. Número negativo não aparece como "sobrou −R$ …". */
export function fraseDoMes(saldo: number | null): { principal: string; dica: string | null; rota: string | null } {
  if (saldo === null) return { principal: 'Conte quanto você ganha para ver quanto sobra.', dica: null, rota: null };
  if (saldo < 0) return { principal: `Você gastou ${brl0(Math.abs(saldo))} a mais do que entrou neste mês.`, dica: 'Ver o que dá para segurar.', rota: '/plano/cortar' };
  if (saldo === 0) return { principal: 'O que entrou neste mês já foi usado.', dica: null, rota: null };
  return { principal: `Do que entrou neste mês, sobrou ${brl0(saldo)}.`, dica: null, rota: null };
}
