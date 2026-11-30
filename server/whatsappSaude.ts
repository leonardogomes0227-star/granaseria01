// Saúde do WhatsApp para o painel do dono: o token da Meta ainda vale? A última mensagem chegou quando? O último envio deu certo?
// Responde em palavras simples o que fazer, sem precisar abrir os registros da Vercel.

export interface UltimoEnvio { quando: string; ok: boolean; nota: string | null }
export interface SaudeWhatsapp {
  configurado: { token: boolean; telefone: boolean; segredoApp: boolean; verificacao: boolean };
  token: { ok: boolean; motivo: string; numero?: string };
  ultimaRecebida: string | null;
  ultimoEnvio: UltimoEnvio | null;
  conclusao: string;
}

export async function saudeWhatsapp(
  env: Record<string, string | undefined>,
  eventos: { ultimaRecebida: string | null; ultimoEnvio: UltimoEnvio | null },
  buscar: typeof fetch = fetch,
): Promise<SaudeWhatsapp> {
  const configurado = { token: Boolean(env.WHATSAPP_TOKEN), telefone: Boolean(env.WHATSAPP_PHONE_NUMBER_ID), segredoApp: Boolean(env.WHATSAPP_APP_SECRET), verificacao: Boolean(env.WHATSAPP_VERIFY_TOKEN) };
  let token: SaudeWhatsapp['token'] = { ok: false, motivo: 'Falta o WHATSAPP_TOKEN ou o WHATSAPP_PHONE_NUMBER_ID na Vercel.' };
  if (configurado.token && configurado.telefone) {
    try {
      const res = await buscar(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}?fields=display_phone_number,verified_name`, { headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}` }, signal: AbortSignal.timeout(8000) });
      const j = (await res.json().catch(() => ({}))) as { display_phone_number?: string; error?: { code?: number; message?: string } };
      if (res.ok) token = { ok: true, motivo: 'O token da Meta está valendo.', numero: j.display_phone_number };
      else if (j.error?.code === 190) token = { ok: false, motivo: 'O token da Meta venceu ou é inválido (código 190). O bot recebe a mensagem mas não consegue responder.' };
      else token = { ok: false, motivo: `A Meta recusou o token (código ${j.error?.code ?? res.status}).` };
    } catch {
      token = { ok: false, motivo: 'Não consegui falar com a Meta agora. Tente de novo.' };
    }
  }
  const { ultimaRecebida, ultimoEnvio } = eventos;
  let conclusao: string;
  if (!token.ok) conclusao = `${token.motivo} Gere um token permanente (Meta Business → Usuários do sistema → Gerar token, validade "Nunca"), cole em WHATSAPP_TOKEN na Vercel e faça Redeploy.`;
  else if (ultimoEnvio && !ultimoEnvio.ok) conclusao = `A mensagem chegou, mas o envio da resposta falhou: ${ultimoEnvio.nota ?? 'motivo desconhecido'}.`;
  else if (!ultimaRecebida) conclusao = 'Token ok. Ainda não chegou nenhuma mensagem depois desta atualização: mande "menu" para o bot e toque em Atualizar. Se continuar sem chegar, a Meta não está entregando: confira o endereço do webhook (com www).';
  else conclusao = 'Tudo certo: o token vale e as mensagens estão chegando e sendo respondidas.';
  return { configurado, token, ultimaRecebida, ultimoEnvio, conclusao };
}
