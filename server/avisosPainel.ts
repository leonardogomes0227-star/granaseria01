// O WhatsApp sabe o que acontece no painel: pagou uma conta no app, quitou uma dívida → chega uma mensagem curta.
// Só vai para quem falou com o bot nas últimas 24h (regra da Meta para texto livre), no máximo 5 por dia, e dá para desligar
// ("parar avisos"). Fora da janela, usa o modelo WHATSAPP_AVISO_TEMPLATE se existir; senão, não manda.

import type { StateSnapshot } from './account/db.js';
import { estadoDoPerfil, hojeBRT } from './whatsapp/appbot.js';
import { bumpUsage, getFlag, getLastInbound } from './whatsapp/hubdb.js';
import { sendTemplate, sendText } from './whatsapp/meta.js';
import { brl, mesDe } from '../src/gs/datas.js';
import { saldoAtual } from '../src/gs/dividas.js';
import { faltaPagar } from '../src/gs/selectores.js';

export const FLAG_SEM_AVISOS = 'semavisos';
const DAY_MS = 24 * 60 * 60 * 1000;

/** As frases do que mudou entre o painel de antes e o de agora. Puro. */
export function avisosDaMudanca(antes: StateSnapshot, depois: StateSnapshot, agora: Date): string[] {
  const a = estadoDoPerfil(antes);
  const d = estadoDoPerfil(depois);
  // primeira sincronização ou aparelho novo: não é uma ação da pessoa, não avisa
  if (a.gastosFixos.length === 0 && a.dividas.length === 0) return [];
  const linhas: string[] = [];
  const pagas = d.gastosFixos.flatMap((g) => Object.entries(g.pagamentos).filter(([m]) => !a.gastosFixos.find((x) => x.id === g.id)?.pagamentos[m]).map(([, p]) => `✅ *${g.nome}* paga pelo app (${brl(p.valorPago)}).`));
  if (pagas.length > 0 && pagas.length <= 3) {
    linhas.push(...pagas);
    const falta = faltaPagar(d, mesDe(hojeBRT(agora)));
    linhas.push(falta > 0.005 ? `Ainda falta pagar ${brl(falta)} em contas este mês.` : '🎉 Todas as contas do mês estão pagas.');
  }
  for (const div of d.dividas) {
    const antiga = a.dividas.find((x) => x.id === div.id);
    if (antiga && saldoAtual(antiga) > 0.005 && saldoAtual(div) <= 0.005) linhas.push(`🎉 *${div.nome}* quitada! Uma dívida a menos.`);
  }
  return linhas;
}

/** Manda o aviso, se couber. Nunca derruba quem chamou. */
export async function avisarDoPainel(phone: string, antes: StateSnapshot, depois: StateSnapshot, agora = new Date()): Promise<boolean> {
  try {
    const linhas = avisosDaMudanca(antes, depois, agora);
    if (linhas.length === 0) return false;
    if (await getFlag(phone, FLAG_SEM_AVISOS)) return false;
    if (!(await bumpUsage(phone, `avisopainel:${hojeBRT(agora)}`, 5))) return false;
    const texto = `${linhas.join('\n')}\n\n_Para parar estes avisos: *parar avisos*._`;
    const ultima = await getLastInbound(phone).catch(() => null);
    if (ultima && agora.getTime() - ultima.getTime() < DAY_MS - 10 * 60 * 1000) await sendText(phone, texto);
    else if (process.env.WHATSAPP_AVISO_TEMPLATE) await sendTemplate(phone, process.env.WHATSAPP_AVISO_TEMPLATE, process.env.WHATSAPP_REMINDER_LANGUAGE || 'pt_BR', [linhas.join(' ').slice(0, 900)]);
    else return false;
    return true;
  } catch (err) {
    console.error('Aviso do painel: não enviado', err instanceof Error ? err.message : err);
    return false;
  }
}
