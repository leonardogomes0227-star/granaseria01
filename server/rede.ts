// IP de quem chamou e um limite simples por instância da função.
// A Vercel coloca o IP real em x-real-ip. O primeiro valor de x-forwarded-for pode ter sido
// escrito por quem chamou, então ele não serve de chave de limite.

import { supabaseKeyHeaders } from './whatsapp/db.js';

const baldes = new Map<string, { n: number; ate: number }>();

export function ipDoCliente(request: Request): string {
  const real = request.headers.get('x-real-ip')?.trim();
  if (real) return real.slice(0, 80);
  const partes = (request.headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return (partes[partes.length - 1] || 'desconhecido').slice(0, 80);
}

function limpar(agora: number) {
  if (baldes.size < 5000) return;
  for (const [k, v] of baldes) if (agora > v.ate) baldes.delete(k);
  if (baldes.size > 5000) baldes.clear();
}

/** Já passou do limite nesta janela? Não conta esta chamada. */
export function excedeuLimite(chave: string, limite: number, janelaMs: number, agora = Date.now()): boolean {
  const b = baldes.get(chave);
  if (!b || agora > b.ate) return false;
  return b.n >= limite;
}

/** Conta uma chamada nesta janela. */
export function contarLimite(chave: string, janelaMs: number, agora = Date.now()): void {
  const b = baldes.get(chave);
  if (!b || agora > b.ate) {
    baldes.set(chave, { n: 1, ate: agora + janelaMs });
    limpar(agora);
    return;
  }
  b.n += 1;
}

/** Só nos testes: zera os contadores. */
export function zerarLimites(): void {
  baldes.clear();
  recentes.clear();
}

const recentes = new Map<string, number>();

/**
 * O mesmo pedido, do mesmo telefone, em poucos segundos: o segundo é ignorado.
 * Cobre o duplo toque mesmo se o botão do navegador falhar.
 */
export function envioRepetido(chave: string, agora = Date.now()): boolean {
  const ate = recentes.get(chave);
  if (ate && ate > agora) return true;
  recentes.set(chave, agora + 4_000);
  if (recentes.size > 2000) recentes.clear();
  return false;
}

const OFICIAIS = new Set(['granaseria.com.br', 'www.granaseria.com.br', 'localhost', '127.0.0.1']);

/** Navegador de outro site não grava. Sem cabeçalho Origin (servidor, app nativo) segue. */
export function origemConfiavel(request: Request): boolean {
  const origem = request.headers.get('origin');
  if (!origem) return true;
  let host = '';
  try {
    host = new URL(origem).hostname.toLowerCase();
  } catch {
    return false;
  }
  let meu = '';
  try {
    meu = new URL(request.url).hostname.toLowerCase();
  } catch {
    meu = '';
  }
  if (host === meu) return true;
  return OFICIAIS.has(host);
}

export function recusarOrigem(request: Request): Response | null {
  if (origemConfiavel(request)) return null;
  return Response.json({ error: 'Não consegui aceitar este pedido.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
}

/* ---- Limite que vale entre servidores (guardado no Supabase, supabase/limites.sql) ----
   O contador em memória acima é por instância da Vercel e não segura quem tenta muitas vezes.
   Estas duas funções somam o contador do banco ao da memória. Se o banco não responder (ou a
   tabela ainda não existir), cai para a memória: o app nunca fica fora do ar por causa do limite. */
async function rpc(nome: string, corpo: Record<string, unknown>): Promise<number | null> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !chave) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/${nome}`, {
      method: 'POST',
      headers: { ...supabaseKeyHeaders(chave), 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const n = Number(await res.json());
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export async function excedeuLimiteDb(chave: string, limite: number, janelaMs: number): Promise<boolean> {
  if (excedeuLimite(chave, limite, janelaMs)) return true;
  const n = await rpc('limite_ver', { p_chave: chave });
  return n !== null && n >= limite;
}

export async function contarLimiteDb(chave: string, janelaMs: number): Promise<void> {
  contarLimite(chave, janelaMs);
  await rpc('limite_contar', { p_chave: chave, p_janela_s: Math.ceil(janelaMs / 1000) });
}
