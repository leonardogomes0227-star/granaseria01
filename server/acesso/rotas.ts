// As três rotas de acesso, atrás de um único arquivo em api/ (a Vercel só aceita 12 funções). Os endereços de fora não mudam:
// /api/fila, /api/cakto e /api/acesso viram /api/admin?rota=... pelas regras de reescrita do vercel.json.
//  - fila:   cadastro público (nome + WhatsApp), posição, validação de convite e, para o dono, chamar os próximos.
//  - cakto:  aviso de pagamento (webhook), protegido por CAKTO_WEBHOOK_SECRET.
//  - acesso: o app pergunta se a pessoa está liberada, assinando, no prazo ou sem acesso. Fechado por padrão (ACESSO_MODO=aberto desliga).

import { enviarEmail, emailBoasVindas } from '../email.js';
import { acessoDe, assinanteExistente, assinarConvite, convidarProximos, conviteValido, entrarNaFila, gravarAcesso, normalizarFone, situacaoDe, totalNaFila } from './db.js';
import { interpretarAviso, prazoAssinatura, type Plano } from './cakto.js';
import { acessoLigado, decidirPara } from './portao.js';
import { quemE } from './quem.js';
import { createEntryLink } from '../whatsapp/hubdb.js';
import { sendText } from '../whatsapp/meta.js';
import { SITE_URL } from '../whatsapp/site.js';
import { caktoAutorizado, eventoRepetido, idDoEvento, tabelaDeEventoAusente } from './webhook.js';
import { accountsConfigured } from '../account/db.js';
import { mesmoSegredo } from '../segredo.js';
import { contarLimiteDb, excedeuLimiteDb, ipDoCliente } from '../rede.js';
import { rest } from '../whatsapp/db.js';
import { resumoErro } from '../logSeguro.js';
import { valorFiltro } from '../postgrestFiltro.js';

const jsonFila = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const CODIGO = /^[A-Z0-9]{6}$/;
const MAX_BYTES = 2_000;

const ehDono = (request: Request) => mesmoSegredo(request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '', process.env.ADMIN_SECRET);

function indisponivel(erro: unknown): Response {
  console.error('fila:', erro instanceof Error ? erro.message : erro);
  return jsonFila({ error: 'A fila está fora do ar por um instante. Tente de novo em alguns minutos.' }, 503);
}

export async function rotaFilaGet(request: Request): Promise<Response> {
  if (!accountsConfigured()) return jsonFila({ error: 'A fila ainda não está ligada.' }, 503);
  const q = new URL(request.url).searchParams;
  try {
    const consulta = q.get('codigo') || q.get('convite');
    if (consulta) {
      // consultar códigos um a um para descobrir os que valem: no máximo 60 por hora por pessoa
      const ip = ipDoCliente(request);
      if (await excedeuLimiteDb(`filaget:${ip}`, 60, 60 * 60 * 1000)) return jsonFila({ error: 'Muitas consultas. Espere um pouco.' }, 429);
      await contarLimiteDb(`filaget:${ip}`, 60 * 60 * 1000);
    }
    const codigo = (q.get('codigo') ?? '').toUpperCase();
    if (codigo) {
      if (!CODIGO.test(codigo)) return jsonFila({ error: 'Código inválido.' }, 400);
      const s = await situacaoDe(codigo);
      return s ? jsonFila(s) : jsonFila({ error: 'Não achei esse código.' }, 404);
    }
    const convite = (q.get('convite') ?? '').trim();
    if (convite) return jsonFila(await conviteValido(convite));
    if (q.get('total')) return jsonFila({ total: await totalNaFila() });
    if (q.get('prova')) {
      // número agregado e real para a página de vendas: quantos gastos já foram anotados (nunca dados de ninguém)
      const r = await rest('expenses?select=id&limit=1', { headers: { Prefer: 'count=exact' } });
      const total = Number((r.headers.get('content-range') ?? '').split('/')[1]);
      const gastos = Number.isFinite(total) && total >= 500 ? Math.floor(total / 100) * 100 : null;
      return Response.json({ gastos }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
    }
    if (q.get('lista')) {
      if (!ehDono(request)) return jsonFila({ error: 'Não autorizado.' }, 401);
      const res = await rest(`fila_espera?${new URLSearchParams({ select: 'nome,whatsapp,codigo,status,convite_ate,criado_em,indicado_por', order: 'id.asc', limit: '5000' })}`);
      return jsonFila(await res.json());
    }
    return jsonFila({ error: 'Pedido inválido.' }, 400);
  } catch (e) {
    return indisponivel(e);
  }
}

export async function rotaFilaPost(request: Request): Promise<Response> {
  if (!accountsConfigured()) return jsonFila({ error: 'A fila ainda não está ligada.' }, 503);
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return jsonFila({ error: 'Pedido grande demais.' }, 413);
  let body: { acao?: string; nome?: string; whatsapp?: string; ref?: string; quantidade?: number; dias?: number };
  try { body = JSON.parse(raw); } catch { return jsonFila({ error: 'Não entendi o pedido.' }, 400); }

  try {
    if (body.acao === 'convidar') {
      if (!ehDono(request)) return jsonFila({ error: 'Não autorizado.' }, 401);
      const quantidade = Math.min(500, Math.max(1, Math.floor(Number(body.quantidade) || 50)));
      const dias = Math.min(30, Math.max(1, Math.floor(Number(body.dias) || 7)));
      const chamados = await convidarProximos(quantidade, dias);
      return jsonFila({ chamados: chamados.map((c) => { const conv = assinarConvite(c.codigo); return { nome: c.nome, whatsapp: c.whatsapp, codigo: c.codigo, ate: c.convite_ate, link: conv ? `https://www.granaseria.com.br/?convite=${conv}` : null }; }), total: chamados.length });
    }

    // a venda é direta: o cadastro público na fila fica fechado, a não ser que o dono ligue FILA_ABERTA=true
    if (process.env.FILA_ABERTA !== 'true') return jsonFila({ error: 'A fila está fechada. Os planos estão em https://www.granaseria.com.br/planos' }, 410);
    const ip = ipDoCliente(request);
    if (await excedeuLimiteDb(`fila:${ip}`, 8, 60 * 60 * 1000)) return jsonFila({ error: 'Muitas tentativas. Espere um pouco.' }, 429);
    await contarLimiteDb(`fila:${ip}`, 60 * 60 * 1000);
    const nome = (body.nome ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const fone = normalizarFone(body.whatsapp ?? '');
    if (nome.length < 2) return jsonFila({ error: 'Diga seu nome.' }, 400);
    if (!fone) return jsonFila({ error: 'Esse WhatsApp não parece certo. Use o DDD e o número, por exemplo (67) 99999-9999.' }, 400);
    const ref = (body.ref ?? '').toUpperCase();
    const { row, novo } = await entrarNaFila(nome, fone, CODIGO.test(ref) ? ref : undefined);
    const s = await situacaoDe(row.codigo);
    return jsonFila({ codigo: row.codigo, novo, ...(s ?? {}) });
  } catch (e) {
    return indisponivel(e);
  }
}


const ok = (extra: Record<string, unknown> = {}) => Response.json({ ok: true, ...extra }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const txt = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

export async function rotaCakto(request: Request): Promise<Response> {
  if (!process.env.CAKTO_WEBHOOK_SECRET) return Response.json({ error: 'Webhook não configurado.' }, { status: 503 });
  if (!accountsConfigured()) return Response.json({ error: 'Contas não configuradas.' }, { status: 503 });
  const ip = ipDoCliente(request);
  if (await excedeuLimiteDb(`cakto:${ip}`, 120, 60 * 60 * 1000)) return Response.json({ error: 'Muitas chamadas.' }, { status: 429 });
  await contarLimiteDb(`cakto:${ip}`, 60 * 60 * 1000);

  const raw = await request.text();
  if (raw.length > 200_000) return Response.json({ error: 'Grande demais.' }, { status: 413 });
  let corpo: Obj;
  try { corpo = obj(JSON.parse(raw)); } catch { return Response.json({ error: 'JSON inválido.' }, { status: 400 }); }

  const doCorpo = txt(corpo.secret);
  const doCabecalho = request.headers.get('x-cakto-secret') || request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  const enviado = doCorpo || doCabecalho;
  const assinatura = request.headers.get('x-cakto-signature') || request.headers.get('x-webhook-signature');
  if (!caktoAutorizado(raw, enviado, assinatura, process.env.CAKTO_WEBHOOK_SECRET)) {
    // só o lugar e o tamanho do que chegou, nunca a chave: aparece na janela de teste da Cakto e ajuda a achar a diferença
    const lugar = doCorpo ? 'corpo' : doCabecalho ? 'cabecalho' : 'nenhum';
    console.warn('cakto: segredo não bateu', lugar, enviado.length);
    return Response.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const av = interpretarAviso(corpo);
  console.log('cakto:', av.evento || '(sem evento)', av.plano, av.fundador ? 'fundador' : 'normal', av.aprovado ? 'ativa' : av.encerrado ? 'encerra' : 'ignorado', av.conhecido ? 'produto-ok' : 'produto-fora', av.renovacao ? 'renovacao' : 'nao-renovacao');
  // outro produto: não libera ninguém novo e não revoga. A única exceção é renovação de quem JÁ é assinante do Grana Séria.
  let plano: Plano = av.plano;
  let fundador = av.fundador;
  let email = av.email;
  let fone = av.fone;
  let validoAte = av.validoAte;
  if (!av.conhecido) {
    const podeEstender = av.renovacao && av.aprovado && !av.encerrado;
    if (!podeEstender) {
      console.warn('cakto: produto fora da lista do Grana Séria; acesso existente não foi alterado', av.ref ?? '', av.evento || '');
      return ok({ ignorado: true, motivo: 'produto' });
    }
    let ja;
    try {
      ja = await assinanteExistente({ whatsapp: av.fone, email: av.email, refs: av.refs });
    } catch (e) {
      console.error('cakto: não consegui conferir a assinatura', resumoErro(e));
      return Response.json({ error: 'Não consegui conferir a assinatura.' }, { status: 500 });
    }
    if (!ja) {
      console.warn('cakto: renovação sem produto e sem assinatura do Grana Séria; ninguém novo foi liberado', av.ref ?? '');
      return ok({ ignorado: true, motivo: 'produto' });
    }
    plano = ja.plano === 'anual' ? 'anual' : 'mensal';
    fundador = ja.fundador;
    email = av.email ?? ja.email;
    fone = av.fone ?? ja.whatsapp;
    validoAte = prazoAssinatura(plano, Date.now(), av.pagoEmMs);
    console.log('cakto: renovação sem link, prazo estendido para quem já assinava', plano);
  }
  if (!av.aprovado && !av.encerrado) return ok({ ignorado: true });
  if (!email && !fone) return ok({ ignorado: true, motivo: 'sem telefone nem e-mail' });
  const eventoId = idDoEvento(raw, av.evento, av.ref);
  let marquei = false;
  try {
    const marca = await rest('cakto_eventos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ id: eventoId, ref: av.ref, evento: av.evento || 'evt' }]) });
    if (marca.ok) marquei = true;
    else {
      const texto = await marca.text();
      if (eventoRepetido(marca.status, texto)) return ok({ repetido: true });
      if (!tabelaDeEventoAusente(marca.status, texto)) console.warn('cakto: não marquei o evento', marca.status);
    }
  } catch (e) {
    console.warn('cakto: idempotência indisponível', resumoErro(e));
  }
  const jaTinha = av.aprovado && email ? await acessoDe(fone, email).catch(() => null) : null;
  try {
    await gravarAcesso({ whatsapp: fone, email, plano, fundador, status: av.aprovado ? 'ativo' : 'cancelado', validoAte, ref: av.ref });
  } catch (e) {
    if (marquei) await rest(`cakto_eventos?id=eq.${valorFiltro(eventoId)}`, { method: 'DELETE' }).catch(() => undefined);
    console.error('cakto: erro ao gravar', resumoErro(e));
    return Response.json({ error: 'Não consegui gravar.' }, { status: 500 }); // a Cakto tenta de novo
  }
  // pagamento aprovado: o acesso já vai para o WhatsApp do comprador, sem ele precisar pedir
  if (av.aprovado && fone) await enviarAcesso(fone);
  // primeira compra (não renovação): e-mail de boas-vindas com os 3 primeiros passos
  if (av.aprovado && email && !jaTinha) await enviarEmail(email, emailBoasVindas(plano)).catch(() => false);
  return ok();
}

/** Manda o link de entrada para quem acabou de pagar. Se a Meta não deixar (fora da janela de 24h), fica no log:
    a página de obrigado explica como pedir o link. Nunca derruba o aviso de pagamento. */
async function enviarAcesso(fone: string): Promise<void> {
  try {
    const token = await createEntryLink(fone);
    await sendText(fone, `✅ *Pagamento confirmado!* Bem-vindo ao Grana Séria.\n\nToque para abrir o seu app (o link é só seu):\n${SITE_URL}/painel?t=${token}&entrada=1\n\nO link vale por 30 minutos. Se vencer, é só mandar *entrar* aqui.`);
  } catch (e) {
    console.warn('cakto: não consegui mandar o acesso no WhatsApp', resumoErro(e));
  }
}

const jsonAcesso = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });


export async function rotaAcesso(request: Request): Promise<Response> {
  if (request.method === 'POST') return rotaLiberar(request);
  if (!acessoLigado()) return jsonAcesso({ estado: 'liberado' });
  // modo convite: fechado. Sem login, a pessoa precisa entrar com o WhatsApp ou e-mail da compra.
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '';
  if (!token) return jsonAcesso({ estado: 'entrar' });
  try {
    const eu = await quemE(token);
    if (!eu || (!eu.phone && !eu.email)) return jsonAcesso({ estado: 'entrar' });
    return jsonAcesso(await decidirPara(eu));
  } catch (e) {
    console.error('acesso:', e instanceof Error ? e.message : e);
    return jsonAcesso({ error: 'Não consegui confirmar o acesso agora.' }, 503);
  }
}

/** Só o dono (ADMIN_SECRET): libera alguém na mão. Ex.: pagou com outro número, ou cortesia.
    POST /api/acesso { "whatsapp": "67999999999" ou "email": "...", "dias": 35, "cortesia": false } */
async function rotaLiberar(request: Request): Promise<Response> {
  if (!ehDono(request)) return jsonAcesso({ error: 'Não autorizado.' }, 401);
  if (!accountsConfigured()) return jsonAcesso({ error: 'Contas não configuradas.' }, 503);
  let b: { whatsapp?: string; email?: string; dias?: number; cortesia?: boolean; plano?: 'mensal' | 'anual' };
  try { b = JSON.parse((await request.text()).slice(0, MAX_BYTES)); } catch { return jsonAcesso({ error: 'JSON inválido.' }, 400); }
  const fone = b.whatsapp ? normalizarFone(b.whatsapp) : null;
  const email = b.email?.trim().toLowerCase() || null;
  if (!fone && !email) return jsonAcesso({ error: 'Diga o WhatsApp ou o e-mail.' }, 400);
  const dias = Math.min(400, Math.max(1, Math.floor(Number(b.dias) || 35)));
  try {
    await gravarAcesso({ whatsapp: fone, email, plano: b.plano === 'anual' ? 'anual' : 'mensal', fundador: false, status: 'ativo', validoAte: new Date(Date.now() + dias * 86_400_000).toISOString(), ref: 'manual', tipo: b.cortesia ? 'cortesia' : 'assinante' });
    return jsonAcesso({ ok: true, whatsapp: fone, email, dias });
  } catch (e) {
    console.error('liberar:', e instanceof Error ? e.message : e);
    return jsonAcesso({ error: 'Não consegui gravar.' }, 500);
  }
}
