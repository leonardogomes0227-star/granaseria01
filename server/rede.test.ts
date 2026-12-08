import { afterEach, describe, expect, it, vi } from 'vitest';
import { contarLimite, contarLimiteDb, excedeuLimite, excedeuLimiteDb, ipDoCliente, zerarLimites } from './rede';
import { mesmoSegredo } from './segredo';

describe('limite e segredo', () => {
  it('não conta o IP inventado no começo do x-forwarded-for', () => {
    const req = new Request('https://granaseria.com.br/api/painel', {
      headers: { 'x-real-ip': '203.0.113.8', 'x-forwarded-for': '1.2.3.4, 203.0.113.8' },
    });
    expect(ipDoCliente(req)).toBe('203.0.113.8');
  });

  it('trava depois do limite e o segredo não aceita tamanho diferente', () => {
    zerarLimites();
    const agora = 1_000_000;
    expect(excedeuLimite('t', 2, 1000, agora)).toBe(false);
    contarLimite('t', 1000, agora);
    contarLimite('t', 1000, agora);
    expect(excedeuLimite('t', 2, 1000, agora)).toBe(true);
    expect(mesmoSegredo('certo', 'certo')).toBe(true);
    expect(mesmoSegredo('certo', 'certo-demais')).toBe(false);
    expect(mesmoSegredo('certo', undefined)).toBe(false);
  });
});

describe('limite guardado no banco', () => {
  const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' };
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); zerarLimites(); });

  it('barra quando o banco diz que já passou, mesmo com a memória zerada (outro servidor)', async () => {
    Object.entries(env).forEach(([k, v]) => vi.stubEnv(k, v));
    vi.stubGlobal('fetch', vi.fn(async () => new Response('20')));
    expect(await excedeuLimiteDb('admin:1.1.1.1', 20, 3600_000)).toBe(true);
    expect(await excedeuLimiteDb('admin:1.1.1.1', 21, 3600_000)).toBe(false);
  });

  it('se o banco falhar, segue pela memória e não derruba o app', async () => {
    Object.entries(env).forEach(([k, v]) => vi.stubEnv(k, v));
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('rede'); }));
    expect(await excedeuLimiteDb('a', 2, 3600_000)).toBe(false);
    await contarLimiteDb('a', 3600_000);
    await contarLimiteDb('a', 3600_000);
    expect(await excedeuLimiteDb('a', 2, 3600_000)).toBe(true);
  });

  it('sem Supabase configurado, não chama a rede', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    expect(await excedeuLimiteDb('b', 5, 1000)).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
});
