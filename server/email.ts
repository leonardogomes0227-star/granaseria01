// E-mails do Grana Séria (boas-vindas e aviso de renovação), pelo Resend.
// Precisa de RESEND_API_KEY na Vercel. Sem a chave, nada é enviado e nada quebra.
// O remetente vem de EMAIL_FROM (o domínio precisa estar verificado no Resend).

import { SITE_URL } from './whatsapp/site.js';
import { PRECO_ANUAL, PRECO_MENSAL } from '../src/config.js';

export interface EmailPronto { assunto: string; html: string; texto: string }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const brl = (n: number) => `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

function moldura(titulo: string, corpoHtml: string, botao?: { texto: string; url: string }): string {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#e6f1ec;font-family:Arial,Helvetica,sans-serif;color:#0a1712">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 18px;font-size:20px;font-weight:700">Grana <span style="color:#1d7e5a">Séria</span></p>
<div style="background:#fff;border:1px solid #b2dece;border-radius:16px;padding:24px">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25">${esc(titulo)}</h1>
${corpoHtml}
${botao ? `<p style="margin:22px 0 0"><a href="${esc(botao.url)}" style="display:inline-block;background:#2c9770;color:#0a1712;font-weight:700;text-decoration:none;padding:13px 22px;border-radius:999px">${esc(botao.texto)}</a></p>` : ''}
</div>
<p style="margin:16px 0 0;font-size:12px;color:#355e4f">Dúvidas? Responda este e-mail ou chame no WhatsApp. Conteúdo educativo, não é consultoria financeira.</p>
</div></body></html>`;
}

export function emailBoasVindas(plano: 'mensal' | 'anual' | null): EmailPronto {
  const passos = ['Entre com este e-mail em ' + SITE_URL.replace('https://', '') + '/conta (sem senha: mandamos um link).', 'Informe quanto você ganha: em 2 minutos você vê quanto pode gastar hoje.', 'Conecte o WhatsApp e mande "gastei 35 no mercado". Pronto, anotado.'];
  const lista = passos.map((p, i) => `<li style="margin:0 0 10px"><b>${i + 1}.</b> ${esc(p)}</li>`).join('');
  return {
    assunto: 'Bem-vindo ao Grana Séria: seus 3 primeiros passos',
    html: moldura('Bem-vindo! Vamos começar?', `<p style="margin:0 0 14px;line-height:1.5">Seu pagamento${plano ? ` do plano ${plano}` : ''} foi confirmado. Leva uns 5 minutos para deixar tudo funcionando:</p><ol style="padding-left:0;list-style:none;margin:0;line-height:1.5">${lista}</ol><p style="margin:16px 0 0;line-height:1.5;color:#244539">Você tem 7 dias de garantia: se não fizer sentido, é só pedir o reembolso.</p>`, { texto: 'Entrar no Grana Séria', url: `${SITE_URL}/conta` }),
    texto: `Bem-vindo ao Grana Séria!\n\nSeu pagamento foi confirmado. Seus 3 primeiros passos:\n${passos.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\nVocê tem 7 dias de garantia.\n${SITE_URL}/conta`,
  };
}

export function emailRenovacao(o: { plano: 'mensal' | 'anual' | null; diasAte: number; gastos: number | null }): EmailPronto {
  const valor = o.plano === 'anual' ? brl(PRECO_ANUAL) : brl(PRECO_MENSAL);
  const quando = o.diasAte <= 1 ? 'amanhã' : `em ${o.diasAte} dias`;
  const prova = o.gastos && o.gastos > 0 ? `Neste mês você já anotou <b>${o.gastos} ${o.gastos === 1 ? 'gasto' : 'gastos'}</b>. É assim que o dinheiro deixa de sumir.` : 'Abra o app e veja quanto você pode gastar hoje.';
  return {
    assunto: `Sua assinatura do Grana Séria renova ${quando}`,
    html: moldura(`Sua renovação é ${quando}`, `<p style="margin:0 0 12px;line-height:1.5">Só para você não ser pego de surpresa: a assinatura ${o.plano === 'anual' ? 'anual' : 'mensal'} de <b>${valor}</b> renova ${quando}.</p><p style="margin:0;line-height:1.5">${prova}</p><p style="margin:12px 0 0;line-height:1.5;color:#244539">Quer parar? Dá para cancelar quando quiser, sem perder o que registrou.</p>`, { texto: 'Abrir o Grana Séria', url: `${SITE_URL}/inicio` }),
    texto: `Sua assinatura ${o.plano === 'anual' ? 'anual' : 'mensal'} de ${valor} renova ${quando}.${o.gastos ? ` Neste mês você anotou ${o.gastos} gastos.` : ''}\nPara cancelar, é só pedir pelo WhatsApp ou pela Cakto.\n${SITE_URL}/inicio`,
  };
}

/** Manda o e-mail. Devolve false sem chave ou se o Resend recusar. Nunca lança nem registra o endereço. */
export async function enviarEmail(para: string, m: EmailPronto): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(para)) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Grana Séria <contato@granaseria.com.br>', to: [para], subject: m.assunto, html: m.html, text: m.texto }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) console.warn('email: Resend recusou', res.status);
    return res.ok;
  } catch {
    console.warn('email: falha ao enviar');
    return false;
  }
}
