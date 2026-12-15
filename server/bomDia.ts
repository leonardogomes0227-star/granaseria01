// "Bom dia" no WhatsApp: toda manhã, para quem pediu ("resumo diário"), quanto pode gastar hoje e as contas que vencem.
// Roda junto com o cron do resumo (api/resumo.ts, 8h de Brasília). Dentro da janela de 24h da Meta vai o texto completo;
// fora dela, o modelo aprovado (WHATSAPP_BOMDIA_TEMPLATE, padrão "bom_dia", com 1 parâmetro).

import type { StateSnapshot } from './account/db.js';
import { accountsConfigured, findUserByPhone } from './account/db.js';
import { decidirPara, acessoLigado, podeEntrar } from './acesso/portao.js';
import { estadoDoPerfil, hojeBRT, paraEntradas } from './whatsapp/appbot.js';
import { startOfMonthBRT } from './whatsapp/bot.js';
import { listExpensesSince, listIncomesSince } from './whatsapp/db.js';
import { bumpUsage, getLastInbound, getProfile, listFlagged } from './whatsapp/hubdb.js';
import { sendTemplate, sendText } from './whatsapp/meta.js';
import { mesclarDoServidor, type EntradaServidor } from '../src/gs/mesclar.js';
import { brl, brl0, mesDe } from '../src/gs/datas.js';
import { contasDoMes, detalheDisponivel } from '../src/gs/selectores.js';
import { diasSeguidos } from '../src/gs/sequencia.js';
import { proximaData, usoDoLimite } from '../src/gs/cartaoLogica.js';

const DAY_MS = 24 * 60 * 60 * 1000;
export const FLAG_BOMDIA = 'bomdia';

/** O texto da manhã. Puro: recebe o perfil e o que foi anotado no mês. */
export function textoBomDia(perfil: StateSnapshot, entradas: EntradaServidor[], agora: Date, nome?: string | null): string {
  const hoje = hojeBRT(agora);
  const mes = mesDe(hoje);
  const e = mesclarDoServidor(estadoDoPerfil(perfil), entradas);
  const d = detalheDisponivel(e, mes, hoje);
  const abertas = contasDoMes(e, mes, hoje).filter((c) => c.estado !== 'paga');
  const lista = (cs: typeof abertas) => cs.slice(0, 3).map((c) => `${c.gasto.nome} ${brl(c.valor)}`).join(', ');
  const atrasadas = abertas.filter((c) => c.estado === 'atrasada');
  const hojeVence = abertas.filter((c) => c.estado !== 'atrasada' && c.dias === 0);
  const amanha = abertas.filter((c) => c.estado !== 'atrasada' && c.dias === 1);
  return [
    `☀️ *Bom dia${nome ? `, ${nome}` : ''}!*`,
    d.modo === 'incompleto'
      ? 'Me conte quanto você ganha (ex.: *recebi 2500 de salário*) para eu dizer quanto pode gastar por dia.'
      : d.livre > 0
        ? `🎯 Hoje você pode gastar *${brl0(Math.floor(d.porDia))}*.`
        : '🔴 O mês já passou do que cabe. Segure os gastos hoje.',
    ...(atrasadas.length ? [`🔴 Atrasada: ${lista(atrasadas)}`] : []),
    ...(hojeVence.length ? [`📅 Vence hoje: ${lista(hojeVence)}`] : []),
    ...(amanha.length ? [`⏰ Vence amanhã: ${lista(amanha)}`] : []),
    ...(() => {
      const c = e.cartao;
      if (!c || c.usado <= 0) return [];
      const venc = proximaData(c.venceDia, hoje).dias;
      const out: string[] = [];
      if (venc <= 3) out.push(`💳 A fatura do cartão (${brl(c.usado)}) vence ${venc === 0 ? 'hoje' : venc === 1 ? 'amanhã' : `em ${venc} dias`}.`);
      if (usoDoLimite(c) >= 80) out.push(`⚠️ Você já usou ${Math.round(usoDoLimite(c))}% do limite do cartão.`);
      return out;
    })(),
    ...(() => { const sq = diasSeguidos(e, hoje); return sq.dias >= 2 ? [`🔥 ${sq.dias} dias seguidos anotando. Não quebre a sequência!`] : sq.dias === 0 && e.lancamentos.length > 0 ? ['Ontem ficou sem anotação. Mande o gasto de ontem que faltou: *mercado 35*.'] : []; })(),
    '',
    'Gastou e não anotou? Mande aqui: *mercado 35*.',
    '_Para parar este aviso: *parar resumo diário*._',
  ].join('\n');
}

export async function runBomDia(now = new Date()): Promise<{ sent: number; skipped: number; failed: number }> {
  const hoje = hojeBRT(now);
  const template = process.env.WHATSAPP_BOMDIA_TEMPLATE || 'bom_dia';
  const language = process.env.WHATSAPP_REMINDER_LANGUAGE || 'pt_BR';
  let sent = 0, skipped = 0, failed = 0;
  for (const phone of await listFlagged(FLAG_BOMDIA)) {
    try {
      // só quem tem acesso (pagou, ou é do dono)
      if (acessoLigado() && !podeEntrar(await decidirPara({ phone, email: null, criadoEm: null }))) { skipped++; continue; }
      if (!(await bumpUsage(phone, `bomdia:${hoje}`, 1))) { skipped++; continue; } // uma vez por dia, mesmo se o cron rodar de novo
      const desde = startOfMonthBRT(now);
      const user = accountsConfigured() ? await findUserByPhone(phone).catch(() => null) : null;
      const [perfil, gastos, ganhos] = await Promise.all([user ? Promise.resolve(user.state ?? {}) : getProfile(phone), listExpensesSince(phone, desde), listIncomesSince(phone, desde).catch(() => [])]);
      const texto = textoBomDia(perfil, paraEntradas(gastos, ganhos), now, perfil['gs-nome'] ?? null);
      const ultima = await getLastInbound(phone).catch(() => null);
      if (ultima && now.getTime() - ultima.getTime() < DAY_MS - 10 * 60 * 1000) await sendText(phone, texto);
      else await sendTemplate(phone, template, language, [texto.replace(/\s*\n+\s*/g, ' · ').slice(0, 900)]);
      sent++;
    } catch (err) {
      console.error('Bom dia: não enviado', phone.slice(-4), err instanceof Error ? err.message : err);
      failed++;
    }
  }
  return { sent, skipped, failed };
}
