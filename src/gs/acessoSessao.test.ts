import { expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ getSession: vi.fn(), refreshSession: vi.fn() }));
vi.mock('../supabase', () => ({ supabase: { auth } }));
import { tokenDaSessao } from './acesso';

it('sessão vencida é renovada em silêncio, sem pedir login de novo', async () => {
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  auth.refreshSession.mockResolvedValue({ data: { user: null, session: { access_token: 'novo' } }, error: null });
  expect(await tokenDaSessao()).toBe('novo');
});

it('sem chave de renovação, continua sem sessão', async () => {
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  auth.refreshSession.mockRejectedValue(new Error('sem rede'));
  expect(await tokenDaSessao()).toBeNull();
});
