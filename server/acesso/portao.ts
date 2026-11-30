// O portão do servidor: decide, pelo telefone e/ou e-mail, se a pessoa pode usar o que custa (bot do WhatsApp,
// painel, leitor de fatura, IA). O app no navegador só mostra a tela; quem segura de verdade é aqui.
// LIGADO POR PADRÃO. Só desliga com ACESSO_MODO=aberto. Ligado, é fechado: erro no banco = não libera.

import { accountsConfigured, findUserByPhone } from '../account/db.js';
import { rest } from '../whatsapp/db.js';
import { personHash } from '../whatsapp/hubdb.js';
import { acessoDe, normalizarFone } from './db.js';
import { decidirAcesso, type Decisao } from './decisao.js';
import { quemE } from './quem.js';

/** Quem já usava antes deste dia ganha o prazo de fundador; quem chega depois só entra pagando. (Variáveis da Vercel mudam.) */
export const NOVOS_DESDE_PADRAO = '2026-11-30T00:00:00-03:00';
export const acessoLigado = () => process.env.ACESSO_MODO !== 'aberto' && accountsConfigured();
const novosDesde = () => process.env.ACESSO_NOVOS_DESDE || NOVOS_DESDE_PADRAO;
// sem prazo grátis por padrão: só entra quem pagou. Um prazo para quem já usava só existe se ACESSO_CORTE for definido na Vercel.
const corte = () => process.env.ACESSO_CORTE || undefined;
export const podeEntrar = (d: Decisao) => d.estado !== 'bloqueado';

/** O mesmo número em qualquer formato (com ou sem 55, com ou sem o nono dígito) vira um só. */
export const foneCanonico = (fone: string | null | undefined) => (fone ? normalizarFone(fone) ?? fone.replace(/\D/g, '') : null);

// guarda só a resposta "pode entrar", por 5 minutos (menos idas ao banco a cada mensagem)
const memoria = new Map<string, { ate: number; d: Decisao }>();

/** O e-mail da conta do site, pelo id (a tabela de contas não guarda e-mail; vem do login do Supabase). */
export async function emailDoUsuario(userId: string): Promise<string | null> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) return null;
  const res = await fetch(`${url}/auth/v1/admin/users/${userId}`, { headers: { apikey: chave, Authorization: `Bearer ${chave}` } });
  if (!res.ok) return null;
  return ((await res.json()) as { email?: string | null }).email ?? null;
}

/** Quando o número apareceu pela primeira vez (primeiro gasto, entrada ou mensagem). Nunca apareceu: null. */
export async function primeiroUso(fone: string): Promise<string | null> {
  const q = (tabela: string, filtro: Record<string, string>) => `${tabela}?${new URLSearchParams({ ...filtro, select: 'created_at', order: 'created_at.asc', limit: '1' })}`;
  const pedidos = [q('expenses', { phone: `eq.${fone}` }), q('incomes', { phone: `eq.${fone}` }), q('wa_events', { person: `eq.${personHash(fone)}` })];
  const datas = await Promise.all(pedidos.map(async (p) => {
    const r = await rest(p);
    if (!r.ok) throw new Error(`Supabase ${r.status}`);
    const [linha] = (await r.json()) as { created_at?: string }[];
    return linha?.created_at ? Date.parse(linha.created_at) : NaN;
  }));
  const validas = datas.filter(Number.isFinite);
  return validas.length ? new Date(Math.min(...validas)).toISOString() : null;
}

/** Números postos à mão em ALLOWED_NUMBERS (o dono, testes): entram sempre, no app e no WhatsApp. */
/** O número do dono: entra sempre, mesmo sem ALLOWED_NUMBERS configurado na Vercel. */
export const DONOS = ['5567996388108'];
/** E-mails do dono: entram sempre (login por e-mail), e abrem a tela de teste do bot. */
export const DONOS_EMAIL = ['leonardogomes0227@gmail.com'];
export const emailDoDono = (email: string | null | undefined) => Boolean(email) && DONOS_EMAIL.includes(String(email).trim().toLowerCase());
export const naListaDoDono = (fone: string | null) => {
  const f = foneCanonico(fone);
  if (!f) return false;
  if (DONOS.includes(f)) return true;
  return (process.env.ALLOWED_NUMBERS ?? '').split(',').map((n) => foneCanonico(n.trim())).filter(Boolean).includes(f);
};

export async function decidirPara(eu: { phone: string | null; email: string | null; criadoEm: string | null }): Promise<Decisao> {
  if (naListaDoDono(eu.phone) || emailDoDono(eu.email)) return { estado: 'ativo' };
  const fone = foneCanonico(eu.phone);
  const email = eu.email?.trim().toLowerCase() || null;
  const chave = `${fone ?? ''}|${email ?? ''}`;
  const guardada = memoria.get(chave);
  if (guardada && guardada.ate > Date.now()) return guardada.d;
  let acesso = await acessoDe(fone, email);
  // pagou com o e-mail e conectou o WhatsApp à conta do site: vale o e-mail da conta
  if (!acesso && fone && !email) {
    const conta = await findUserByPhone(fone).catch(() => null);
    const daConta = conta ? await emailDoUsuario(conta.user_id).catch(() => null) : null;
    if (daConta) acesso = await acessoDe(fone, daConta);
  }
  // conta só pelo WhatsApp não tem data de criação: vale o primeiro uso do número
  let criadoEm = eu.criadoEm;
  if (!criadoEm && fone && !acesso) criadoEm = await primeiroUso(fone);
  const d = decidirAcesso({ acesso, criadoEm, novosDesde: novosDesde(), corte: corte(), agora: Date.now() });
  if (memoria.size > 5000) memoria.clear();
  // só guarda o "pode": quem acabou de pagar não pode esbarrar num "não pode" guardado de minutos antes
  if (podeEntrar(d)) memoria.set(chave, { ate: Date.now() + 5 * 60_000, d });
  return d;
}

const SEM_ACESSO = 'Seu acesso ao Grana Séria não está ativo. Assine em granaseria.com.br para continuar.';
const negado = () => Response.json({ error: SEM_ACESSO, semAcesso: true }, { status: 402, headers: { 'Cache-Control': 'no-store' } });
const incerto = () => Response.json({ error: 'Não consegui confirmar o seu acesso agora. Tente de novo em instantes.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });

/** Para as rotas que já sabem o telefone (link do WhatsApp). null = pode seguir. */
export async function barrarFone(fone: string | null, email: string | null = null): Promise<Response | null> {
  if (!acessoLigado() || (!fone && !email)) return null;
  try {
    return podeEntrar(await decidirPara({ phone: fone, email, criadoEm: null })) ? null : negado();
  } catch (e) {
    console.error('portão:', e instanceof Error ? e.message : e);
    return incerto();
  }
}

/** Para as rotas que aceitam link do WhatsApp ou login por e-mail. Sem token, deixa a própria rota responder 401. */
export async function barrarToken(request: Request): Promise<Response | null> {
  if (!acessoLigado()) return null;
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '';
  if (!token) return null;
  try {
    const eu = await quemE(token);
    if (!eu || (!eu.phone && !eu.email)) return null; // token inválido: a rota responde 401
    return podeEntrar(await decidirPara(eu)) ? null : negado();
  } catch (e) {
    console.error('portão:', e instanceof Error ? e.message : e);
    return incerto();
  }
}
