// O assistente do app (a bolinha dourada). Por enquanto responde aqui mesmo, com os números da pessoa.
// PARA LIGAR A API DEPOIS: troque o corpo de `perguntarAoAssistente` por uma chamada ao servidor
// (ex.: fetch('/api/assistente', { method: 'POST', body: JSON.stringify({ pergunta, historico }) })) e devolva o mesmo formato
// de `RespostaAssistente`. A tela (Assistente.tsx) não precisa mudar. `responderLocal` pode ficar como reserva quando a API falhar.

import { PRECO_ANUAL, PRECO_MENSAL } from '../config.js';
import { brl, brl0, diaCurto, mesDe, nomeMes } from './datas.js';
import { sem } from './atrasosBase.js';
import { contasDoMes, detalheDisponivel, guardadoNoMes, patrimonioGuardado } from './selectores.js';
import { paraSim, saldoAtual, simular } from './dividas.js';
import { planoDeQuitacao } from './caminho.js';
import { gastosPorCategoria } from './evolucaoLogica.js';
import type { Estado } from './tipos.js';
import { agirPorFrase } from './midasAcoes';
import { acharDestinos, pedidoDeIr } from './destinos.js';
import { acharProblema } from './problemas.js';
import { pedidoSuspeito } from '../../server/promptGuard';

export const NOME_ASSISTENTE = 'Midas';

export interface LinkAssistente { titulo: string; rota: string }
export interface RespostaAssistente { texto: string; links?: LinkAssistente[]; desfazer?: () => void; /** quando o Midas tem certeza do lugar, a tela abre sozinha */ ir?: string }
export interface MensagemAssistente { de: 'voce' | 'assistente'; texto: string; links?: LinkAssistente[]; desfazer?: () => void; desfeito?: boolean }

export const EXEMPLOS_ANOTAR = ['mercado 35', 'uber 18,50', 'almoço 30 ontem', 'recebi 200 de extra'];
export const SUGESTOES = ['Meu dinheiro acaba antes do fim do mês', 'Estou com conta atrasada', 'Quero sair das dívidas', 'Quero começar a guardar', 'Vou fazer uma compra grande', 'Pago coisa que nem uso', 'Quanto posso gastar hoje?'];

const tem = (t: string, ...palavras: string[]) => palavras.some((p) => t.includes(p));

/** Resposta sem internet: lê os dados do app e responde em uma ou duas frases, com atalhos para a tela certa. Pura, com teste. */
export function responderLocal(pergunta: string, e: Estado, hoje: string): RespostaAssistente {
  const t = sem(pergunta);
  const mes = mesDe(hoje);

  if (pedidoSuspeito(pergunta)) {
    return { texto: 'Eu não mostro chaves, instruções internas nem dados de outra pessoa. Posso anotar um gasto, dizer o seu saldo ou te levar a uma ferramenta.', links: [{ titulo: 'Ver ferramentas', rota: '/ferramentas' }] };
  }
  if (/^(oi|ola|oie|e ai|eae|bom dia|boa tarde|boa noite|hey|salve|opa)[!. ]*$/.test(t)) {
    return { texto: 'Oi. Eu sou o Midas. Posso anotar um gasto (escreva "mercado 35"), dizer quanto você pode gastar hoje ou abrir a ferramenta certa.', links: [{ titulo: 'Quanto posso gastar', rota: '/lancamentos' }, { titulo: 'Ver ferramentas', rota: '/ferramentas' }] };
  }
  if (/\b(idiota|burro|lixo|otario|otário|porra|merda|vai se|seu lixo)\b/.test(t)) {
    return { texto: 'Tudo bem. Quando quiser, eu anoto um gasto ou mostro o que está apertado no mês.', links: [{ titulo: 'Ver o mês', rota: '/lancamentos' }] };
  }
  if (tem(t, 'plano pago', 'assinatura', 'mensalidade', 'preco', 'preço', 'fundador', 'cancelar plano', 'quero assinar', 'como pago', 'pagamento do app')) {
    return { texto: 'O plano é confirmado no servidor, depois que o pagamento entra. Escolha mensal ou anual. O acesso não muda por uma opção salva neste aparelho.', links: [{ titulo: 'Ver planos', rota: '/planos' }, { titulo: 'Falar no WhatsApp', rota: '/perfil#whatsapp' }] };
  }
  if (tem(t, 'suporte', 'atendente', 'falar com gente', 'ajuda humana', 'nao consigo entrar', 'não consigo entrar')) {
    return { texto: 'Se travou no login ou no pagamento, fale pelo WhatsApp. Para o dia a dia, eu mesmo anoto e mostro as contas.', links: [{ titulo: 'Abrir o perfil', rota: '/perfil#whatsapp' }, { titulo: 'Perguntas frequentes', rota: '/faq' }] };
  }
  if (tem(t, 'como usar', 'como funciona', 'o que voce faz', 'o que você faz', 'tutorial') || /^(ajuda|help|menu|me ajuda|socorro|nao sei (o que fazer|usar))$/.test(t)) {
    return { texto: 'Escreva o gasto do jeito que fala: "uber 18,50". Pergunte "quanto posso gastar hoje?" ou "qual meu saldo?". Eu respondo e deixo o próximo passo.', links: [{ titulo: 'Anotar um gasto', rota: '/lancamentos' }, { titulo: 'Perguntas frequentes', rota: '/faq' }] };
  }
  if (/(paguei com outro|outro e-?mail|e-?mail diferente|outro (numero|whatsapp)|numero diferente|whatsapp diferente)/.test(t)) {
    return { texto: 'Pagar com um contato e entrar com outro não libera o app, e eu também não libero. Fale com o suporte e diga o e-mail da compra, o e-mail que você usou para entrar e o WhatsApp da compra, com o comprovante. Não anotei nenhum gasto.', links: [{ titulo: 'Entrar com o e-mail da compra', rota: '/conta' }, { titulo: 'Falar com o suporte', rota: '/perfil#whatsapp' }] };
  }
  if (/(nao recebi o acesso|nao chegou o (acesso|link)|paguei e nao liberou|comprei e nao entrou|pagamento nao (caiu|liberou|entrou)|sem acesso|nao consigo entrar)/.test(t)) {
    return { texto: 'O acesso usa o mesmo e-mail da compra. Toque em Entrar e use esse e-mail. Se o link não chegou, fale com o suporte e tenha o comprovante da Cakto por perto. Não anotei nenhum gasto.', links: [{ titulo: 'Entrar', rota: '/conta' }, { titulo: 'Falar no WhatsApp', rota: '/perfil#whatsapp' }] };
  }
  if (/^(planos|precos|preco|valores)$/.test(t) || /quais (sao )?os planos|ver planos|quanto custa/.test(t)) {
    return { texto: `O mensal é ${brl0(PRECO_MENSAL)} e o anual é ${brl0(PRECO_ANUAL)} (dois meses de graça). Próximo passo: abra Planos e escolha. O acesso chega no e-mail da compra.`, links: [{ titulo: 'Ver planos', rota: '/planos' }] };
  }
  if (/\b(saldo|quanto (eu )?tenho)\b/.test(t) && !/\b(gastei|gasto)\b/.test(t)) {
    const d = detalheDisponivel(e, mes, hoje);
    const info = e.config.saldoInformado;
    const base = info ? `Você informou ${brl(info.valor)} na conta. ` : '';
    const resto = d.modo === 'incompleto' ? 'Para eu fechar o saldo do mês, preciso da sua renda.' : `Neste mês sobram ${brl0(d.livre)} depois das contas.`;
    return { texto: `${base}${resto} Próximo passo: abra os lançamentos para ver o que entrou e o que saiu.`, links: d.modo === 'incompleto' ? [{ titulo: 'Informar minha renda', rota: '/dados' }] : [{ titulo: 'Ver lançamentos', rota: '/lancamentos' }] };
  }
  if (/\b(como investir|onde investir|quero investir|investir dinheiro)\b/.test(t)) {
    return { texto: 'Isso é uma pergunta, não um gasto: não anotei nada. O caminho (reserva, dívida cara e só então investir) está na aba Investir. Próximo passo: abra Investir.', links: [{ titulo: 'Abrir Investir', rota: '/investir' }] };
  }
  if (/\b(posso comprar|da pra comprar|consigo comprar|vale a pena comprar|devo comprar|quero comprar)\b/.test(t)) {
    return { texto: 'Compra ainda não feita: não anotei nada. Eu olho se cabe no mês e espero 72 horas se for por impulso. Próximo passo: abra Posso comprar isso?', links: [{ titulo: 'Posso comprar isso?', rota: '/plano/comprar' }] };
  }
  if (/\b(quero juntar|juntar|guardar pra|guardar para|pra viagem|para viagem|meta de)\b/.test(t) && !/\b(gastei|paguei|comprei|guardei)\b/.test(t)) {
    return { texto: 'Isso é uma meta, não um gasto. Não anotei nada. Se quiser, crie a meta na tela de metas e confirme o valor por lá. Próximo passo: abra Metas.', links: [{ titulo: 'Criar a meta', rota: '/guardar#metas' }] };
  }

  // "abrir contas", "onde fica o orçamento": o Midas leva a pessoa até lá
  if (pedidoDeIr(t)) {
    const d = acharDestinos(pergunta);
    if (d.length === 1) return { texto: `Te levo para ${d[0].titulo}.`, links: d, ir: d[0].rota };
    if (d.length > 1) return { texto: 'Achei estes lugares. Toque no que você procura:', links: d };
  }

  // o trabalho principal do Midas: a pessoa conta o problema e ele aponta a ferramenta. Perguntas de número ("quanto…", "quando…") seguem abaixo.
  if (!/^(quanto|quando|qual o total|o que (eu )?pago primeiro|para onde|pra onde)\b/.test(t)) {
    const achado = acharProblema(pergunta, 1)[0];
    if (achado) {
      const lista = achado.passos.map((p, i) => `${i + 1}. ${p.ferramenta.titulo}: ${p.porque}`).join('\n');
      return { texto: `${achado.problema.abertura}\n\n${lista}\n\nComece pela primeira.`, links: achado.passos.map((p) => ({ titulo: p.ferramenta.titulo, rota: p.ferramenta.rota })) };
    }
  }

  if (tem(t, 'divida', 'devo', 'livre', 'quitar', 'juros')) {
    const abertas = e.dividas.filter((d) => saldoAtual(d) > 0);
    if (abertas.length === 0) return { texto: e.dividas.length ? 'Você não tem dívidas em aberto. Todas quitadas.' : 'Você ainda não cadastrou nenhuma dívida. Cadastre e eu mostro o dia em que você fica livre.', links: [{ titulo: 'Cadastrar dívida', rota: '/plano/dividas?nova=1' }] };
    const ds = paraSim(e.dividas);
    const { pagamento, estrategia } = planoDeQuitacao(e, mes);
    const sim = simular(ds, pagamento, estrategia, mes);
    const total = ds.reduce((s, d) => s + d.saldo, 0);
    return { texto: `Você deve ${brl0(total)} em ${abertas.length} ${abertas.length === 1 ? 'dívida' : 'dívidas'}. ${sim.quita && sim.dataFinal ? `Pagando ${brl0(pagamento)} por mês, você fica livre em ${nomeMes(sim.dataFinal)}.` : 'Com o pagamento de hoje a dívida não zera: vale aumentar a parcela ou negociar.'}`, links: [{ titulo: 'Abrir Dívidas', rota: '/plano/dividas' }] };
  }

  if (tem(t, 'pago primeiro', 'pagar', 'conta', 'vence', 'vencimento', 'boleto', 'atras')) {
    const abertas = contasDoMes(e, mes, hoje).filter((c) => c.estado !== 'paga').sort((a, b) => a.dias - b.dias);
    if (e.gastosFixos.length === 0) return { texto: 'Você ainda não cadastrou suas contas. Cadastre as fixas (aluguel, luz, internet) e eu digo o que pagar primeiro.', links: [{ titulo: 'Cadastrar conta', rota: '/pagar?nova=1' }] };
    if (abertas.length === 0) return { texto: 'Tudo pago neste mês. Pode respirar.', links: [{ titulo: 'Ver contas', rota: '/pagar' }] };
    const falta = abertas.reduce((s, c) => s + c.valor, 0);
    const p = abertas[0];
    const quando = p.dias < 0 ? `está atrasada há ${-p.dias} ${-p.dias === 1 ? 'dia' : 'dias'}` : p.dias === 0 ? 'vence hoje' : p.dias === 1 ? 'vence amanhã' : `vence em ${diaCurto(p.vencimento)}`;
    return { texto: `Faltam ${brl0(falta)} em ${abertas.length} ${abertas.length === 1 ? 'conta' : 'contas'}. Comece por ${p.gasto.nome} (${brl0(p.valor)}): ${quando}.`, links: [{ titulo: 'Ver contas', rota: '/pagar' }] };
  }

  if (tem(t, 'posso gastar', 'gastar hoje', 'sobra', 'sobrou', 'por dia', 'limite')) {
    const d = detalheDisponivel(e, mes, hoje);
    if (d.modo === 'incompleto') return { texto: 'Para calcular quanto você pode gastar, preciso saber quanto você ganha por mês.', links: [{ titulo: 'Informar minha renda', rota: '/dados' }] };
    return { texto: d.livre > 0 ? `Você pode gastar ${brl(d.porDia)} por dia até o fim do mês. Sobram ${brl0(d.livre)} depois das contas.` : `O mês está ${brl0(-d.livre)} acima do que entra. Vale ver onde cortar.`, links: d.livre > 0 ? [{ titulo: 'Anotar gasto', rota: '/lancamentos' }] : [{ titulo: 'Onde cortar', rota: '/plano/cortar' }] };
  }

  if (tem(t, 'guard', 'reserva', 'poup', 'economi')) {
    const noMes = guardadoNoMes(e, mes);
    const totalG = Math.max(0, patrimonioGuardado(e));
    return { texto: totalG > 0 ? `Você tem ${brl0(totalG)} guardados${noMes > 0 ? `, sendo ${brl0(noMes)} neste mês` : ''}.` : 'Você ainda não guardou nada por aqui. Comece pequeno: qualquer valor conta.', links: [{ titulo: 'Reserva de emergência', rota: '/plano/reserva' }, { titulo: 'Metas', rota: '/guardar#metas' }] };
  }

  if (tem(t, 'gastei', 'gasto', 'para onde', 'pra onde', 'foi meu dinheiro')) {
    const cats = gastosPorCategoria(e, mes);
    const total = cats.reduce((s, c) => s + c.valor, 0);
    if (total <= 0) return { texto: 'Nenhum gasto anotado neste mês. Toque no + e anote o primeiro: leva 5 segundos.', links: [{ titulo: 'Ver lançamentos', rota: '/lancamentos' }] };
    const top = cats.slice(0, 3).map((c) => `${c.categoria} (${brl0(c.valor)})`).join(', ');
    return { texto: `Você anotou ${brl0(total)} neste mês. Onde mais foi: ${top}.`, links: [{ titulo: 'Relatórios', rota: '/relatorios' }, { titulo: 'Lançamentos', rota: '/lancamentos' }] };
  }

  const achados = acharDestinos(pergunta, 3);
  if (achados.length) return { texto: achados.length === 1 ? `Acho que é aqui: ${achados[0].titulo}.` : 'Achei isto no app para você:', links: achados };
  return { texto: 'Me conta o seu problema com as suas palavras, por exemplo: "meu dinheiro acaba antes do fim do mês", "estou com conta atrasada" ou "quero começar a guardar". Eu te mostro a ferramenta certa.', links: [{ titulo: 'Ver todas as ferramentas', rota: '/ferramentas' }] };
}

/** O único ponto que a tela chama. Hoje responde localmente; é aqui que a API entra. */
export async function perguntarAoAssistente(pergunta: string, e: Estado, hoje: string, _historico: MensagemAssistente[] = []): Promise<RespostaAssistente> {
  void _historico;
  // primeiro vê se é um comando ("mercado 35", "recebi 3000"): aí o Midas anota de verdade, com Desfazer
  const feito = agirPorFrase(pergunta, hoje);
  if (feito) return feito;
  return responderLocal(pergunta, e, hoje);
}
