import { describe, expect, it } from 'vitest';
import { saudeWhatsapp } from './whatsappSaude';

const env = { WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_NUMBER_ID: '123', WHATSAPP_APP_SECRET: 's', WHATSAPP_VERIFY_TOKEN: 'v' };
const resp = (status: number, corpo: unknown) => (async () => new Response(JSON.stringify(corpo), { status })) as unknown as typeof fetch;

describe('saúde do WhatsApp', () => {
  it('token vencido: diz o que fazer', async () => {
    const s = await saudeWhatsapp(env, { ultimaRecebida: null, ultimoEnvio: null }, resp(401, { error: { code: 190, message: 'expired' } }));
    expect(s.token.ok).toBe(false);
    expect(s.conclusao).toContain('token permanente');
  });
  it('token ok mas nada chegou: aponta o webhook', async () => {
    const s = await saudeWhatsapp(env, { ultimaRecebida: null, ultimoEnvio: null }, resp(200, { display_phone_number: '+55 67 99608-5267' }));
    expect(s.token.ok).toBe(true);
    expect(s.conclusao).toContain('webhook (com www)');
  });
  it('chegou mas o envio falhou', async () => {
    const s = await saudeWhatsapp(env, { ultimaRecebida: '2026-11-30T12:00:00Z', ultimoEnvio: { quando: '2026-11-30T12:00:01Z', ok: false, nota: 'WhatsApp send 401' } }, resp(200, {}));
    expect(s.conclusao).toContain('envio da resposta falhou');
  });
  it('tudo certo, e sem variáveis fala o que falta', async () => {
    expect((await saudeWhatsapp(env, { ultimaRecebida: 'x', ultimoEnvio: { quando: 'y', ok: true, nota: null } }, resp(200, {}))).conclusao).toContain('Tudo certo');
    expect((await saudeWhatsapp({}, { ultimaRecebida: null, ultimoEnvio: null })).conclusao).toContain('WHATSAPP_TOKEN');
  });
});
