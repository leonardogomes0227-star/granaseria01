// O painel do Início refeito a partir do vídeo de referência, página por página (em areia e dourado):
//  Funil  = "Funnels": lista de funis à esquerda, colunas grandes, chips, comparação com o mês passado e dois cartões embaixo.
//  Contas = "Campaigns": quadro em colunas (Atrasadas, Vencem logo, Mais pra frente, Pagas) e a aba Resultados.
//  Mapa   = "Cohorts": quatro cartões e a tabela de calor com a linha destacada.
// A pílula das abas estica e desliza como no vídeo; o título embaralha; o conteúdo entra com desfoque, cartão por cartão.
import { FaixaNatal } from './Natal';
import { reduzivelDoMes } from './recuperacaoLogica';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { Link } from 'react-router-dom';
import { Award, CalendarDays, Check, Lock, ArrowDownRight, ArrowUpRight, Eye, EyeOff, Flame, PiggyBank, Plus, Receipt, Share2, TrendingUp, Wallet, type LucideIcon } from 'lucide-react';
import { brl0, mesDe, nomeMes } from './datas';
import { useContagem } from './base';
import { painelVidro } from './painelVidro';
import { definirOculto, mascarar, useOculto } from './privacidade';
import { saldoAtual } from './dividas';
import { ritmoDoMes } from './ritmo';
import { frasesDeEvolucao, serieMensal } from './evolucaoLogica';
import { saudeFinanceira } from './saude';
import { compromissosDoMes, contasDoMes, detalheDisponivel, patrimonioGuardado, reservaMeta, totalVariaveis } from './selectores';
import { ProximoPasso } from './ProximoPasso';
import { FluxoMes } from './FluxoMes';
import { useEstado } from './store';
import { useHoje } from './useHoje';
import { tocar } from './sons';
import { abrirAdicionar } from './AdicionarMov';
import { BarraPerguntar } from './Assistente';
import { ZapPainel } from './ZapPainel';
import { OQueFazer } from './OQueFazer';
import { diasSeguidos } from './sequencia';
import './painelVideo.css';
import './painelRv.css';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dataCurta = (iso: string) => `${Number(iso.slice(8, 10))} ${MESES[Number(iso.slice(5, 7)) - 1]}`;
const cap = (t: string) => t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1);

const ICONE_KPI: Record<string, LucideIcon> = { saldo: Wallet, receitas: TrendingUp, despesas: Receipt, divida: Receipt, guardado: PiggyBank };

function N({ v, oculto }: { v: number; oculto: boolean }) {
  const n = useContagem(v, 900);
  return <>{oculto ? mascarar(brl0(v), true) : brl0(n)}</>;
}

/** Título que embaralha as letras e se resolve da esquerda para a direita, como no vídeo. */
/** O título aparece direto. (Antes as letras se embaralhavam ao abrir; no celular parecia texto quebrado.) */
export function useEmbaralhar(texto: string): string {
  return texto;
}

/** Abas com a pílula que estica: a borda da frente corre rápido e a de trás vem depois (o slidePill do vídeo). */
export function Abas<T extends string>({ itens, valor, onMudar, pequeno }: { itens: { id: T; rotulo: string; Icone?: LucideIcon; n?: number }[]; valor: T; onMudar: (v: T) => void; pequeno?: boolean }) {
  const caixa = useRef<HTMLDivElement>(null);
  const antes = useRef(0);
  const [p, setP] = useState<{ l: number; r: number; fwd: boolean } | null>(null);
  useLayoutEffect(() => {
    const box = caixa.current;
    const el = box?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!box || !el) return;
    const l = el.offsetLeft;
    const r = box.offsetWidth - (l + el.offsetWidth);
    setP({ l, r, fwd: l >= antes.current });
    antes.current = l;
  }, [valor, itens.length]);
  const lider = '.36s cubic-bezier(.215, .61, .355, 1)';
  const seguidor = '.55s cubic-bezier(.65, 0, .35, 1)';
  return (
    <div className={`rv-abas${pequeno ? ' peq' : ''}`} ref={caixa} role="tablist">
      {p && <i className="rv-selo-st" aria-hidden="true" style={{ left: p.l, right: p.r, transition: p.fwd ? `left ${seguidor}, right ${lider}` : `left ${lider}, right ${seguidor}` }} />}
      {itens.map(({ id, rotulo, Icone, n }) => (
        <button key={id} type="button" role="tab" aria-selected={id === valor} className={id === valor ? 'on' : ''} onClick={() => { if (id !== valor) { tocar('deslizar'); onMudar(id); } }}>
          {Icone && <Icone size={15} aria-hidden="true" />}{rotulo}{n ? <em>{n}</em> : null}
        </button>
      ))}
    </div>
  );
}

interface Passo { id: string; rotulo: string; valor: number; nota?: string | null; ref?: number | null; tom?: 'ouro' | 'verde' | 'vermelho' }
interface Funil { id: string; nome: string; resumo: string; desc: string; pct: number; delta?: { pct: number; bom: boolean } | null; passos: Passo[] }

function Colunas({ passos, sel, onSel, m, comparar, rotuloPct }: { passos: Passo[]; sel: number; onSel: (i: number) => void; m: (t: string) => string; comparar: boolean; rotuloPct: (p: Passo) => string }) {
  const base = Math.max(1, ...passos.map((x) => Math.abs(x.valor)));
  return (
    <div className="pv-cols" style={{ gridTemplateColumns: `repeat(${passos.length}, minmax(0, 1fr))` }}>
      {passos.map((ps, i) => {
        const h = Math.max(ps.valor > 0 ? 4 : 2, Math.min(100, (Math.abs(ps.valor) / base) * 100));
        const anterior = i > 0 ? passos[i - 1].valor : 0;
        const conv = i > 0 && anterior > 0 ? (ps.valor / anterior) * 100 : null;
        const segue = conv !== null && conv <= 100 ? conv : null;
        const refH = ps.ref != null ? Math.max(2, Math.min(100, (ps.ref / base) * 100)) : null;
        return (
          <button key={ps.id} type="button" className={`pv-col${i === sel ? ' on' : ''}${ps.tom === 'verde' ? ' fim' : ''}${ps.tom === 'vermelho' || ps.valor < 0 ? ' neg' : ''}`} onClick={() => { onSel(i); tocar('tique'); }} onPointerEnter={() => { if (i !== sel) tocar('tique2'); }} aria-pressed={i === sel} style={{ ['--i' as string]: i }}>
            <small>{i + 1}. {ps.rotulo}</small>
            <b>{m(brl0(ps.valor))}</b>
            <em>{rotuloPct(ps)}</em>
            <span className="box">
              <i style={{ height: `${h}%`, animationDelay: `${0.25 + i * 0.12}s` }} />
              {comparar && refH !== null && <s style={{ bottom: `${refH}%` }} />}
              {segue !== null && <u>{Math.round(segue)}%</u>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** O pico do app: o número do dia sobe animado até o valor (uma vez por abertura do app) e brilha ao chegar. */
function useContagem(alvo: number) {
  const [animar] = useState(() => {
    try { if (sessionStorage.getItem('gs-pico') === '1') return false; } catch { return false; }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [v, setV] = useState(animar ? 0 : alvo);
  const [fim, setFim] = useState(false);
  const [rodando, setRodando] = useState(animar);
  useEffect(() => {
    if (!rodando || alvo <= 0) { if (rodando) setRodando(false); return; }
    try { sessionStorage.setItem('gs-pico', '1'); } catch { /* ok */ }
    const t0 = performance.now(); let raf = 0; let t2 = 0;
    const passo = (t: number) => {
      const x = Math.min(1, (t - t0) / 1300);
      setV(Math.round(alvo * (1 - Math.pow(1 - x, 3))));
      if (x < 1) raf = requestAnimationFrame(passo);
      else { setRodando(false); setFim(true); t2 = window.setTimeout(() => setFim(false), 1400); }
    };
    raf = requestAnimationFrame(passo);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(t2); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodando, alvo > 0]);
  return { v: rodando ? v : alvo, fim };
}

export function PainelVideo({ resumoMes, nome, onCompartilhar, onSaldo, onPagar }: { nome?: string; onCompartilhar: () => void; resumoMes?: { mes: string; sobraPct: number; dias: number } | null; onSaldo: () => void; onPagar: (id: string) => void }) {
  const e = useEstado();
  const hoje = useHoje();
  const oculto = useOculto();
  const mes = mesDe(hoje);
  const mesNome = nomeMes(mes).split(' ')[0].toLowerCase();
  const p = useMemo(() => painelVidro(e, hoje), [e, hoje]);
  const disp = useMemo(() => detalheDisponivel(e, mes, hoje), [e, mes, hoje]);
  const contas = useMemo(() => contasDoMes(e, mes, hoje), [e, mes, hoje]);
  const ritmo = useMemo(() => ritmoDoMes(e, hoje), [e, hoje]);
  const vsMesPassado = useMemo(() => frasesDeEvolucao(e, hoje).find((x) => x.id === 'mes-menos' || x.id === 'mes-mais') ?? null, [e, hoje]);
  const serieAtual = useMemo(() => serieMensal(e, hoje, 1).find((x) => x.mes === mes) ?? null, [e, hoje, mes]);
  const saude = useMemo(() => (e.config.renda > 0 ? saudeFinanceira(e, mes, hoje) : null), [e, mes, hoje]);
  const m = (t: string) => (oculto ? mascarar(t, oculto) : t);
  const funilId = 'mes';
  const [sel, setSel] = useState(0);
  const [comparar, setComparar] = useState(true);
  const [chip, setChip] = useState('todas');

  // o painel abre com um sopro que sobe e um brilho; só toca depois do primeiro gesto da pessoa
  useEffect(() => { const t = setTimeout(() => tocar('subir'), 120); const t2 = setTimeout(() => tocar('brilho'), 1000); return () => { clearTimeout(t); clearTimeout(t2); }; }, []);
  useEffect(() => { setSel(0); }, [funilId]);
  // o foco de luz dourado segue o cursor dentro de cada cartão
  const quadro = useRef(0);
  const seguir = (ev: PE<HTMLDivElement>) => {
    if (ev.pointerType !== 'mouse' || quadro.current) return;
    const { clientX, clientY } = ev;
    const alvo = ev.target as HTMLElement;
    quadro.current = requestAnimationFrame(() => {
      quadro.current = 0;
      const el = alvo.closest<HTMLElement>('.pv-p, .pv-kpi, .rv-card, .pu-kpi, .pu-vidro, .cm-card, .gs-card');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${clientX - r.left}px`);
      el.style.setProperty('--my', `${clientY - r.top}px`);
    });
  };


  // ---------- dados ----------
  const kpi = (id: string) => p.kpis.find((k) => k.id === id);
  const guardado = Math.max(0, patrimonioGuardado(e));
  const metaReserva = reservaMeta(e, mes);
  const anteriorDe = (id: string) => { const k = kpi(id); return k && k.valor !== null && k.delta && k.delta.pct !== null && k.delta.pct > -100 ? k.valor / (1 + k.delta.pct / 100) : null; };
  const f = p.funil;

  const funis: Funil[] = useMemo(() => {
    const lista: Funil[] = [];
    if (f) {
      const semRenda = f.passos[0].valor <= 0;
      const rec = Math.max(1, f.passos[0].valor);
      const sobrou = f.passos[f.passos.length - 1].valor;
      const dSaldo = kpi('saldo')?.delta;
      lista.push({
        id: 'mes', nome: 'Este mês', resumo: `4 etapas · ${mesNome}`, desc: semRenda ? 'Conte quanto você ganha para ver o funil completo' : `Para onde foi cada real que entrou em ${mesNome}`,
        pct: semRenda ? 0 : Math.round((sobrou / rec) * 100),
        delta: !semRenda && dSaldo && dSaldo.pct !== null && dSaldo.sentido !== 'igual' ? { pct: Math.abs(Math.round(dSaldo.pct)), bom: dSaldo.sentido === 'sobe' } : null,
        passos: f.passos.map((ps, i) => ({ id: ps.id, rotulo: ps.rotulo, valor: ps.valor, nota: ps.nota, tom: i === 3 ? 'verde' as const : undefined, ref: ps.id === 'receita' ? anteriorDe('receitas') : ps.id === 'variaveis' ? anteriorDe('despesas') : null })),
      });
    }
    if (contas.length > 0) {
      const prev = contas.reduce((t, c) => t + c.valor, 0);
      const pagas = contas.filter((c) => c.estado === 'paga').reduce((t, c) => t + c.valor, 0);
      const atras = contas.filter((c) => c.estado === 'atrasada').reduce((t, c) => t + c.valor, 0);
      lista.push({
        id: 'fixas', nome: 'Contas fixas', resumo: `${contas.length} ${contas.length === 1 ? 'conta' : 'contas'} · ${mesNome}`, desc: 'Quanto das contas do mês já foi pago e quanto falta',
        pct: prev > 0 ? Math.round((pagas / prev) * 100) : 0,
        passos: [
          { id: 'prev', rotulo: 'Previsto', valor: prev },
          { id: 'pago', rotulo: 'Já pago', valor: pagas, tom: 'verde' },
          { id: 'aberto', rotulo: 'Em aberto', valor: prev - pagas },
          { id: 'atraso', rotulo: 'Atrasado', valor: atras, tom: 'vermelho' },
        ],
      });
    }
    if (p.dividas.length > 0) {
      const orig = p.dividas.reduce((t, d) => t + d.original, 0);
      const falta = p.dividas.reduce((t, d) => t + d.saldo, 0);
      lista.push({
        id: 'dividas', nome: 'Dívidas', resumo: `${p.dividas.length} ${p.dividas.length === 1 ? 'dívida' : 'dívidas'}`, desc: 'Quanto você já pagou das dívidas e quanto falta',
        pct: orig > 0 ? Math.round(((orig - falta) / orig) * 100) : 0,
        passos: [
          { id: 'orig', rotulo: 'Devia no início', valor: orig },
          { id: 'pago', rotulo: 'Já pago', valor: Math.max(0, orig - falta), tom: 'verde' },
          { id: 'falta', rotulo: 'Ainda falta', valor: falta },
        ],
      });
    }
    if (metaReserva > 0) {
      lista.push({
        id: 'reserva', nome: 'Reserva', resumo: 'Reserva de emergência', desc: 'Quanto da reserva de emergência já está guardado',
        pct: Math.min(100, Math.round((guardado / metaReserva) * 100)),
        passos: [
          { id: 'meta', rotulo: 'Meta', valor: metaReserva },
          { id: 'guard', rotulo: 'Guardado', valor: guardado, tom: 'verde' },
          { id: 'falta', rotulo: 'Falta guardar', valor: Math.max(0, metaReserva - guardado) },
        ],
      });
    }
    p.metas.slice(0, 3).forEach((mt) => lista.push({
      id: `meta-${mt.id}`, nome: mt.nome, resumo: 'Meta', desc: `Quanto você já guardou para “${mt.nome}” e quanto falta`,
      pct: Math.min(100, Math.round(mt.pct)),
      passos: [
        { id: 'alvo', rotulo: 'Meta', valor: mt.alvo },
        { id: 'guard', rotulo: 'Guardado', valor: mt.guardado, tom: 'verde' },
        { id: 'falta', rotulo: 'Falta guardar', valor: Math.max(0, mt.alvo - mt.guardado) },
      ],
    }));
    return lista;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tudo vem de p, contas, guardado e metaReserva
  }, [p, contas, guardado, metaReserva, mesNome]);

  const atual = funis.find((x) => x.id === funilId) ?? funis[0];
  const abertas = contas.filter((c) => c.estado !== 'paga');
  const saldo = kpi('saldo')?.valor ?? null;
  const gastarHoje = disp.modo !== 'incompleto' ? Math.max(0, disp.porDia) : null;
  const pico = useContagem(gastarHoje ?? 0);

  // ---------- título e subtítulo de cada página ----------
  const titulo = useEmbaralhar('Seu mês');
  const subtitulo = <>{saldo === null ? 'Conte quanto você ganha para ver quanto sobra' : <>Livre neste mês, já separando as contas: <b><N v={saldo} oculto={oculto} /></b></>}</>;
  const [abaContas, setAbaContas] = useState<'todas' | 'atrasadas' | 'avencer'>('todas');
  const nAtrasadas = abertas.filter((c) => c.estado === 'atrasada').length;
  const proximas = [...abertas].filter((c) => abaContas === 'todas' || (abaContas === 'atrasadas' ? c.estado === 'atrasada' : c.estado !== 'atrasada')).sort((x, y) => x.dias - y.dias).slice(0, 3);
  const nomeDoMes = nomeMes(mes).replace(/^./, (c) => c.toLocaleUpperCase('pt-BR'));
  const rendaBase = e.config.renda > 0 ? e.config.renda : 0;
  const comprometido = rendaBase > 0 ? Math.round(((compromissosDoMes(e, mes) + totalVariaveis(e, mes)) / rendaBase) * 100) : null;
  const ultimos = [...e.lancamentos].sort((x, y) => y.data.localeCompare(x.data) || (y.id > x.id ? 1 : y.id < x.id ? -1 : 0)).slice(0, 3);
  const jurosMes = e.dividas.reduce((t, d) => t + (saldoAtual(d) * d.jurosMensal) / 100, 0);

  const cat = p.categorias;
  const topCat = cat[0];
  const totCat = Math.max(1, ...cat.map((c) => c.gasto));
  const totCatTotal = cat.reduce((t, c) => t + c.gasto, 0);
  const recBase = Math.max(1, f?.passos[0].valor ?? 1);
  // o que dá para segurar neste mês (lazer, compras, assinaturas, delivery…), com o que mais pesou
  const corte = useMemo(() => {
    const r = reduzivelDoMes(e, mes);
    const por = new Map<string, number>();
    for (const l of r.lancamentos) { const k = (l.descricao || l.categoria).trim().toLocaleLowerCase('pt-BR').slice(0, 24); por.set(k, (por.get(k) ?? 0) + l.valor); }
    if (r.assinaturas > 0) por.set('assinaturas', r.assinaturas);
    return { total: r.total, top: [...por.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3) };
  }, [e, mes]);

  return (
    <div className="pv rv" onPointerMove={seguir}>
      <i className="pv-halo" aria-hidden="true" /><i className="pv-halo b" aria-hidden="true" />

      <FaixaNatal nome={nome || undefined} />
      <ProximoPasso />
      <div className="pv-ph">
        <div>
          {nome && <small className="rv-ola">Olá, {nome}</small>}
          <h1 className="rv-titulo">{titulo}</h1>
          <p>{subtitulo}</p>
        </div>
        <div className="pv-acoes">
          <span className="rv-mes-pill"><CalendarDays size={15} aria-hidden="true" />{nomeDoMes}</span>
          <button type="button" className="rv-olho" onClick={() => { definirOculto(!oculto); tocar('tique2'); }} aria-pressed={oculto} aria-label={oculto ? 'Mostrar valores' : 'Ocultar valores'}>{oculto ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</button>
          <button type="button" className="pv-b2" onClick={() => { tocar('tique'); onCompartilhar(); }}><Share2 size={15} aria-hidden="true" />Compartilhar</button>
        </div>
      </div>

      <div className="rv-midas">
        <BarraPerguntar />
      </div>

      <div className="rv-pagina">
        {resumoMes && (
          <section className="rv-fecha" aria-label="Seu mês em resumo">
            <span className="rv-fecha-sel" aria-hidden="true"><Award size={34} strokeWidth={1.6} /></span>
            <small>Seu mês em resumo · {resumoMes.mes}</small>
            <b className="rv-fecha-n">{resumoMes.sobraPct >= 1 ? `${resumoMes.sobraPct}%` : 'Mês apertado'}</b>
            <p>{resumoMes.sobraPct >= 20 ? 'da sua renda sobrou. Mês de campeão!' : resumoMes.sobraPct >= 1 ? 'da sua renda sobrou. Você fechou no azul.' : 'Mas você anotou tudo, e isso já muda o próximo mês.'}{resumoMes.dias >= 3 ? ` ${resumoMes.dias} dias seguidos anotando.` : ''}</p>
            <button type="button" className="rv-ouro" onClick={onCompartilhar}><Share2 size={15} aria-hidden="true" />Compartilhar meu mês</button>
          </section>
        )}
            {gastarHoje !== null && (
              <>
              <div className="rv-duo">
              <section className={`rv-hoje rv-card${disp.livre <= 0 ? ' aperto' : ''}${ritmo ? ` ritmo-${ritmo.nivel}` : ''}`} aria-label="Quanto você pode gastar hoje">
                <span className="rv-hoje-rot">{disp.livre > 0 ? 'Hoje você pode gastar' : 'Hoje o melhor é não gastar'}</span>
                <b className={`rv-hoje-v${pico.fim ? ' pico' : ''}`}>{m(brl0(Math.max(0, pico.v)))}</b>
                <p>{disp.livre > 0 ? <>Até o fim do mês: <b>{m(brl0(disp.livre))}</b> para {disp.diasRestantes} {disp.diasRestantes === 1 ? 'dia' : 'dias'}.</> : <>Já saiu <b>{m(brl0(Math.abs(disp.livre)))}</b> a mais do que o mês comporta. Evite gastos novos e veja onde cortar.</>}</p>
                {ritmo && <p className={`rv-ritmo ${ritmo.nivel}`}>{ritmo.nivel === 'risco' && ritmo.diaQueAcaba ? <>No ritmo de hoje o dinheiro livre <b>acaba dia {Number(ritmo.diaQueAcaba.slice(8, 10))}</b>.</> : ritmo.nivel === 'atencao' ? <>No ritmo de hoje, <b>sobra pouco</b> no fim do mês.</> : <>No ritmo de hoje, o mês <b>fecha no azul</b>.</>}</p>}
                {vsMesPassado && <p className={`rv-vs ${vsMesPassado.tom}`}>{vsMesPassado.texto}</p>}
                {(() => {
                  const sq = diasSeguidos(e, hoje);
                  return <p className={`rv-seq${sq.anotouHoje ? ' ok' : ''}`}>{sq.anotouHoje ? `${sq.dias} ${sq.dias === 1 ? 'dia seguido' : 'dias seguidos'} anotando gastos.` : sq.dias > 0 ? `${sq.dias} ${sq.dias === 1 ? 'dia seguido' : 'dias seguidos'} anotando. Anote algo hoje para manter.` : null}</p>;
                })()}
                {e.config.rendaVariavel && <p className="rv-seq">Usei o seu <b>mês fraco</b> ({m(brl0(e.config.renda))}) como renda. Entrou dinheiro? Toque em <b>Anotar ganho</b>.</p>}
                {comprometido !== null && (
                  <div className="rv-prog" role="img" aria-label={`${Math.min(100, comprometido)}% da renda comprometida`}>
                    <span className="rv-prog-t"><b>{Math.min(999, comprometido)}%</b> da renda já comprometida (contas, gastos e parcelas)</span>
                    <i><u className={comprometido >= 100 ? 'estourou' : comprometido >= 80 ? 'alerta' : ''} style={{ width: `${Math.min(100, Math.max(2, comprometido))}%` }} /></i>
                    {disp.livre <= 0 ? <span className="rv-selo-st ruim">Evite gastos novos</span> : comprometido >= 80 ? <span className="rv-selo-st alerta">Perto do limite do mês</span> : <span className="rv-selo-st ok">No ritmo</span>}
                  </div>
                )}
                <div className="rv-hoje-acoes">
                  <button type="button" className="rv-ouro" onClick={() => { tocar('tique'); abrirAdicionar(); }}><Plus size={15} aria-hidden="true" />Anotar gasto</button>
                  {e.config.rendaVariavel && <button type="button" className="pv-b2" onClick={() => { tocar('tique'); abrirAdicionar({ tipo: 'receita', receitaTipo: 'extra' }); }}>Anotar ganho</button>}
                  <button type="button" className="pv-b2" onClick={() => { tocar('tique'); onSaldo(); }}>Ver como foi calculado</button>
                </div>
              </section>
              <FluxoMes gastos={e.lancamentos} mes={mes} hoje={hoje} oculto={oculto} />
              {serieAtual && serieAtual.receitas > 0 && (() => {
                const sobra = serieAtual.receitas - serieAtual.despesas;
                const emAberto = contas.filter((c) => c.estado !== 'paga').reduce((t, c) => t + c.valor, 0);
                return (
                  <div className="rv-trio" role="group" aria-label="Receitas, despesas e saldo do mês">
                    <div className="in"><small>Entrou</small><b>{m(brl0(serieAtual.receitas))}</b>{serieAtual.receitaEstimada && <i>renda informada</i>}</div>
                    <div className="out"><small>Saiu</small><b>{m(brl0(serieAtual.despesas))}</b></div>
                    <div className={sobra >= 0 ? 'in' : 'out'}><small>{sobra >= 0 ? 'Sobrou' : 'Faltou'}</small><b>{m(brl0(Math.abs(sobra)))}</b>{emAberto > 0 && <i>antes de {m(brl0(emAberto))} em contas a pagar</i>}</div>
                    {saude && <Link to="/perfil#saude" className={`saude ${saude.nota >= 70 ? 'ok' : saude.nota >= 40 ? 'med' : 'ruim'}`}><small>Saúde financeira</small><b>{saude.nota}<em>/100</em></b></Link>}
                  </div>
                );
              })()}
              </div>
              </>
            )}
          {!e.config.modoCompleto && e.gastosFixos.length === 0 && e.dividas.length === 0 && e.receitas.length === 0 && e.lancamentos.length === 0 && (
            <section className="pv-p rv-card rv-comece" aria-label="Comece por aqui">
              <h2>Comece por aqui</h2>
              <p>Três passos e o app já mostra o seu mês.</p>
              <ol>
                <li><Link to="/pagar" onClick={() => tocar('tique')}><b>1</b><span>Cadastre as contas do mês<small>Aluguel, luz, internet…</small></span></Link></li>
                <li><Link to="/plano/dividas" onClick={() => tocar('tique')}><b>2</b><span>Cadastre as dívidas, se tiver<small>Eu mostro quando você fica livre</small></span></Link></li>
                <li><button type="button" onClick={() => { tocar('tique'); abrirAdicionar({ tipo: 'receita' }); }}><b>3</b><span>Anote o que você recebe<small>Salário ou qualquer ganho</small></span></button></li>
              </ol>
            </section>
          )}
        <div className="pv-grade b rv-agora">
          <section className="pv-p rv-card" aria-label="Contas para pagar">
            <h2>Contas para pagar</h2>
            <div className="rv-abas" role="tablist" aria-label="Filtrar contas">
              {([['todas', 'Todas'], ['atrasadas', `Atrasadas${nAtrasadas ? ` (${nAtrasadas})` : ''}`], ['avencer', 'A vencer']] as const).map(([k, t]) => (
                <button key={k} type="button" role="tab" aria-selected={abaContas === k} className={abaContas === k ? 'on' : ''} onClick={() => { tocar('tique'); setAbaContas(k); }}>{t}</button>
              ))}
            </div>
            {proximas.length === 0 ? <p className="pv-vazio">{abertas.length > 0 ? 'Nenhuma conta nesta aba.' : contas.length === 0 ? <>Nenhuma conta cadastrada. <Link to="/pagar?nova=1">Cadastrar uma conta</Link></> : 'Tudo pago neste mês. 🎉'}</p> : (
              <ul className="rv-lista">
                {proximas.map((c) => (
                  <li key={c.gasto.id}>
                    <span><b>{c.gasto.nome}</b><small>{c.estado === 'atrasada' ? `atrasada há ${-c.dias} ${-c.dias === 1 ? 'dia' : 'dias'}` : c.dias === 0 ? 'vence hoje' : c.dias === 1 ? 'vence amanhã' : `vence em ${c.dias} dias`}</small></span>
                    <em>{m(brl0(c.valor))}</em>
                    <button type="button" onClick={() => { tocar('tique'); onPagar(c.gasto.id); }}>Paguei</button>
                  </li>
                ))}
              </ul>
            )}
            {contas.length > 0 && <Link to="/pagar" className="rv-link" onClick={() => tocar('tique')}>Ver todas as contas</Link>}
          </section>
          <section className="pv-p rv-card" aria-label="Últimos gastos">
            <h2>Últimos gastos</h2>
            {ultimos.length === 0 ? <p className="pv-vazio">Nada anotado ainda. Anote o primeiro gasto.</p> : (
              <ul className="rv-lista">
                {ultimos.map((l) => (<li key={l.id}><span><b>{cap(l.descricao || l.categoria)}</b><small>{dataCurta(l.data)} · {l.categoria}</small></span><em>{m(brl0(l.valor))}</em></li>))}
              </ul>
            )}
            <Link to="/gastos" className="rv-link" onClick={() => tocar('tique')}>Ver todos os gastos</Link>
          </section>
        </div>
        {jurosMes > 0 && (
          <section className="pv-p rv-card rv-juros" aria-label="Juros das dívidas">
            <span className="pv-lab">O que as dívidas custam em juros</span>
            <b>{m(brl0(jurosMes))} por mês</b>
            <small>São {m(brl0(jurosMes * 12))} em um ano se nada mudar. <Link to="/plano/dividas">Ver como sair</Link></small>
          </section>
        )}
          {e.lancamentos.length > 0 && (() => {
            const sq = diasSeguidos(e, hoje).dias;
            const lista: [boolean, string][] = [
              [e.lancamentos.length >= 1, 'Primeiro gasto anotado'],
              [e.gastosFixos.some((g) => Object.keys(g.pagamentos ?? {}).length > 0), 'Primeira conta paga'],
              [sq >= 3, '3 dias seguidos'],
              [sq >= 7, '7 dias seguidos'],
              [e.lancamentos.length >= 30, '30 gastos anotados'],
            ];
            const feitas = lista.filter(([ok]) => ok).length;
            return (
              <section className="rv-conq" aria-label="Suas conquistas">
                <h2><Award size={16} aria-hidden="true" /> Suas conquistas · {feitas} de {lista.length}<span className="rv-conq-n">{feitas} / {lista.length} concluídas</span></h2>
                <div className="rv-conq-barra" aria-hidden="true"><i style={{ width: `${(feitas / lista.length) * 100}%` }} /></div>
                <ul>{lista.map(([ok, t]) => <li key={t} className={ok ? 'ok' : ''}>{ok ? <Check size={14} aria-hidden="true" /> : <Lock size={13} aria-hidden="true" />}{t}</li>)}</ul>
              </section>
            );
          })()}
        {f && (
          <details className="pv-p rv-card rv-conta-mes rv-det" aria-label="Como o seu mês fecha">
            <summary><h2>Ver como o seu mês fecha</h2></summary>
            <ul>
              {f.passos.map((ps, n) => (
                <li key={ps.id} className={`${n === f.passos.length - 1 ? 'fim' : ''} ${ps.valor < 0 ? 'neg' : n === 0 || (n === f.passos.length - 1 && ps.valor > 0) ? 'pos' : ''}`}>
                  <span>{n === 0 ? '' : n === f.passos.length - 1 ? '= ' : '− '}{ps.rotulo}</span>
                  <b>{m(brl0(ps.valor))}</b>
                </li>
              ))}
            </ul>
          </details>
        )}
        {atual && e.config.modoCompleto && (
          <details className="rv-funil-det" open>
            <summary>Como o seu mês fecha, passo a passo</summary>
              <section className="pv-p pv-funil rv-card" style={{ ['--i' as string]: 1 }} aria-label={atual.nome}>
                <header>
                  <div><h2>{atual.nome === 'Este mês' ? 'Para onde foi o seu dinheiro' : atual.nome}</h2><p>{atual.desc}</p></div>
                  {atual.id === 'mes' && (
                    <label className="rv-chave"><span>Mês passado</span><input type="checkbox" checked={comparar} onChange={(ev) => { setComparar(ev.target.checked); tocar('pop'); }} /><i aria-hidden="true" /></label>
                  )}
                </header>
                {atual.id === 'mes' && cat.length > 0 && (
                  <div className="rv-chips" role="group" aria-label="Filtrar por categoria">
                    {[{ id: 'todas', nome: 'Todas' }, ...cat.slice(0, 5).map((c) => ({ id: c.categoria, nome: c.categoria }))].map((c, i) => (
                      <button key={c.id} type="button" className={chip === c.id ? 'on' : ''} onClick={() => { setChip(c.id); tocar('tique2'); }}>{c.id !== 'todas' && <i style={{ background: ['#C99A3E', '#E08A4B', '#5FA487', '#B76E6E', '#8C7BB5'][i - 1] }} />}{c.nome}</button>
                    ))}
                  </div>
                )}
                <Colunas passos={atual.passos} sel={Math.min(sel, atual.passos.length - 1)} onSel={setSel} m={m} comparar={comparar && atual.id === 'mes'} rotuloPct={(ps) => atual.id === 'mes' ? ((f?.passos[0].valor ?? 0) <= 0 ? 'sem renda informada' : `${Math.round((ps.valor / recBase) * 100)}% da renda`) : `${Math.round((ps.valor / Math.max(1, atual.passos[0].valor)) * 100)}% do início`} />
                <div className="pv-pe">
                  <span><b>Geral</b> {atual.id === 'mes' && (f?.passos[0].valor ?? 0) <= 0 ? 'informe sua renda para calcular' : <>{atual.pct}% {atual.id === 'mes' ? 'da renda sobrou' : atual.id === 'fixas' ? 'já pago' : atual.id === 'dividas' ? 'já quitado' : 'da meta'}</>}{atual.id === 'mes' && comparar ? ' · A linha pontilhada é o mês passado' : ''}</span>
                  <span>{atual.passos[Math.min(sel, atual.passos.length - 1)].rotulo}: <b>{m(brl0(atual.passos[Math.min(sel, atual.passos.length - 1)].valor))}</b>{atual.passos[Math.min(sel, atual.passos.length - 1)].nota ? ` · ${atual.passos[Math.min(sel, atual.passos.length - 1)].nota}` : ''}</span>
                </div>
              </section>
          </details>
        )}
        {e.config.modoCompleto && <OQueFazer />}
            {e.config.modoCompleto && atual.id === 'mes' && cat.length > 0 && (
              <div className="pv-grade b">
                <section className="pv-p rv-card" style={{ ['--i' as string]: 2 }} aria-label="Gasto por categoria">
                  <h2>Gastos do dia a dia, por tipo</h2><p className="s">{f ? `${m(brl0(f.passos[2].valor))} do dia a dia em ${mesNome}` : ''}</p>
                  <div className="rv-barras">
                    {cat.slice(0, 6).map((c, i) => (
                      <Link key={c.categoria} to="/gastos" className={chip === c.categoria ? 'on' : ''} onClick={() => tocar('tique')} style={{ animationDelay: `${0.2 + i * 0.07}s` }}>
                        <span className="n">{cap(c.categoria)}<small className={c.tom}>{c.pilula}</small></span>
                        <span className="tr"><i className={c.tom} style={{ width: `${Math.max(3, (c.gasto / totCat) * 100)}%`, animationDelay: `${0.3 + i * 0.07}s` }} /></span>
                        <span className="v">{m(brl0(c.gasto))}</span>
                      </Link>
                    ))}
                  </div>
                </section>
                <section className="pv-p rv-card rv-vazamento" style={{ ['--i' as string]: 3 }} aria-label="Onde mais saiu">
                  <span className="rv-ic"><Flame size={18} aria-hidden="true" /></span>
                  <span className="pv-lab">Onde mais saiu</span>
                  <b>{cap(topCat.categoria)}</b>
                  <strong>{m(brl0(topCat.gasto))}</strong>
                  <small>{Math.round((topCat.gasto / recBase) * 100)}% da renda do mês{topCat.limite ? ` · limite ${m(brl0(topCat.limite))}` : ' · sem limite definido'}</small>
                  {corte.total > 0 && (
                    <div className="rv-segurar">
                      <span className="pv-lab">Dá pra segurar</span>
                      <strong>{m(brl0(corte.total))}</strong>
                      <small>{Math.round((corte.total / Math.max(1, totCatTotal)) * 100)}% do que saiu · {corte.top.map(([n, v]) => `${n} ${m(brl0(v))}`).join(' · ')}</small>
                    </div>
                  )}
                  <Link to="/plano/cortar" className="rv-link" onClick={() => tocar('tique')}>Ver onde cortar</Link>
                </section>
              </div>
            )}
      </div>

      {e.config.modoCompleto && <ZapPainel />}
    </div>
  );
}
