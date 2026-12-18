import { useMemo } from 'react';
import { RespostaFerramenta } from './RespostaFerramenta';
import { Link } from 'react-router-dom';
import { useEstado } from './store';
import { useHoje } from './useHoje';
import { brl0, mesCurto, mesDe } from './datas';
import { compararMeses, evolucaoDividas, frasesDeEvolucao, gastosPorCategoria, matrizCategorias, patrimonioPorMes, planejadoXRealizado, serieMensal } from './evolucaoLogica';
import { Linha } from './graficos';
import { corDe } from './categorias';
import { Barra, Titulo, Vazio } from './ui';
import { GraficoPeriodo } from './GraficoPeriodo';
import { abrirAdicionar } from './AdicionarMov';
import { JanelaArea } from './JanelaArea';
import { Printer, ArrowDownRight, ArrowUpRight, PiggyBank, Scale } from 'lucide-react';
import { FaixaKpis, GraficoLinha, Heatmap, Rosca } from './PainelUI';

/* ---------- Evolução: cada gráfico responde uma pergunta. Sem dados suficientes, diz isso em vez de inventar. ---------- */

export function Evolucao() {
  const e = useEstado();
  const hoje = useHoje();
  const mes = mesDe(hoje);
  const serie = useMemo(() => serieMensal(e, hoje).filter((m) => m.temDados || m.mes === mes), [e, hoje, mes]);
  const frases = useMemo(() => frasesDeEvolucao(e, hoje), [e, hoje]);
  const cats = useMemo(() => gastosPorCategoria(e, mes), [e, mes]);
  const plan = useMemo(() => planejadoXRealizado(e, mes), [e, mes]);
  const dividas = useMemo(() => evolucaoDividas(e, hoje), [e, hoje]);
  const patri = useMemo(() => patrimonioPorMes(e, hoje), [e, hoje]);
  const mesesComDados = serie.filter((m) => m.temDados).length;
  const comp = useMemo(() => compararMeses(serie, mes), [serie, mes]);

  if (mesesComDados === 0)
    return (
      <>
        <Titulo titulo="Relatórios" sub="Como seu dinheiro está mudando." />
        <RespostaFerramenta id="relatorios" />
        <Vazio titulo="Ainda não há dados para mostrar" texto="Registre receitas e despesas e os relatórios aparecem aqui." acao="Adicionar movimentação" onAcao={() => abrirAdicionar()} avatar="gastos" />
      </>
    );

  return (
    <JanelaArea titulo="Relatórios" sub="Como seu dinheiro está mudando, mês a mês" acoes={<button type="button" className="gs-btn gs-sem-impressao" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Salvar em PDF</button>} abas={[{ id: 'resumo', rotulo: 'Resumo' }]}>
      {(aba) => (<>
      {aba && (<>
      {(() => {
        const atual = serie.find((x) => x.mes === mes);
        if (!atual) return null;
        const sobra = atual.receitas - atual.despesas;
        const ult = serie.slice(-6);
        return (
          <FaixaKpis itens={[
            { rotulo: 'Receitas', valor: atual.receitas, icone: ArrowUpRight, tom: 'ok', nota: atual.receitaEstimada ? 'estimada pela renda' : 'no mês', serie: ult.map((x) => x.receitas), bom: 'sobe' },
            { rotulo: 'Despesas', valor: atual.despesas, icone: ArrowDownRight, nota: 'dia a dia + contas pagas', serie: ult.map((x) => x.despesas), bom: 'desce' },
            { rotulo: 'Sobrou até agora', valor: sobra, icone: Scale, tom: sobra < 0 ? 'perigo' : 'ok', nota: sobra < 0 ? 'gastou mais do que entrou' : 'entrou menos o que já saiu', serie: ult.map((x) => x.receitas - x.despesas), bom: 'sobe' },
            { rotulo: 'Guardado', valor: atual.guardado, icone: PiggyBank, nota: 'no mês', serie: ult.map((x) => x.guardado), bom: 'sobe' },
          ]} />
        );
      })()}
      {serie.length >= 2 && (
        <GraficoLinha titulo="Receitas × despesas" sub="mês a mês" rotulos={serie.slice(-6).map((x) => mesCurto(x.mes))}
          series={[{ nome: 'Receitas', valores: serie.slice(-6).map((x) => x.receitas), cor: '#1c8a5e' }, { nome: 'Despesas', valores: serie.slice(-6).map((x) => x.despesas), cor: '#c2570f' }]} />
      )}
      {(() => {
        const meses = serie.slice(-6).map((x) => x.mes);
        const m = matrizCategorias(e, meses);
        return <Heatmap titulo="Onde o dinheiro mais vai" sub="categoria × mês" linhas={m.linhas} colunas={meses.map(mesCurto)} valores={m.valores} />;
      })()}
      {cats.length > 0 && <Rosca titulo="Gastos por categoria" sub="este mês" fatias={cats.slice(0, 6).map((c) => ({ nome: c.categoria, valor: c.valor, cor: corDe(c.categoria) }))} centro={<>{brl0(cats.reduce((t, c) => t + c.valor, 0))}<small>no mês</small></>} />}

      {frases.length > 0 ? (
        <section className="gs-card" aria-label="O que eu notei">
          <span className="gs-rotulo">O que eu notei</span>
          {frases.map((f) => <p key={f.id} className={`gs-frase ${f.tom}`}>{f.texto}</p>)}
        </section>
      ) : (
        <p className="gs-nota">Comparações aparecem depois do primeiro mês completo.</p>
      )}

      </>)}
      {aba && (<><details className="ms-mais"><summary>Ver mês a mês</summary>
      <h2 className="gs-h2">Receitas e despesas</h2>
      <GraficoPeriodo hoje={hoje} />
      {comp && (
        <>
          <h2 className="gs-h2">{mesCurto(comp.atual.mes)} × {mesCurto(comp.anterior.mes)}</h2>
          <div className="gs-card">
            {([['Receitas', comp.atual.receitas, comp.anterior.receitas], ['Despesas', comp.atual.despesas, comp.anterior.despesas], ['Economia', comp.atual.receitas - comp.atual.despesas, comp.anterior.receitas - comp.anterior.despesas]] as [string, number, number][]).map(([r, a, b]) => (
              <div className="gs-linha" key={r}><div className="gs-corpo"><b>{r}</b><small>{mesCurto(comp.anterior.mes)}: {brl0(b)}</small></div><span className="gs-valor">{brl0(a)}</span></div>
            ))}
          </div>
        </>
      )}

      </details></>)}
      {aba && (<><details className="ms-mais"><summary>Ver por categoria</summary>
      <h2 className="gs-h2">Gastos por categoria</h2>
      {cats.length > 0 ? (
        <div className="gs-card">
          {cats.map((c) => (
            <div className="gs-linha" key={c.categoria}>
              <span className="gs-ponto" style={{ background: corDe(c.categoria) }} aria-hidden="true" />
              <div className="gs-corpo"><b>{c.categoria}</b><small>{Math.round(c.pct)}% do mês{c.anterior > 0 ? ` · mês passado ${brl0(c.anterior)}` : ''}</small></div>
              <span className="gs-valor">{brl0(c.valor)}</span>
            </div>
          ))}
        </div>
      ) : <p className="gs-nota">Sem gastos do dia a dia neste mês ainda.</p>}

      <h2 className="gs-h2">Planejado × realizado</h2>
      {plan.length > 0 ? (
        <div className="gs-card">
          {plan.map((p) => {
            const pct = (p.realizado / p.planejado) * 100;
            return (
              <div key={p.categoria} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{p.categoria}</span><b className="gs-tab">{brl0(p.realizado)} de {brl0(p.planejado)}</b></div>
                <Barra pct={pct} tom={pct > 100 ? 'perigo' : pct < 80 ? 'ok' : ''} rotulo={`${p.categoria}: ${Math.round(pct)}% do limite`} />
              </div>
            );
          })}
        </div>
      ) : (
        <p className="gs-nota">Sem limites definidos. <Link to="/plano/orcamento">Definir limites</Link></p>
      )}

      </details></>)}
      {aba && (<><details className="ms-mais"><summary>Ver dívidas e guardado</summary>
      {dividas && (
        <>
          <h2 className="gs-h2">Dívidas</h2>
          <div className="gs-card">
            <div className="gs-trio">
              <div><span className="gs-rotulo">Falta pagar</span><b className="gs-tab">{brl0(dividas.total)}</b></div>
              <div><span className="gs-rotulo">Já paguei</span><b className="gs-tab">{brl0(dividas.pago)}</b></div>
            </div>
            {dividas.pago > 0 ? <Linha serie={dividas.porMes.map((m) => m.pago)} fim={mesCurto(mes)} rotulo="Quanto você pagou de dívida por mês" /> : <p className="gs-nota">Quando você registrar pagamentos, mostro a evolução aqui.</p>}
            <Link to="/plano/dividas" className="gs-btn link">Ver plano de dívidas</Link>
          </div>
        </>
      )}

      {patri && (
        <>
          <h2 className="gs-h2">Valor guardado</h2>
          <div className="gs-card"><Linha serie={patri.map((p) => p.valor)} fim={brl0(patri[patri.length - 1].valor)} rotulo="Valor guardado ao fim de cada mês" /></div>
        </>
      )}
      </details></>)}
      <Link to="/ferramentas/check-in-mensal" className="gs-btn sec cheio" style={{ margin: '4px 0 12px' }}>Fazer o check-in do mês</Link>
      </>)}
    </JanelaArea>
  );
}
