// Lembrete do plano pelo WhatsApp. A Vercel chama esta rota todo dia às 9h (horário de Brasília) —
// ver "crons" no vercel.json. Manda pra quem vinculou o WhatsApp e escolheu o dia de hoje.
// Também manda a volta combinada com o Coach no dia combinado (server/lembretesCoach.ts), pelo mesmo modelo.

import { sendTemplate } from '../server/whatsapp/meta.js';
import { readPlanState, tasksInline } from '../server/whatsapp/planbot.js';
import { accountsConfigured, listReminderCandidates, updateUser } from '../server/account/db.js';
import { combinadoParaHoje } from '../server/lembretesCoach.js';
import { avisarRenovacoes, precisaDeEmpurrao, TEXTO_EMPURRAO, DIAS_SEM_ANOTAR } from '../server/acesso/renovacao.js';
import { listExpensesSince } from '../server/whatsapp/db.js';
import { mesmoSegredo } from '../server/segredo.js';
import { contarLimiteDb, excedeuLimiteDb, ipDoCliente } from '../server/rede.js';

const BRT_OFFSET_MS = 3 * 60 * 60 * 1000;

export async function GET(request: Request): Promise<Response> {
  // a Vercel manda "Authorization: Bearer <CRON_SECRET>" nas chamadas do cron
  const ip = ipDoCliente(request);
  if (await excedeuLimiteDb(`cron:${ip}`, 30, 60 * 60 * 1000)) return new Response('Muitas tentativas', { status: 429 });
  const apresentado = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!mesmoSegredo(apresentado, process.env.CRON_SECRET)) {
    await contarLimiteDb(`cron:${ip}`, 60 * 60 * 1000);
    return new Response('Unauthorized', { status: 401 });
  }
  if (!accountsConfigured()) return new Response('Contas desligadas', { status: 200 });

  const template = process.env.WHATSAPP_REMINDER_TEMPLATE || 'lembrete_plano';
  const language = process.env.WHATSAPP_REMINDER_LANGUAGE || 'pt_BR';

  const local = new Date(Date.now() - BRT_OFFSET_MS); // "agora" em Brasília, lido pelos campos UTC
  const today = local.getUTCDate();
  const lastDay = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 0)).getUTCDate();
  const todayIso = local.toISOString().slice(0, 10);

  let sent = 0;
  let skipped = 0;
  for (const user of await listReminderCandidates()) {
    // a volta combinada com o Coach vem primeiro: chega no dia combinado, mesmo fora do dia do lembrete do plano
    const combinado = user.phone && user.last_reminder !== todayIso ? combinadoParaHoje(user.state ?? {}, todayIso) : null;
    if (combinado) {
      try {
        await sendTemplate(user.phone!, template, language, [combinado]);
        await updateUser(user.user_id, { last_reminder: todayIso });
        sent++;
      } catch (err) {
        console.error('Volta do Coach não enviada', user.user_id, err);
      }
      continue;
    }
    // quem pediu lembretes e ficou dias sem anotar ganha um empurrãozinho (no máximo 1 por semana)
    if (user.phone && precisaDeEmpurrao({ ultimaAtividade: user.updated_at, ultimoAviso: user.last_reminder, hojeISO: todayIso })) {
      try {
        const recentes = await listExpensesSince(user.phone, new Date(Date.now() - DIAS_SEM_ANOTAR * 86_400_000));
        if (recentes.length === 0) {
          await sendTemplate(user.phone, template, language, [TEXTO_EMPURRAO]);
          await updateUser(user.user_id, { last_reminder: todayIso });
          sent++;
          continue;
        }
      } catch (err) {
        console.error('Empurrão não enviado', user.user_id, err);
      }
    }
    const day = user.reminder_day ?? 0;
    // dia 31 em mês de 30 dias: lembra no último dia do mês
    const isToday = day === today || (day > lastDay && today === lastDay);
    if (!isToday || user.last_reminder === todayIso || !user.phone) {
      skipped++;
      continue;
    }
    const { tracking, extraMonthly } = readPlanState(user.state ?? {});
    const tasks = tracking ? tasksInline(tracking, extraMonthly) : null;
    if (!tasks) {
      skipped++;
      continue;
    }
    try {
      await sendTemplate(user.phone, template, language, [tasks]);
      await updateUser(user.user_id, { last_reminder: todayIso });
      sent++;
    } catch (err) {
      console.error('Lembrete não enviado', user.user_id, err);
    }
  }
  const renovacoes = await avisarRenovacoes().catch((e) => { console.error('Renovações não avisadas', e instanceof Error ? e.message : e); return 0; });
  return Response.json({ sent, skipped, renovacoes });
}
