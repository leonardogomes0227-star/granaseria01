import { describe, expect, it } from 'vitest';
import { APP_KEY, comandoApp, comprasOnlineTexto, lerApp, rodarApp } from './appbot.js';
import { ESTADO_INICIAL } from '../../src/gs/tipos.js';
import type { Estado } from '../../src/gs/tipos.js';

const AGORA = new Date('2026-10-12T15:00:00Z'); // 12:00 em Brasília
const base = (): Estado => ({
  ...ESTADO_INICIAL(),
  config: { ...ESTADO_INICIAL().config, renda: 4800, onboardingFeito: true },
  gastosFixos: [
    { id: 'g1', nome: 'Aluguel', valor: 1500, diaVencimento: 10, categoria: 'Aluguel', pagamentos: {} },
    { id: 'g2', nome: 'Internet', valor: 100, diaVencimento: 20, categoria: 'Internet', pagamentos: {} },
    { id: 'g3', nome: 'Luz', valor: 180, diaVencimento: 25, categoria: 'Luz', pagamentos: { '2026-10': { valorPago: 180, pagoEm: '2026-10-05' } } },
  ],
  dividas: [
    { id: 'd1', nome: 'Cartão rotativo', saldo: 3200, jurosMensal: 14, parcelaMinima: 320, pagamentos: [] },
    { id: 'd2', nome: 'Empréstimo', saldo: 400, jurosMensal: 3, parcelaMinima: 100, pagamentos: [] },
  ],
  planoDividas: { estrategia: 'maior-juro', pagamentoMensal: 900, criadoEm: '2026-10-01' },
});
const perfil = (e: Estado = base()) => ({ [APP_KEY]: JSON.stringify(e) });
const estadoDe = (p?: Record<string, string>) => JSON.parse(p![APP_KEY]) as Estado;

describe('comandoApp (o que entendo da mensagem)', () => {
  it('contas e dívidas, com ou sem acento', () => {
    expect(comandoApp('Contas')).toEqual({ kind: 'contas' });
    expect(comandoApp('o que vence?')).toEqual({ kind: 'contas' });
    expect(comandoApp('Minhas dívidas')).toEqual({ kind: 'dividas' });
    expect(comandoApp('quanto devo')).toEqual({ kind: 'dividas' });
  });
  it('paguei: com valor e sem valor', () => {
    expect(comandoApp('paguei o aluguel')).toEqual({ kind: 'pagou', alvo: 'aluguel', valor: null });
    expect(comandoApp('paguei 450 no cartão rotativo')).toEqual({ kind: 'pagou', alvo: 'cartao rotativo', valor: 450 });
    expect(comandoApp('paguei 1.500 do aluguel')).toEqual({ kind: 'pagou', alvo: 'aluguel', valor: 1500 });
    expect(comandoApp('paguei o aluguel 1500,50')).toEqual({ kind: 'pagou', alvo: 'aluguel', valor: 1500.5 });
  });
  it('paguei a luz marca a conta; acesso e meta confirmada não viram gasto', () => {
    expect(comandoApp('paguei 120 de luz')).toEqual({ kind: 'pagou', alvo: 'luz', valor: 120 });
    expect(comandoApp('paguei e não liberou')).toBeNull();
    expect(comandoApp('paguei com outro email')).toBeNull();
    expect(comandoApp('quero juntar 5 mil pra viagem')).toBeNull();
    expect(comandoApp('criar meta viagem 5000')).toMatchObject({ kind: 'criarMeta', valor: 5000 });
    const e = base();
    e.gastosFixos[2] = { ...e.gastosFixos[2], nome: 'Enel', pagamentos: {} };
    const r = rodarApp(comandoApp('paguei 120 de luz')!, perfil(e), AGORA)!;
    expect(r.reply).toContain('paga');
    expect(estadoDe(r.perfil).gastosFixos[2].pagamentos['2026-10'].valorPago).toBe(120);
    const meta = rodarApp(comandoApp('criar meta viagem 5000')!, {}, AGORA)!;
    expect(meta.reply).toContain('Viagem');
    expect(estadoDe(meta.perfil).metas[0]).toMatchObject({ alvo: 5000 });
  });
  it('sem dizer o quê, ou outra coisa: não é comigo', () => {
    expect(comandoApp('paguei 35')).toBeNull();
    expect(comandoApp('gastei 35 no mercado')).toBeNull();
    expect(comandoApp('oi')).toBeNull();
  });
});

describe('rodarApp', () => {
  it('lê o estado do app e ignora perfil sem contas nem dívidas', () => {
    expect(lerApp(perfil())?.gastosFixos).toHaveLength(3);
    expect(lerApp({})).toBeNull();
    expect(lerApp({ [APP_KEY]: '{quebrado' })).toBeNull();
    expect(lerApp(perfil(ESTADO_INICIAL()))).toBeNull();
  });

  it('contas: atrasada, vence logo, em dia e paga, com o que falta', () => {
    const r = rodarApp({ kind: 'contas' }, perfil(), AGORA)!;
    expect(r.perfil).toBeUndefined();
    expect(r.reply).toContain('🔴 *Aluguel* · R$ 1.500,00 · venceu dia 10/10');
    expect(r.reply).toContain('⚪ *Internet*');
    expect(r.reply).toContain('✅ *Luz* · R$ 180,00 · paga');
    expect(r.reply).toContain('Falta pagar *R$ 1.600,00* de R$ 1.780,00');
  });

  it('contas sem nada cadastrado orienta a cadastrar', () => {
    expect(rodarApp({ kind: 'contas' }, {}, AGORA)!.reply).toContain('ainda não cadastrou contas');
  });

  it('dívidas: ordem do plano, total e data de liberdade', () => {
    const r = rodarApp({ kind: 'dividas' }, perfil(), AGORA)!;
    expect(r.reply).toContain('R$ 3.600,00 no total');
    expect(r.reply.indexOf('1ª *Cartão rotativo*')).toBeGreaterThan(-1);
    expect(r.reply).toContain('2ª *Empréstimo*');
    expect(r.reply).toContain('você fica livre em');
  });

  it('dívidas sem cadastro no site: deixa o caminho de sempre (calculadora)', () => {
    expect(rodarApp({ kind: 'dividas' }, {}, AGORA)).toBeNull();
  });

  it('paguei o aluguel: marca a conta do mês com o valor dela, na data de hoje em Brasília', () => {
    const r = rodarApp({ kind: 'pagou', alvo: 'aluguel', valor: null }, perfil(), AGORA)!;
    expect(r.reply).toContain('*Aluguel* marcada como paga (R$ 1.500,00)');
    expect(r.reply).toContain('Ainda falta pagar R$ 100,00');
    const g = estadoDe(r.perfil).gastosFixos.find((x) => x.id === 'g1')!;
    expect(g.pagamentos['2026-10']).toEqual({ valorPago: 1500, pagoEm: '2026-10-12' });
  });

  it('conta já paga: não paga duas vezes', () => {
    const r = rodarApp({ kind: 'pagou', alvo: 'luz', valor: null }, perfil(), AGORA)!;
    expect(r.reply).toContain('já estava paga');
    expect(r.perfil).toBeUndefined();
  });

  it('paguei 450 no rotativo: abate da dívida e mostra o que falta', () => {
    const r = rodarApp({ kind: 'pagou', alvo: 'rotativo', valor: 450 }, perfil(), AGORA)!;
    expect(r.reply).toContain('Anotei R$ 450,00 em *Cartão rotativo*');
    expect(r.reply).toContain('Falta R$ 2.750,00');
    expect(estadoDe(r.perfil).dividas[0].pagamentos).toEqual([{ data: '2026-10-12', valor: 450 }]);
  });

  it('quitar uma dívida mostra a próxima; valor acima do saldo anota só o saldo', () => {
    const r = rodarApp({ kind: 'pagou', alvo: 'emprestimo', valor: 999 }, perfil(), AGORA)!;
    expect(r.reply).toContain('*Empréstimo* quitada!');
    expect(r.reply).toContain('(o saldo era R$ 400,00, anotei só isso)');
    expect(r.reply).toContain('vai pra *Cartão rotativo*');
    expect(estadoDe(r.perfil).dividas[1].pagamentos[0].valor).toBe(400);
  });

  it('dívida sem valor: pergunta quanto', () => {
    const r = rodarApp({ kind: 'pagou', alvo: 'rotativo', valor: null }, perfil(), AGORA)!;
    expect(r.reply).toContain('Quanto você pagou');
    expect(r.perfil).toBeUndefined();
  });

  it('nome que combina com duas contas: pede o nome inteiro e não grava nada', () => {
    const e = base();
    e.gastosFixos.push({ id: 'g4', nome: 'Aluguel da loja', valor: 800, diaVencimento: 12, categoria: 'Aluguel', pagamentos: {} });
    const r = rodarApp({ kind: 'pagou', alvo: 'aluguel', valor: null }, perfil(e), AGORA)!;
    expect(r.reply).toContain('mais de uma conta');
    expect(r.perfil).toBeUndefined();
  });

  it('não achou nada com esse nome: devolve null pra seguir como gasto', () => {
    expect(rodarApp({ kind: 'pagou', alvo: 'mercado', valor: 35 }, perfil(), AGORA)).toBeNull();
  });
});

describe('nova conta fixa pelo WhatsApp', () => {
  it('entende nome, valor e dia (com ou sem acento e jeitos diferentes de escrever)', () => {
    expect(comandoApp('nova conta aluguel 800 dia 5')).toEqual({ kind: 'novaConta', nome: 'Aluguel', valor: 800, dia: 5 });
    expect(comandoApp('Cadastrar conta de luz 150,50 vence dia 10')).toEqual({ kind: 'novaConta', nome: 'Luz', valor: 150.5, dia: 10 });
    expect(comandoApp('adicionar conta fixa academia R$ 99 todo dia 8')).toEqual({ kind: 'novaConta', nome: 'Academia', valor: 99, dia: 8 });
    expect(comandoApp('conta da internet 100 dia 15')).toEqual({ kind: 'novaConta', nome: 'Internet', valor: 100, dia: 15 });
    expect(comandoApp('nova conta Água 1.200 dia 20')).toEqual({ kind: 'novaConta', nome: 'Água', valor: 1200, dia: 20 });
  });
  it('sem o verbo, "conta de luz 150" continua sendo um gasto (só vale com o dia)', () => {
    expect(comandoApp('conta de luz 150')).toBeNull();
    expect(comandoApp('conta da farmácia 42')).toBeNull();
    expect(comandoApp('contas')).toEqual({ kind: 'contas' });
  });
  it('cadastra, guarda no perfil e soma nas contas do mês', () => {
    const r = rodarApp({ kind: 'novaConta', nome: 'Academia', valor: 99, dia: 8 }, perfil(), AGORA)!;
    expect(r.reply).toContain('Conta cadastrada');
    const e = estadoDe(r.perfil);
    const nova = e.gastosFixos.find((g) => g.nome === 'Academia')!;
    expect(nova).toMatchObject({ valor: 99, diaVencimento: 8, categoria: 'Outros', pagamentos: {} });
    expect(nova.criadaEm).toBe('2026-10-12');
    expect(e.gastosFixos).toHaveLength(4);
    // a conta nova aparece no "contas" e no "paguei"
    expect(rodarApp({ kind: 'contas' }, r.perfil!, AGORA)!.reply).toContain('Academia');
    expect(rodarApp({ kind: 'pagou', alvo: 'academia', valor: null }, r.perfil!, AGORA)!.reply).toContain('marcada como paga');
  });
  it('funciona para quem ainda não tem nenhuma conta (perfil vazio)', () => {
    const r = rodarApp({ kind: 'novaConta', nome: 'Aluguel', valor: 800, dia: 5 }, {}, AGORA)!;
    expect(estadoDe(r.perfil).gastosFixos).toHaveLength(1);
    expect(estadoDe(r.perfil).gastosFixos[0].categoria).toBe('Aluguel');
  });
  it('não duplica e explica o que faltou', () => {
    const dup = rodarApp({ kind: 'novaConta', nome: 'aluguel', valor: 900, dia: 7 }, perfil(), AGORA)!;
    expect(dup.perfil).toBeUndefined();
    expect(dup.reply).toContain('já tem a conta');
    const sem = rodarApp({ kind: 'novaConta', nome: 'Gás', valor: 90, dia: null }, perfil(), AGORA)!;
    expect(sem.perfil).toBeUndefined();
    expect(sem.reply).toContain('dia do vencimento');
    expect(rodarApp({ kind: 'novaConta', nome: 'Gás', valor: 90, dia: 40 }, perfil(), AGORA)!.perfil).toBeUndefined();
    expect(rodarApp({ kind: 'novaConta', nome: 'Gás', valor: 0, dia: 10 }, perfil(), AGORA)!.perfil).toBeUndefined();
  });
});

describe('nova conta falada por áudio (números por extenso)', () => {
  it('entende "oitocentos reais, dia cinco"', () => {
    expect(comandoApp('Nova conta aluguel oitocentos reais, dia cinco.')).toEqual({ kind: 'novaConta', nome: 'Aluguel', valor: 800, dia: 5 });
    expect(comandoApp('nova conta internet cem reais dia quinze')).toEqual({ kind: 'novaConta', nome: 'Internet', valor: 100, dia: 15 });
    expect(comandoApp('cadastrar conta de luz cento e cinquenta reais vence dia dez')).toEqual({ kind: 'novaConta', nome: 'Luz', valor: 150, dia: 10 });
    expect(comandoApp('nova conta financiamento mil e duzentos reais dia vinte e cinco')).toEqual({ kind: 'novaConta', nome: 'Financiamento', valor: 1200, dia: 25 });
    expect(comandoApp('nova conta condomínio 350 dia primeiro')).toEqual({ kind: 'novaConta', nome: 'Condomínio', valor: 350, dia: 1 });
  });
  it('"nova conta" sozinha explica como fazer, inclusive por áudio', () => {
    const r = rodarApp(comandoApp('nova conta')!, perfil(), AGORA)!;
    expect(r.perfil).toBeUndefined();
    expect(r.reply).toContain('nova conta aluguel 800 dia 5');
    expect(r.reply).toContain('áudio');
  });
});

describe('compras online pelo WhatsApp', () => {
  const g = (id: number, amount: number, description: string, created_at: string) => ({ id, kind: 'out' as const, amount, category: 'Compras', description, created_at });
  const entradas = [
    g(1, 80, 'Shopee fone', '2026-10-03T12:00:00Z'),
    g(2, 30, 'Shopee capinha', '2026-10-10T12:00:00Z'),
    g(3, 90, 'Amazon livro', '2026-10-11T12:00:00Z'),
    g(4, 40, 'iFood', '2026-10-11T13:00:00Z'),
    g(5, 100, 'Shopee', '2026-09-05T12:00:00Z'),
  ];
  it('entende os jeitos de perguntar', () => {
    expect(comandoApp('compras online')).toEqual({ kind: 'online' });
    expect(comandoApp('Quanto gastei online?')).toEqual({ kind: 'online' });
    expect(comandoApp('minhas compras online')).toEqual({ kind: 'online' });
    expect(comandoApp('quanto gastei na shopee')).toEqual({ kind: 'online', loja: 'Shopee' });
    expect(comandoApp('quanto gastei no mercado livre este mês')).toEqual({ kind: 'online', loja: 'Mercado Livre' });
    expect(comandoApp('quanto gastei no mercado')).toBeNull();
    expect(comandoApp('quanto gastei hoje')).toBeNull();
  });
  it('mostra total, média, comparação, lojas e delivery', () => {
    const r = comprasOnlineTexto({}, entradas, AGORA);
    expect(r).toContain('Compras online em');
    expect(r).toContain('R$ 200,00');
    expect(r).toContain('3 compras');
    expect(r).toContain('Shopee R$ 110,00');
    expect(r).toContain('Delivery à parte');
    expect(r).toContain('mês passado (R$ 100,00)');
  });
  it('filtra por uma loja', () => {
    const r = comprasOnlineTexto({}, entradas, AGORA, 'Shopee');
    expect(r).toContain('Shopee em');
    expect(r).toContain('R$ 110,00');
    expect(r).not.toContain('Amazon');
  });
  it('sem nada anotado, explica como começar', () => {
    expect(comprasOnlineTexto({}, [], AGORA)).toContain('shopee 80 no pix');
    expect(comprasOnlineTexto({}, [], AGORA, 'Shein')).toContain('Não achei compras na *Shein*');
  });
});

describe('limite de compras online pelo WhatsApp', () => {
  it('define o limite e guarda no perfil', () => {
    expect(comandoApp('limite online 300')).toEqual({ kind: 'limiteOnline', valor: 300 });
    expect(comandoApp('Meu limite de compras online é 450,50')).toEqual({ kind: 'limiteOnline', valor: 450.5 });
    const r = rodarApp({ kind: 'limiteOnline', valor: 300 }, perfil(), AGORA)!;
    expect(r.reply).toContain('R$ 300,00');
    expect(estadoDe(r.perfil).config.limiteOnline).toBe(300);
  });
  it('sem valor, explica como definir', () => {
    const r = rodarApp(comandoApp('limite online')!, perfil(), AGORA)!;
    expect(r.perfil).toBeUndefined();
    expect(r.reply).toContain('limite online 300');
  });
  it('o resumo mostra quanto do limite já foi, e avisa quando passa', () => {
    const g = (id: number, amount: number, description: string) => ({ id, kind: 'out' as const, amount, category: 'Compras', description, created_at: '2026-10-05T12:00:00Z' });
    const com = (lim: number) => { const e = base(); e.config = { ...e.config, limiteOnline: lim }; return perfil(e); };
    expect(comprasOnlineTexto(com(400), [g(1, 300, 'Shopee')], AGORA)).toContain('usou 75%');
    expect(comprasOnlineTexto(com(400), [g(1, 340, 'Shopee')], AGORA)).toContain('Está perto');
    expect(comprasOnlineTexto(com(200), [g(1, 300, 'Shopee')], AGORA)).toContain('passou R$ 100,00');
    expect(comprasOnlineTexto({}, [g(1, 300, 'Shopee')], AGORA)).toContain('limite online 300');
  });
});

describe('compra no cartão pelo WhatsApp', () => {
  const comCartao = (): Estado => ({ ...base(), cartao: { limite: 2000, usado: 500, fechaDia: 10, venceDia: 17 } });

  it('entende "mercado 80 no cartão" e parcelado', () => {
    expect(comandoApp('mercado 80 no cartão')).toEqual({ kind: 'cartao', item: 'Mercado', valor: 80, parcelas: 1 });
    expect(comandoApp('Tv 1200 em 6x no cartão de crédito')).toEqual({ kind: 'cartao', item: 'Tv', valor: 1200, parcelas: 6 });
    expect(comandoApp('tênis 300 em 3 vezes no crédito')).toEqual({ kind: 'cartao', item: 'Tênis', valor: 300, parcelas: 3 });
  });

  it('não confunde com pagar fatura, dívida do cartão nem gasto sem cartão', () => {
    expect(comandoApp('paguei a fatura do cartão 500')?.kind).not.toBe('cartao');
    expect(comandoApp('cartão nubank 4500')).toBeNull();
    expect(comandoApp('mercado 80 no pix')).toBeNull();
  });

  it('abate do limite e mostra a fatura', () => {
    const cmd = comandoApp('mercado 80 no cartão')!;
    const r = rodarApp(cmd, perfil(comCartao()), AGORA)!;
    expect(r.reply).toContain('Fatura aberta');
    expect(estadoDe(r.perfil).cartao?.usado).toBe(580);
  });

  it('parcelado entra só a primeira parcela na fatura', () => {
    const r = rodarApp(comandoApp('tv 1200 em 6x no cartão')!, perfil(comCartao()), AGORA)!;
    const c = estadoDe(r.perfil).cartao!;
    expect(c.usado).toBe(700);
    expect(c.parcelados?.[0]).toMatchObject({ parcela: 200, restantes: 5 });
  });

  it('sem cartão cadastrado segue como gasto comum (não responde)', () => {
    expect(rodarApp(comandoApp('mercado 80 no cartão')!, perfil(), AGORA)).toBeNull();
  });
});

describe('resumo da semana pelo WhatsApp', () => {
  it('reconhece os pedidos', () => {
    for (const t of ['resumo da semana', 'Resumo semanal', 'como foi minha semana', 'semana']) expect(comandoApp(t)).toEqual({ kind: 'semana' });
  });
});
