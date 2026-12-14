import { beforeEach, describe, expect, it, vi } from 'vitest';

const trocar = vi.fn();
const limite = vi.fn();
const contar = vi.fn();

vi.mock('./whatsapp/hubdb.js', () => ({
  phoneFromWebLink: vi.fn(), redeemLoginCode: (c: string) => trocar(c), getProfileWithDate: vi.fn(), saveProfile: vi.fn(), trackEvent: vi.fn(),
  eraseWhatsAppData: vi.fn(), clearWhatsAppData: vi.fn(), HANDOFF_KEYS: [], sessaoDuravel: vi.fn(), bumpUsage: vi.fn(),
}));
vi.mock('./whatsapp/db.js', () => ({ listExpensesSince: vi.fn(), listIncomesSince: vi.fn() }));
vi.mock('./whatsapp/bot.js', () => ({ startOfMonthBRT: vi.fn() }));
vi.mock('./account/db.js', () => ({ accountsConfigured: () => true, definirCodigoDeVinculo: vi.fn(), findUserByPhone: vi.fn(), saveState: vi.fn(), userIdFromToken: vi.fn() }));
vi.mock('./rede.js', () => ({ contarLimiteDb: (...a: unknown[]) => contar(...a), excedeuLimiteDb: (...a: unknown[]) => limite(...a), ipDoCliente: () => '1.2.3.4', recusarOrigem: () => null }));
vi.mock('../src/reset.js', () => ({ PLAN_KEYS: [], RESET_ID: 'x', RESET_KEY: 'k', resetIfOld: (s: unknown) => ({ state: s, changed: false }) }));
vi.mock('../src/lib/mesesFuturos.js', () => ({ limparMesesFuturos: (s: unknown) => ({ state: s, changed: false }) }));
vi.mock('./acesso/portao.js', () => ({ barrarFone: vi.fn() }));
vi.mock('./avisosPainel.js', () => ({ avisarDoPainel: vi.fn() }));

const chamar = async (code: unknown) => {
  const { POST } = await import('../api/painel');
  return POST(new Request('https://x.test/api/painel?acao=codigo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }));
};

describe('POST /api/painel?acao=codigo (entrar no app instalado)', () => {
  beforeEach(() => { vi.clearAllMocks(); limite.mockResolvedValue(false); trocar.mockResolvedValue(null); });

  it('código certo devolve o token longo', async () => {
    trocar.mockResolvedValue('token-longo-de-180-dias');
    const r = await chamar('1234 5678');
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ token: 'token-longo-de-180-dias' });
    expect(trocar).toHaveBeenCalledWith('12345678');
  });

  it('código errado, vencido ou já usado: 401 e conta a tentativa', async () => {
    const r = await chamar('00000000');
    expect(r.status).toBe(401);
    expect(contar).toHaveBeenCalledTimes(1);
  });

  it('muitas tentativas na mesma hora: 429, sem nem olhar o código', async () => {
    limite.mockResolvedValue(true);
    const r = await chamar('12345678');
    expect(r.status).toBe(429);
    expect(trocar).not.toHaveBeenCalled();
  });
});
