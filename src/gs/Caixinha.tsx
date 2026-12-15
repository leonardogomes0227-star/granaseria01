import { useMemo, useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { CampoDinheiro, CampoNumero, Titulo } from './ui';
import { brl0 } from './datas';
import { lerMercadoSalvo } from './mercadoCache';
import { patrimonioGuardado } from './selectores';
import { useEstado } from './store';
import { porPrazo, simularCaixinha } from './caixinhaLogica';

/* ---------- Caixinha: quanto o dinheiro guardado rende por mês, em CDB de liquidez diária ("cofrinho") ---------- */

const CDI_PADRAO = 14.5;

export function Caixinha() {
  const e = useEstado();
  const cdiSalvo = lerMercadoSalvo()?.cdiAnualPct;
  const [inicial, setInicial] = useState(() => Math.round(Math.max(0, patrimonioGuardado(e))));
  const [mensal, setMensal] = useState(300);
  const [meses, setMeses] = useState<number | ''>(12);
  const [pct, setPct] = useState<number | ''>(100);
  const [cdi, setCdi] = useState<number | ''>(typeof cdiSalvo === 'number' && cdiSalvo > 0 ? Math.round(cdiSalvo * 100) / 100 : CDI_PADRAO);
  const base = { inicial, mensal, pctCdi: Number(pct) || 0, cdiAnualPct: Number(cdi) || 0 };
  const r = useMemo(() => simularCaixinha({ ...base, meses: Number(meses) || 0 }), [inicial, mensal, meses, pct, cdi]); // eslint-disable-line react-hooks/exhaustive-deps
  const prazos = useMemo(() => porPrazo(base), [inicial, mensal, pct, cdi]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="gs-tela">
      <Titulo titulo="Caixinha" sub="Veja quanto o dinheiro guardado rende por mês numa caixinha (cofrinho) que paga uma parte do CDI." />
      <section className="gs-card" aria-label="Seus números">
        <CampoDinheiro rotulo="Quanto você já tem guardado" valor={inicial} onChange={setInicial} />
        <CampoDinheiro rotulo="Quanto vai guardar por mês" valor={mensal} onChange={setMensal} />
        <CampoNumero rotulo="Por quanto tempo" valor={meses} onChange={setMeses} min={1} max={600} sufixo="meses" />
        <CampoNumero rotulo="A caixinha rende quanto do CDI" valor={pct} onChange={setPct} min={1} max={200} sufixo="% do CDI" passo={1} />
        <CampoNumero rotulo="CDI por ano (ajuste se mudou)" valor={cdi} onChange={setCdi} min={1} max={60} sufixo="% a.a." passo={0.1} />
      </section>
      {r ? (
        <section className="gs-card gs-resultado" aria-label="Resultado">
          <p className="gs-sub" style={{ margin: 0 }}>Em {Math.floor(Number(meses))} {Math.floor(Number(meses)) === 1 ? 'mês' : 'meses'} você teria</p>
          <p style={{ margin: '4px 0', fontSize: 34, fontWeight: 700 }}>{brl0(r.liquido)}</p>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.7 }}>
            <li>Você colocou: <b>{brl0(r.guardado)}</b></li>
            <li>Rendeu, já sem imposto: <b>{brl0(r.rendimentoLiquido)}</b></li>
            <li>Imposto de renda descontado: {brl0(r.ir)}</li>
          </ul>
          <p className="gs-mudo" style={{ marginTop: 10 }}>Quanto mais tempo parado, menor o imposto: hoje a alíquota do dinheiro mais antigo seria de {Math.round(r.aliquotaFinal * 1000) / 10}%.</p>
        </section>
      ) : <p className="gs-banner">Coloque um valor e o prazo para ver a conta.</p>}
      {prazos.length > 0 && (
        <section className="gs-card" aria-label="Esperar mais compensa">
          <h2 className="gs-h2"><PiggyBank size={18} aria-hidden="true" /> E se esperar mais?</h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
            {prazos.map(({ meses: m, r: x }) => (
              <li key={m} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span>{m === 1 ? '1 mês' : m % 12 === 0 ? `${m / 12} ${m === 12 ? 'ano' : 'anos'}` : `${m} meses`}</span>
                <b>{brl0(x.liquido)} <small className="gs-mudo">(+{brl0(x.rendimentoLiquido)})</small></b>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="gs-mudo">É uma estimativa para você comparar. O que cada banco paga e o CDI do dia podem mudar o resultado. Não é recomendação de investimento.</p>
    </div>
  );
}
