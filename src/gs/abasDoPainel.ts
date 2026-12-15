// As abas de cada painel do menu: as ferramentas do mesmo assunto ficam juntas, uma ao lado da outra.
// Cada aba continua sendo o mesmo endereço de antes (links antigos seguem valendo); só a navegação ficou reunida.

export interface SubAba {
  id: string;
  rotulo: string;
  rota: string;
  /** Uma linha: pra que serve (aparece com a sub-aba aberta). */
  dica?: string;
}
export interface AbaDoPainel {
  id: string;
  rotulo: string;
  rota: string;
  /** Ferramentas do mesmo fim juntas numa aba só: aparecem numa segunda fileira, menor, logo abaixo. */
  sub?: SubAba[];
  /** Endereços que acendem esta aba (além da própria rota). */
  tambem?: string[];
}
export interface PainelComAbas {
  id: string;
  titulo: string;
  abas: AbaDoPainel[];
}

export const PAINEIS_COM_ABAS: PainelComAbas[] = [
  {
    id: 'contas',
    titulo: 'Contas',
    abas: [
      { id: 'resumo', rotulo: 'Resumo', rota: '/pagar' },
      { id: 'contas', rotulo: 'Contas', rota: '/lancamentos?aba=contas', tambem: ['/mes?aba=contas', '/meu-mes?aba=contas'] },
      { id: 'calendario', rotulo: 'Calendário', rota: '/plano/calendario' },
      { id: 'cartao', rotulo: 'Cartão e fatura', rota: '/plano/cartao' },
    ],
  },
  {
    id: 'dividas',
    titulo: 'Dívidas',
    abas: [
      { id: 'quitar', rotulo: 'Quitar', rota: '/plano/dividas' },
      { id: 'atrasos', rotulo: 'Contas atrasadas', rota: '/plano/atrasos', sub: [
        { id: 'atrasos', rotulo: 'Plano do atraso', rota: '/plano/atrasos' },
        { id: 'recuperacao', rotulo: 'Mês no vermelho', rota: '/recuperacao' },
        { id: 'direitos', rotulo: 'Negociar com o banco', rota: '/ferramentas/seus-direitos' },
      ] },
      { id: 'emprestimo', rotulo: 'Empréstimo', rota: '/plano/emprestimos' },
    ],
  },
  {
    id: 'gastos',
    titulo: 'Gastos',
    abas: [
      { id: 'resumo', rotulo: 'Resumo', rota: '/gastos' },
      { id: 'lancamentos', rotulo: 'Lançamentos', rota: '/lancamentos' },
      { id: 'orcamento', rotulo: 'Orçamento', rota: '/plano/orcamento' },
      { id: 'cortar', rotulo: 'Cortar gastos', rota: '/plano/cortar', sub: [
        { id: 'cortar', rotulo: 'Onde cortar', rota: '/plano/cortar' },
        { id: 'escondidos', rotulo: 'Gastos escondidos', rota: '/plano/assinaturas' },
        { id: 'online', rotulo: 'Compras online', rota: '/plano/online' },
      ] },
      { id: 'antes', rotulo: 'Antes de comprar', rota: '/plano/comprar', sub: [
        { id: 'comprar', rotulo: 'Posso comprar isso?', rota: '/plano/comprar' },
        { id: 'parcelado', rotulo: 'À vista ou parcelado?', rota: '/plano/parcelado' },
      ] },
      { id: 'relatorios', rotulo: 'Como foi o mês', rota: '/relatorios', tambem: ['/evolucao'], sub: [
        { id: 'relatorios', rotulo: 'Relatórios', rota: '/relatorios' },
        { id: 'checkin', rotulo: 'Check-in do mês', rota: '/ferramentas/check-in-mensal' },
      ] },
    ],
  },
  {
    id: 'guardar',
    titulo: 'Guardar',
    abas: [
      { id: 'resumo', rotulo: 'Reserva e metas', rota: '/guardar' },
      { id: 'reserva', rotulo: 'Reserva', rota: '/plano/reserva' },
      { id: 'extras', rotulo: 'Dinheiro extra', rota: '/plano/extras' },
      { id: 'investir', rotulo: 'Investir e render', rota: '/investir', sub: [
        { id: 'investir', rotulo: 'Investir', rota: '/investir' },
        { id: 'caixinha', rotulo: 'Caixinha', rota: '/plano/caixinha', dica: 'Quanto seu dinheiro parado rende por mês numa caixinha.' },
        { id: 'renda', rotulo: 'Viver de renda', rota: '/plano/renda', dica: 'Quanto guardar para os rendimentos pagarem suas contas.' },
        { id: 'simulador', rotulo: 'Simulador de longo prazo', rota: '/ferramentas/simulador-longo-prazo', dica: 'Quanto vira seu dinheiro em 5, 10 ou 20 anos guardando todo mês.' },
        { id: 'placar', rotulo: 'Placar: o que rende × o que custa', rota: '/ferramentas/placar-pai-rico', dica: 'Separa o que põe dinheiro no seu bolso do que tira.' },
      ] },
    ],
  },
  {
    id: 'coach',
    titulo: 'Coach',
    abas: [
      { id: 'caminho', rotulo: 'Meu caminho', rota: '/caminho' },
      { id: 'conversar', rotulo: 'Conversar', rota: '/coach' },
      { id: 'plano', rotulo: 'Meu plano', rota: '/ferramentas/meu-plano', sub: [
        { id: 'plano', rotulo: 'Acompanhar o plano', rota: '/ferramentas/meu-plano' },
        { id: 'selos', rotulo: 'Conquistas', rota: '/ferramentas/meus-selos' },
        { id: 'frase', rotulo: 'Frase do dia', rota: '/ferramentas/frase-do-dia' },
      ] },
    ],
  },
  {
    id: 'perfil',
    titulo: 'Perfil',
    abas: [
      { id: 'perfil', rotulo: 'Perfil', rota: '/perfil' },
      { id: 'dados', rotulo: 'Meus dados', rota: '/dados' },
      { id: 'lembretes', rotulo: 'Lembretes e WhatsApp', rota: '/assistentes' },
    ],
  },
];

const casa = (rota: string, pathname: string, search: string) => {
  const [caminho, consulta] = rota.split('#')[0].split('?');
  if (caminho !== pathname) return false;
  if (consulta) { const q = new URLSearchParams(consulta); const atual = new URLSearchParams(search); return [...q].every(([k, v]) => atual.get(k) === v); }
  return true;
};
/** O painel (e a aba acesa) de um endereço, ou null quando a tela não tem abas de painel. */
export function painelDaTela(pathname: string, search = ''): { painel: PainelComAbas; ativa: string; sub?: string } | null {
  for (const painel of PAINEIS_COM_ABAS) {
    // a rota com "?aba=…" vale mais que a mesma sem ela (Contas × Lançamentos usam o mesmo caminho)
    const rotasDe = (a: AbaDoPainel) => [a.rota, ...(a.tambem ?? []), ...(a.sub ?? []).map((x) => x.rota)];
    const aba = painel.abas.filter((a) => rotasDe(a).some((r) => casa(r, pathname, search)))
      .sort((a, b) => Number(b.rota.includes('?')) - Number(a.rota.includes('?')))[0];
    if (aba) return { painel, ativa: aba.id, sub: aba.sub?.find((x) => casa(x.rota, pathname, search))?.id };
  }
  return null;
}
