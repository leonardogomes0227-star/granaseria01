// Fila de espera e acessos no Supabase, pelo servidor (service role). Mesma abordagem do resto: REST com fetch.

import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { rest } from '../whatsapp/db.js';
import { emailSeguro, valorFiltro } from '../postgrestFiltro.js';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I
/** Cada pessoa que você indica faz você subir tantas posições. */
export const SALTO_POR_INDICACAO = 5;

export type StatusFila = 'espera' | 'convidado' | 'ativo' | 'recusado';
export interface FilaRow { id: number; nome: string; whatsapp: string; codigo: string; indicado_por: string | null; status: StatusFila; convidado_em: string | null; convite_ate: string | null; criado_em: string }
export interface AcessoRow { id: number; whatsapp: string | null; email: string | null; tipo: 'assinante' | 'cortesia'; plano: 'mensal' | 'anual' | null; fundador: boolean; status: 'ativo' | 'cancelado'; valido_ate: string | null; cakto_ref: string | null }

/** Celular brasileiro: DDD + 9 dígitos, com ou sem o 55. Devolve só números com 55, ou null se não parece um celular. */
export function normalizarFone(valor: string): string | null {
  let d = valor.replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 10 && '6789'.includes(d[2])) d = `${d.slice(0, 2)}9${d.slice(2)}`; // celular antigo, sem o nono dígito (fixo começa com 2 a 5)
  if (d.length !== 11 || d[2] !== '9' || d[0] === '0') return null;
  return `55${d}`;
}

async function pegar<T>(path: string): Promise<T[]> {
  const res = await rest(path);
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return (await res.json()) as T[];
}

const novoCodigo = () => Array.from({ length: 6 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');

/** Coloca a pessoa na fila. Se o número já está, devolve o cadastro que existe (não duplica). */
export async function entrarNaFila(nome: string, whatsapp: string, ref?: string): Promise<{ row: FilaRow; novo: boolean }> {
  const existente = await pegar<FilaRow>(`fila_espera?${new URLSearchParams({ whatsapp: `eq.${whatsapp}`, select: '*', limit: '1' })}`);
  if (existente[0]) return { row: existente[0], novo: false };
  let indicado: string | null = null;
  if (ref && /^[A-Z0-9]{6}$/.test(ref)) {
    const dono = await pegar<FilaRow>(`fila_espera?${new URLSearchParams({ codigo: `eq.${ref}`, select: 'id,codigo', limit: '1' })}`);
    if (dono[0]) indicado = dono[0].codigo;
  }
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const res = await rest('fila_espera', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify([{ nome, whatsapp, codigo: novoCodigo(), indicado_por: indicado }]) });
    if (res.ok) return { row: ((await res.json()) as FilaRow[])[0], novo: true };
    const msg = await res.text();
    if (!/duplicate|unique|23505/i.test(msg)) throw new Error(`Supabase ${res.status}: ${msg}`);
    const de = await pegar<FilaRow>(`fila_espera?${new URLSearchParams({ whatsapp: `eq.${whatsapp}`, select: '*', limit: '1' })}`);
    if (de[0]) return { row: de[0], novo: false };
  }
  throw new Error('Não consegui gerar um código único.');
}

interface Leve { id: number; codigo: string; indicado_por: string | null }
async function naEspera(): Promise<Leve[]> {
  return pegar<Leve>(`fila_espera?${new URLSearchParams({ status: 'eq.espera', select: 'id,codigo,indicado_por', order: 'id.asc', limit: '50000' })}`);
}
function pontuar(fila: Leve[]): Map<string, number> {
  const indicacoes = new Map<string, number>();
  for (const r of fila) if (r.indicado_por) indicacoes.set(r.indicado_por, (indicacoes.get(r.indicado_por) ?? 0) + 1);
  return new Map(fila.map((r) => [r.codigo, r.id - SALTO_POR_INDICACAO * (indicacoes.get(r.codigo) ?? 0)]));
}

export interface Situacao { posicao: number | null; total: number; indicacoes: number; status: StatusFila; conviteAte: string | null }
/** Onde a pessoa está na fila agora (a posição é de verdade: conta quem está na frente, com o salto das indicações). */
export async function situacaoDe(codigo: string): Promise<Situacao | null> {
  const [eu] = await pegar<FilaRow>(`fila_espera?${new URLSearchParams({ codigo: `eq.${codigo}`, select: '*', limit: '1' })}`);
  if (!eu) return null;
  const fila = await naEspera();
  const pts = pontuar(fila);
  const indicacoes = fila.filter((r) => r.indicado_por === codigo).length;
  const meu = pts.get(codigo);
  const posicao = eu.status === 'espera' && meu !== undefined ? 1 + fila.filter((r) => { const p = pts.get(r.codigo)!; return p < meu || (p === meu && r.id < eu.id); }).length : null;
  return { posicao, total: fila.length, indicacoes, status: eu.status, conviteAte: eu.convite_ate };
}

export async function totalNaFila(): Promise<number> {
  return (await naEspera()).length;
}

/* O convite é o código da pessoa + uma assinatura secreta (CONVITE_SECRET, ou ADMIN_SECRET). Sem a assinatura,
   o código de indicação (que a pessoa espalha) não destrava nada. Não precisa de coluna nova no banco. */
const segredoConvite = () => process.env.CONVITE_SECRET || process.env.ADMIN_SECRET || '';
export function assinarConvite(codigo: string): string | null {
  const s = segredoConvite();
  return s ? `${codigo}.${createHmac('sha256', s).update(`convite:${codigo}`).digest('hex').slice(0, 16)}` : null;
}
/** Confere a assinatura e devolve o código da pessoa, ou null. */
export function codigoDoConvite(convite: string): string | null {
  const m = /^([A-Z0-9]{6})\.([a-f0-9]{16})$/.exec(convite);
  if (!m) return null;
  const esperado = assinarConvite(m[1]);
  if (!esperado) return null;
  const a = Buffer.from(esperado), b = Buffer.from(convite);
  return a.length === b.length && timingSafeEqual(a, b) ? m[1] : null;
}

/** O convite ainda vale? Recebe o convite assinado ("CODIGO.assinatura"). */
export async function conviteValido(convite: string): Promise<{ valido: boolean; ate: string | null }> {
  const codigo = codigoDoConvite(convite);
  if (!codigo) return { valido: false, ate: null };
  const [r] = await pegar<FilaRow>(`fila_espera?${new URLSearchParams({ codigo: `eq.${codigo}`, select: 'status,convite_ate', limit: '1' })}`);
  const valido = Boolean(r && r.status === 'convidado' && r.convite_ate && new Date(r.convite_ate).getTime() > Date.now());
  return { valido, ate: valido ? r!.convite_ate : null };
}

/** Chama os próximos da fila (quem está na frente, já com o salto das indicações) e dá um prazo para aceitar. */
export async function convidarProximos(quantidade: number, dias: number): Promise<FilaRow[]> {
  const fila = await naEspera();
  const pts = pontuar(fila);
  const escolhidos = [...fila].sort((a, b) => pts.get(a.codigo)! - pts.get(b.codigo)! || a.id - b.id).slice(0, quantidade);
  if (escolhidos.length === 0) return [];
  const ate = new Date(Date.now() + dias * 86_400_000).toISOString();
  const ids = escolhidos.map((r) => r.id).join(',');
  const res = await rest(`fila_espera?id=in.(${ids})`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ status: 'convidado', convidado_em: new Date().toISOString(), convite_ate: ate }) });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return (await res.json()) as FilaRow[];
}

/** Filtro de acesso. E-mail estranho é ignorado, para não virar consulta da linha de outra pessoa. */
export function filtroDeAcesso(whatsapp: string | null, email: string | null): string | null {
  const fone = whatsapp && /^\d{12,15}$/.test(whatsapp) ? whatsapp : null;
  const mail = email ? emailSeguro(email) : null;
  const filtros = [fone ? `whatsapp.eq.${fone}` : '', mail ? `email.eq.${valorFiltro(mail)}` : ''].filter(Boolean);
  if (filtros.length === 0) return null;
  return `(${filtros.join(',')})`;
}

const REF_OK = /^[A-Za-z0-9_-]{1,80}$/;

/** Assinatura que nasceu de um produto do Grana Séria (não cortesia, não liberação manual). */
export function linhaDeProduto(r: AcessoRow): boolean {
  return r.tipo === 'assinante' && Boolean(r.cakto_ref) && r.cakto_ref !== 'manual';
}

/**
 * Quem já tem acesso do Grana Séria, pelo e-mail, pelo WhatsApp ou pelo id da assinatura.
 * Serve para estender uma renovação que veio sem o link do checkout. Não cria acesso novo.
 */
export async function assinanteExistente(opts: { whatsapp: string | null; email: string | null; refs: string[] }): Promise<AcessoRow | null> {
  const filtro = filtroDeAcesso(opts.whatsapp, opts.email);
  const porPessoa = filtro ? await pegar<AcessoRow>(`acessos?${new URLSearchParams({ or: filtro, select: '*', limit: '5' })}`) : [];
  const refs = [...new Set(opts.refs.filter((r) => REF_OK.test(r)))];
  const porRef = refs.length
    ? await pegar<AcessoRow>(`acessos?${new URLSearchParams({ cakto_ref: `in.(${refs.join(',')})`, select: '*', limit: '5' })}`)
    : [];
  const ok = [...porPessoa, ...porRef].filter(linhaDeProduto);
  return ok.sort((a, b) => new Date(b.valido_ate ?? 0).getTime() - new Date(a.valido_ate ?? 0).getTime())[0] ?? null;
}

export async function acessoDe(whatsapp: string | null, email: string | null): Promise<AcessoRow | null> {
  const filtro = filtroDeAcesso(whatsapp, email);
  if (!filtro) return null;
  const linhas = await pegar<AcessoRow>(`acessos?${new URLSearchParams({ or: filtro, select: '*', limit: '5' })}`);
  // vale o que dura mais
  return linhas.sort((a, b) => new Date(b.valido_ate ?? 0).getTime() - new Date(a.valido_ate ?? 0).getTime())[0] ?? null;
}

export async function gravarAcesso(r: { whatsapp: string | null; email: string | null; plano: 'mensal' | 'anual'; fundador: boolean; status: 'ativo' | 'cancelado'; validoAte: string | null; ref: string | null; tipo?: 'assinante' | 'cortesia' }): Promise<void> {
  const email = r.email ? emailSeguro(r.email) : null;
  const whatsapp = r.whatsapp && /^\d{12,15}$/.test(r.whatsapp) ? r.whatsapp : null;
  const chave = whatsapp ? 'whatsapp' : email ? 'email' : null;
  if (!chave) throw new Error('Pagamento sem telefone nem e-mail.');
  const linha: Record<string, unknown> = { whatsapp, email, tipo: r.tipo ?? 'assinante', plano: r.plano, fundador: r.fundador, status: r.status, cakto_ref: r.ref, atualizado_em: new Date().toISOString() };
  if (r.validoAte) linha.valido_ate = r.validoAte;
  const res = await rest(`acessos?on_conflict=${chave}`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([linha]) });
  if (res.ok) return;
  const msg = await res.text();
  // o e-mail já está em outra linha (comprou antes com outro número): atualiza essa linha pelo e-mail
  if (chave === 'whatsapp' && email && /duplicate|unique|23505/i.test(msg)) {
    const porEmail = await rest(`acessos?${new URLSearchParams({ email: `eq.${email}` })}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ...linha, whatsapp: undefined }) });
    if (porEmail.ok) return;
    throw new Error(`Supabase ${porEmail.status}: ${await porEmail.text()}`);
  }
  throw new Error(`Supabase ${res.status}: ${msg}`);
}
