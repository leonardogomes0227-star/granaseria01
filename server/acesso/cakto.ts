// Lê o aviso de pagamento da Cakto (modelo "Agrupado": `data` é uma lista com a venda principal e os extras).
// Puro e testado com o modelo de exemplo que a própria Cakto mostra.

import { CHECKOUT_ANUAL, CHECKOUT_FUNDADOR_ANUAL, CHECKOUT_FUNDADOR_MENSAL, CHECKOUT_MENSAL } from '../../src/config.js';
import { normalizarFone } from './db.js';

export type Plano = 'mensal' | 'anual';
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const txt = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

/** Final do link de checkout (ou o próprio id, se não for uma URL). */
export function slugCakto(url: string): string {
  const pedaco = url.split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? '';
  return pedaco.trim().toLowerCase();
}

/** Os quatro checkouts do Grana Séria, inclusive fundador. O env CAKTO_PRODUTOS só acrescenta ids. */
export function produtosPadrao(): string[] {
  return [CHECKOUT_MENSAL, CHECKOUT_ANUAL, CHECKOUT_FUNDADOR_MENSAL, CHECKOUT_FUNDADOR_ANUAL].map(slugCakto).filter(Boolean);
}

export function produtosPermitidos(env = process.env.CAKTO_PRODUTOS): Set<string> {
  const extras = (env ?? '').split(/[,;\s]+/).map((s) => slugCakto(s) || s.trim().toLowerCase()).filter(Boolean);
  return new Set([...produtosPadrao(), ...extras]);
}

export function idsDoItem(item: Obj): string[] {
  const offer = obj(item.offer);
  const product = obj(item.product ?? item.produto);
  return [
    slugCakto(txt(item.checkoutUrl ?? item.checkout_url)),
    txt(offer.id), txt(offer.code), txt(product.id), txt(product.code),
    txt(item.productId), txt(item.product_id), txt(item.offerId), txt(item.offer_id),
  ].map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/** Só estes produtos podem liberar acesso. Produto desconhecido não libera e também não revoga. */
export function produtoConhecido(item: Obj, lista = produtosPermitidos()): boolean {
  return idsDoItem(item).some((id) => lista.has(id));
}

const FALHOU = /(fail|falh|refus|recus|cancel|refund|reembols|charge|estorn|expir)/;
const REF_OK = /^[A-Za-z0-9_-]{1,80}$/;

/** Renovação de verdade: o nome do evento diz que renovou, e não é falha, cancelamento ou reembolso. */
export function ehRenovacao(evento: string): boolean {
  const e = evento.toLowerCase();
  if (FALHOU.test(e)) return false;
  return /(renewed|renovad|renovacao|renovação)/.test(e);
}

/** Ids que podem apontar para uma assinatura já gravada. Sozinhos, não liberam ninguém novo. */
export function refsDeAssinatura(item: Obj, raiz: Obj = {}): string[] {
  const sub = obj(item.subscription ?? item.assinatura);
  const subRaiz = obj(raiz.subscription ?? raiz.assinatura);
  const brutos = [
    txt(sub.id), txt(sub.code), txt(subRaiz.id), txt(subRaiz.code),
    txt(item.subscriptionId), txt(item.subscription_id), txt(raiz.subscriptionId), txt(raiz.subscription_id),
    txt(item.refId), txt(item.ref_id), txt(item.id),
  ];
  const vistos = new Set<string>();
  for (const b of brutos) {
    const s = b.trim();
    if (REF_OK.test(s)) vistos.add(s);
  }
  return [...vistos];
}

/** Prazo a partir do pagamento (ou de agora, se a data vier no futuro ou faltar). */
export function prazoAssinatura(plano: Plano, agora: number, pagoEmMs?: number | null): string {
  const pago = typeof pagoEmMs === 'number' ? pagoEmMs : NaN;
  const base = Number.isFinite(pago) && pago <= agora ? pago : agora;
  return new Date(base + (plano === 'anual' ? 372 : 35) * 86_400_000).toISOString();
}

/** Os links de pagamento do Grana Séria na Cakto (o final do endereço) e o plano de cada um. */
export const LINKS_CAKTO: Record<string, { plano: Plano; fundador: boolean }> = {
  'dkukzez_1373243': { plano: 'mensal', fundador: false },
  '32p9p4s': { plano: 'anual', fundador: false },
  'hquo3d7': { plano: 'mensal', fundador: true },
  '3dj7dj5': { plano: 'anual', fundador: true },
};

/** O valor pode vir em reais (30) ou em centavos (3000). */
export function valorEmReais(v: unknown): number {
  const n = Number(typeof v === 'string' ? v.replace(',', '.') : v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n > 1000 ? n / 100 : n;
}

/** Plano e preço de fundador: primeiro pelo link comprado; se for um link novo, pelo preço de tabela da oferta (não o pago, que pode ter cupom). */
export function planoDoItem(item: Obj): { plano: Plano; fundador: boolean } {
  const final = txt(item.checkoutUrl).split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? '';
  if (LINKS_CAKTO[final]) return LINKS_CAKTO[final];
  const preco = valorEmReais(obj(item.offer).price ?? item.baseAmount ?? item.amount);
  const anual = preco >= 150;
  return { plano: anual ? 'anual' : 'mensal', fundador: preco > 0 && (anual ? preco < 250 : preco <= 25) };
}

export interface AvisoCakto {
  evento: string;
  aprovado: boolean;
  encerrado: boolean;
  email: string | null;
  fone: string | null;
  plano: Plano;
  fundador: boolean;
  validoAte: string | null;
  ref: string | null;
  /** false = outro produto da conta Cakto: a rota não grava nem revoga acesso */
  conhecido: boolean;
  /** renovação (subscription_renewed e parecidos). Compra nova não entra aqui. */
  renovacao: boolean;
  /** ids para achar uma assinatura que já existe. Não autorizam acesso novo. */
  refs: string[];
  pagoEmMs: number | null;
}

export function interpretarAviso(corpo: unknown, agora = Date.now()): AvisoCakto {
  const c = obj(corpo);
  const evento = (txt(c.event) || txt(c.type)).toLowerCase();
  const lista = (Array.isArray(c.data) ? c.data : [c.data ?? c]).map(obj);
  // a venda principal; os extras (order bump) não mudam o plano
  const item = lista.find((i) => txt(i.offer_type) === 'main') ?? lista[0] ?? {};
  const cliente = obj(item.customer ?? lista.find((i) => i.customer)?.customer);
  const email = txt(cliente.email).toLowerCase() || null;
  const fone = normalizarFone(txt(cliente.phone ?? cliente.cellphone ?? cliente.whatsapp));
  const { plano, fundador } = planoDoItem(item);
  const aprovado = /(approved|aprovad|paid|pago|renew|renov)/.test(evento) && !FALHOU.test(evento);
  const encerrado = /(cancel|refund|reembols|chargeback|estorn|expir)/.test(evento);
  // vale a partir do dia do pagamento (nunca no futuro), com uma folga de dias
  const pagoEmMs = Date.parse(txt(item.paidAt));
  // reembolso e estorno cortam na hora (senão dava para pagar, pedir o dinheiro de volta na garantia e seguir usando);
  // cancelamento simples da assinatura mantém o que já foi pago até o fim do período
  const devolvido = /(refund|reembols|chargeback|estorn)/.test(evento);
  const validoAte = aprovado ? prazoAssinatura(plano, agora, Number.isFinite(pagoEmMs) ? pagoEmMs : null) : devolvido ? new Date(agora).toISOString() : null;
  return {
    evento, aprovado, encerrado, email, fone, plano, fundador, validoAte,
    ref: txt(item.id) || null,
    conhecido: produtoConhecido(item),
    renovacao: ehRenovacao(evento),
    refs: refsDeAssinatura(item, c),
    pagoEmMs: Number.isFinite(pagoEmMs) ? pagoEmMs : null,
  };
}
