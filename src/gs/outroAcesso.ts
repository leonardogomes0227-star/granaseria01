// Texto que a pessoa manda ao suporte quando pagou com um contato e entrou com outro.
// Isto NÃO libera acesso. Quem libera na mão é o dono, com ADMIN_SECRET.

export interface DadosOutroAcesso {
  emailCompra: string;
  emailLogin: string;
  foneCompra: string;
  foneLogin: string;
}

const linha = (rotulo: string, valor: string) => `${rotulo}: ${valor.trim() || '(não informado)'}`;

/** Mensagem pronta para o WhatsApp do suporte. Não concede acesso. */
export function mensagemOutroAcesso(d: DadosOutroAcesso): string {
  return [
    'Oi! Paguei o Grana Séria, mas entrei com outro e-mail ou outro WhatsApp.',
    linha('E-mail da compra', d.emailCompra),
    linha('E-mail que usei para entrar', d.emailLogin),
    linha('WhatsApp da compra', d.foneCompra),
    linha('WhatsApp que uso agora', d.foneLogin),
    'Vou enviar o comprovante da Cakto nesta conversa.',
    'Sei que esta mensagem não libera o app. Quem libera é a equipe, na mão.',
  ].join('\n');
}

/** O que o bot responde. Também não libera. */
export const TEXTO_BOT_OUTRO_ACESSO = [
  'Pagar com um e-mail ou número e entrar com outro *não libera sozinho*. Eu também *não libero*.',
  '',
  'Mande *uma* mensagem assim, e o comprovante da Cakto:',
  '*ajuda: paguei com o e-mail DA COMPRA e entrei com o e-mail DO LOGIN. WhatsApp da compra: NUMERO.*',
  '',
  'A equipe vê o pedido e libera na mão. Enquanto isso, o caminho mais certo é entrar no site com o *e-mail da compra*.',
].join('\n');
