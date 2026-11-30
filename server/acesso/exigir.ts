// Trava de plano no servidor. Só age quando ACESSO_MODO=convite.
// Sem essa variável, o app continua aberto para quem já usa (não corta ninguém por engano).
// Com ela, rota paga e o WhatsApp consultam a tabela `acessos`. O navegador não decide.

import type { AcessoRow } from './db.js';
import { decidirAcesso, type Decisao } from './decisao.js';
import { acessoLigado, barrarToken, decidirPara, podeEntrar } from './portao.js';

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export interface Quem {
  phone: string | null;
  email: string | null;
  criadoEm: string | null;
}

export interface ContextoPago {
  modo: string | undefined;
  quem: (token: string) => Promise<Quem | null>;
  buscar: (phone: string | null, email: string | null) => Promise<AcessoRow | null>;
  novosDesde?: string;
  corte?: string;
  agora: number;
}

/** null = pode usar. 401 = sem login. 402 = plano não está ativo. Só a regra pura (testada); as rotas usam exigirPlano, que é fechado. */
export async function respostaSeNaoPago(token: string, ctx: ContextoPago): Promise<Response | null> {
  if (ctx.modo !== 'convite') return null;
  if (!token) return json({ error: 'Entre na sua conta para usar esta parte.' }, 401);
  let eu: Quem | null;
  try {
    eu = await ctx.quem(token);
  } catch {
    return null;
  }
  if (!eu || (!eu.phone && !eu.email)) return json({ error: 'Entre na sua conta para usar esta parte.' }, 401);
  let acesso: AcessoRow | null;
  try {
    acesso = await ctx.buscar(eu.phone, eu.email);
  } catch {
    return null;
  }
  const d: Decisao = decidirAcesso({
    acesso,
    criadoEm: eu.criadoEm,
    novosDesde: ctx.novosDesde,
    corte: ctx.corte,
    agora: ctx.agora,
  });
  if (d.estado === 'bloqueado') return json({ error: 'Esta parte faz parte do plano pago. Veja os planos para continuar.' }, 402);
  return null;
}

/** Rotas pagas: com ACESSO_MODO=convite, sem login → 401; sem plano → 402; banco fora → 503 (não libera).
    A decisão é a mesma do app e do WhatsApp (server/acesso/portao.ts). */
export async function exigirPlano(request: Request): Promise<Response | null> {
  if (!acessoLigado()) return null;
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '';
  if (!token) return json({ error: 'Entre na sua conta para usar esta parte.' }, 401);
  return barrarToken(request);
}

/** Mensagem para o WhatsApp quando a pessoa está sem plano. null = segue o bot. Fechado: erro também avisa. */
export async function avisoDeBloqueio(phone: string, email: string | null): Promise<string | null> {
  if (!acessoLigado()) return null;
  try {
    return podeEntrar(await decidirPara({ phone, email, criadoEm: null })) ? null : 'Seu acesso pago não está ativo. Os planos ficam em https://www.granaseria.com.br/planos . Quando o pagamento for confirmado, é só mandar de novo.';
  } catch {
    return 'Não consegui confirmar o seu acesso agora. Tente de novo em alguns minutos.';
  }
}
