// Entende as mensagens que chegam pelo WhatsApp.
// Sem IA de propósito: regras simples resolvem "gastei 35 no mercado" e não custam nada por mensagem.

export type Command =
  | { kind: 'expense'; amount: number; category: string; description: string; method?: string; daysAgo?: number }
  | { kind: 'multi'; items: { amount: number; category: string; description: string; method?: string }[]; daysAgo?: number }
  | { kind: 'categoryQuery'; term: string }
  | { kind: 'thanks' }
  | { kind: 'income'; amount: number; source: string; description: string; method?: string }
  | { kind: 'incomes' }
  | { kind: 'balance' }
  | { kind: 'methods' }
  | { kind: 'undoIncome' }
  | { kind: 'weekly' }
  | { kind: 'weeklyOff' }
  | { kind: 'today' }
  | { kind: 'yesterday' }
  | { kind: 'recent' }
  | { kind: 'budget' }
  | { kind: 'week' }
  | { kind: 'month' }
  | { kind: 'undo' }
  | { kind: 'correct'; amount: number | null } // "era 30, não 35": troca o valor do último gasto (null: a pessoa só disse "corrigir")
  | { kind: 'help' }
  | { kind: 'unknown' };

export const CATEGORIES: { name: string; emoji: string; keywords: string[] }[] = [
  {
    name: 'Alimentação',
    emoji: '🍽️',
    keywords: [
      'mercado', 'mercad', 'supermercado', 'ifood', 'ifod', 'almoço', 'almoco', 'janta', 'jantar', 'lanche', 'padaria', 'restaurante',
      'comida', 'pizza', 'café', 'cafe', 'hamburguer', 'açougue', 'acougue', 'feira', 'hortifruti', 'marmita', 'delivery', 'sorvete', 'doce',
      'almocei', 'jantei', 'lanchei', 'comi', 'pão', 'pao', 'açaí', 'acai', 'bebida', 'refrigerante', 'salgado', 'lanchonete', 'churrasco', 'atacadão', 'atacadao', 'quitanda', 'rappi',
    ],
  },
  {
    name: 'Transporte',
    emoji: '🚗',
    keywords: [
      'uber', 'uberr', 'gasolina', 'gasosa', 'combustível', 'combustivel', 'etanol', 'álcool', 'alcool', 'ônibus', 'onibus', 'metrô', 'metro', 'trem',
      'estacionamento', 'pedágio', 'pedagio', 'taxi', 'táxi', 'passagem', 'oficina', 'mecânico', 'mecanico', 'ipva', 'posto',
      'abasteci', 'carro', 'moto', 'pneu', 'revisão', 'revisao', 'lava jato', 'lavagem', '99', 'bilhete único', 'cartão de transporte',
    ],
  },
  {
    name: 'Moradia',
    emoji: '🏠',
    keywords: ['aluguel', 'luz', 'energia', 'água', 'agua', 'internet', 'condomínio', 'condominio', 'gás', 'gas', 'iptu', 'faxina', 'diarista'],
  },
  {
    name: 'Saúde',
    emoji: '💊',
    keywords: ['farmácia', 'farmacia', 'remédio', 'remedio', 'médico', 'medico', 'consulta', 'exame', 'dentista', 'academia', 'plano de saúde', 'plano de saude', 'psicólogo', 'psicologo'],
  },
  {
    name: 'Lazer',
    emoji: '🎉',
    keywords: [
      'cinema', 'bar', 'cerveja', 'show', 'netflix', 'spotify', 'viagem', 'jogo', 'balada', 'festa', 'passeio', 'hotel', 'streaming', 'ingresso', 'role', 'rolê',
    ],
  },
  {
    name: 'Compras',
    emoji: '🛍️',
    keywords: ['roupa', 'tênis', 'tenis', 'sapato', 'shopping', 'amazon', 'shopee', 'mercado livre', 'presente', 'eletrônico', 'eletronico', 'celular', 'loja'],
  },
  {
    name: 'Educação',
    emoji: '📚',
    keywords: ['curso', 'livro', 'faculdade', 'escola', 'mensalidade', 'material escolar', 'apostila'],
  },
];

// depois das categorias principais: "reserva do hotel" é Lazer, "reserva" sozinha é dinheiro guardado
CATEGORIES.push(
  { name: 'Pets', emoji: '🐾', keywords: ['pet', 'pet shop', 'petshop', 'ração', 'racao', 'veterinário', 'veterinario', 'banho e tosa', 'areia do gato'] },
  {
    name: 'Cuidados pessoais',
    emoji: '💇',
    keywords: ['cabelo', 'cabeleireiro', 'cabeleireira', 'barbearia', 'barbeiro', 'salão', 'salao', 'manicure', 'unha', 'unhas', 'sobrancelha', 'depilação', 'depilacao', 'perfume', 'maquiagem', 'skincare'],
  },
  { name: 'Doações', emoji: '🤲', keywords: ['dízimo', 'dizimo', 'oferta', 'doação', 'doacao', 'vaquinha', 'caridade'] },
  {
    name: 'Guardado',
    emoji: '🐖',
    keywords: ['guardei', 'guardar', 'investi', 'investimento', 'poupança', 'poupanca', 'reserva', 'tesouro', 'tesouro direto', 'cdb', 'caixinha', 'aplicação', 'aplicacao', 'apliquei'],
  }
);

/** Dinheiro guardado sai da conta, mas não é gasto: entra no saldo, e o bot comemora em vez de contar como despesa. */
export const SAVED_CATEGORY = 'Guardado';

export const OTHER_CATEGORY = { name: 'Outros', emoji: '📌' };

export function categoryEmoji(name: string): string {
  return CATEGORIES.find((c) => c.name === name)?.emoji ?? OTHER_CATEGORY.emoji;
}

/** Erros curtos de digitação, sem mexer no valor nem na categoria. */
export function corrigirJeito(text: string): string {
  return text
    .replace(/\bqro\b/g, 'quero')
    .replace(/\bcmo\b/g, 'como')
    .replace(/\bql\b/g, 'qual')
    .replace(/\bvc\b/g, 'voce')
    .replace(/\bpq\b/g, 'porque')
    .replace(/\bnaum\b/g, 'nao')
    .replace(/\btb\b/g, 'tambem');
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

// "35", "35,50", "1.234,56", "1234.5", "R$ 35", "35 reais", "r$35"
const AMOUNT_RE = /(r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(\s*(?:reais|real|conto|contos|pila)\b)?/gi;

// Com mais de um número ("2 pizzas 80"), vale o marcado com R$/reais; senão, o último.
function pickAmount(text: string): RegExpExecArray | null {
  const all = [...text.matchAll(AMOUNT_RE)] as RegExpExecArray[];
  if (all.length === 0) return null;
  return all.find((m) => m[1] || m[3]) ?? all[all.length - 1];
}

export function parseAmount(raw: string): number | null {
  // número "1.234,56" → 1234.56 · "12,5" → 12.5 · "12.5" → 12.5
  let s = raw;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  const n = parseFloat(s);
  if (!isFinite(n) || n <= 0 || n > 1_000_000) return null;
  return Math.round(n * 100) / 100;
}

// Como foi pago (ou como o dinheiro caiu). Ordem importa: "cartão de crédito" vale como Crédito, só "cartão" como Cartão.
const METHODS: { name: string; re: RegExp }[] = [
  { name: 'Crédito', re: /\b(?:cart[aã]o\s+(?:de\s+)?)?cr[eé]dito\b/i },
  { name: 'Débito', re: /\b(?:cart[aã]o\s+(?:de\s+)?)?d[eé]bito\b/i },
  { name: 'Pix', re: /\bpix\b/i },
  { name: 'Dinheiro', re: /\b(?:dinheiro|esp[eé]cie|cash)\b/i },
  { name: 'Boleto', re: /\bboleto\b/i },
  { name: 'Vale', re: /\bvale[\s-]?(?:refei[cç][aã]o|alimenta[cç][aã]o)\b|\b(?:vr|vt)\b/i },
  { name: 'Cartão', re: /\bcart[aã]o\b/i },
];

/** Tira "no pix", "cartão de crédito", "em dinheiro"… do texto e diz qual foi. */
export function extractMethod(text: string): { method?: string; text: string } {
  for (const m of METHODS) {
    if (m.re.test(text)) return { method: m.name, text: text.replace(m.re, ' ') };
  }
  return { text };
}

const FILLER = new Set([
  'gastei', 'gasto', 'paguei', 'pago', 'comprei', 'compra', 'foi', 'deu', 'custou', 'saiu', 'via',
  'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'com', 'pra', 'para', 'pro', 'um', 'uma', 'o', 'a', 'e',
  'r$', 'reais', 'real', 'conto', 'contos', 'pila', 'hoje', 'agora', 'por', 'na', 'num', 'numa',
]);

export function detectCategory(text: string): string {
  const t = ` ${normalize(text)} `;
  for (const cat of CATEGORIES) {
    for (const kw of cat.keywords) {
      // palavra inteira (aceitando plural), pra "bar" não pegar "barbearia"
      const k = normalize(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`[^a-z0-9]${k}s?[^a-z0-9]`).test(t)) return cat.name;
    }
  }
  return OTHER_CATEGORY.name;
}

/** "2 mil" → "2000", "1,5k" → "1500": o valor por extenso vira número antes de procurar o valor. */
export function expandThousands(text: string): string {
  return text.replace(/(\d+(?:[.,]\d{1,3})?)\s*(mil|k)\b/gi, (_, n: string) => {
    const v = parseFloat(n.replace(/\./g, '').replace(',', '.'));
    if (!isFinite(v)) return n;
    return String(Math.round(v * 1000));
  });
}

/** "parcelado em 3x", "em 10 vezes": o número de parcelas não é valor. Devolve o texto sem ele e quantas parcelas. */
export function extractInstallments(text: string): { text: string; installments?: number } {
  const m = text.match(/\b(?:parcelad[oa]\s+)?(?:em\s+)?(\d{1,2})\s*(?:x|vezes)\b/i);
  if (!m) return { text };
  const n = Number(m[1]);
  return n >= 2 && n <= 48 ? { text: text.replace(m[0], ' '), installments: n } : { text };
}

/** "ontem", "anteontem": quantos dias atrás foi, e o texto sem a palavra. */
export function extractDaysAgo(text: string): { text: string; daysAgo?: number } {
  const t = normalize(text);
  if (/\banteontem\b/.test(t)) return { text: text.replace(/\banteontem\b/i, ' '), daysAgo: 2 };
  if (/\bontem\b/.test(t)) return { text: text.replace(/\bontem\b/i, ' '), daysAgo: 1 };
  return { text };
}

/** "13º", "13o salário", "1ª parcela": o número de ordem não é valor. "13º" vira "décimo terceiro". */
export function stripOrdinals(text: string): string {
  return text.replace(/\b13\s*(?:[º°]|o\b)(?:\s*sal[aá]rio)?|\b13\s+sal[aá]rio/gi, ' décimo terceiro ').replace(/\b\d+\s*[º°ª]/g, ' ');
}

const PAID_WORDS = /\b(gastei|paguei|comprei|pago|pagamento de)\b/;
const INCOME_WORDS = /\b(recebi|recebido|ganhei|entrou|caiu|salario|renda extra|freela(?:nce|s)?|bico|vendi|me pagaram|me depositaram|depositaram|reembolso|reembolsaram)\b/;
/** Quem ganha por serviço anota só com o nome do que fez: "diária 150", "comissão 300", "corrida 35", "plantão 200". */
const TRABALHO_NO_INICIO = /^\s*(corridas?|entregas?|diarias?|comissao|comissoes|gorjetas?|cache|plantao|plantoes)\b/;
const INCOME_FILLER = new Set(['recebi', 'recebido', 'ganhei', 'entrou', 'caiu', 'me', 'pagaram', 'depositaram', 'reembolsaram', 'que', 'meu', 'minha', 'mais', 'um', 'uma', 'o', 'a', 'de', 'do', 'da', 'no', 'na', 'em', 'com', 'e', 'pra', 'para', 'r$', 'reais', 'real', 'conto', 'contos', 'pila', 'hoje', 'agora']);

const INCOME_SOURCES: [string, RegExp][] = [
  ['Salário', /\bsalario\b/],
  ['Renda extra', /\b(decimo terceiro|bonus|ferias|plr|premio|participacao)\b/],
  ['Renda extra', /\b(freela(nce|s)?|bico|extra|servico|trabalho|corridas?|entregas?|diarias?|comissao|comissoes|gorjetas?|cache|plantao|plantoes)\b/],
  ['Venda', /\b(vendi|venda|vendas)\b/],
  ['Reembolso', /\b(reembolso|reembolsaram|devolucao|restituicao)\b/],
  ['Presente', /\b(presente|mesada)\b/],
  ['Rendimento', /\b(rendimento|juros|dividendos?|cashback)\b/],
];

export function detectIncomeSource(text: string): string {
  const t = normalize(text);
  return INCOME_SOURCES.find(([, re]) => re.test(t))?.[0] ?? 'Outros';
}

/** "recebi 200 de freela", "caiu 1500 no pix", "salário 3000": dinheiro que entrou, não gasto. */
function parseIncome(rawText: string): Command | null {
  const text = stripOrdinals(rawText);
  const t = normalize(text);
  if (PAID_WORDS.test(t) || !(INCOME_WORDS.test(t) || TRABALHO_NO_INICIO.test(t))) return null;
  const { method, text: noMethod } = extractMethod(text);
  const m = pickAmount(noMethod);
  const amount = m ? parseAmount(m[2]) : null;
  if (!m || amount === null) return null;
  const rest = (noMethod.slice(0, m.index) + ' ' + noMethod.slice((m.index ?? 0) + m[0].length))
    .split(/\s+/)
    .filter((w) => w && !INCOME_FILLER.has(normalize(w)))
    .join(' ')
    .replace(/^[-–:,\s]+|[-–:,\s]+$/g, '')
    .slice(0, 80);
  const source = detectIncomeSource(text);
  return { kind: 'income', amount, source, description: rest || (source === 'Outros' ? 'Entrada' : source), ...(method ? { method } : {}) };
}

// "cinquenta reais no mercado": o valor escrito por extenso (só os redondos, e só quando vem com reais/conto/pila)
const POR_EXTENSO: Record<string, number> = { dez: 10, quinze: 15, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500 };
const UNIDADE: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9 };

export function expandWords(text: string): string {
  const mil = text
    .replace(/\b(um|uma)\s+mil\b/gi, '1000')
    .replace(/\b(dois|duas)\s+mil\b/gi, '2000')
    .replace(/\b(tr[eê]s)\s+mil\b/gi, '3000')
    .replace(/\b(quatro)\s+mil\b/gi, '4000')
    .replace(/\b(cinco)\s+mil\b/gi, '5000');
  const composto = mil.replace(
    /\b(vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa)\s+e\s+(um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove)(\s+(?:reais|real|conto|contos|pila)\b)/gi,
    (tudo, dezena: string, unidade: string, resto: string) => {
      const a = POR_EXTENSO[normalize(dezena)];
      const b = UNIDADE[normalize(unidade).replace('ê', 'e')];
      return a && b ? `${a + b}${resto}` : tudo;
    },
  );
  return composto.replace(/\b([a-zà-ú]+)(\s+(?:reais|real|conto|contos|pila)\b)/gi, (tudo, palavra: string, resto: string) => {
    const n = POR_EXTENSO[normalize(palavra)];
    return n ? `${n}${resto}` : tudo;
  });
}

const NUM = String.raw`(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?:\s*(?:reais|real|conto|contos|pila))?`;
// "era 30 não 35", "na verdade foi 30", "corrige pra 30", "errei, era 30" → o primeiro número é o certo
const CORRIGE_1 = new RegExp(`^(?:errei[, ]+)?(?:nao[, ]+)?(?:na verdade[, ]+)?(?:o valor (?:certo )?)?(?:era|eram|corrige|corrigir|corrija|muda|mudar|altera|alterar|troca|trocar)(?: o valor)?(?: (?:pra|para))? ${NUM}(?:[, ]+(?:e )?nao ${NUM})?$`);
// "foi 30" sozinho pode ser a resposta de "quanto foi?", então só vale como correção com "na verdade", "errei" ou "não 35"
const CORRIGE_FOI = new RegExp(`^(?:(?:errei|na verdade)[, ]+(?:na verdade[, ]+)?foi ${NUM}|foi ${NUM}[, ]+(?:e )?nao ${NUM})$`);
// "não era 35, era 30" → o segundo número é o certo
const CORRIGE_2 = new RegExp(`^(?:errei[, ]+)?nao (?:era|foi|eram) ${NUM}[, ]+(?:e sim |mas |era |foi |e )+${NUM}$`);

/**
 * Pergunta, intenção ou meta: nunca vira lançamento.
 * "onde investir 500", "posso comprar celular 2000" e "quero juntar 5 mil pra viagem"
 * têm número, mas a pessoa não está contando um gasto que já aconteceu.
 */
export function ehConversa(input: string): boolean {
  const t = corrigirJeito(normalize(expandWords(expandThousands(input)))).replace(/[!?.]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || /\b(gastei|paguei|comprei|recebi|ganhei|anotei)\b/.test(t)) return false;
  if (/\b(onde|como|qual|quais|por ?que|porque|sera que|vale a pena|posso|consigo|cabe|sera q)\b/.test(t)) return true;
  if (/\bquando\b/.test(t) && !/\b(vence|vencimento)\b/.test(t)) return true;
  if (/\b(quero|queria|vou|vamos|pretendo|pensando em|sonho)\b/.test(t) && /\b(juntar|guardar|investir|economizar|poupar|comprar|viajar)\b/.test(t)) return true;
  if (/\b(juntar|guardar)\b/.test(t) && /\b(pra|para)\b/.test(t)) return true;
  if (/\b(meta de|pra viagem|para viagem|para a viagem)\b/.test(t)) return true;
  return false;
}

export function parseMessage(input: string): Command {
  const text = expandWords(input.trim());
  const t = corrigirJeito(normalize(text)).replace(/[!?.]+$/, '');

  if (/^(oi|ola|oie|e ai|eae|opa|salve|hey|bom dia|boa tarde|boa noite|menu|ajuda|help|comandos|inicio|comecar|como funciona|como usar|o que (voce|vc) faz|o que (voce|vc) sabe fazer|como (voce|vc) funciona|o que da pra fazer( aqui)?|o que eu posso (fazer|mandar)|me ajuda|preciso de ajuda|nao sei usar|como (eu )?uso|como (eu )?anoto|como anotar|\?)$/.test(t)) return { kind: 'help' };
  if (/^(obrigad[oa]|muito obrigad[oa]|brigad[oa]|valeu|vlw|show|top|massa|beleza|blz|ok|okay|certo|perfeito|otimo|tmj|👍|🙏|❤️|😊|🙂|👏)+$/u.test(t)) return { kind: 'thanks' };
  if (/^(k{2,}|(ha){2,}h?|(rs){1,}|(he){2,}|tchau|ate mais|ate logo|ate amanha|falou|fui|boa|show de bola|legal|entendi|combinado|ta bom|tudo bem|de nada|😂|🤣|😅)+$/u.test(t)) return { kind: 'thanks' };
  if (/^(corrigir|corrige|corrija|quero corrigir|como corrijo|como corrigir|editar|alterar|mudar( o)? valor)$/.test(t)) return { kind: 'correct', amount: null };
  const c2 = t.match(CORRIGE_2);
  const c1 = c2 ? null : (t.match(CORRIGE_1) ?? t.match(CORRIGE_FOI));
  const certo = c2 ? parseAmount(c2[2]) : c1 ? parseAmount(c1[1] ?? c1[2]) : null;
  if (certo !== null) return { kind: 'correct', amount: certo };
  if (/^(hoje|gastos de hoje|meus gastos de hoje|quanto (eu )?gastei hoje|o que (eu )?gastei hoje|quanto (ja )?saiu hoje|gastei quanto hoje)$/.test(t)) return { kind: 'today' };
  if (/^(ontem|gastos de ontem|quanto (eu )?gastei ontem|o que (eu )?gastei ontem)$/.test(t)) return { kind: 'yesterday' };
  if (/^(ultimos|ultimos gastos|meus ultimos gastos|lista|listar)$/.test(t)) return { kind: 'recent' };
  if (/^((quanto )?(eu )?(ainda )?posso gastar( quanto)?( hoje| por dia| esse mes| este mes| nesse mes)?|quanto (ainda )?(posso|da pra|sobra pra) gastar (hoje|por dia|esse mes|este mes|nesse mes)|quanto da pra gastar|quanto (ainda )?(sobra|falta)|orcamento|meu orcamento|quanto ainda posso gastar neste mes)$/.test(t)) return { kind: 'budget' };
  if (/^(semana|essa semana|esta semana|gastos da semana|quanto (eu )?gastei (na|nesta|nessa|essa|esta) semana)$/.test(t)) return { kind: 'week' };
  if (/^(mes|esse mes|este mes|resumo|extrato|gastos do mes|total|quanto (eu )?gastei( no| neste| nesse| esse| este)? mes|quanto (eu )?gastei no total|quanto (eu )?gastei ate agora|quanto (eu )?(ja )?gastei|como (ta|esta|anda|vai) (o )?meu mes|meus gastos|ver (meus )?gastos|dashboard|meu dashboard|balanco|meu balanco|painel do mes|meu painel do mes|para onde foi (o )?meu dinheiro|pra onde foi (o )?meu dinheiro|onde gastei|onde (eu )?mais gastei|cade (o )?meu dinheiro|cade meu salario|resumo do mes|meu resumo|resumo do meu mes|relatorio|meu relatorio|como (to|tou|estou|eu to|eu estou|ta|esta) (esse|este|nesse|neste|o) mes|como (ta|esta|anda) (minha|a minha) (vida financeira|situacao|grana)|minha situacao|me mostra (o|meu) mes)$/.test(t)) return { kind: 'month' };
  const cq = t.match(/^quanto (?:eu )?(?:ja )?gastei (?:com|de|em|no|na|nos|nas) (.+?)( (neste|nesse|esse|este|no) mes)?$/);
  if (cq) return { kind: 'categoryQuery', term: cq[1] };
  if (/^(apagar|apaga|desfazer|desfaz|cancelar|cancela|apagar (o )?ultimo|apaga o ultimo|apaga (isso|esse|esse ultimo)|remove|remover|excluir|exclui|tira (isso|esse)|errei|foi errado|mandei errado|anotei errado)$/.test(t)) return { kind: 'undo' };
  if (/^(apagar|apaga|desfazer|desfaz) (a )?(ultima )?(entrada|receita)( anotada)?$/.test(t)) return { kind: 'undoIncome' };
  if (/^(entradas|minhas entradas|entradas do mes|receitas|minhas receitas|receitas do mes|ganhos|quanto recebi|quanto entrou|dinheiro que entrou)$/.test(t)) return { kind: 'incomes' };
  if (/^(saldo|meu saldo|saldo do mes|saldo atual|balanco|balanco do mes|entrou e saiu|quanto (me )?sobrou|quanto (eu )?tenho|quanto (eu )?tenho de saldo|quanto tem|quanto sobra|qual (e |o )?meu saldo( agora| atual)?|qual (o )?saldo( atual| do mes)?|como (ta|esta) (o |meu )?saldo)$/.test(t)) return { kind: 'balance' };
  if (/^(resumo semanal|resumo da semana|minha semana|ligar resumo|ligar o resumo|receber resumo|quero o resumo|quero resumo)$/.test(t)) return { kind: 'weekly' };
  if (/^(parar resumo|parar o resumo|desligar resumo|desligar o resumo|sem resumo|nao quero resumo|cancelar resumo)$/.test(t)) return { kind: 'weeklyOff' };
  if (/^(formas de pagamento|forma de pagamento|gastos por forma de pagamento|gastos por pagamento|como paguei|pagamentos|por pagamento)$/.test(t)) return { kind: 'methods' };

  // pergunta ("pq 155?", "onde investir 500") não é gasto, mesmo que tenha número
  if (text.includes('?') || ehConversa(text)) return { kind: 'unknown' };
  // "paguei 120 de luz" fecha a conta fixa; não nasce um lançamento novo
  if (/^(?:paguei|pago|quitei|pagamos)\b/.test(t) && /\b(luz|energia|eletric|agua|internet|wifi|aluguel|condominio|iptu|gas)\b/.test(t) && !/\b(acesso|liberou|assinatura)\b/.test(t)) return { kind: 'unknown' };

  const income = parseIncome(expandThousands(text));
  if (income) return income;

  // vários gastos numa frase: "40 na feira e 20 na padaria", "uber 20, almoço 35"
  const prepared = extractDaysAgo(expandThousands(stripOrdinals(text)));
  // a vírgula separa gastos ("uber 20, almoço 35"), mas não quando é a do decimal ("uber 18,50")
  const parts = prepared.text.split(/\s*(?:,(?!\d)|;|\+|\be\b|\bmais\b)\s*/i).filter((p) => p.trim());
  if (parts.length >= 2 && parts.every((p) => (p.match(/\d/g) ? [...p.matchAll(AMOUNT_RE)].length === 1 : false))) {
    const items = parts.map((p) => parseOneExpense(p)).filter((x): x is NonNullable<typeof x> => x !== null);
    if (items.length === parts.length) {
      const shared = extractMethod(prepared.text).method;
      return { kind: 'multi', items: items.map((it) => ({ ...it, method: it.method ?? shared })), ...(prepared.daysAgo ? { daysAgo: prepared.daysAgo } : {}) };
    }
  }

  const one = parseOneExpense(prepared.text);
  if (!one) return { kind: 'unknown' };
  return { kind: 'expense', ...one, ...(prepared.daysAgo ? { daysAgo: prepared.daysAgo } : {}) };
}

/** Um gasto: valor, categoria, descrição, forma de pagamento e parcelas. null se não achar valor. */
function parseOneExpense(raw: string): { amount: number; category: string; description: string; method?: string } | null {
  const inst = extractInstallments(raw);
  const { method, text: noMethod } = extractMethod(inst.text);
  const m = pickAmount(noMethod);
  if (!m) return null;
  const amount = parseAmount(m[2]);
  if (amount === null) return null;

  const rest = (noMethod.slice(0, m.index) + ' ' + noMethod.slice((m.index ?? 0) + m[0].length))
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(normalize(w)))
    .join(' ')
    .replace(/^[-–:,\s]+|[-–:,\s]+$/g, '')
    .slice(0, 80);

  const what = rest || 'Sem descrição';
  return {
    amount,
    category: detectCategory(rest || raw),
    description: inst.installments ? `${what} (${inst.installments}x)` : what,
    ...(method ? { method } : {}),
  };
}
