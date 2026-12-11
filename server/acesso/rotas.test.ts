import { afterEach, describe, expect, it } from 'vitest';
import { rotaAcesso, rotaCakto, rotaFilaGet, rotaFilaPost } from './rotas';
import type { AcessoRow } from './db';

const limpar = () => { for (const k of ['ACESSO_MODO', 'CAKTO_WEBHOOK_SECRET', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_SECRET']) delete process.env[k]; };
afterEach(limpar);
const get = (u: string, h: Record<string, string> = {}) => new Request(`https://x.test${u}`, { headers: h });
const post = (u: string, corpo: unknown, h: Record<string, string> = {}) => new Request(`https://x.test${u}`, { method: 'POST', body: JSON.stringify(corpo), headers: h });

describe('acesso: nada é cortado por engano', () => {
  it('só ACESSO_MODO=aberto (ou banco não configurado) deixa todo mundo entrar', async () => {
    process.env.ACESSO_MODO = 'aberto';
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    expect(await (await rotaAcesso(get('/api/acesso', { authorization: 'Bearer qualquer' }))).json()).toEqual({ estado: 'liberado' });
  });
  it('ligado por padrão: sem variável nenhuma, sem login pede para entrar', async () => {
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    expect(await (await rotaAcesso(get('/api/acesso'))).json()).toEqual({ estado: 'entrar' });
  });
  it('no modo convite, sem login, não abre: pede para entrar', async () => {
    process.env.ACESSO_MODO = 'convite';
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    expect(await (await rotaAcesso(get('/api/acesso'))).json()).toEqual({ estado: 'entrar' });
  });
  it('liberar alguém na mão exige o segredo do dono', async () => {
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    process.env.ADMIN_SECRET = 'dono';
    expect((await rotaAcesso(post('/api/acesso', { whatsapp: '67999991234' }, { authorization: 'Bearer errado' }))).status).toBe(401);
  });
});

describe('webhook da Cakto', () => {
  it('sem segredo configurado, recusa tudo', async () => {
    expect((await rotaCakto(post('/api/cakto', { event: 'purchase_approved' }))).status).toBe(503);
  });
  it('produto que não é do Grana Séria não libera e não revoga', async () => {
    process.env.CAKTO_WEBHOOK_SECRET = 'certo';
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    const corpo = { secret: 'certo', event: 'purchase_approved', data: [{ id: 'x', customer: { email: 'a@a.com' }, checkoutUrl: 'https://pay.cakto.com.br/outro-produto', offer: { id: 'ebook', price: 30 }, offer_type: 'main' }] };
    const res = await rotaCakto(post('/api/cakto', corpo));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, ignorado: true, motivo: 'produto' });
  });
  it('com segredo errado, recusa', async () => {
    process.env.CAKTO_WEBHOOK_SECRET = 'certo';
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    expect((await rotaCakto(post('/api/cakto', { secret: 'errado', event: 'purchase_approved' }))).status).toBe(401);
  });
});

const linha = (parcial: Partial<AcessoRow>): AcessoRow => ({
  id: 1, whatsapp: null, email: 'joao@exemplo.com', tipo: 'assinante', plano: 'anual', fundador: true,
  status: 'ativo', valido_ate: '2026-12-01T00:00:00.000Z', cakto_ref: 'venda-antiga', ...parcial,
});

async function comAcessos(linhas: AcessoRow[], corpo: unknown) {
  const gravados: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada);
    if (url.includes('/rpc/')) return new Response('0', { status: 200 });
    if (url.includes('/rest/v1/acessos') && (init?.method ?? 'GET') === 'GET') {
      const u = new URL(url);
      const or = u.searchParams.get('or') ?? '';
      const ref = u.searchParams.get('cakto_ref') ?? '';
      const achou = linhas.filter((l) => {
        if (ref.startsWith('in.(')) return ref.slice(4, -1).split(',').includes(String(l.cakto_ref));
        if (or) return (l.email != null && or.includes(l.email)) || (l.whatsapp != null && or.includes(l.whatsapp));
        return false;
      });
      return new Response(JSON.stringify(achou), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (url.includes('/rest/v1/acessos')) gravados.push(String(init?.body ?? ''));
    if (url.includes('/rest/v1/')) return new Response(null, { status: 201 });
    return new Response('nao', { status: 500 });
  }) as typeof fetch;
  try {
    process.env.CAKTO_WEBHOOK_SECRET = 'certo';
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    const res = await rotaCakto(post('/api/cakto', corpo));
    return { status: res.status, json: await res.json(), gravados };
  } finally {
    globalThis.fetch = original;
  }
}

describe('renovação sem o link do produto', () => {
  const renovacao = (extra: Record<string, unknown> = {}) => ({
    secret: 'certo', event: 'subscription_renewed',
    data: { id: 'venda-nova', customer: { email: 'Joao@exemplo.com' }, subscription: { id: 'sub-99' }, paidAt: '2026-12-11T12:00:00.000Z', ...extra },
  });

  it('estende o prazo de quem já assina, pelo e-mail, e mantém o plano que já tinha', async () => {
    const r = await comAcessos([linha({})], renovacao());
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ ok: true });
    expect(r.json.ignorado).toBeUndefined();
    expect(r.gravados).toHaveLength(1);
    const corpo = JSON.parse(r.gravados[0])[0];
    expect(corpo).toMatchObject({ email: 'joao@exemplo.com', plano: 'anual', fundador: true, status: 'ativo' });
    const dias = (Date.parse(corpo.valido_ate) - Date.parse('2026-12-11T12:00:00.000Z')) / 86_400_000;
    expect(dias).toBe(372);
  });

  it('estende pelo id da assinatura mesmo com outro e-mail no aviso', async () => {
    const r = await comAcessos([linha({ email: 'antigo@exemplo.com', cakto_ref: 'sub-99', plano: 'mensal', fundador: false })], renovacao({ customer: { email: 'novo@exemplo.com' } }));
    expect(r.json.ignorado).toBeUndefined();
    const corpo = JSON.parse(r.gravados[0])[0];
    expect(corpo.plano).toBe('mensal');
    expect(corpo.fundador).toBe(false);
    expect(corpo.email).toBe('novo@exemplo.com');
  });

  it('sem assinatura anterior, não libera ninguém novo', async () => {
    const r = await comAcessos([], renovacao());
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ ignorado: true, motivo: 'produto' });
    expect(r.gravados).toHaveLength(0);
  });

  it('compra de outro produto não libera, mesmo que o e-mail já tenha acesso', async () => {
    const r = await comAcessos([linha({})], { secret: 'certo', event: 'purchase_approved', data: { id: 'x', customer: { email: 'joao@exemplo.com' }, checkoutUrl: 'https://pay.cakto.com.br/outro-produto', offer: { id: 'ebook' } } });
    expect(r.json).toMatchObject({ ignorado: true, motivo: 'produto' });
    expect(r.gravados).toHaveLength(0);
  });

  it('reembolso de outro produto não corta o acesso que já existe', async () => {
    const r = await comAcessos([linha({})], { secret: 'certo', event: 'refund', data: { id: 'x', customer: { email: 'joao@exemplo.com' }, checkoutUrl: 'https://pay.cakto.com.br/outro-produto' } });
    expect(r.json).toMatchObject({ ignorado: true, motivo: 'produto' });
    expect(r.gravados).toHaveLength(0);
  });

  it('cortesia e liberação manual não são estendidas por um produto desconhecido', async () => {
    const cortesia = await comAcessos([linha({ tipo: 'cortesia', cakto_ref: 'manual' })], renovacao());
    expect(cortesia.json).toMatchObject({ ignorado: true, motivo: 'produto' });
    expect(cortesia.gravados).toHaveLength(0);
    const manual = await comAcessos([linha({ cakto_ref: 'manual' })], renovacao());
    expect(manual.gravados).toHaveLength(0);
  });
});

describe('fila', () => {
  it('sem banco ligado, avisa em vez de quebrar', async () => {
    expect((await rotaFilaGet(get('/api/fila?total=1'))).status).toBe(503);
    expect((await rotaFilaPost(post('/api/fila', { nome: 'Ana', whatsapp: '67999991234' }))).status).toBe(503);
  });
  it('chamar os próximos exige o segredo do dono', async () => {
    process.env.SUPABASE_URL = 'https://x.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    process.env.ADMIN_SECRET = 'dono';
    expect((await rotaFilaPost(post('/api/fila', { acao: 'convidar', quantidade: 5 }, { authorization: 'Bearer errado' }))).status).toBe(401);
    expect((await rotaFilaGet(get('/api/fila?lista=1'))).status).toBe(401);
  });
});
