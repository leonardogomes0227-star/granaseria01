// Avisos que o cron diário (api/lembretes.ts) dispara além dos lembretes do plano:
//  1) e-mail 3 dias antes de a assinatura renovar (com quantos gastos a pessoa anotou no mês);
//  2) empurrãozinho no WhatsApp para quem pediu lembretes e ficou 3 dias sem anotar nada.

import { rest } from '../whatsapp/db.js';
import { listExpensesSince } from '../whatsapp/db.js';
import { emailRenovacao, enviarEmail } from '../email.js';
import { valorFiltro } from '../postgrestFiltro.js';
import type { AcessoRow } from './db.js';

export const DIAS_ANTES_RENOVACAO = 3;
export const DIAS_SEM_ANOTAR = 3;
export const DIAS_ENTRE_EMPURROES = 7;

const DIA = 86_400_000;

/** Janela de 24h que termina daqui a N dias: quem vence nela recebe o aviso hoje e só hoje. */
export function janelaDeRenovacao(agora: Date, dias = DIAS_ANTES_RENOVACAO): { de: string; ate: string } {
  const de = new Date(agora.getTime() + (dias - 1) * DIA);
  const ate = new Date(agora.getTime() + dias * DIA);
  return { de: de.toISOString(), ate: ate.toISOString() };
}

/** Passou tempo suficiente desde a última atividade e desde o último aviso? */
export function precisaDeEmpurrao(o: { ultimaAtividade: string | null; ultimoAviso: string | null; hojeISO: string }): boolean {
  const hoje = Date.parse(`${o.hojeISO}T12:00:00Z`);
  const atividade = o.ultimaAtividade ? Date.parse(o.ultimaAtividade) : 0;
  if (hoje - atividade < DIAS_SEM_ANOTAR * DIA) return false;
  if (o.ultimoAviso && hoje - Date.parse(`${o.ultimoAviso}T12:00:00Z`) < DIAS_ENTRE_EMPURROES * DIA) return false;
  return true;
}

export const TEXTO_EMPURRAO = 'Faz alguns dias que você não anota nada. Mande aqui, por exemplo, "gastei 35 no mercado" e eu atualizo o seu mês.';

export async function avisarRenovacoes(agora = new Date()): Promise<number> {
  if (!process.env.RESEND_API_KEY) return 0;
  const { de, ate } = janelaDeRenovacao(agora);
  const q = new URLSearchParams({ status: 'eq.ativo', tipo: 'eq.assinante', email: 'not.is.null', select: 'whatsapp,email,plano,valido_ate' });
  const res = await rest(`acessos?${q}&valido_ate=gte.${valorFiltro(de)}&valido_ate=lt.${valorFiltro(ate)}`);
  if (!res.ok) return 0;
  const linhas = (await res.json()) as Pick<AcessoRow, 'whatsapp' | 'email' | 'plano' | 'valido_ate'>[];
  let enviados = 0;
  const inicioMes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
  for (const l of linhas) {
    if (!l.email) continue;
    let gastos: number | null = null;
    if (l.whatsapp) gastos = (await listExpensesSince(l.whatsapp, inicioMes).catch(() => null))?.length ?? null;
    if (await enviarEmail(l.email, emailRenovacao({ plano: l.plano, diasAte: DIAS_ANTES_RENOVACAO, gastos }))) enviados++;
  }
  return enviados;
}
