import { useId } from 'react';
import { brl0 } from './datas';

/* ---------- Fluxo do mês: quanto já saiu, dia a dia, em uma linha só ---------- */

export function FluxoMes({ gastos, mes, hoje, oculto }: { gastos: { data: string; valor: number }[]; mes: string; hoje: string; oculto: boolean }) {
  const id = useId().replace(/:/g, '');
  const diaHoje = hoje.startsWith(mes) ? Number(hoje.slice(8, 10)) : 31;
  const dias = Math.max(2, Math.min(diaHoje, 31));
  const porDia = Array.from({ length: dias }, () => 0);
  for (const g of gastos) { if (g.data.startsWith(mes)) { const d = Number(g.data.slice(8, 10)); if (d >= 1 && d <= dias) porDia[d - 1] += g.valor; } }
  let acc = 0;
  const serie = porDia.map((v) => (acc += v));
  const total = acc;
  const W = 220, H = 96, P = 6;
  const max = Math.max(1, total);
  const x = (i: number) => P + (i / (dias - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - (v / max) * (H - 2 * P);
  const linha = serie.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const area = `${linha} L${x(dias - 1).toFixed(1)} ${H - P} L${x(0).toFixed(1)} ${H - P} Z`;
  const ultimo = serie[serie.length - 1];
  return (
    <section className="rv-card rv-fluxo" aria-label="Fluxo de gastos do mês">
      <h2>Fluxo do mês</h2>
      <p className="rv-fluxo-v">{oculto ? 'R$ ••••' : brl0(total)} <small>gastos até hoje</small></p>
      {total > 0 ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Gastos acumulados no mês: ${brl0(total)}`} preserveAspectRatio="none">
          <defs><linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2f9871" stopOpacity=".35" /><stop offset="100%" stopColor="#2f9871" stopOpacity="0" /></linearGradient></defs>
          <path d={area} fill={`url(#g${id})`} />
          <path d={linha} fill="none" stroke="#238a64" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <circle cx={x(dias - 1)} cy={y(ultimo)} r="3.5" fill="#fff" stroke="#238a64" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : <p className="rv-fluxo-vazio">Anote o primeiro gasto e a linha aparece aqui.</p>}
      <small className="rv-fluxo-leg">Do dia 1 ao dia {dias}</small>
    </section>
  );
}
