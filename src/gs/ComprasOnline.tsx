import { useState } from 'react';
import { RespostaFerramenta } from './RespostaFerramenta';
import { useEstado } from './store';
import { useHoje } from './useHoje';
import { brl, brl0, mesCurto, mesDe } from './datas';
import { Agora, Barra, CampoDinheiro, MaisAjuda, Titulo } from './ui';
import { salvarConfig } from './acoes';
import { toast } from '../components/ui/Toast';
import { abrirAdicionar } from './AdicionarMov';
import { frase, resumoOnline, usoDoLimite } from './comprasOnline';
import { CalendarClock, Package, Percent, ShoppingBag, TrendingUp } from 'lucide-react';
import { FaixaKpis, GraficoBarras } from './PainelUI';

/* ---------- Compras online: quanto você gasta em lojas da internet e onde mais gasta ---------- */

const VALORES_LIMITE = [100, 200, 300, 500];

/** Quanto a pessoa aceita gastar por mês em compras online: escolhe com um toque e acompanha a barra encher. */
function Limite({ total, limite, mesPassado }: { total: number; limite?: number; mesPassado: number }) {
  const [editando, setEditando] = useState(false);
  const [outro, setOutro] = useState(0);
  const definir = (n: number) => { if (n > 0) { salvarConfig({ limiteOnline: Math.round(n) }); toast(`Limite de ${brl0(n)} definido`); setEditando(false); setOutro(0); } };
  if (limite && !editando) {
    const u = usoDoLimite(total, limite);
    return (
      <section className="gs-card">
        <p className="cm-eyebrow">Seu limite do mês</p>
        <p style={{ marginBottom: 8 }}>
          {u.estado === 'passou' ? <>Você <b>passou {brl(-u.restante)}</b> do limite de {brl0(limite)}.</> : <>Você usou <b>{brl(total)}</b> de {brl0(limite)} ({u.pct}%). {u.estado === 'perto' ? 'Está perto, segure as próximas.' : <>Ainda pode gastar <b>{brl(u.restante)}</b>.</>}</>}
        </p>
        <Barra pct={Math.min(100, u.pct)} tom={u.estado === 'passou' ? 'perigo' : u.estado === 'ok' ? 'ok' : ''} rotulo={`${u.pct}% do limite de compras online`} />
        <div className="gs-acoes" style={{ marginTop: 12 }}>
          <button type="button" className="gs-btn sec" onClick={() => setEditando(true)}>Mudar limite</button>
          <button type="button" className="gs-btn sec" onClick={() => { salvarConfig({ limiteOnline: undefined }); toast('Limite tirado'); }}>Tirar limite</button>
        </div>
      </section>
    );
  }
  return (
    <section className="gs-card">
      <p className="cm-eyebrow">Quanto você aceita gastar por mês?</p>
      <p className="cm-mudo" style={{ marginBottom: 10 }}>Escolha um limite e eu mostro quanto já foi, avisando quando chegar perto.</p>
      <div className="gs-chips" role="group" aria-label="Escolher o limite do mês">
        {VALORES_LIMITE.map((v) => <button key={v} type="button" className="gs-chip" onClick={() => definir(v)}>{brl0(v)}</button>)}
        {mesPassado > 0 && <button type="button" className="gs-chip" onClick={() => definir(mesPassado)}>Igual ao mês passado · {brl0(mesPassado)}</button>}
      </div>
      <div style={{ marginTop: 12 }}>
        <CampoDinheiro rotulo="Ou digite outro valor" valor={outro} onChange={setOutro} />
        <div className="gs-acoes" style={{ marginTop: 10 }}>
          <button type="button" className="gs-btn" disabled={outro <= 0} onClick={() => definir(outro)}>Definir limite</button>
          {editando && <button type="button" className="gs-btn sec" onClick={() => setEditando(false)}>Cancelar</button>}
        </div>
      </div>
    </section>
  );
}

const LOJAS_RAPIDAS = ['Shopee', 'Amazon', 'Mercado Livre', 'Shein', 'AliExpress', 'Magalu', 'Temu'];

export function ComprasOnline() {
  const e = useEstado();
  const mes = mesDe(useHoje());
  const r = resumoOnline(e, mes);
  const temHistorico = r.porMes.some((m) => m.total > 0);
  const limite = e.config.limiteOnline;
  const uso = limite ? usoDoLimite(r.total, limite) : null;
  const tom = uso?.estado === 'passou' ? 'perigo' : uso?.estado === 'perto' || (r.variacao !== null && r.variacao > 20) ? 'aviso' : r.qtd === 0 ? 'dica' : 'ok';
  return (
    <>
      <Titulo titulo="Compras online" sub="Quanto você gasta em lojas da internet e onde mais gasta." />
      <RespostaFerramenta id="online" />
      <Agora tom={tom} texto={r.qtd === 0 && !temHistorico ? 'Anote suas compras online e eu mostro quanto você gasta, em qual loja e se está aumentando.' : frase(r)}>
        <div className="on-lojas" role="group" aria-label="Anotar uma compra online">
          {LOJAS_RAPIDAS.map((l) => (
            <button key={l} type="button" className="gs-chip" onClick={() => abrirAdicionar({ descricao: l, categoria: 'Compras' })}>+ {l}</button>
          ))}
          <button type="button" className="gs-chip" onClick={() => abrirAdicionar({ descricao: 'Compra online', categoria: 'Compras' })}>+ Outra loja</button>
        </div>
      </Agora>

      <Limite total={r.total} limite={limite} mesPassado={Math.round(r.anterior.total)} />

      {(r.qtd > 0 || temHistorico) && (
        <div className="on-kpis"><FaixaKpis itens={[
          { rotulo: `Em ${mesCurto(mes)}`, valor: r.total, icone: ShoppingBag, tom: r.variacao !== null && r.variacao > 20 ? 'aviso' : '', nota: `${r.qtd} ${r.qtd === 1 ? 'compra' : 'compras'}` },
          { rotulo: 'Média por compra', valor: r.media, icone: Package, nota: r.maior ? `maior: ${brl0(r.maior.valor)}` : 'ainda sem compras' },
          { rotulo: 'Do que você gasta', valor: r.pctDoGasto ?? 0, formato: 'pct', icone: Percent, tom: (r.pctDoGasto ?? 0) >= 30 ? 'aviso' : '', nota: 'vai para compras online' },
          { rotulo: 'Mês passado', valor: r.anterior.total, icone: TrendingUp, tom: r.variacao !== null && r.variacao > 0 ? 'aviso' : r.variacao !== null && r.variacao < 0 ? 'ok' : '', nota: r.variacao === null ? 'sem compras' : r.variacao === 0 ? 'igual' : `este mês ${r.variacao > 0 ? '+' : ''}${r.variacao}%` },
        ]} /></div>
      )}

      {r.ultimas.length > 0 && (
        <section className="gs-card">
          <p className="cm-eyebrow">Últimas compras online <span className="cm-mudo" style={{ textTransform: 'none' }}>· toque para editar</span></p>
          <ul className="gs-lista">
            {r.ultimas.map((l) => (
              <li key={l.id}>
                <button type="button" aria-label={`Editar ${l.descricao}`} onClick={() => abrirAdicionar({ editarGasto: l })} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, width: '100%', minHeight: 44, alignItems: 'center', background: 'none', border: 0, padding: '4px 0', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
                  <span>{l.descricao}</span><b>{brl(l.valor)}</b>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(r.porLoja.length > 0 || temHistorico || r.parcelas.qtd > 0 || r.delivery.qtd > 0) && (
        <MaisAjuda titulo="Ver mais detalhes (lojas, meses, parcelas)">
      {r.porLoja.length > 0 && (
        <GraficoBarras titulo="Onde você mais compra" sub={`em ${mesCurto(mes)}`} dados={r.porLoja.slice(0, 6).map((x, i) => ({ rotulo: x.loja, valor: x.total, tom: i === 0 ? 'aviso' : '', legenda: `${x.qtd} ${x.qtd === 1 ? 'compra' : 'compras'}` }))} />
      )}
      {temHistorico && (
        <GraficoBarras titulo="Os últimos 4 meses" sub="total em compras online" dados={r.porMes.slice(-4).map((m) => ({ rotulo: mesCurto(m.mes).split('/')[0], valor: m.total, tom: m.mes === mes ? 'aviso' : '' }))} />
      )}

      {r.parcelas.qtd > 0 && (
        <section className="gs-card">
          <p className="cm-eyebrow"><CalendarClock size={14} aria-hidden="true" /> Parcelas que ainda vêm</p>
          <p><b>{brl(r.parcelas.aindaFalta)}</b> ainda vão cair nas próximas faturas, de {r.parcelas.qtd} {r.parcelas.qtd === 1 ? 'compra' : 'compras'} em lojas online.</p>
          <p className="cm-mudo">Isso já pesa <b>{brl(r.parcelas.porMes)} por mês</b> antes de você comprar qualquer coisa nova.</p>
        </section>
      )}

      {r.delivery.qtd > 0 && (
        <section className="gs-card">
          <p className="cm-eyebrow">Delivery (iFood e parecidos)</p>
          <p><b>{brl(r.delivery.total)}</b> em {r.delivery.qtd} {r.delivery.qtd === 1 ? 'pedido' : 'pedidos'} este mês. Não entra na conta acima, mas também sai do seu bolso.</p>
        </section>
      )}

        </MaisAjuda>
      )}

      <MaisAjuda titulo="Como eu sei o que foi compra online?">
        <p>Eu olho o <b>nome</b> que você escreveu ao anotar o gasto. Se tiver o nome de uma loja da internet (Shopee, Amazon, Mercado Livre, Shein, AliExpress, Magalu e outras) ou palavras como <b>online</b>, <b>site</b> ou <b>frete</b>, conta como compra online.</p>
        <p>Pelo WhatsApp funciona igual: mande <b>shopee 80 no pix</b> ou <b>compra online 120</b>, e para ver o resumo mande <b>compras online</b>.</p>
      </MaisAjuda>
    </>
  );
}
