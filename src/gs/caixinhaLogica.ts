/* ---------- Caixinha: quanto rende o dinheiro parado em "caixinha"/"cofrinho" (CDB com liquidez diária, tipicamente % do CDI) ---------- */
// Estimativa: aplica % do CDI sobre a taxa mensal equivalente ao CDI anual e desconta o IR regressivo sobre o rendimento
// de cada depósito (cada um conta o seu prazo). O IOF só pesa nos primeiros 30 dias e some a partir daí; aqui o prazo mínimo é 1 mês.

export const aliquotaIR = (dias: number) => (dias <= 180 ? 0.225 : dias <= 360 ? 0.2 : dias <= 720 ? 0.175 : 0.15);

export interface EntradaCaixinha {
  inicial: number; // já guardado
  mensal: number; // quanto vai somar a cada mês
  meses: number;
  pctCdi: number; // 100 = rende o mesmo que o CDI
  cdiAnualPct: number;
  isento?: boolean; // LCI/LCA: sem imposto de renda
}
export interface ResultadoCaixinha {
  guardado: number; // o que a pessoa colocou
  bruto: number; // total antes do imposto
  ir: number;
  liquido: number; // total depois do imposto
  rendimentoLiquido: number;
  aliquotaFinal: number; // alíquota do depósito mais antigo
}

const arred = (n: number) => Math.round(n * 100) / 100;

export function simularCaixinha(x: EntradaCaixinha): ResultadoCaixinha | null {
  const meses = Math.floor(x.meses);
  if (!(meses >= 1) || !(x.cdiAnualPct > 0) || !(x.pctCdi > 0) || x.inicial < 0 || x.mensal < 0 || x.inicial + x.mensal <= 0) return null;
  const i = ((1 + x.cdiAnualPct / 100) ** (1 / 12) - 1) * (x.pctCdi / 100);
  let guardado = 0, bruto = 0, ir = 0;
  // o depósito do mês k (k = 0 é o valor inicial) rende (meses − k) meses
  for (let k = 0; k < meses; k++) {
    const dep = (k === 0 ? x.inicial : 0) + x.mensal;
    if (dep <= 0) continue;
    const n = meses - k;
    const final = dep * (1 + i) ** n;
    const rend = final - dep;
    guardado += dep;
    bruto += final;
    ir += x.isento ? 0 : rend * aliquotaIR(Math.round((n * 365) / 12));
  }
  const liquido = bruto - ir;
  return { guardado: arred(guardado), bruto: arred(bruto), ir: arred(ir), liquido: arred(liquido), rendimentoLiquido: arred(liquido - guardado), aliquotaFinal: x.isento ? 0 : aliquotaIR(Math.round((meses * 365) / 12)) };
}

/** O mesmo dinheiro em prazos diferentes: mostra o que esperar mais rende. */
export const PRAZOS_CAIXINHA = [1, 3, 6, 12, 24];
export function porPrazo(x: Omit<EntradaCaixinha, 'meses'>): { meses: number; r: ResultadoCaixinha }[] {
  return PRAZOS_CAIXINHA.flatMap((meses) => { const r = simularCaixinha({ ...x, meses }); return r ? [{ meses, r }] : []; });
}
