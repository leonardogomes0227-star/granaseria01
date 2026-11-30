// Tela de teste do bot (só o dono): escreve uma frase e vê a resposta que o WhatsApp mandaria, sem passar pela Meta.
// Quem pode: o WhatsApp ou o e-mail do dono (server/acesso/portao.ts). Age sempre como o número do dono.

import type { Outgoing } from '../whatsapp/meta.js';
import { DONOS, emailDoDono, naListaDoDono } from './portao.js';
import { quemE } from './quem.js';
import { contarLimite, excedeuLimite, ipDoCliente } from '../rede.js';
import { resumoErro } from '../logSeguro.js';

type Responder = (fone: string, texto: string, nome?: string) => Promise<Outgoing[]>;
const json = (corpo: unknown, status = 200) => Response.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } });

export type MensagemTela =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'botoes'; texto: string; itens: { id: string; titulo: string }[] }
  | { tipo: 'lista'; texto: string; botao: string; itens: { id: string; titulo: string; descricao?: string }[] };

export function paraTela(o: Outgoing): MensagemTela {
  if (o.kind === 'text') return { tipo: 'texto', texto: o.text };
  if (o.kind === 'buttons') return { tipo: 'botoes', texto: o.text, itens: o.buttons.map((b) => ({ id: b.id, titulo: b.title })) };
  const itens = [...o.rows, ...(o.sections ?? []).flatMap((s) => s.rows)];
  return { tipo: 'lista', texto: o.text, botao: o.button, itens: itens.map((r) => ({ id: r.id, titulo: r.title, descricao: r.description })) };
}

export async function rotaTestarBot(request: Request, responder: Responder): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '';
  const eu = token ? await quemE(token).catch(() => null) : null;
  if (!eu || !(naListaDoDono(eu.phone) || emailDoDono(eu.email))) return json({ error: 'Esta tela é só para o dono.' }, 403);
  const ip = ipDoCliente(request);
  if (excedeuLimite(`testarbot:${ip}`, 200, 60 * 60 * 1000)) return json({ error: 'Muitas mensagens. Espere um pouco.' }, 429);
  contarLimite(`testarbot:${ip}`, 60 * 60 * 1000);
  let texto = '';
  try {
    const b = JSON.parse((await request.text()).slice(0, 4000)) as { texto?: unknown };
    texto = typeof b.texto === 'string' ? b.texto.trim().slice(0, 500) : '';
  } catch { return json({ error: 'Não entendi o pedido.' }, 400); }
  if (!texto) return json({ error: 'Escreva uma mensagem.' }, 400);
  try {
    const out = await responder(DONOS[0], texto, 'Leo');
    return json({ mensagens: out.map(paraTela) });
  } catch (e) {
    console.error('testar-bot:', resumoErro(e));
    return json({ error: 'O bot deu erro nesta mensagem. Veja os registros da Vercel.' }, 500);
  }
}
