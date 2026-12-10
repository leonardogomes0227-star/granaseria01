import { RespostaFerramenta } from './RespostaFerramenta';
import { useEstado } from './store';
import { useHoje } from './useHoje';
import { brl, brl0, mesCurto, mesDe } from './datas';
import { Agora, MaisAjuda, Titulo } from './ui';
import { abrirAdicionar } from './AdicionarMov';
import { frase, resumoOnline } from './comprasOnline';
import { CalendarClock, Package, Percent, ShoppingBag, TrendingUp } from 'lucide-react';
import { FaixaKpis, GraficoBarras } from './PainelUI';

/* ---------- Compras online: quanto você gasta em lojas da internet e onde mais gasta ---------- */

const LOJAS_RAPIDAS = ['Shopee', 'Amazon', 'Mercado Livre', 'Shein', 'AliExpress', 'Magalu', 'Temu'];

export function ComprasOnline() {
  const e = useEstado();
  const mes = mesDe(useHoje());
  const r = resumoOnline(e, mes);
  const temHistorico = r.porMes.some((m) => m.total > 0);
  const tom = r.variacao !== null && r.variacao > 20 ? 'aviso' : r.qtd === 0 ? 'dica' : 'ok';
  return (
    <>
      <Titulo titulo="Compras online" sub="Quanto você gasta em lojas da internet e onde mais gasta." />
      <RespostaFerramenta id="online" />
      <Agora tom={tom} texto={r.qtd === 0 && !temHistorico ? 'Anote suas compras online e eu mostro quanto você gasta, em qual loja e se está aumentando.' : frase(r)}>
        <div className="gs-chips" role="group" aria-label="Anotar uma compra online" style={{ marginTop: 12 }}>
          {LOJAS_RAPIDAS.map((l) => (
            <button key={l} type="button" className="gs-chip" onClick={() => abrirAdicionar({ descricao: l, categoria: 'Compras' })}>+ {l}</button>
          ))}
          <button type="button" className="gs-chip" onClick={() => abrirAdicionar({ descricao: 'Compra online', categoria: 'Compras' })}>+ Outra loja</button>
        </div>
      </Agora>

      {(r.qtd > 0 || temHistorico) && (
        <FaixaKpis itens={[
          { rotulo: `Em ${mesCurto(mes)}`, valor: r.total, icone: ShoppingBag, tom: r.variacao !== null && r.variacao > 20 ? 'aviso' : '', nota: `${r.qtd} ${r.qtd === 1 ? 'compra' : 'compras'}` },
          { rotulo: 'Média por compra', valor: r.media, icone: Package, nota: r.maior ? `maior: ${brl0(r.maior.valor)}` : 'ainda sem compras' },
          { rotulo: 'Do que você gasta', valor: r.pctDoGasto ?? 0, formato: 'pct', icone: Percent, tom: (r.pctDoGasto ?? 0) >= 30 ? 'aviso' : '', nota: 'vai para compras online' },
          { rotulo: 'Mês passado', valor: r.anterior.total, icone: TrendingUp, tom: r.variacao !== null && r.variacao > 0 ? 'aviso' : r.variacao !== null && r.variacao < 0 ? 'ok' : '', nota: r.variacao === null ? 'sem compras' : r.variacao === 0 ? 'igual' : `este mês ${r.variacao > 0 ? '+' : ''}${r.variacao}%` },
        ]} />
      )}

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

      {r.ultimas.length > 0 && (
        <section className="gs-card">
          <p className="cm-eyebrow">Últimas compras online</p>
          <ul className="gs-lista">
            {r.ultimas.map((l) => <li key={l.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0' }}><span>{l.descricao}</span><b>{brl(l.valor)}</b></li>)}
          </ul>
        </section>
      )}

      <MaisAjuda titulo="Como eu sei o que foi compra online?">
        <p>Eu olho o <b>nome</b> que você escreveu ao anotar o gasto. Se tiver o nome de uma loja da internet (Shopee, Amazon, Mercado Livre, Shein, AliExpress, Magalu e outras) ou palavras como <b>online</b>, <b>site</b> ou <b>frete</b>, conta como compra online.</p>
        <p>Pelo WhatsApp funciona igual: mande <b>shopee 80 no pix</b> ou <b>compra online 120</b>, e para ver o resumo mande <b>compras online</b>.</p>
      </MaisAjuda>
    </>
  );
}
