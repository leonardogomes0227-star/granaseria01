// As abas de cada painel do menu: as ferramentas do mesmo assunto ficam juntas, uma ao lado da outra.
// Cada aba continua sendo o mesmo endereço de antes (links antigos seguem valendo); só a navegação ficou reunida.

export interface AbaDoPainel {
  id: string;
  rotulo: string;
  rota: string;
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
    id: 'dividas',
    titulo: 'Dívidas',
    abas: [
      { id: 'quitar', rotulo: 'Quitar', rota: '/plano/dividas' },
      { id: 'atrasos', rotulo: 'Atrasos', rota: '/plano/atrasos' },
      { id: 'emprestimo', rotulo: 'Empréstimo', rota: '/plano/emprestimos' },
      { id: 'direitos', rotulo: 'Direitos', rota: '/ferramentas/seus-direitos' },
      { id: 'recuperacao', rotulo: 'Recuperação', rota: '/recuperacao' },
    ],
  },
];

const semAncora = (r: string) => r.split(/[?#]/)[0];

/** O painel (e a aba acesa) de um endereço, ou null quando a tela não tem abas de painel. */
export function painelDaTela(pathname: string): { painel: PainelComAbas; ativa: string } | null {
  for (const painel of PAINEIS_COM_ABAS) {
    const aba = painel.abas.find((a) => semAncora(a.rota) === pathname || a.tambem?.includes(pathname));
    if (aba) return { painel, ativa: aba.id };
  }
  return null;
}
