import { fmtDay } from '../dates';
import { useState } from 'react';
import { CheckinEntry } from '../types';
import { checkinActionPlan } from '../calculations';
import { getCheckins, addCheckin } from '../config';
import { ToolShell, ToolNavProps, MoneyField } from './Tools';
import { CountUp, AnimatedFill } from './motion';
import { getEstado } from '../gs/store';
import { guardadoNoMes, totalFixos, totalVariaveis } from '../gs/selectores';
import { totalDividas } from '../gs/dividas';
import { mesDe, hoje as hojeApp } from '../gs/datas';

function savingsRateOf(e: CheckinEntry): number {
  return e.monthlyIncome > 0 ? (e.currentSavings / e.monthlyIncome) * 100 : 0;
}

export function CheckInTool(nav: ToolNavProps) {
  const [entries, setEntries] = useState<CheckinEntry[]>(() => getCheckins());
  const [showForm, setShowForm] = useState(entries.length === 0);

  // já abre preenchido com o que o app sabe; a pessoa só confere
  const [auto] = useState(() => {
    try {
      const e = getEstado();
      const mes = mesDe(hojeApp());
      return { renda: e.config.renda || 0, guardado: guardadoNoMes(e, mes), gastos: totalFixos(e, mes) + totalVariaveis(e, mes), divida: totalDividas(e.dividas) };
    } catch { return { renda: 0, guardado: 0, gastos: 0, divida: 0 }; }
  });
  const [income, setIncome] = useState(auto.renda || entries[entries.length - 1]?.monthlyIncome || 0);
  const [savings, setSavings] = useState(auto.guardado);
  const [expenses, setExpenses] = useState(Math.round(auto.gastos));
  const [debt, setDebt] = useState(Math.round(auto.divida) || entries[entries.length - 1]?.totalDebt || 0);

  const submit = () => {
    const entry: CheckinEntry = {
      date: new Date().toISOString(),
      monthlyIncome: income,
      currentSavings: savings,
      totalExpenses: expenses,
      totalDebt: debt,
    };
    addCheckin(entry);
    setEntries((prev) => [...prev, entry]);
    setShowForm(false);
  };

  const last = entries[entries.length - 1];
  const prev = entries.length > 1 ? entries[entries.length - 2] : null;
  const rateNow = last ? savingsRateOf(last) : 0;
  const ratePrev = prev ? savingsRateOf(prev) : null;
  const maxRate = Math.max(10, ...entries.map(savingsRateOf));
  const maxDebt = Math.max(1, ...entries.map((e) => e.totalDebt));
  const actionPlan = last ? checkinActionPlan(last) : [];

  return (
    <ToolShell id="checkin" {...nav}>

        {!showForm && last && (
          <>
            <p className="wizard-sub">
              Último check-in em {fmtDay(last.date)}.
            </p>

            <div className="diag-section">
              <p className="diag-label">Taxa de poupança</p>
              <p className="diag-number">
                <CountUp value={rateNow} format={(n) => `${n.toFixed(0)}%`} />
                {ratePrev !== null && (
                  <span style={{ fontSize: 14, color: rateNow >= ratePrev ? 'var(--gold-deep)' : 'var(--clay)', marginLeft: 10, fontFamily: "'IBM Plex Sans',sans-serif" }}>
                    {rateNow >= ratePrev ? '▲' : '▼'} {Math.abs(rateNow - ratePrev).toFixed(0)}pp vs. mês anterior
                  </span>
                )}
              </p>
            </div>

            {entries.length > 1 && (
              <div className="diag-section">
                <p className="diag-label">Histórico de poupança</p>
                {entries.map((e, i) => (
                  <div className="bar-row" key={i}>
                    <span className="bar-label">{new Date(e.date).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })}</span>
                    <div className="bar-track">
                      <AnimatedFill className="bar-fill" pct={(savingsRateOf(e) / maxRate) * 100} delay={i * 80} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {entries.length > 1 && entries.some((e) => e.totalDebt > 0) && (
              <div className="diag-section">
                <p className="diag-label">Histórico de dívida total</p>
                {entries.map((e, i) => (
                  <div className="bar-row" key={i}>
                    <span className="bar-label">{new Date(e.date).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })}</span>
                    <div className="bar-track">
                      <AnimatedFill className="bar-fill" pct={(e.totalDebt / maxDebt) * 100} delay={i * 80} style={{ background: 'var(--clay)' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="diag-section">
              <p className="diag-label">Seu plano de ação desse mês</p>
              <div className="action-list">
                {actionPlan.map((item, i) => (
                  <div className="action-item" key={i}>
                    <span className="action-num">{String(i + 1).padStart(2, '0')}</span>
                    <p>{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <button className="btn-primary" type="button" onClick={() => setShowForm(true)} style={{ marginTop: 8 }}>
              Fazer novo check-in
            </button>
          </>
        )}

        {showForm && (
          <>
            <p className="wizard-sub">Já preenchi com o que você anotou no app. Confira e toque em salvar.</p>
            <MoneyField label="Renda mensal" value={income} onChange={setIncome} autoFocus />
            <MoneyField label="Quanto guardou esse mês" value={savings} onChange={setSavings} />
            <MoneyField label="Total de gastos esse mês" value={expenses} onChange={setExpenses} />
            <MoneyField label="Total de dívidas hoje" value={debt} onChange={setDebt} />
            <button className="btn-primary" type="button" onClick={submit} disabled={income <= 0}>
              Salvar check-in
            </button>
          </>
        )}

    </ToolShell>
  );
}
