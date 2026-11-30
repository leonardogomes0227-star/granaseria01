// Simulação da venda de ponta a ponta, com o código real do servidor e um banco falso em memória:
// Cakto avisa o pagamento do anual → acesso gravado → comprador pede o acesso no WhatsApp → recebe o link → entra.
// E do outro lado: quem não pagou não recebe link, não entra no app e não usa as partes pagas.
import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Linha = Record<string, unknown>;
const banco: Record<string, Linha[]> = {};
const enviados: { to: string; corpo: string }[] = [];
let bancoFora = false;
const UNICOS: Record<string, string[]> = { acessos: ['whatsapp', 'email'], cakto_eventos: ['id'], wa_processed: ['id'], wa_sessions: ['phone'] };
// contas de e-mail do Supabase: token → usuário
const contas: Record<string, { id: string; email: string; created_at: string }> = {
  'jwt.do.comprador': { id: '11111111-1111-1111-1111-111111111111', email: 'joao.comprador@exemplo.com', created_at: new Date().toISOString() },
  'jwt.de.estranho': { id: '22222222-2222-2222-2222-222222222222', email: 'estranho@exemplo.com', created_at: new Date().toISOString() },
};

const valor = (v: string) => v.replace(/^eq\./, '');
function filtra(linhas: Linha[], q: URLSearchParams): Linha[] {
  let out = linhas;
  for (const [k, v] of q) {
    if (['select', 'limit', 'order', 'on_conflict'].includes(k)) continue;
    if (k === 'or') {
      const conds = v.replace(/^\(|\)$/g, '').split(',').map((c) => { const [col, , ...r] = c.split('.'); return [col, r.join('.')]; });
      out = out.filter((l) => conds.some(([col, val]) => String(l[col] ?? '') === val));
    } else if (k.includes('->>')) {
      const [col, campo] = k.split('->>');
      out = out.filter((l) => String((l[col] as Linha | undefined)?.[campo] ?? '') === valor(v));
    } else if (v.startsWith('eq.')) out = out.filter((l) => String(l[k] ?? '') === valor(v));
    else if (v.startsWith('gt.')) out = out.filter((l) => Number(l[k]) > Number(v.slice(3)));
    else if (v.startsWith('in.(')) { const ids = v.slice(4, -1).split(','); out = out.filter((l) => ids.includes(String(l[k]))); }
  }
  const lim = Number(q.get('limit') ?? 0);
  return lim ? out.slice(0, lim) : out;
}

function supabaseFalso(url: URL, init: RequestInit = {}): Response {
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
  if (url.pathname === '/auth/v1/user') {
    const tk = String((init.headers as Record<string, string>)?.Authorization ?? '').replace('Bearer ', '');
    return contas[tk] ? json(contas[tk]) : json({ msg: 'inválido' }, 401);
  }
  const admin = url.pathname.match(/^\/auth\/v1\/admin\/users\/(.+)$/);
  if (admin) { const c = Object.values(contas).find((x) => x.id === admin[1]); return c ? json(c) : json({}, 404); }
  const tabela = url.pathname.replace('/rest/v1/', '');
  const linhas = (banco[tabela] ??= []);
  const metodo = init.method ?? 'GET';
  if (metodo === 'GET') return json(filtra(linhas, url.searchParams));
  if (metodo === 'DELETE') { const fora = new Set(filtra(linhas, url.searchParams)); banco[tabela] = linhas.filter((l) => !fora.has(l)); return json([]); }
  if (metodo === 'PATCH') { const corpo = JSON.parse(String(init.body)); for (const l of filtra(linhas, url.searchParams)) Object.assign(l, Object.fromEntries(Object.entries(corpo).filter(([, x]) => x !== undefined))); return json([]); }
  // POST: insert ou upsert (on_conflict)
  const novos = ([] as Linha[]).concat(JSON.parse(String(init.body)));
  const conflito = url.searchParams.get('on_conflict')?.split(',');
  for (const n of novos) {
    if (conflito) {
      const achado = linhas.find((l) => conflito.every((c) => l[c] === n[c]));
      const outroUnico = (UNICOS[tabela] ?? []).filter((c) => !conflito.includes(c)).find((c) => n[c] != null && linhas.some((l) => l !== achado && l[c] === n[c]));
      if (outroUnico) return json({ code: '23505', message: 'duplicate key' }, 409);
      if (achado) Object.assign(achado, n); else linhas.push({ id: linhas.length + 1, created_at: new Date().toISOString(), ...n });
    } else {
      if ((UNICOS[tabela] ?? []).some((c) => n[c] != null && linhas.some((l) => l[c] === n[c]))) return json({ code: '23505', message: 'duplicate key' }, 409);
      linhas.push({ id: linhas.length + 1, created_at: new Date().toISOString(), ...n });
    }
  }
  return new Response(null, { status: 201 });
}

beforeAll(() => {
  Object.assign(process.env, {
    SUPABASE_URL: 'https://falso.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'chave-servico',
    CAKTO_WEBHOOK_SECRET: 'segredo-da-cakto', ADMIN_SECRET: 'segredo-do-dono',
    WHATSAPP_APP_SECRET: 'segredo-meta', WHATSAPP_TOKEN: 'tk', WHATSAPP_PHONE_NUMBER_ID: '123',
  });
  // como na Vercel hoje: nenhuma variável de acesso configurada (a trava vem ligada por padrão)
  delete process.env.ACESSO_MODO; delete process.env.ACESSO_NOVOS_DESDE; delete process.env.ACESSO_CORTE;
  delete process.env.ALLOWED_NUMBERS; delete process.env.WHATSAPP_OPEN; delete process.env.ANTHROPIC_API_KEY;
  vi.stubGlobal('fetch', async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url);
    if (url.hostname === 'graph.facebook.com') { const b = JSON.parse(String(init?.body ?? '{}')); enviados.push({ to: b.to, corpo: JSON.stringify(b) }); return new Response('{"messages":[{"id":"x"}]}'); }
    if (url.hostname === 'falso.supabase.co') { if (bancoFora) throw new Error('fetch failed'); return supabaseFalso(url, init); }
    throw new Error(`rede bloqueada no teste: ${url.href}`);
  });
});
afterAll(() => { vi.unstubAllGlobals(); for (const k of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'CAKTO_WEBHOOK_SECRET', 'ADMIN_SECRET', 'ACESSO_MODO', 'ACESSO_NOVOS_DESDE', 'ACESSO_CORTE', 'WHATSAPP_APP_SECRET', 'WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID']) delete process.env[k]; });
beforeEach(() => { enviados.length = 0; bancoFora = false; });

// o comprador digitou o celular com o 9 na Cakto; o WhatsApp (Meta) entrega o número sem o 9
const COMPRADOR_CAKTO = '(67) 99876-5432';
const COMPRADOR_META = '556798765432';
const ESTRANHO_META = '5511977776666';

const PAGO_EM = new Date().toISOString();
const avisoAnual = (evento = 'purchase_approved', extra: Linha = {}) => ({
  secret: 'segredo-da-cakto', event: evento,
  data: [{ id: 'venda-anual-1', customer: { name: 'João', email: 'Joao.Comprador@exemplo.com', phone: COMPRADOR_CAKTO }, offer: { price: 300 }, offer_type: 'main', checkoutUrl: 'https://pay.cakto.com.br/32p9p4s', status: 'paid', amount: 300, paidAt: PAGO_EM, ...extra }],
});
const postCakto = async (corpo: unknown, h: Record<string, string> = {}) => {
  const { rotaCakto } = await import('./acesso/rotas');
  return rotaCakto(new Request('https://x.test/api/cakto', { method: 'POST', body: JSON.stringify(corpo), headers: h }));
};
const acesso = async (token?: string) => {
  const { rotaAcesso } = await import('./acesso/rotas');
  return (await rotaAcesso(new Request('https://x.test/api/acesso', { headers: token ? { authorization: `Bearer ${token}` } : {} }))).json();
};
let seq = 0;
const zap = async (de: string, texto: string) => {
  const { POST } = await import('../api/whatsapp');
  const antes = enviados.length;
  const raw = JSON.stringify({ entry: [{ changes: [{ value: { contacts: [{ wa_id: de, profile: { name: 'Teste' } }], messages: [{ id: `wamid.${++seq}`, from: de, type: 'text', text: { body: texto } }] } }] }] });
  const assinatura = `sha256=${createHmac('sha256', 'segredo-meta').update(raw).digest('hex')}`;
  await POST(new Request('https://x.test/api/whatsapp', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': assinatura } }));
  return enviados.slice(antes).filter((e) => e.to === de).map((e) => e.corpo).join('\n');
};
const tokenDoLink = (msg: string) => msg.match(/[?&]t=([A-Za-z0-9_-]{20,64})/)?.[1] ?? null;

describe('venda do plano anual, de ponta a ponta', () => {
  it('1. antes de pagar: o WhatsApp não entrega link, só o aviso com os planos', async () => {
    const msg = await zap(COMPRADOR_META, 'entrar');
    expect(msg).toContain('ainda não tem acesso ativo');
    expect(msg).toContain('/planos');
    expect(tokenDoLink(msg)).toBeNull();
  });

  it('2. aviso falso de pagamento (sem o segredo ou com o segredo errado) é recusado', async () => {
    const semSegredo = { ...avisoAnual(), secret: undefined };
    expect((await postCakto(semSegredo)).status).toBe(401);
    expect((await postCakto({ ...avisoAnual(), secret: 'chute' })).status).toBe(401);
    expect((await postCakto(semSegredo, { 'x-cakto-signature': 'sha256=' + '0'.repeat(64) })).status).toBe(401);
    expect(banco.acessos ?? []).toHaveLength(0);
  });

  it('3. a Cakto avisa a compra do anual: acesso gravado por ~1 ano, no telefone e no e-mail da compra', async () => {
    const r = await postCakto(avisoAnual());
    expect(r.status).toBe(200);
    expect(banco.acessos).toHaveLength(1);
    const a = banco.acessos[0];
    expect(a).toMatchObject({ whatsapp: '5567998765432', email: 'joao.comprador@exemplo.com', plano: 'anual', fundador: false, status: 'ativo', tipo: 'assinante' });
    const dias = (Date.parse(String(a.valido_ate)) - Date.now()) / 86_400_000;
    expect(dias).toBeGreaterThan(365);
    expect(dias).toBeLessThan(373);
    // e o acesso já vai sozinho para o WhatsApp do comprador
    const aviso = enviados.find((e) => e.to === '5567998765432')?.corpo ?? '';
    expect(aviso).toContain('Pagamento confirmado');
    expect(tokenDoLink(aviso)).toBeTruthy();
  });

  it('4. o mesmo aviso repetido pela Cakto não duplica nada', async () => {
    const r = await postCakto(avisoAnual());
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ repetido: true });
    expect(banco.acessos).toHaveLength(1);
  });

  it('5. o comprador pede o acesso no WhatsApp (número sem o 9) e recebe o link pessoal', async () => {
    const msg = await zap(COMPRADOR_META, 'entrar');
    expect(msg).toContain('/painel?t=');
    const t = tokenDoLink(msg)!;
    expect(t).toBeTruthy();
    // o link abre o app: o servidor diz que ele está ativo
    expect(await acesso(t)).toMatchObject({ estado: 'ativo' });
  });

  it('6. o comprador também entra pelo e-mail da compra', async () => {
    expect(await acesso('jwt.do.comprador')).toMatchObject({ estado: 'ativo' });
  });

  it('7. o bot atende o comprador normalmente (anota gasto)', async () => {
    const msg = await zap(COMPRADOR_META, 'gastei 35 no mercado no pix');
    expect(msg).not.toContain('não tem acesso');
    expect(msg.length).toBeGreaterThan(0);
  });

  it('8. quem não pagou: sem link no WhatsApp, app fechado e partes pagas recusadas', async () => {
    const msg = await zap(ESTRANHO_META, 'quero entrar no site');
    expect(msg).toContain('ainda não tem acesso ativo');
    expect(tokenDoLink(msg)).toBeNull();
    expect(await zap(ESTRANHO_META, 'gastei 10 no pão')).toContain('ainda não tem acesso ativo');
    expect(await acesso('jwt.de.estranho')).toMatchObject({ estado: 'bloqueado', novo: true });
    expect(await acesso()).toEqual({ estado: 'entrar' });
    expect(await acesso('token-inventado-qualquer-coisa-123')).toEqual({ estado: 'entrar' });
    const { exigirPlano } = await import('./acesso/exigir');
    expect((await exigirPlano(new Request('https://x.test', { headers: { authorization: 'Bearer jwt.de.estranho' } })))?.status).toBe(402);
    expect((await exigirPlano(new Request('https://x.test')))?.status).toBe(401);
    expect(await exigirPlano(new Request('https://x.test', { headers: { authorization: 'Bearer jwt.do.comprador' } }))).toBeNull();
  });

  it('9. sem acesso: explicação completa 3 vezes por dia, depois uma linha curta; nunca fica mudo', async () => {
    const de = '5521966665555';
    const respostas = [];
    for (let i = 0; i < 5; i++) respostas.push(await zap(de, `oi ${i}`));
    expect(respostas.filter((m) => m.includes('Oi! 👋 O Grana Séria é por assinatura')).length).toBe(3);
    // depois das 3, nunca fica mudo (mudo parece que quebrou): uma linha curta com os planos
    expect(respostas.every((m) => m.includes('ainda não tem acesso ativo'))).toBe(true);
    // e o aviso de novidades não vem misturado
    expect(respostas.some((m) => m.includes('são uma coisa só'))).toBe(false);
  });

  it('10. banco fora do ar: não libera ninguém novo (pede para tentar de novo)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 10 * 60_000); // passa a memória de 5 minutos
    bancoFora = true;
    const { rotaAcesso } = await import('./acesso/rotas');
    const r = await rotaAcesso(new Request('https://x.test/api/acesso', { headers: { authorization: 'Bearer jwt.de.estranho' } }));
    expect(r.status).toBe(503);
    const { barrarFone } = await import('./acesso/portao');
    expect((await barrarFone('5511944443333'))?.status).toBe(503);
    vi.useRealTimers();
  });

  it('11. reembolso corta o acesso (passada a memória de 5 minutos)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    expect((await postCakto(avisoAnual('refund'))).status).toBe(200);
    vi.setSystemTime(Date.now() + 6 * 60_000);
    expect(await acesso('jwt.do.comprador')).toMatchObject({ estado: 'bloqueado' });
    vi.useRealTimers();
  });

  it('12. o dono libera na mão quem pagou com outro número, e só o dono consegue', async () => {
    const { rotaAcesso } = await import('./acesso/rotas');
    const pedido = (segredo: string) => rotaAcesso(new Request('https://x.test/api/acesso', { method: 'POST', body: JSON.stringify({ whatsapp: '67 98888-7777', dias: 372, plano: 'anual' }), headers: { authorization: `Bearer ${segredo}` } }));
    expect((await pedido('chute')).status).toBe(401);
    expect((await pedido('segredo-do-dono')).status).toBe(200);
    expect(await zap('556788887777', 'entrar')).toContain('/painel?t=');
  });

  it('13. ninguém entra de graça: nem quem já usava antes; só entra se o dono puser o número na lista', async () => {
    (banco.expenses ??= []).push({ phone: '5567991112222', amount: 20, created_at: '2026-11-10T12:00:00Z' });
    const sem = await zap('556791112222', 'entrar');
    expect(sem).toContain('ainda não tem acesso ativo');
    expect(tokenDoLink(sem)).toBeNull();
    process.env.ALLOWED_NUMBERS = '67991112222';
    const com = await zap('556791112222', 'entrar');
    expect(com).toContain('/painel?t=');
    expect(await acesso(tokenDoLink(com)!)).toMatchObject({ estado: 'ativo' });
    delete process.env.ALLOWED_NUMBERS;
  });

  it('15. "resumo diário": liga pelo WhatsApp e o cron das 8h manda o bom dia (só para quem tem acesso)', async () => {
    const { runBomDia } = await import('./bomDia');
    // o comprador do anual (já pagou) liga o aviso; o estranho (não pagou) tenta e fica sem acesso
    expect(await zap(COMPRADOR_META, 'resumo diário')).toContain('Toda manhã, às 8h');
    await zap(ESTRANHO_META, 'resumo diário');
    enviados.length = 0;
    const r = await runBomDia(new Date());
    expect(r.failed).toBe(0);
    expect(enviados.some((e) => e.to === '5567998765432' && e.corpo.includes('Bom dia'))).toBe(true);
    expect(enviados.some((e) => e.to === '5511977776666')).toBe(false);
    // rodar de novo no mesmo dia não manda duas vezes
    enviados.length = 0;
    await runBomDia(new Date());
    expect(enviados.length).toBe(0);
    // parar desliga
    expect(await zap(COMPRADOR_META, 'parar resumo diário')).toContain('parei o resumo diário');
  });

  it('17. conta paga no painel vira aviso no WhatsApp (dentro da janela de 24h), e "parar avisos" desliga', async () => {
    const { PUT } = await import('../api/painel');
    const { RESET_ID, RESET_KEY } = await import('../src/reset');
    const app = (pag: Record<string, unknown>) => JSON.stringify({ schemaVersion: 99, config: { renda: 4000, onboardingFeito: true }, gastosFixos: [{ id: 'f1', nome: 'Aluguel', valor: 1200, diaVencimento: 5, categoria: 'Casa', pagamentos: pag, criadaEm: '2026-11-01' }], dividas: [] });
    const fone = '5567998765432';
    const perfil = (banco.wa_profiles ??= []).find((r) => r.phone === fone);
    if (perfil) perfil.state = { ...(perfil.state as object), 'grana-seria:v1': app({}) };
    else banco.wa_profiles.push({ phone: fone, state: { 'grana-seria:v1': app({}) }, updated_at: new Date().toISOString() });
    // quem entra pelo link do WhatsApp (e acabou de falar com o bot, então a janela de 24h está aberta)
    process.env.ALLOWED_NUMBERS = '67998765432'; // o comprador já foi reembolsado no teste 11; aqui ele só precisa do link
    const msg = await zap(COMPRADOR_META, 'entrar');
    const token = tokenDoLink(msg)!;
    expect(token).toBeTruthy();
    enviados.length = 0;
    const pagar = () => PUT(new Request('https://x.test/api/painel', { method: 'PUT', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', origin: 'https://x.test' }, body: JSON.stringify({ state: { 'grana-seria:v1': app({ [new Date().toISOString().slice(0, 7)]: { valorPago: 1200, pagoEm: new Date().toISOString().slice(0, 10) } }), [RESET_KEY]: RESET_ID }, permitirReducao: true }) }));
    const r = await pagar();
    expect(r.status).toBe(200);
    delete process.env.ALLOWED_NUMBERS;
    expect(enviados.some((e) => e.to === fone && e.corpo.includes('paga pelo app'))).toBe(true);
    // "parar avisos" desliga: uma segunda conta paga não manda nada
    expect(await zap(COMPRADOR_META, 'parar avisos')).toContain('Avisos desligados');
  });
});
