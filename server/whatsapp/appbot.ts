// O bot enxerga o app novo (src/gs): contas fixas e dívidas que a pessoa cadastrou no site.
//  "contas" · "dívidas" · "paguei o aluguel" · "paguei 450 no rotativo"
// Tudo aqui é puro: recebe o perfil (texto por chave) e devolve a resposta e o perfil novo.
// Nada de banco nem de navegador, pra testar fácil. A gravação fica com api/whatsapp.ts.

import type { StateSnapshot } from '../account/db.js';
import { migrar } from '../../src/gs/migracao.js';
import { arred, brl, brl0, mesCurto, mesDe, somaMes, mesAtual, novoId } from '../../src/gs/datas.js';
import { contasDoMes, faltaPagar, totalFixos } from '../../src/gs/selectores.js';
import { ordenar, paraSim, saldoAtual, simular } from '../../src/gs/dividas.js';
import type { Estado, GastoFixo } from '../../src/gs/tipos.js';
import { detalheDisponivel } from '../../src/gs/selectores.js';
import { mesclarDoServidor, type EntradaServidor } from '../../src/gs/mesclar.js';
import { aplicarCompra } from '../../src/gs/cartaoLogica.js';
import { resumoDaSemana } from '../../src/gs/insights.js';
import { LOJAS, classificar, resumoOnline, usoDoLimite } from '../../src/gs/comprasOnline.js';

export const APP_KEY = 'grana-seria:v1';

export type ComandoApp = { kind: 'semana' } | { kind: 'contas' } | { kind: 'dividas' } | { kind: 'pode' } | { kind: 'comprar'; item: string; valor: number } | { kind: 'pagou'; alvo: string; valor: number | null } | { kind: 'novaConta'; nome: string; valor: number | null; dia: number | null } | { kind: 'online'; loja?: string } | { kind: 'limiteOnline'; valor: number | null } | { kind: 'criarMeta'; nome: string; valor: number | null } | { kind: 'cartao'; item: string; valor: number; parcelas: number };

const sem = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[!?.,]+$/g, '').replace(/\s+/g, ' ').trim();
const FILLER = new Set(['de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'o', 'a', 'os', 'as', 'meu', 'minha', 'r$', 'reais', 'real', 'pro', 'pra', 'para', 'um', 'uma']);

/** Primeiro número da frase: "450", "1.500", "1500,50", "R$ 450". */
function achaValor(t: string): { valor: number; resto: string } | null {
  const m = t.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?:\s*(?:reais|real))?/);
  if (!m) return null;
  const valor = Number(m[1].replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  if (!Number.isFinite(valor) || valor <= 0) return null;
  return { valor, resto: (t.slice(0, m.index) + ' ' + t.slice((m.index ?? 0) + m[0].length)).replace(/\s+/g, ' ').trim() };
}

const UNID: Record<string, number> = { zero: 0, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
/** Áudio: "oitocentos reais, dia cinco" vira "800 reais, dia 5" (o texto já vem sem acento e em minúsculas). */
function numerosPorExtenso(t: string): string {
  const w = t.split(' ');
  const out: string[] = [];
  for (let i = 0; i < w.length; i++) {
    if (!(w[i] in UNID) && w[i] !== 'mil' && w[i] !== 'primeiro') { out.push(w[i]); continue; }
    if (w[i] === 'primeiro') { out.push('1'); continue; }
    let total = 0; let atual = 0; let j = i;
    for (; j < w.length; j++) {
      const x = w[j];
      if (x in UNID) atual += UNID[x];
      else if (x === 'mil') { total += (atual || 1) * 1000; atual = 0; }
      else if (x === 'e' && j + 1 < w.length && (w[j + 1] in UNID || w[j + 1] === 'mil')) continue;
      else break;
    }
    out.push(String(total + atual));
    i = j - 1;
  }
  return out.join(' ');
}

const PALAVRAS_CONTA = new Set(['vence', 'vencimento', 'vencendo', 'todo', 'todos', 'mes', 'mensal', 'por', 'fixa', 'conta', 'despesa', 'nova', 'cadastrar', 'adicionar', 'criar', 'incluir', 'registrar', 'valor']);

/** "nova conta aluguel 800 dia 5", "cadastrar conta de luz 150 vence dia 10", "conta da academia 99 dia 8".
    Sem o verbo ("conta de luz 150"), só vale se vier o dia: senão continua sendo um gasto comum. */
function novaContaDe(texto: string): ComandoApp | null {
  const t = sem(texto);
  const m = t.match(/^(?:(?:nova|cadastrar|cadastra|adicionar|adiciona|incluir|inclui|criar|cria|registrar|registra) (?:uma |a |minha )?(?:conta fixa|conta|despesa fixa)|conta fixa|conta (?:de|do|da))\s*(.*)$/);
  if (!m) return null;
  const explicito = !/^conta (de|do|da)\b/.test(t);
  let resto = numerosPorExtenso(m[1].replace(/[;:!?]+/g, ' ').replace(/[,.](?!\d)/g, ' ').replace(/\s+/g, ' ').trim());
  let dia: number | null = null;
  const d = resto.match(/(?:\b(?:vence|vencimento|vencendo|todo|todos os|no)\s+)?\bdia\s+(\d{1,2})\b/);
  if (d) { dia = Number(d[1]); resto = resto.replace(d[0], ' '); }
  const v = achaValor(resto);
  if (!explicito && (dia === null || !v)) return null;
  const original = new Map(texto.split(/\s+/).map((w) => [sem(w), w.replace(/[!?.,]+$/g, '')] as const));
  const nome = (v ? v.resto : resto).split(' ').filter((w) => w && !FILLER.has(w) && !PALAVRAS_CONTA.has(w)).map((w) => original.get(w) ?? w).join(' ').trim();
  const bonito = nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : '';
  return { kind: 'novaConta', nome: bonito, valor: v?.valor ?? null, dia };
}


/** "uber 20 no cartão", "tv 1200 em 6x no cartão de crédito", "mercado 80 no crédito". Só gasto novo: nunca "paguei a fatura" nem "cartão 4500" (dívida). */
export function compraNoCartao(texto: string): ComandoApp | null {
  let t = sem(texto);
  if (/^(paguei|pago|pagar|quitei|pagamos|limite|cartao|fatura|meu cartao|nova divida|divida)\b/.test(t)) return null;
  if (!/\b(?:no|pelo|com|na|via|em)\s+(?:o\s+|meu\s+)?(?:cartao|credito)\b/.test(t) && !/\bcartao de credito\b/.test(t)) return null;
  let parcelas = 1;
  const px = t.match(/\b(?:em\s+)?(\d{1,2})\s*(?:x|vezes|parcelas)\b/);
  if (px) { parcelas = Number(px[1]); t = t.replace(px[0], ' '); }
  if (!(parcelas >= 1 && parcelas <= 48)) return null;
  const v = achaValor(t);
  if (!v) return null;
  const item = v.resto.split(' ').filter((w) => w && !FILLER.has(w) && !['cartao', 'credito', 'via', 'pelo', 'com', 'de', 'parcelado', 'parcelei', 'passei', 'comprei', 'gastei'].includes(w)).join(' ');
  const original = new Map(texto.split(/\s+/).map((w) => [sem(w), w.replace(/[!?.,]+$/g, '')] as const));
  const nome = item.split(' ').map((w) => original.get(w) ?? w).join(' ').trim();
  return { kind: 'cartao', item: nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : 'Compra no cartão', valor: v.valor, parcelas };
}

export function comandoApp(texto: string): ComandoApp | null {
  const t = sem(texto);
  const nc = novaContaDe(texto);
  if (nc) return nc;
  // "resumo da semana", "como foi minha semana"
  if (/^(?:meu |o )?(?:resumo|balanco|relatorio)(?: semanal| da semana| dessa semana| desta semana| da minha semana)$|^como (?:foi|ta|esta) (?:a |minha )?(?:minha )?semana$|^(?:minha )?semana$|^resumo semanal$/.test(t)) return { kind: 'semana' };
  // "limite online 300", "meu limite de compras online é 300"
  const lim = t.match(/^(?:meu |definir |colocar |mudar |novo )?(?:limite|teto) (?:de |para |das |nas )?(?:compras )?online(?: (?:de|em|para|e|eh|ser|fica|ficar))? ?(.*)$/);
  if (lim) return { kind: 'limiteOnline', valor: achaValor(lim[1])?.valor ?? null };
  // "compras online", "quanto gastei online", "quanto gastei na shopee"
  if (/^(?:minhas |meus |ver |resumo (?:das |de |dos )?|total (?:das |de |dos )?)?(?:compras|gastos) (?:online|na internet|em lojas online|de internet)$/.test(t) || /^quanto (?:eu )?(?:ja )?(?:gastei|gasto|gastamos) (?:(?:em|com|nas?|nos?) )?(?:compras |gastos )?(?:online|internet|lojas online|na internet)$/.test(t)) return { kind: 'online' };
  const qLoja = t.match(/^quanto (?:eu )?(?:ja )?(?:gastei|gasto|gastamos) (?:em|com|nas?|nos?|la nas?|la nos?) (.+?)(?: este mes| esse mes| no mes)?$/);
  if (qLoja) { const achada = LOJAS.find(([, re]) => re.test(qLoja[1])); if (achada) return { kind: 'online', loja: achada[0] }; }
  if (/^(contas|minhas contas|contas fixas|contas do mes|o que vence|o que vence essa semana|o que vence hoje|o que falta pagar|calendario|calendario de contas|o que (eu )?pago primeiro|o que pagar primeiro|quais contas faltam|quais contas vencem|contas a vencer|contas que vencem|que contas faltam|o que (eu )?tenho (que|pra) pagar|contas a pagar|contas atrasadas|o que ta atrasado|o que esta atrasado|proximas contas|proximos vencimentos|tenho (alguma )?contas? atrasadas?|tem (alguma )?conta (pra|para) pagar( hoje)?|vence (algo|alguma coisa|alguma conta) hoje|o que vence hoje|minhas contas do mes|boletos|meus boletos)$/.test(t)) return { kind: 'contas' };
  if (/^(quanto (eu )?(ainda )?posso gastar( hoje| por dia| esse mes| este mes| nesse mes| ate o fim do mes)?|(eu )?posso gastar quanto( hoje)?|quanto (ainda )?(da|dá) pra gastar( hoje)?|quanto (ainda )?sobra( pra gastar)?( hoje)?|quanto (ainda )?(tenho|resta) (pra|para) gastar( hoje)?|pode gastar|posso gastar|quanto posso|limite (de )?hoje|meu limite|orcamento|meu orcamento|quanto ainda posso gastar neste mes|(to|tou|estou|eu to|eu estou) (sem dinheiro|sem grana|duro|dura|liso|lisa|quebrado|quebrada|apertado|apertada|no vermelho)|da pra gastar( hoje)?|tenho quanto pra gastar( hoje)?)$/.test(t)) return { kind: 'pode' };
  const compra = t.match(/^(?:sera que )?(?:eu )?(?:posso|da pra|consigo|devo|vale a pena|cabe) (?:comprar|gastar|pegar|parcelar)? ?(.*)$/);
  if (compra) {
    const v = achaValor(compra[1]);
    if (v) {
      const item = v.resto.split(' ').filter((w) => w && !FILLER.has(w) && !['por', 'com', 'esse', 'essa', 'isso'].includes(w)).join(' ');
      // devolve as palavras como a pessoa escreveu (com acento): "tênis", não "tenis"
      const original = new Map(texto.split(/\s+/).map((w) => [sem(w), w.replace(/[!?.,]+$/g, '')] as const));
      const bonito = item.split(' ').map((w) => original.get(w) ?? w).join(' ');
      return { kind: 'comprar', item: bonito || 'isso', valor: v.valor };
    }
  }
  if (/^(dividas|minhas dividas|quanto devo|quanto eu devo|o que eu devo|situacao das dividas|quando (eu )?fico livre( das dividas| das minhas dividas| de tudo)?|quando (eu )?saio das dividas|quando (eu )?quito( tudo| as dividas)?|minha divida|ver dividas|como estao (as |minhas )?dividas)$/.test(t)) return { kind: 'dividas' };
  const meta = t.match(/^(?:sim[, ]+)?(?:criar|cria|confirmo|confirma) (?:a )?meta\s+(.+)$/);
  if (meta) {
    const corpo = numerosPorExtenso(meta[1]);
    const v = achaValor(corpo);
    const original = new Map(texto.split(/\s+/).map((w) => [sem(w), w.replace(/[!?.,]+$/g, '')] as const));
    const bruto = (v ? v.resto : corpo).split(' ').filter((w) => w && !FILLER.has(w) && w !== 'de' && w !== 'da' && w !== 'do');
    const nome = bruto.map((w) => original.get(w) ?? w).join(' ').trim();
    const bonito = nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : '';
    return { kind: 'criarMeta', nome: bonito || 'Meta', valor: v?.valor ?? null };
  }
  // "mercado 80 no cartão", "tv 1200 em 6x no cartão": entra na fatura do cartão cadastrado no app (sem cartão, segue como gasto comum)
  const cartao = compraNoCartao(texto);
  if (cartao) return cartao;
  const m = t.match(/^(?:paguei|pago|quitei|pagamos)\s+(.+)$/);
  if (!m) return null;
  // "paguei e não liberou" é suporte do app, não uma conta
  if (/\b(acesso|liberou|assinatura|o app|o plano)\b/.test(m[1])) return null;
  if (/\b(outro e-?mail|e-?mail diferente|outro numero|numero diferente|outro whatsapp)\b/.test(m[1])) return null;
  const v = achaValor(m[1]);
  const resto = (v ? v.resto : m[1]).split(' ').filter((w) => w && !FILLER.has(w)).join(' ');
  if (resto.length < 3) return null; // "paguei 35" sem dizer o quê: continua sendo gasto
  return { kind: 'pagou', alvo: resto, valor: v?.valor ?? null };
}

export function lerApp(perfil: StateSnapshot): Estado | null {
  const bruto = perfil[APP_KEY];
  if (typeof bruto !== 'string') return null;
  try {
    const e = migrar(JSON.parse(bruto));
    return e.gastosFixos.length > 0 || e.dividas.length > 0 ? e : null;
  } catch {
    return null;
  }
}

export const hojeBRT = (agora: Date) => new Date(agora.getTime() - 3 * 3600_000).toISOString().slice(0, 10);

const combina = (nome: string, alvo: string) => {
  const n = sem(nome);
  return n.length >= 3 && (n.includes(alvo) || alvo.includes(n) || alvo.split(' ').every((p) => n.includes(p)));
};
/** "luz" também acha a conta pela categoria (nome "Enel", categoria Luz). */
const CONTA_FIXA = /\b(luz|energia|eletric|agua|internet|wifi|aluguel|condominio|iptu|gas)\b/;

export interface RespostaApp {
  reply: string;
  perfil?: StateSnapshot; // quando mudou algo
}

const ICONE = { paga: '✅', atrasada: '🔴', 'vence-logo': '🟡', 'em-dia': '⚪' } as const;
const dia = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function listaContas(e: Estado, agora: Date): string {
  const hoje = hojeBRT(agora);
  const mes = mesDe(hoje);
  const cs = contasDoMes(e, mes, hoje);
  if (cs.length === 0) return '📅 Você ainda não cadastrou contas fixas. Mande, por exemplo, *nova conta aluguel 800 dia 5* e eu cadastro. Eu passo a te avisar por aqui.';
  const linhas = cs.map((c) => `${ICONE[c.estado]} *${c.gasto.nome}* · ${brl(c.valor)} · ${c.estado === 'paga' ? 'paga' : c.estado === 'atrasada' ? `venceu dia ${dia(c.vencimento)}` : `vence dia ${dia(c.vencimento)}`}`);
  const falta = faltaPagar(e, mes);
  return [`📅 *Contas de ${mesCurto(mes)}*`, ...linhas, '', falta > 0 ? `Falta pagar *${brl(falta)}* de ${brl(totalFixos(e, mes))}.` : '🎉 Tudo pago este mês.', falta > 0 ? 'Pagou uma? Mande, por exemplo, *paguei o aluguel*.' : '', 'Cadastrar outra? Mande *nova conta luz 150 dia 10* (pode ser por áudio).'].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
}

function listaDividas(e: Estado): string {
  const abertas = e.dividas.filter((d) => saldoAtual(d) > 0);
  if (abertas.length === 0) return e.dividas.length ? '🎉 Você não tem nenhuma dívida em aberto. Quando surgir uma, cadastre no site em *Quitar dívidas*.' : '💳 Você ainda não cadastrou dívidas. Cadastre no site em *Quitar dívidas* (mande *painel* pra abrir) e eu acompanho por aqui.';
  const sim = paraSim(e.dividas);
  const plano = e.planoDividas;
  const res = plano ? simular(sim, plano.pagamentoMensal, plano.estrategia) : null;
  const ord = ordenar(sim, plano?.estrategia ?? 'maior-juro').map((d) => d.id);
  const linhas = [...abertas].sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)).map((d, i) => {
    const q = res?.quitaEm[d.id];
    return `${i + 1}ª *${d.nome}* · ${brl(saldoAtual(d))}${d.jurosMensal > 0 ? ` · ${String(d.jurosMensal).replace('.', ',')}% ao mês` : ''}${q ? ` · quita ${mesCurto(somaMes(mesAtual(), q))}` : ''}`;
  });
  const total = abertas.reduce((t, d) => t + saldoAtual(d), 0);
  return [`💳 *Suas dívidas:* ${brl(total)} no total`, ...linhas, '', res?.quita && !res.insuficiente && res.dataFinal ? `Pelo seu plano (${brl0(plano!.pagamentoMensal)} por mês), você fica livre em *${mesCurto(res.dataFinal)}*.` : res?.insuficiente ? '⚠️ O valor do plano não cobre os juros: a dívida está crescendo. Abra o site em *Quitar dívidas* pra ajustar.' : '', 'Pagou? Mande, por exemplo, *paguei 450 no rotativo*.'].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
}

function comPagamentoDeConta(e: Estado, id: string, mes: string, valor: number, pagoEm: string): Estado {
  return { ...e, gastosFixos: e.gastosFixos.map((g) => (g.id === id ? { ...g, pagamentos: { ...g.pagamentos, [mes]: { valorPago: arred(valor), pagoEm } } } : g)) };
}
function comPagamentoDeDivida(e: Estado, id: string, valor: number, data: string): Estado {
  return { ...e, dividas: e.dividas.map((d) => (d.id === id ? { ...d, pagamentos: [...d.pagamentos, { data, valor: arred(valor) }] } : d)) };
}
const guardar = (perfil: StateSnapshot, e: Estado): StateSnapshot => ({ ...perfil, [APP_KEY]: JSON.stringify(e) });

const AJUDA_NOVA_CONTA = 'Pra cadastrar uma conta fixa, mande assim:\n• *nova conta aluguel 800 dia 5*\n• *nova conta internet 100 dia 15*\nÉ o nome, o valor e o dia do vencimento. Se preferir, grave um *áudio* falando isso.';
const CATEGORIA_DA_CONTA: [RegExp, GastoFixo['categoria']][] = [[/alug/, 'Aluguel'], [/luz|energia|eletric/, 'Luz'], [/agua|saneamento/, 'Água'], [/internet|wifi|wi-fi|fibra/, 'Internet'], [/carro|moto|ipva|seguro auto/, 'Carro'], [/financ/, 'Financiamento'], [/cartao|fatura/, 'Cartão']];

function criarConta(cmd: Extract<ComandoApp, { kind: 'novaConta' }>, perfil: StateSnapshot, agora: Date): RespostaApp {
  const falta: string[] = [];
  if (!cmd.nome) falta.push('o *nome* da conta');
  if (cmd.valor === null) falta.push('o *valor*');
  if (cmd.dia === null) falta.push('o *dia do vencimento*');
  if (falta.length) return { reply: `Faltou ${falta.join(', ')}. 🙂\n\n${AJUDA_NOVA_CONTA}` };
  const nome = cmd.nome.slice(0, 60);
  const valor = arred(cmd.valor as number);
  const dia = Math.round(cmd.dia as number);
  if (!(valor > 0 && valor <= 1_000_000)) return { reply: `Esse valor não parece certo. 🤔\n\n${AJUDA_NOVA_CONTA}` };
  if (!(dia >= 1 && dia <= 31)) return { reply: `O dia do vencimento tem que ser de 1 a 31. 🙂\n\n${AJUDA_NOVA_CONTA}` };
  const e = estadoDoPerfil(perfil);
  const igual = e.gastosFixos.find((g) => sem(g.nome) === sem(nome));
  if (igual) return { reply: `Você já tem a conta *${igual.nome}* (${brl(igual.valor)}, vence dia ${igual.diaVencimento}). Pra mudar o valor ou o dia, edite no site em *Meu mês* (mande *painel* pra abrir).` };
  if (e.gastosFixos.length >= 60) return { reply: 'Você já tem 60 contas fixas cadastradas, que é o limite. Apague alguma no site em *Meu mês* pra colocar outra.' };
  const categoria = CATEGORIA_DA_CONTA.find(([re]) => re.test(sem(nome)))?.[1] ?? 'Outros';
  const nova: GastoFixo = { id: novoId('gf'), nome, valor, diaVencimento: dia, categoria, pagamentos: {}, criadaEm: hojeBRT(agora) };
  const novo: Estado = { ...e, gastosFixos: [...e.gastosFixos, nova] };
  return { reply: `✅ Conta cadastrada: *${nome}* · ${brl(valor)} · vence todo dia ${dia}.\nSuas contas fixas somam ${brl(novo.gastosFixos.reduce((t, g) => t + g.valor, 0))} por mês.\nMande *contas* pra ver o que vence e quando.`, perfil: guardar(perfil, novo) };
}

/** null = não é comigo (a mensagem segue o caminho de sempre, ex.: "paguei 35 no mercado" é um gasto). */
export function rodarApp(cmd: ComandoApp, perfil: StateSnapshot, agora: Date): RespostaApp | null {
  if (cmd.kind === 'novaConta') return criarConta(cmd, perfil, agora);
  if (cmd.kind === 'limiteOnline') {
    if (cmd.valor === null || cmd.valor > 1_000_000) return { reply: '🎯 Pra definir o seu limite mensal de compras online, mande por exemplo:\n• *limite online 300*\nEu aviso quando você chegar perto. Pra ver como está, mande *compras online*.' };
    const e = estadoDoPerfil(perfil);
    const novo: Estado = { ...e, config: { ...e.config, limiteOnline: Math.round(cmd.valor) } };
    return { reply: `🎯 Limite de compras online definido: *${brl(Math.round(cmd.valor))}* por mês.\nMande *compras online* a qualquer hora pra ver quanto já usou.`, perfil: guardar(perfil, novo) };
  }
  if (cmd.kind === 'criarMeta') {
    if (!cmd.nome || cmd.valor === null) return { reply: 'Para criar a meta, mande o nome e o valor. Ex.: *criar meta viagem 5000*. Não anotei nenhum gasto.' };
    if (!(cmd.valor > 0 && cmd.valor <= 1_000_000)) return { reply: 'Esse valor de meta não parece certo. Mande de novo, ex.: *criar meta viagem 5000*.' };
    const eMeta = estadoDoPerfil(perfil);
    if (eMeta.metas.length >= 20) return { reply: 'Você já tem 20 metas. Apague uma no app antes de criar outra. Não anotei nenhum gasto.' };
    const nova = { id: novoId('m'), nome: cmd.nome.slice(0, 40), alvo: arred(cmd.valor), criadaEm: hojeBRT(agora), guardados: [] as { data: string; valor: number }[] };
    return { reply: `✅ Meta criada: *${nova.nome}* de ${brl(nova.alvo)}. Isso não entrou como gasto.\nVeja em Metas (mande *painel*).`, perfil: guardar(perfil, { ...eMeta, metas: [...eMeta.metas, nova] }) };
  }
  if (cmd.kind === 'cartao') {
    const ec = estadoDoPerfil(perfil);
    if (!ec.cartao) return null; // sem cartão cadastrado no app: segue como gasto comum
    if (cmd.valor > 1_000_000) return null;
    const antes = ec.cartao;
    const depois = aplicarCompra(antes, { descricao: cmd.item, valor: cmd.valor, parcelas: cmd.parcelas }, novoId('pc'));
    const livre = Math.max(0, arred(depois.limite - depois.usado));
    const parte = cmd.parcelas > 1 ? `${cmd.parcelas}x de ${brl(arred(cmd.valor / cmd.parcelas))}` : brl(cmd.valor);
    const alerta = depois.limite > 0 && depois.usado / depois.limite >= 0.8 ? '\n⚠️ Você já usou mais de 80% do limite.' : '';
    return { reply: `💳 Anotei no cartão: *${cmd.item}* (${parte}).\nFatura aberta: *${brl(depois.usado)}* · limite livre: *${brl(livre)}*.${alerta}\nIsso entra na fatura, não como gasto à parte.`, perfil: guardar(perfil, { ...ec, cartao: depois }) };
  }
  const e = lerApp(perfil);
  if (!e) {
    if (cmd.kind === 'contas') return { reply: listaContas(migrar(null), agora) };
    if (cmd.kind === 'pagou' && CONTA_FIXA.test(sem(cmd.alvo))) return { reply: `Não achei uma conta de *${cmd.alvo}* para marcar como paga, então não anotei um gasto.\nCadastre com *nova conta luz 120 dia 10* ou mande *contas* para ver as que você já tem.` };
    return null;
  }
  if (cmd.kind === 'contas') return { reply: listaContas(e, agora) };
  if (cmd.kind === 'dividas') return { reply: listaDividas(e) };
  if (cmd.kind === 'pode' || cmd.kind === 'comprar' || cmd.kind === 'online' || cmd.kind === 'semana') return null; // respondidos em api/whatsapp.ts (precisam dos lançamentos do banco)

  const alvo = sem(cmd.alvo);
  const hoje = hojeBRT(agora);
  const mes = mesDe(hoje);
  const contas = e.gastosFixos.filter((g) => combina(g.nome, alvo) || combina(g.categoria, alvo));
  const dividas = e.dividas.filter((d) => saldoAtual(d) > 0 && combina(d.nome, alvo));
  // "paguei 450 no rotativo": com valor, uma dívida ganha de uma conta; sem valor, a conta ganha
  const querDivida = cmd.valor !== null && dividas.length > 0;
  if (contas.length + dividas.length === 0) {
    // conta de casa dita pelo nome comum: não inventa um gasto solto no lugar da baixa
    if (CONTA_FIXA.test(alvo)) return { reply: `Não achei uma conta de *${cmd.alvo}* para marcar como paga, então não anotei um gasto.\nCadastre com *nova conta luz 120 dia 10* ou mande *contas* para ver as que você já tem.` };
    return null;
  }

  if (!querDivida && contas.length > 0) {
    if (contas.length > 1) return { reply: `Achei mais de uma conta com esse nome: ${contas.map((c) => `*${c.nome}*`).join(', ')}. Mande o nome inteiro, por exemplo *paguei ${contas[0].nome.toLowerCase()}*.` };
    const c = contas[0];
    const ja = c.pagamentos[mes];
    if (ja) return { reply: `✅ *${c.nome}* já estava paga este mês (${brl(ja.valorPago)}). Se foi engano, desfaça no site em *Meu mês*.` };
    const valor = cmd.valor ?? contas[0].valor;
    const novo = comPagamentoDeConta(e, c.id, mes, valor, hoje);
    const falta = faltaPagar(novo, mes);
    return { reply: `✅ *${c.nome}* marcada como paga (${brl(valor)}).\n${falta > 0 ? `Ainda falta pagar ${brl(falta)} em contas este mês.` : '🎉 Todas as contas do mês estão pagas.'}`, perfil: guardar(perfil, novo) };
  }

  const alvoDividas = dividas;
  if (alvoDividas.length > 1) return { reply: `Achei mais de uma dívida com esse nome: ${alvoDividas.map((d) => `*${d.nome}*`).join(', ')}. Mande o nome inteiro, por exemplo *paguei ${cmd.valor ?? 100} no ${alvoDividas[0].nome.toLowerCase()}*.` };
  const d = alvoDividas[0];
  if (cmd.valor === null) return { reply: `Quanto você pagou em *${d.nome}*? Mande, por exemplo, *paguei 450 no ${d.nome.toLowerCase()}*.` };
  const saldo = saldoAtual(d);
  const valor = Math.min(cmd.valor, saldo);
  const novo = comPagamentoDeDivida(e, d.id, valor, hoje);
  const resta = saldoAtual(novo.dividas.find((x) => x.id === d.id)!);
  const aviso = cmd.valor > saldo ? ` (o saldo era ${brl(saldo)}, anotei só isso)` : '';
  if (resta <= 0) {
    const proxima = ordenar(paraSim(novo.dividas), novo.planoDividas?.estrategia ?? 'maior-juro')[0];
    return { reply: `🎉 *${d.nome}* quitada!${aviso} Foram ${brl(d.saldo)} a menos na sua lista.\n${proxima ? `Agora o valor dela vai pra *${proxima.nome}* (${brl(proxima.saldo)}).` : 'Foi a última dívida. Agora guarde o mesmo valor todo mês, começando pela reserva de emergência.'}`, perfil: guardar(perfil, novo) };
  }
  return { reply: `✅ Anotei ${brl(valor)} em *${d.nome}*.${aviso}\nFalta ${brl(resta)}.`, perfil: guardar(perfil, novo) };
}

/** O estado do app como está no perfil (mesmo sem contas nem dívidas), ou o estado vazio. */
export function estadoDoPerfil(perfil: StateSnapshot): Estado {
  const bruto = perfil[APP_KEY];
  try { return migrar(typeof bruto === 'string' ? JSON.parse(bruto) : null); } catch { return migrar(null); }
}

/** "Resumo da semana": a MESMA conta da tela do app (segunda a domingo), com o que foi anotado no WhatsApp e no site. */
export function resumoSemanaTexto(perfil: StateSnapshot, entradas: EntradaServidor[], agora: Date): string {
  const e = mesclarDoServidor(estadoDoPerfil(perfil), entradas);
  const r = resumoDaSemana(e, hojeBRT(agora));
  const linhas = ['📅 *Sua semana (segunda a hoje)*'];
  linhas.push(r.gasto > 0 ? `💸 Você gastou *${brl(r.gasto)}*.` : '💸 Nenhum gasto anotado nesta semana ainda.');
  if (r.categoriaTop && r.gasto > 0) linhas.push(`🏷️ O que mais pesou: *${r.categoriaTop.nome}* (${brl(r.categoriaTop.valor)}).`);
  if (r.contasPagas > 0) linhas.push(`✅ ${r.contasPagas} ${r.contasPagas === 1 ? 'conta paga' : 'contas pagas'} (${brl(r.valorContasPagas)}).`);
  if (r.guardado > 0) linhas.push(`🐷 Guardado: *${brl(r.guardado)}*.`);
  linhas.push(`\n💡 ${r.recomendacao}`);
  return linhas.join('\n');
}

/** "Compras online": a MESMA conta da tela do app, com tudo o que foi anotado no WhatsApp e no site. */
export function comprasOnlineTexto(perfil: StateSnapshot, entradas: EntradaServidor[], agora: Date, loja?: string): string {
  const mes = mesDe(hojeBRT(agora));
  const e = mesclarDoServidor(estadoDoPerfil(perfil), entradas);
  const base = loja ? { ...e, lancamentos: e.lancamentos.filter((l) => { const c = classificar(l); return c?.tipo === 'loja' && c.loja === loja; }) } : e;
  const r = resumoOnline(base, mes);
  const nome = loja ?? 'compras online';
  if (r.qtd === 0 && r.anterior.qtd === 0) {
    return loja
      ? `🛒 Não achei compras na *${loja}* em ${mesCurto(mes)} nem no mês passado. Quando comprar, mande por exemplo *${loja.toLowerCase()} 80 no pix* e eu somo.`
      : '🛒 Ainda não tem compra online anotada. Mande, por exemplo, *shopee 80 no pix* ou *compra online 120* e eu somo. Depois é só perguntar *compras online*.';
  }
  const linhas = [`🛒 *${loja ? loja : 'Compras online'} em ${mesCurto(mes)}*`];
  linhas.push(r.qtd === 0 ? 'Nada este mês até agora.' : `Você gastou *${brl(r.total)}* em ${r.qtd} ${r.qtd === 1 ? 'compra' : 'compras'} (média de ${brl(r.media)}).`);
  if (r.variacao !== null && r.qtd > 0) linhas.push(`${r.variacao > 0 ? '📈' : r.variacao < 0 ? '📉' : '➖'} ${r.variacao === 0 ? 'Igual ao' : `${r.variacao > 0 ? '+' : ''}${r.variacao}% em relação ao`} mês passado (${brl(r.anterior.total)}).`);
  else if (r.anterior.total > 0 && r.qtd === 0) linhas.push(`No mês passado foram ${brl(r.anterior.total)}.`);
  if (!loja && r.porLoja.length > 0) linhas.push(`🏬 Onde mais gasta: ${r.porLoja.slice(0, 3).map((x) => `${x.loja} ${brl(x.total)}`).join(' · ')}`);
  if (!loja && r.pctDoGasto !== null && r.qtd > 0) linhas.push(`💸 Isso é ${r.pctDoGasto}% de tudo o que você gastou no mês.`);
  if (!loja && r.parcelas.qtd > 0) linhas.push(`📦 Ainda vêm ${brl(r.parcelas.aindaFalta)} em parcelas de lojas online (${brl(r.parcelas.porMes)} por mês).`);
  if (!loja && r.delivery.qtd > 0) linhas.push(`🍔 Delivery à parte: ${brl(r.delivery.total)} em ${r.delivery.qtd} ${r.delivery.qtd === 1 ? 'pedido' : 'pedidos'}.`);
  const limite = e.config.limiteOnline;
  if (!loja && limite) {
    const u = usoDoLimite(r.total, limite);
    linhas.push(u.estado === 'passou' ? `🔴 Você passou ${brl(-u.restante)} do seu limite de ${brl(limite)}.` : `🎯 Limite de ${brl(limite)}: você usou ${u.pct}%, faltam ${brl(u.restante)}.${u.estado === 'perto' ? ' Está perto!' : ''}`);
  } else if (!loja && r.qtd > 0) linhas.push('🎯 Quer um limite? Mande *limite online 300*.');
  linhas.push('', r.qtd > 0 ? `Vai comprar mais? Pergunte antes: *posso comprar 150?*` : `Mande *${nome === 'compras online' ? 'shopee 80 no pix' : `${loja!.toLowerCase()} 80 no pix`}* quando comprar e eu somo.`);
  return linhas.join('\n');
}

/** "Quanto posso gastar hoje?": a MESMA conta do painel (renda, contas fixas, dívidas, reserva),
    com tudo o que foi anotado no WhatsApp e no site somado uma vez só. */
export function podeGastar(perfil: StateSnapshot, entradas: EntradaServidor[], agora: Date): string {
  const hoje = hojeBRT(agora);
  const mes = mesDe(hoje);
  const e = mesclarDoServidor(estadoDoPerfil(perfil), entradas);
  const d = detalheDisponivel(e, mes, hoje);
  if (d.modo === 'incompleto') {
    const entrou = entradas.filter((x) => x.kind === 'in').reduce((t, x) => t + x.amount, 0);
    const saiu = entradas.filter((x) => x.kind === 'out').reduce((t, x) => t + x.amount, 0);
    if (entrou <= 0) return ['🎯 Pra eu dizer quanto você pode gastar hoje, preciso saber quanto você ganha.', '', 'Mande, por exemplo, *recebi 2500 de salário*. Ou informe a sua renda no app (mande *painel*).'].join('\n');
    const sobra = arred(entrou - saiu);
    return [`🎯 *Hoje dá para gastar ${brl0(Math.max(0, Math.floor(sobra / d.diasRestantes)))}*`, '', `Entrou ${brl(entrou)} e saiu ${brl(saiu)} neste mês: sobram ${brl(sobra)} para ${d.diasRestantes} ${d.diasRestantes === 1 ? 'dia' : 'dias'}.`, '', '💡 Cadastre as contas fixas no app (mande *painel*) para eu já descontar o que ainda vai vencer.'].join('\n');
  }
  const linhas = d.linhas.filter((l) => l.valor > 0.005).slice(0, 6).map((l) => `${l.sinal === '+' ? '➕' : '➖'} ${l.rotulo}: ${brl(l.valor)}`);
  const titulo = d.livre <= 0 ? '🔴 *Hoje não sobra para gastar*' : `🎯 *Hoje dá para gastar ${brl0(Math.max(0, Math.floor(d.porDia)))}*`;
  return [
    titulo,
    d.livre > 0 ? `Até o fim do mês: ${brl(d.livre)} para ${d.diasRestantes} ${d.diasRestantes === 1 ? 'dia' : 'dias'}.` : `O mês passou ${brl(Math.abs(d.livre))} do que cabe. Segure o que der até entrar dinheiro.`,
    '',
    '*Como cheguei nesse número*',
    ...linhas,
    ...(d.temEstimativa ? ['', '_Parte é estimada: a renda do mês ainda não entrou toda._'] : []),
    '',
    'É o mesmo número do seu painel. 📲 Mande *painel* para ver os detalhes.',
  ].join('\n');
}

/** "Posso comprar um tênis de 300?": compara com o que sobra no mês (a mesma conta do painel). */
export function podeComprar(perfil: StateSnapshot, entradas: EntradaServidor[], agora: Date, item: string, valor: number): string {
  const hoje = hojeBRT(agora);
  const e = mesclarDoServidor(estadoDoPerfil(perfil), entradas);
  const d = detalheDisponivel(e, mesDe(hoje), hoje);
  const oque = item === 'isso' ? 'isso' : `*${item}*`;
  if (d.modo === 'incompleto') return `Pra eu dizer se ${oque} de ${brl(valor)} cabe, preciso saber quanto você ganha. Mande, por exemplo, *recebi 2500 de salário*, ou informe a renda no app (mande *painel*).`;
  const sobra = d.livre - valor;
  if (d.livre <= 0) return [`🔴 *Agora não cabe.* ${oque.charAt(0).toUpperCase() + oque.slice(1)} de ${brl(valor)} entraria num mês que já passou do limite.`, '', 'Se puder, espere o próximo dinheiro entrar. Mande *quanto posso gastar* para ver a conta.'].join('\n');
  if (sobra < 0) return [`🟡 *Não cabe neste mês.* Faltam ${brl(-sobra)}: até o fim do mês sobram ${brl(d.livre)}.`, '', 'Dá para esperar o próximo mês ou juntar um pouco por semana. Parcelar? No app tem a ferramenta *À vista ou parcelado?* (mande *painel*).'].join('\n');
  const porDia = sobra / d.diasRestantes;
  return [`🟢 *Cabe.* Depois de ${oque} (${brl(valor)}), ainda sobram ${brl(sobra)} até o fim do mês.`, `Fica em uns ${brl0(Math.floor(porDia))} por dia para os outros gastos.`, '', 'Comprou? Me mande, por exemplo, *' + (item === 'isso' ? 'compra' : item) + ' ' + String(valor).replace('.', ',') + '* que eu anoto.'].join('\n');
}

/** Uma linha para o fim das respostas (depois de anotar, no saldo): o "pode gastar hoje" do painel. null = o app não tem renda. */
export function linhaPodeHoje(perfil: StateSnapshot, entradas: EntradaServidor[], agora: Date): string | null {
  const hoje = hojeBRT(agora);
  const d = detalheDisponivel(mesclarDoServidor(estadoDoPerfil(perfil), entradas), mesDe(hoje), hoje);
  if (d.modo === 'incompleto') return null;
  return d.livre > 0 ? `🎯 Hoje ainda dá para gastar *${brl0(Math.floor(d.porDia))}* (o mesmo número do seu painel).` : `🔴 O mês passou ${brl(Math.abs(d.livre))} do que cabe. Segure o que der.`;
}

/** Gastos e entradas do banco no formato que o app entende. */
export const paraEntradas = (gastos: { id: number; amount: number; category: string; description: string; created_at: string }[], entradas: { id: number; amount: number; source: string; description: string; created_at: string }[]): EntradaServidor[] => [
  ...gastos.map((x) => ({ id: x.id, kind: 'out' as const, amount: x.amount, category: x.category, description: x.description, created_at: x.created_at })),
  ...entradas.map((x) => ({ id: x.id, kind: 'in' as const, amount: x.amount, category: x.source, description: x.description, created_at: x.created_at })),
];

