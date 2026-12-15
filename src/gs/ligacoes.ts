// Como as ferramentas se ligam: quais são as principais de cada área e o que fazer depois de cada uma.
// Puro (só ids). Tudo continua no app: o que não é principal fica em "Mais ferramentas".
import type { Area } from './registroFerramentas';

export const PRINCIPAIS: Record<Area, string[]> = {
  pagar: ['contas', 'dividas', 'atrasos', 'cartao'],
  gastos: ['lancamentos', 'orcamento', 'cortar', 'comprar'],
  guardar: ['reserva', 'metas', 'investir', 'extras'],
  caminho: ['coach', 'caminho', 'meu-plano'],
  perfil: ['dados', 'whatsapp', 'saude', 'planos'],
};

export const ehPrincipal = (area: Area, id: string) => PRINCIPAIS[area].includes(id);

/** Depois de usar uma ferramenta, o passo seguinte natural (até 3). */
export const PROXIMOS: Record<string, string[]> = {
  contas: ['calendario', 'atrasos', 'orcamento'],
  calendario: ['contas', 'orcamento'],
  fatura: ['cartao', 'cortar'],
  cartao: ['online', 'cortar', 'dividas'],
  emprestimos: ['dividas', 'orcamento'],
  atrasos: ['direitos', 'dividas', 'recuperacao'],
  'anotar-atraso': ['atrasos', 'dividas'],
  dividas: ['atrasos', 'extras', 'orcamento'],
  recuperacao: ['atrasos', 'cortar', 'extras'],
  direitos: ['atrasos', 'dividas'],
  lancamentos: ['orcamento', 'cortar', 'checkin'],
  orcamento: ['cortar', 'online', 'reserva'],
  cortar: ['assinaturas', 'orcamento', 'reserva'],
  assinaturas: ['cortar', 'orcamento'],
  online: ['orcamento', 'cartao', 'comprar'],
  comprar: ['parcelado', 'orcamento', 'caixinha'],
  parcelado: ['comprar', 'emprestimos', 'cartao'],
  carteiras: ['lancamentos', 'checkin'],
  checkin: ['relatorios', 'caminho', 'meu-plano'],
  relatorios: ['checkin', 'cortar'],
  reserva: ['metas', 'extras', 'investir'],
  metas: ['caixinha', 'reserva', 'investir'],
  caixinha: ['metas', 'longo-prazo', 'investir'],
  extras: ['dividas', 'reserva', 'metas'],
  investir: ['longo-prazo', 'renda', 'placar'],
  'longo-prazo': ['investir', 'renda', 'metas'],
  placar: ['investir', 'renda'],
  renda: ['investir', 'longo-prazo', 'reserva'],
  coach: ['caminho', 'meu-plano', 'diagnostico'],
  caminho: ['meu-plano', 'checkin', 'selos'],
  diagnostico: ['caminho', 'coach'],
  'meu-plano': ['checkin', 'selos', 'caminho'],
  selos: ['caminho', 'meu-plano'],
  saude: ['reserva', 'atrasos', 'dividas'],
};
