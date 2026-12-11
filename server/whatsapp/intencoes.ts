// Frases do dia a dia que antes caíam no "Não entendi": cada uma ganha uma resposta que faz alguma coisa.
// Puro (sem banco): devolve a resposta e, quando for o caso, um evento para o painel do dono (/admin).

import { corrigirJeito } from './parse.js';
import type { Outgoing } from './meta.js';
import { buttons, txt } from './hubcore.js';
import { SITE_URL } from './site.js';
import { CHECKOUT_ANUAL, CHECKOUT_MENSAL, PRECO_ANUAL, PRECO_MENSAL } from '../../src/config.js';
import { TEXTO_BOT_OUTRO_ACESSO } from '../../src/gs/outroAcesso.js';

const sem = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[!?.,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
/** "Oi! Quero anotar meus gastos por aqui." vira "quero anotar meus gastos". */
export const semSaudacao = (t: string) =>
  sem(t)
    .replace(/^(oi+e?|ola|ei|opa|salve|e ai|eai|bom dia|boa tarde|boa noite|tudo bem|td bem|beleza)( (tudo bem|td bem|tudo bom))? /, '')
    .replace(/ (por aqui|aqui|pelo whatsapp|por favor|pf|pfv)$/, '')
    .trim();

export interface Intencao { out: Outgoing[]; evento?: string; nota?: string; painel?: boolean }

const ANOTAR = [
  '✍️ *É só escrever o gasto do seu jeito*, que eu anoto e o seu painel atualiza na hora:',
  '• *gastei 35 no mercado no pix*',
  '• *uber 18,50*',
  '• *farmácia 42 no débito*',
  '• ou mande um *áudio* falando',
  '',
  '📅 *Conta fixa nova?* Mande *nova conta aluguel 800 dia 5*.',
  '🛒 *Compra online?* Escreva a loja (*shopee 80 no pix*) e depois pergunte *compras online* pra ver quanto você gasta.',
  '',
  'Errou? Mande *era 30* para corrigir ou *apagar* para desfazer.',
  '',
  'Manda o primeiro agora? 🙂',
].join('\n');

const ENTRADA = [
  '💰 *Para anotar dinheiro que entrou*, escreva:',
  '• *recebi 2500 de salário*',
  '• *caiu 300 de freela*',
  '• *entrou 150 de pix da Maria*',
  '',
  'Assim o saldo e o *quanto posso gastar hoje* ficam certos.',
].join('\n');

const PLANOS = [
  '💳 *Planos do Grana Séria*',
  '',
  `• *Mensal:* R$ ${PRECO_MENSAL} por mês`,
  CHECKOUT_MENSAL,
  '',
  `• *Anual:* R$ ${PRECO_ANUAL} por ano (sai R$ ${Math.round((PRECO_ANUAL / 12) * 100) / 100} por mês, dois meses de graça)`.replace('.', ','),
  CHECKOUT_ANUAL,
  '',
  'Depois do pagamento, entre no site com o mesmo e-mail da compra. Por aqui, mande *entrar*: isso abre a conversa. A mensagem automática, sozinha, só chega nas 24 horas depois que você escreveu.',
  '🛡️ 7 dias de garantia: se não for para você, o dinheiro volta.',
].join('\n');

const COMECAR = [
  '🎉 *Bem-vindo ao Grana Séria!* Vamos começar em 3 passos:',
  '',
  '1️⃣ *Abra o app* pelo link abaixo e diga quanto você ganha por mês.',
  '2️⃣ *Cadastre as contas fixas* (aluguel, luz, internet). Eu aviso antes de vencer.',
  '3️⃣ *A partir de agora, mande cada gasto aqui*, do seu jeito: *mercado 35*.',
  '',
  'Quando quiser saber, pergunte: *quanto posso gastar hoje*.',
  '',
  `📲 ${SITE_URL}/`,
].join('\n');

const CANCELAR = [
  '🔁 *Para cancelar ou pedir reembolso*',
  '',
  'Quem processa o pagamento é a *Cakto*. Use o link do e-mail de confirmação da compra (procure por "Cakto" na sua caixa de entrada).',
  '',
  '• Reembolso: até *7 dias* depois da compra, o dinheiro volta inteiro.',
  '• Cancelamento: o acesso segue até o fim do período que você já pagou.',
  '• Os seus dados podem ser baixados no app, em *Meus dados*.',
  '',
  'Se tiver algum problema, escreva *ajuda:* e conte o que aconteceu, que eu registro para a equipe.',
].join('\n');

const ACESSO = [
  '🔑 *Seu acesso depois de pagar*',
  '',
  'O app libera com o *mesmo e-mail* da compra (a confirmação vem do pagamento, não de uma mensagem). Sem senha: o site manda um link para esse e-mail.',
  'No WhatsApp, mande *entrar* (abrir a conversa já vale). A mensagem automática, sozinha, só chega se esta conversa já estava aberta nas últimas 24 horas. Se não chegar, use o e-mail.',
  '',
  '1. Abra o site e toque em *Entrar*.',
  '2. Use o e-mail da compra.',
  '3. Se nada chegou, responda *ajuda: paguei e não recebi o acesso* (com o comprovante por perto) que eu registro para a equipe.',
  '',
  `Próximo passo: ${SITE_URL}/conta`,
].join('\n');

const INVESTIR = [
  '📈 *Como investir*',
  '',
  'Isso não é um gasto, então eu não anotei nada.',
  'O caminho (reserva primeiro, dívida cara, e só então investir) está no app.',
  '',
  `Próximo passo: abra ${SITE_URL}/investir`,
].join('\n');

function valorFalado(t: string): number | null {
  const mil = t.match(/(\d+(?:[.,]\d+)?)\s*mil\b/);
  if (mil) {
    const n = parseFloat(mil[1].replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? Math.round(n * 1000) : null;
  }
  const m = t.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d{1,2}))?/);
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function textoMeta(t: string): string {
  const valor = valorFalado(t);
  const nome = /viagem/.test(t) ? 'Viagem' : /reserva|emergencia/.test(t) ? 'Reserva' : /casa/.test(t) ? 'Casa' : /carro|moto/.test(t) ? 'Carro' : 'Meta';
  const quanto = valor ? ` de *R$ ${valor.toLocaleString('pt-BR')}*` : '';
  return [
    '🎯 *Isso é uma meta, não um gasto.* Não anotei nada.',
    '',
    `Quer criar a meta *${nome}*${quanto}?`,
    valor ? `Responda *criar meta ${nome.toLowerCase()} ${valor}* que eu crio.` : 'Responda *criar meta* com o nome e o valor, por exemplo *criar meta viagem 5000*.',
    '',
    `Ou abra as metas no app: ${SITE_URL}/guardar#metas`,
  ].join('\n');
}

const SUPORTE = [
  '🙋 Por aqui quem responde sou eu, o assistente.',
  '',
  'Para a equipe ver o seu caso, mande *uma mensagem começando com ajuda:*, por exemplo:',
  '*ajuda: paguei e não recebi o acesso*',
  '',
  'Eu registro na hora. Enquanto isso, veja se alguma opção do *menu* resolve.',
].join('\n');

/** null = não é uma destas (segue o caminho de sempre). */
export function intencao(texto: string): Intencao | null {
  const original = texto.trim();
  // pedido para a equipe: "ajuda: paguei e não recebi o acesso"
  const pedido = original.match(/^(?:ajuda|suporte|socorro|problema|reclamacao|reclamação)\s*:\s*(.{3,})$/i);
  if (pedido) {
    return {
      out: [txt('✅ *Registrei o seu pedido para a equipe.*\n\nSe for sobre pagamento, tenha à mão o comprovante da Cakto. Enquanto isso, mande *menu* para ver o que dá para fazer por aqui.')],
      evento: 'feedback:note:suporte',
      nota: pedido[1].trim().slice(0, 600),
    };
  }
  const t = corrigirJeito(semSaudacao(original));
  if (!t) return null;

  // acesso e pagamento do app: antes de qualquer número, para não virar gasto nem "não entendi"
  if (/(paguei com outro|outro e-?mail|e-?mail diferente|outro (numero|whatsapp|zap)|numero diferente|whatsapp diferente)/.test(t)) {
    return { out: [txt(TEXTO_BOT_OUTRO_ACESSO)], evento: 'feedback:note:suporte', nota: original.trim().slice(0, 600) };
  }
  if (/(nao recebi o acesso|nao chegou o (acesso|link)|paguei e nao liberou|comprei e nao entrou|pagamento nao (caiu|liberou|entrou)|sem acesso|nao consigo entrar|acesso nao (chegou|liberou|caiu))/.test(t)) {
    return { out: [txt(ACESSO), buttons('Próximo passo:', [['site:painel', '📲 Entrar no app'], ['gastos:sobra', '🎯 Quanto posso gastar']])], evento: 'feedback:note:suporte', nota: original.trim().slice(0, 600) };
  }
  if (/^(planos|precos|preco|valores|ver planos|quais os planos|quais sao os planos|quanto custa|quanto fica)$/.test(t) || (/^planos?\b/.test(t) && !/^(plano|meu plano|planos de)\b/.test(t) && !/\b(acao|divida|saida|orcamento)\b/.test(t))) {
    return { out: [txt(PLANOS)] };
  }
  if (/\b(como investir|onde investir|quero investir|investir dinheiro|me ensina a investir|comecar a investir)\b/.test(t)) {
    return { out: [txt(INVESTIR)] };
  }
  if (!/^(?:sim[, ]+)?(?:criar|cria|confirmo|confirma) (?:a )?meta\b/.test(t) && /\b(quero juntar|juntar dinheiro|juntar \d|pra viagem|para viagem|para a viagem|quero guardar|guardar para|guardar pra|meta de)\b/.test(t) && !/\b(gastei|paguei|comprei)\b/.test(t)) {
    return { out: [txt(textoMeta(t))] };
  }

  if (/\d/.test(t) && !/(assinar|plano|preco|valor|custa|investir|juntar|viagem|guardar)/.test(t)) return null; // tem valor: é gasto ou entrada, segue o caminho de sempre

  if (/^(quero |queria |vou |vim |como (eu )?|da pra |posso |pode |me ensina a |ensina a )?(anotar|registrar|lancar|controlar|marcar)( (os |meus |um |uma |o |as |minhas )?(gastos?|despesas?|compras?|gastar))?( do dia| do mes| de hoje)?$/.test(t)
    || /^(como (eu )?(anoto|registro|lanco|coloco|adiciono|ponho) (um |o |meu |os |meus )?(gasto|gastos|despesa|compra))$/.test(t)) {
    return { out: [txt(ANOTAR), buttons('Ou veja:', [['gastos:sobra', '🎯 Quanto posso gastar'], ['gastos:hoje', '🧾 Gastos de hoje'], ['site:painel', '📲 Abrir o app']])] };
  }
  if (/^(como (eu )?(anoto|registro|lanco|coloco|adiciono|ponho)|quero (anotar|registrar|lancar)|anotar|registrar) (uma |a |o |meu |minha )?(entrada|receita|salario|renda|ganho|dinheiro que entrou|pagamento que recebi)$/.test(t)) {
    return { out: [txt(ENTRADA)] };
  }
  if (/^(quero |queria |como (eu )?|posso )?(assinar|assino)( o| a)?( (plano|app|grana seria|assinatura))?( (mensal|anual))?( (do|da) grana seria)?$|quais (sao )?os planos|ver (os )?planos|planos (do|da) (app|grana seria)|^quanto custa( o (app|plano|grana seria))?$|qual (e )?o (preco|valor)|^(preco|valor)( do (app|plano|grana seria))?$|valor do (app|plano|grana seria)|como (eu )?(pago|compro) o (app|plano)|comprar o (app|plano)/.test(t) && !/(cancel|reembols|estorn)/.test(t)) {
    return { out: [txt(PLANOS)] };
  }
  if (/^(acabei de (assinar|pagar|comprar)|ja (assinei|paguei|comprei)|assinei|paguei (a assinatura|o plano|o app))( .*)?$/.test(t) || /quero ajuda para comecar|como (eu )?comeco|por onde (eu )?comeco|primeiros passos/.test(t)) {
    return { out: [txt(COMECAR)], painel: true };
  }
  if (/(cancel(ar|o|amento)? (a |minha |o |meu )?(assinatura|plano|conta|app)|quero cancelar|reembolso|estorno|devolver (o |meu )?dinheiro|desistir)/.test(t)) {
    return { out: [txt(CANCELAR)] };
  }
  if (/^(falar com (um |uma |o |a )?(atendente|humano|pessoa|alguem|suporte|equipe|dono)|atendente|atendimento|suporte|sac|ajuda humana|quero falar com (alguem|uma pessoa)|tem alguem ai)$/.test(t)) {
    return { out: [txt(SUPORTE)] };
  }
  return null;
}
