// Frases do dia a dia que antes caíam no "Não entendi": cada uma ganha uma resposta que faz alguma coisa.
// Puro (sem banco): devolve a resposta e, quando for o caso, um evento para o painel do dono (/admin).

import type { Outgoing } from './meta.js';
import { buttons, txt } from './hubcore.js';
import { SITE_URL } from './site.js';
import { CHECKOUT_ANUAL, CHECKOUT_MENSAL, PRECO_ANUAL, PRECO_MENSAL } from '../../src/config.js';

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
  'Depois do pagamento, o seu acesso chega aqui no WhatsApp em poucos minutos. Use o mesmo número na compra.',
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
  const t = semSaudacao(original);
  if (!t) return null;
  if (/\d/.test(t) && !/(assinar|plano|preco|valor|custa)/.test(t)) return null; // tem valor: é gasto ou entrada, segue o caminho de sempre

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
