// Planilha (CSV) para abrir no Excel / Google Planilhas: lançamentos e receitas. Separador ";" e vírgula decimal (padrão do Excel em português), com BOM para os acentos.

import type { Estado } from './tipos.js';

const campo = (v: string | number) => {
  const t = typeof v === 'number' ? v.toFixed(2).replace('.', ',') : v;
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export function planilhaCsv(e: Estado): string {
  const linhas: { data: string; tipo: string; descricao: string; categoria: string; forma: string; valor: number }[] = [
    ...e.lancamentos.map((l) => ({ data: l.data, tipo: 'Gasto', descricao: l.descricao, categoria: l.categoria, forma: l.forma ?? '', valor: -Math.abs(l.valor) })),
    ...e.receitas.map((r) => ({ data: r.data, tipo: 'Receita', descricao: r.descricao, categoria: '', forma: '', valor: Math.abs(r.valor) })),
  ].sort((a, b) => b.data.localeCompare(a.data));
  const cab = ['Data', 'Tipo', 'Descrição', 'Categoria', 'Forma', 'Valor (R$)'];
  const corpo = linhas.map((l) => [dataBR(l.data), l.tipo, l.descricao, l.categoria, l.forma, l.valor].map(campo).join(';'));
  return '﻿' + [cab.join(';'), ...corpo].join('\r\n') + '\r\n';
}
