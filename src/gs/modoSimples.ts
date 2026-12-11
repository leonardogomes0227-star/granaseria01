// O que aparece no app. Chave nova, só neste aparelho: gs-modo-app.
// Não entra em grana-seria:v1 e não apaga conta, gasto, dívida nem assinatura.
// Esconder uma parte só tira ela da frente. "Mostrar tudo" traz de volta.

import { useSyncExternalStore } from 'react';

export const CHAVE_MODO = 'gs-modo-app';

export type AreaModo = 'contas' | 'dividas' | 'receitas' | 'gastos' | 'guardar' | 'cartao';

export const AREAS_MODO: { id: AreaModo; titulo: string; texto: string }[] = [
  { id: 'contas', titulo: 'Contas a pagar', texto: 'Aluguel, luz e o que vence' },
  { id: 'dividas', titulo: 'Dívidas', texto: 'Parcelas e o dia em que você fica livre' },
  { id: 'receitas', titulo: 'Receitas', texto: 'Salário e o dinheiro que entra' },
  { id: 'gastos', titulo: 'Gastos do dia', texto: 'Mercado, transporte e orçamento' },
  { id: 'guardar', titulo: 'Guardar e investir', texto: 'Reserva, metas e investimentos' },
  { id: 'cartao', titulo: 'Cartão', texto: 'Fatura e limite' },
];

export const AREAS_BASICAS: AreaModo[] = ['contas', 'dividas', 'receitas'];

export type ModoApp = { tipo: 'completo' } | { tipo: 'basico' } | { tipo: 'escolha'; areas: AreaModo[] };

const IDS = new Set<string>(AREAS_MODO.map((a) => a.id));

/** Qual parte do app cada ferramenta pertence. O que não está na lista fica em "outros" e some no modo simples. */
const AREA_DA_FERRAMENTA: Record<string, AreaModo | 'outros'> = {
  contas: 'contas', calendario: 'contas',
  dividas: 'dividas', atrasos: 'dividas', 'anotar-atraso': 'dividas', recuperacao: 'dividas', direitos: 'dividas', emprestimos: 'dividas',
  lancamentos: 'receitas',
  orcamento: 'gastos', cortar: 'gastos', comprar: 'gastos', assinaturas: 'gastos', parcelado: 'gastos', online: 'gastos',
  reserva: 'guardar', metas: 'guardar', investir: 'guardar', extras: 'guardar', renda: 'guardar',
  cartao: 'cartao', fatura: 'cartao',
};

export function modoBasico(): ModoApp {
  return { tipo: 'basico' };
}

export function areasDoModo(modo: ModoApp): AreaModo[] | 'todas' {
  if (modo.tipo === 'completo') return 'todas';
  if (modo.tipo === 'basico') return AREAS_BASICAS;
  return modo.areas.filter((a) => IDS.has(a));
}

export function ferramentaVisivel(id: string, modo: ModoApp): boolean {
  const lista = areasDoModo(modo);
  if (lista === 'todas') return true;
  const area = AREA_DA_FERRAMENTA[id] ?? 'outros';
  return area !== 'outros' && lista.includes(area);
}

export function lerModo(ler = () => { try { return localStorage.getItem(CHAVE_MODO); } catch { return null; } }): ModoApp {
  const bruto = ler();
  if (!bruto || bruto === 'completo') return { tipo: 'completo' };
  if (bruto === 'basico') return { tipo: 'basico' };
  try {
    const j = JSON.parse(bruto) as { tipo?: string; areas?: unknown };
    if (j.tipo === 'basico') return { tipo: 'basico' };
    if (j.tipo === 'escolha' && Array.isArray(j.areas)) {
      const areas = j.areas.filter((a): a is AreaModo => typeof a === 'string' && IDS.has(a));
      return { tipo: 'escolha', areas };
    }
  } catch { /* texto antigo ou quebrado: mostra tudo */ }
  return { tipo: 'completo' };
}

const COMPLETO: ModoApp = { tipo: 'completo' };
let cache: ModoApp | null = null;
const ouvintes = new Set<() => void>();
function avisar() { ouvintes.forEach((f) => f()); }

export function gravarModo(modo: ModoApp) {
  try {
    const valor = modo.tipo === 'escolha' ? JSON.stringify({ tipo: 'escolha', areas: modo.areas }) : modo.tipo;
    localStorage.setItem(CHAVE_MODO, valor);
  } catch { /* segue nesta visita */ }
  cache = modo;
  avisar();
}

function lerGuardado(): ModoApp {
  if (!cache) cache = lerModo();
  return cache;
}

export function useModo(): ModoApp {
  return useSyncExternalStore((ouvir) => { ouvintes.add(ouvir); return () => ouvintes.delete(ouvir); }, lerGuardado, () => COMPLETO);
}
