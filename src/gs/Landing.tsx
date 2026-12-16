import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Building2, Download, Trash2, Bot, CalendarClock, Check, ChevronDown, Compass, CreditCard, Landmark, Lock, MessageCircle, Mic, Minus, MoreVertical, PiggyBank, Play, PlusSquare, Share, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Target, TrendingUp, Wallet } from 'lucide-react';
import { CampoDinheiro } from './ui';
import { Moeda } from '../components/ui/Moeda';
import { CartoesPlanos } from './Planos';
import { PRECO_ANUAL, PRECO_MENSAL } from '../config';
import { brl0 } from './datas';
import { useContagem } from './base';
import { FERRAMENTAS_VISIVEIS as FERRAMENTAS } from './registroFerramentas';
import './landing.css';
import { NATAL } from '../temaSazonal';

/* ---------- Página inicial: prende na primeira tela, mostra o valor e leva à fila ---------- */

const PROBLEMAS_FAIXA = ['Conta atrasada', 'Cartão estourado', 'Dinheiro que some', 'Dívida sem data para acabar', 'Parcelas que não fecham', 'Assinatura esquecida', 'Compra por impulso', 'Mês que não fecha'];

const DORES: string[] = [
  'O dinheiro acaba antes do fim do mês e eu não sei para onde foi',
  'Tenho conta atrasada ou dívida que não sai do lugar',
  'O cartão virou uma bola de neve',
  'Já parcelei sem saber quanto de juro estava pagando',
  'Nunca consegui guardar dinheiro de verdade',
  'Dá um aperto no peito quando vou abrir o app do banco',
];

const MUDANCAS: { t: string; d: string; prova: string }[] = [
  { t: 'Abrir a fatura sem susto', d: 'Você passa a saber, antes de a conta chegar, quanto sobra e o que vence primeiro. A surpresa ruim vira um número conhecido.', prova: 'Calendário de contas e aviso antes de vencer' },
  { t: 'Parar de brigar com o dinheiro', d: 'Cada real tem um destino combinado por você. Menos culpa, menos discussão em casa, mais conversa com números na mão.', prova: 'Orçamento por categoria e o painel do mês' },
  { t: 'Ter uma data para sair das dívidas', d: 'Em vez de “um dia eu saio”, você vê o mês exato em que fica livre e quanto pagar a cada mês para chegar lá.', prova: 'Dívidas, com o plano mês a mês' },
  { t: 'Finalmente guardar', d: 'A reserva deixa de ser sonho: quanto guardar, em quantos meses você fica protegido e o que fazer quando entra um dinheiro extra.', prova: 'Reserva de emergência, metas e dinheiro extra' },
];

const LINHA_DO_TEMPO: { q: string; t: string; d: string }[] = [
  { q: 'Hoje, em 2 minutos', t: 'Você vê o primeiro número', d: 'Informa quanto ganha e já descobre quanto pode gastar por dia.' },
  { q: 'Nesta semana', t: 'Você enxerga para onde vai o dinheiro', d: 'Anota os gastos no app ou pelo WhatsApp, e o painel mostra o que mais pesa.' },
  { q: 'No primeiro mês', t: 'Você tem o mês inteiro sob controle', d: 'Entrou, saiu, o que dá para segurar e a data de saída das dívidas.' },
  { q: 'Em 3 meses', t: 'Você vê a diferença', d: 'Os relatórios comparam mês a mês e mostram se você está melhorando.' },
];



const TELAS: { img: string; t: string; d: string }[] = [
  { img: 'funil', t: 'Para onde foi cada real', d: 'Da renda ao que sobrou, mês a mês, em um painel só.' },
  { img: 'contas', t: 'O que vence e o que pagar primeiro', d: 'Atrasadas, as que vencem logo e as pagas, com um toque para pagar.' },
  { img: 'mapa', t: 'Os dias que mais pesam', d: 'Veja em quais dias e categorias o dinheiro escapa.' },
  { img: 'ferramentas', t: 'Todas as ferramentas num só lugar', d: 'Busca, filtro por área e o estado de cada uma na hora.' },
  { img: 'midas', t: 'Conte o problema, ele acha a ferramenta', d: 'O Midas entende o que está acontecendo e aponta o caminho.' },
];

const FAQ: [string, string][] = [
  ['Preciso entender de finanças?', 'Não. O app usa palavras simples e explica cada termo na hora. Você só informa os números; a leitura é com ele.'],
  ['O app pede a senha do meu banco?', 'Nunca. Você digita os valores à mão ou manda por mensagem. Nenhuma conta bancária é conectada.'],
  ['Onde ficam os meus dados?', 'No seu aparelho. Ao entrar com WhatsApp ou e-mail, uma cópia fica guardada na sua conta para você ver em outro aparelho. Só você acessa.'],
  ['Como funciona o pagamento?', `Acesso completo por ${brl0(PRECO_MENSAL)} por mês ou ${brl0(PRECO_ANUAL)} por ano. Cancelar é simples e você não perde o que registrou.`],
  ['Como recebo o acesso depois de pagar?', 'Em poucos minutos. Depois do pagamento, toque em “Entrar com o e-mail da compra” e use o mesmo e-mail que você colocou ao pagar: mandamos um link, sem senha. O link também pode chegar no WhatsApp do número da compra.'],
  ['E se eu não gostar?', 'Você tem 7 dias de garantia: é só pedir o reembolso. E pode cancelar a assinatura quando quiser, sem perder o que registrou.'],
  ['Vou ter muito trabalho para anotar tudo?', 'Não. Pelo WhatsApp você manda “mercado 35” e pronto, leva uns 5 segundos. O que você anota lá aparece no app, e o contrário também.'],
  ['Quanto tempo leva para começar?', 'Cerca de 2 minutos: você informa quanto ganha por mês e já vê quanto pode gastar por dia.'],
  ['Funciona no celular?', 'Foi pensado para o celular e pode ser instalado na tela inicial, como um aplicativo.'],
  ['É consultoria financeira?', 'Não. É educação financeira, com as lições de O Homem Mais Rico da Babilônia e de Pai Rico, Pai Pobre. Os cálculos são estimativas para ajudar você a decidir.'],
];

/* Um único observador para a página inteira (vários observadores pesam em celular fraco). Começa a mostrar um pouco antes de entrar na tela. */
let observador: IntersectionObserver | null = null;
const avisos = new WeakMap<Element, () => void>();
function observar(el: Element, fn: () => void) {
  if (typeof IntersectionObserver === 'undefined') { fn(); return () => undefined; }
  observador ??= new IntersectionObserver((lista) => lista.forEach((en) => { if (en.isIntersecting) { avisos.get(en.target)?.(); avisos.delete(en.target); observador?.unobserve(en.target); } }), { rootMargin: '0px 0px 12% 0px', threshold: 0.01 });
  avisos.set(el, fn); observador.observe(el);
  return () => { avisos.delete(el); observador?.unobserve(el); };
}

/** Aparece suavemente quando está chegando na tela. */
function Revela({ children, atraso = 0, className = '' }: { children: ReactNode; atraso?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setVis(true); return; }
    return observar(el, () => setVis(true));
  }, []);
  return <div ref={ref} className={`lx-rev${vis ? ' vis' : ''} ${className}`} style={atraso ? { transitionDelay: `${atraso}ms` } : undefined}>{children}</div>;
}

function Numero({ v, prefixo = 'R$ ' }: { v: number; prefixo?: string }) {
  const n = useContagem(v, 1100);
  return <>{prefixo}{Math.round(n).toLocaleString('pt-BR')}</>;
}

/** A abertura mostra o app de verdade em dois celulares, com os números principais flutuando (exemplo). */
function CelularesHero() {
  return (
    <div className="lx-duplo" role="img" aria-label="O app Grana Séria em dois celulares: o painel do mês e o assistente Midas resolvendo um problema">
      <div className="lx-fone lx-fone-b" aria-hidden="true"><img src="/telas/midas.webp" width={600} height={1298} alt="" decoding="async" /></div>
      <div className="lx-fone lx-fone-a" aria-hidden="true"><img src="/telas/funil.webp" width={600} height={1298} alt="" decoding="async" fetchPriority="high" /></div>
      <div className="lx-flut a"><Wallet size={16} aria-hidden="true" /><span><small>Pode gastar hoje</small><b><Numero v={82} /></b></span></div>
      <div className="lx-flut b"><Landmark size={16} aria-hidden="true" /><span><small>Livre das dívidas</small><b>jan/2027</b></span></div>
      <small className="lx-ex-hero">Telas reais, com dados de exemplo</small>
    </div>
  );
}

/** No celular, depois da primeira tela, um botão fixo leva à fila. Some quando a fila já está na tela. */
const PERGUNTAS_HERO = ['quanto posso gastar hoje?', 'quando saio das dívidas?', 'o que pago primeiro?', 'para onde foi meu dinheiro?'];

/** Escreve as perguntas na barra, uma por vez, como se alguém estivesse digitando. */
function Digitando() {
  const [txt, setTxt] = useState(PERGUNTAS_HERO[0]);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0, n = 0, apaga = false;
    let t: ReturnType<typeof setTimeout>;
    const passo = () => {
      const f = PERGUNTAS_HERO[i];
      if (!apaga) { n++; setTxt(f.slice(0, n)); if (n >= f.length) { apaga = true; t = setTimeout(passo, 1800); return; } t = setTimeout(passo, 55); }
      else { n -= 2; setTxt(f.slice(0, Math.max(0, n))); if (n <= 0) { apaga = false; n = 0; i = (i + 1) % PERGUNTAS_HERO.length; t = setTimeout(passo, 350); return; } t = setTimeout(passo, 22); }
    };
    n = 0; setTxt(''); t = setTimeout(passo, 600);
    return () => clearTimeout(t);
  }, []);
  return <>Pergunte ao Midas: {txt}<span className="lx-cursor" aria-hidden="true" /></>;
}

function BarraFixa({ aoClicar }: { aoClicar: () => void }) {
  const [mostrar, setMostrar] = useState(false);
  useEffect(() => {
    // some no topo, nos planos e nos testes (para não cobrir o resultado que a pessoa está vendo)
    const alvos = ['topo-lx', 'acesso', 'teste-hoje'].map((id) => document.getElementById(id)).filter((x): x is HTMLElement => Boolean(x));
    if (alvos.length < 2 || typeof IntersectionObserver === 'undefined') return;
    const vistos = new Set<string>();
    const io = new IntersectionObserver((lista) => {
      lista.forEach((en) => { if (en.isIntersecting) vistos.add(en.target.id); else vistos.delete(en.target.id); });
      setMostrar(vistos.size === 0);
    }, { rootMargin: '-30% 0px -30% 0px' }); // conta só o que está no meio da tela
    alvos.forEach((a) => io.observe(a));
    // enquanto a pessoa digita num campo, a barra sai da frente
    const dentro = (e: FocusEvent) => { if ((e.target as HTMLElement)?.matches?.('input, textarea')) { vistos.add('digitando'); setMostrar(false); } };
    const fora = (e: FocusEvent) => { if ((e.target as HTMLElement)?.matches?.('input, textarea')) { vistos.delete('digitando'); setMostrar(vistos.size === 0); } };
    document.addEventListener('focusin', dentro); document.addEventListener('focusout', fora);
    return () => { io.disconnect(); document.removeEventListener('focusin', dentro); document.removeEventListener('focusout', fora); };
  }, []);
  return (
    <div className={`lx-barra${mostrar ? ' on' : ''}`} aria-hidden={!mostrar}>
      <span><b>Comece hoje</b><small>Acesso liberado após o pagamento</small></span>
      <button type="button" tabIndex={mostrar ? 0 : -1} onClick={aoClicar}>Quero assinar <ArrowRight size={16} aria-hidden="true" /></button>
    </div>
  );
}



/** "Isso é com você?": a pessoa marca o que sente e a página responde. */
function Identificacao({ aoClicar }: { aoClicar: () => void }) {
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const alternar = (i: number) => setMarcadas((m) => { const n = new Set(m); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const n = marcadas.size;
  return (
    <div className="lx-ident">
      <ul>
        {DORES.map((d, i) => (
          <li key={d}><label className={marcadas.has(i) ? 'on' : ''}><input type="checkbox" checked={marcadas.has(i)} onChange={() => alternar(i)} /><i aria-hidden="true"><Check size={14} strokeWidth={3} /></i><span>{d}</span></label></li>
        ))}
      </ul>
      <div className={`lx-ident-res${n ? ' on' : ''}`} aria-live="polite">
        {n === 0 && <p>Marque o que combina com você. Leva 10 segundos.</p>}
        {n > 0 && n < 3 && <p><b>Já dá para ver por onde começar.</b> O Grana Séria mostra o seu primeiro passo em 2 minutos.</p>}
        {n >= 3 && <p><b>Você não está sozinho(a): {n} {n === 1 ? 'coisa' : 'coisas'} marcada{n === 1 ? '' : 's'}.</b> Essas coisas andam juntas, e é exatamente isso que o Grana Séria resolve, um passo de cada vez.</p>}
        {n > 0 && <button type="button" className="lx-btn ouro" onClick={aoClicar}>Quero resolver isso <ArrowRight size={18} aria-hidden="true" /></button>}
      </div>
    </div>
  );
}

const brl = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;


/** O teste que mostra o app em 10 segundos: quanto a pessoa pode gastar hoje, com os números dela. Nada é enviado. */
function TestePodeGastar({ aoClicar }: { aoClicar: () => void }) {
  const [renda, setRenda] = useState(0);
  const [fixas, setFixas] = useState(0);
  const [gasto, setGasto] = useState(0);
  const [demo, setDemo] = useState(true);
  const tocou = useRef(false);
  const raiz = useRef<HTMLDivElement>(null);
  const edita = (f: (v: number) => void) => (v: number) => { tocou.current = true; setDemo(false); f(v); };
  useEffect(() => {
    const el = raiz.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const ts: ReturnType<typeof setTimeout>[] = [];
    const off = observar(el, () => {
      [[setRenda, 4200, 0], [setFixas, 1800, 900], [setGasto, 650, 1800]].forEach(([f, v, d]) => {
        ts.push(setTimeout(() => { if (!tocou.current) (f as (n: number) => void)(v as number); }, 500 + (d as number)));
      });
    });
    return () => { off(); ts.forEach(clearTimeout); };
  }, []);
  const agora = new Date();
  const ultimo = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate();
  const dias = Math.max(1, ultimo - agora.getDate() + 1);
  const livre = renda - fixas - gasto;
  const porDia = livre / dias;
  return (
    <div className="lx-calc" ref={raiz}>
      <div className="lx-calc-campos">
        <CampoDinheiro rotulo="Quanto você ganha por mês?" valor={renda} onChange={edita(setRenda)} />
        <CampoDinheiro rotulo="Contas fixas do mês (aluguel, luz, internet…)" valor={fixas} onChange={edita(setFixas)} />
        <CampoDinheiro rotulo="Quanto já gastou neste mês?" valor={gasto} onChange={edita(setGasto)} />
      </div>
      {demo && renda > 0 && <p className="lx-demo-tag"><Sparkles size={13} aria-hidden="true" />Exemplo rodando. Troque pelos seus números.</p>}
      <div className="lx-calc-res" aria-live="polite">
        {renda > 0 ? (
          livre > 0 ? (
            <><span>Hoje você pode gastar</span><b><Numero v={Math.floor(porDia)} /></b><span>Até o fim do mês sobram {brl(livre)} para {dias} {dias === 1 ? 'dia' : 'dias'}.</span></>
          ) : (
            <><span>Hoje o melhor é não gastar</span><b className="aperto">{brl(livre)}</b><span>Já saiu mais do que o mês comporta. O app mostra o que segurar e o que pagar primeiro.</span></>
          )
        ) : (
          <span>Digite quanto você ganha e veja o número que o Grana Séria te mostra todo dia.</span>
        )}
      </div>
      {renda > 0 && <p className="lx-nota-calc">No app essa conta é completa: desconta as contas que ainda vão vencer, as parcelas das dívidas e a reserva, e se atualiza a cada gasto que você anota.</p>}
      {renda > 0 && <button type="button" className="lx-btn ouro lx-calc-cta" onClick={aoClicar}>Quero ver esse número todo dia <ArrowRight size={18} aria-hidden="true" /></button>}
    </div>
  );
}

function Sanfona({ itens }: { itens: [string, string][] }) {
  const [aberto, setAberto] = useState<number | null>(null);
  return (
    <div className="lx-faq">
      {itens.map(([q, a], i) => (
        <div key={q} className={aberto === i ? 'on' : ''}>
          <button type="button" aria-expanded={aberto === i} onClick={() => setAberto(aberto === i ? null : i)}>{q}<ChevronDown size={18} aria-hidden="true" /></button>
          {aberto === i && <p>{a}</p>}
        </div>
      ))}
    </div>
  );
}

export function AppPorDentro({ resume, onStart, onResume }: { resume: number | null; onStart: () => void; onResume: () => void }) {
  const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <div className="lx">
      <nav className="lx-volta"><Link to="/">← Voltar para a página inicial</Link></nav>
      {/* ===== abertura: o que muda, dito em uma frase ===== */}
      <HeroLimpo ir={ir} />

      {/* ===== como funciona + vídeo ===== */}
      <section className="lx-sec lx-como" id="como-funciona">
        <Revela className="lx-centro"><span className="lx-eyebrow">Como funciona</span><h2>Três passos. <em>Sem planilha.</em></h2></Revela>
        <div className="lx-como-grade">
          <ol className="lx-passos3">
            <li><b>1</b><span><strong>Assine e entre</strong>Com o e-mail da compra. O acesso libera na hora.</span></li>
            <li><b>2</b><span><strong>Diga quanto ganha e o que paga</strong>Leva 2 minutos. Eu monto o seu mês.</span></li>
            <li><b>3</b><span><strong>Mande os gastos pelo WhatsApp</strong>“mercado 35”. O painel atualiza e eu aviso as contas.</span></li>
          </ol>
          <video className="lx-video" controls playsInline preload="none" poster="/video-venda-poster-v5.jpg" src="/video-venda-v5.mp4" aria-label="Vídeo: o Grana Séria em 40 segundos" />
        </div>
      </section>

      {/* ===== o teste: o app em 10 segundos ===== */}
      <section className="lx-sec" id="teste-hoje">
        <div className="lx-duo">
          <Revela className="lx-duo-txt">
            <span className="lx-eyebrow">Faça o teste</span>
            <h2>Quanto você pode gastar <em>hoje</em>?</h2>
            <p>É a pergunta que o Grana Séria responde todo dia, sem você fazer conta. Coloque três números e veja agora.</p>
            <p className="lx-nota-calc">Nada é enviado nem guardado. A conta fica no seu celular.</p>
          </Revela>
          <Revela atraso={80}><TestePodeGastar aoClicar={() => ir('acesso')} /></Revela>
        </div>
      </section>

      {/* ===== faixa de problemas que passa sozinha ===== */}
      <div className="lx-faixa" aria-label="Problemas que o Grana Séria resolve">
        <div className="lx-faixa-in">
          {[0, 1].map((k) => <ul key={k} aria-hidden={k === 1}>{PROBLEMAS_FAIXA.map((t) => <li key={t}>{t}</li>)}</ul>)}
        </div>
      </div>

      {/* ===== isso é com você? ===== */}
      <section className="lx-sec" id="com-voce">
        <div className="lx-duo">
          <Revela className="lx-duo-txt">
            <span className="lx-eyebrow">Isso é com você?</span>
            <h2>Se você se reconheceu em <em>alguma dessas</em>, o app é para você</h2>
            <p>Não é falta de capacidade nem de inteligência. É falta de um número claro na hora certa. O Grana Séria foi feito para quem está começando e não quer complicação.</p>
          </Revela>
          <Revela atraso={80}><Identificacao aoClicar={() => ir('acesso')} /></Revela>
        </div>
      </section>

      {/* ===== o custo de não saber ===== */}
      <section className="lx-sec" id="muda">
        <Revela className="lx-centro"><span className="lx-eyebrow">O que muda na sua vida</span><h2>Não é sobre planilha. <em>É sobre dormir tranquilo.</em></h2>
          <p className="lx-sub">O app é só o meio. O que você leva é isto:</p></Revela>
        <div className="lx-mudancas">
          {MUDANCAS.map((m, i) => (
            <Revela key={m.t} atraso={i * 70} className="lx-mud">
              <span className="lx-ordem">{String(i + 1).padStart(2, '0')}</span>
              <h3>{m.t}</h3>
              <p>{m.d}</p>
              <div className="lx-prova"><Check size={14} strokeWidth={3} aria-hidden="true" /><span>{m.prova}</span></div>
            </Revela>
          ))}
        </div>
        <ol className="lx-tempo" aria-label="O que acontece depois que você começa">
          {LINHA_DO_TEMPO.map((l, i) => (
            <Revela key={l.q} atraso={i * 70} className="lx-tempo-i"><small>{l.q}</small><b>{l.t}</b><span>{l.d}</span></Revela>
          ))}
        </ol>
      </section>

      {/* ===== as telas de verdade ===== */}
      <section className="lx-sec lx-por-dentro" id="por-dentro">
        <Revela className="lx-centro"><span className="lx-eyebrow">Veja por dentro</span><h2>O app <em>de verdade</em>, tela por tela</h2>
          <p className="lx-sub">Telas reais do Grana Séria, com dados de exemplo. Tudo o que aparece aqui você usa no seu celular.</p></Revela>
        <div className="lx-telas" role="list">
          {TELAS.map((t, i) => (
            <Revela key={t.img} atraso={i * 70} className="lx-tela">
              <div className="lx-fone" role="listitem"><img src={`/telas/${t.img}.webp`} width={600} height={1298} alt={`Tela do app: ${t.t}`} loading="lazy" decoding="async" /></div>
              <b>{t.t}</b><span>{t.d}</span>
            </Revela>
          ))}
        </div>
      </section>

      {/* ===== antes e depois ===== */}
      <section className="lx-sec">
        <div className="lx-duo">
          <Revela className="lx-duo-txt">
            <span className="lx-eyebrow">Midas, o assistente</span>
            <h2>Conte o problema. <em>Ele acha a ferramenta.</em></h2>
            <p>São {FERRAMENTAS.length} ferramentas, mas você nunca precisa procurar. Descreva o que está acontecendo com as suas palavras e o Midas aponta a ferramenta certa para aquilo.</p>
            <ul className="lx-pontos">
              <li><MessageCircle size={16} aria-hidden="true" />Entende o problema como você conta</li>
              <li><Compass size={16} aria-hidden="true" />Aponta a ferramenta e leva direto até ela</li>
              <li><Wallet size={16} aria-hidden="true" />Anota gastos pelo WhatsApp: “mercado 35”</li>
            </ul>
          </Revela>
          <Revela atraso={100} className="lx-chat">
            <div className="lx-chat-in" role="img" aria-label="Exemplo de conversa com o Midas">
              <div className="b voce">meu dinheiro acaba antes do fim do mês</div>
              <div className="b midas"><Moeda tamanho={22} /><span>Então o primeiro passo é dar um limite para cada gasto. Comece pelo Orçamento.</span></div>
              <div className="lx-chat-link">Abrir Orçamento <ArrowRight size={14} aria-hidden="true" /></div>
              <div className="b voce">tenho conta atrasada</div>
              <div className="b midas"><Moeda tamanho={22} /><span>A ordem do que pagar primeiro faz diferença. Te levo para Sair do atraso.</span></div>
              <small>Exemplo ilustrativo</small>
            </div>
          </Revela>
        </div>
      </section>

      {/* ===== WhatsApp ===== */}
      <section className="lx-sec claro" id="whatsapp">
        <div className="lx-duo inverte">
          <Revela className="lx-duo-txt">
            <span className="lx-eyebrow">Pelo WhatsApp</span>
            <h2>Anote em 3 segundos. <em>Do jeito que você fala.</em></h2>
            <p>Não precisa abrir app nem preencher formulário. Mande uma mensagem ou um áudio, como se contasse para um amigo, e o gasto entra no seu painel na hora.</p>
            <ul className="lx-pontos">
              <li><Wallet size={16} aria-hidden="true" />“gastei 35 no mercado no pix”</li>
              <li><Compass size={16} aria-hidden="true" />“quanto posso gastar hoje?”</li>
              <li><Landmark size={16} aria-hidden="true" />“mês” mostra para onde foi o seu dinheiro</li>
            </ul>
          </Revela>
          <Revela atraso={100} className="lx-chat lx-zap">
            <div className="lx-chat-in" role="img" aria-label="Exemplo de conversa com o Grana Séria no WhatsApp">
              <div className="lx-zap-topo"><Moeda tamanho={26} /><b>Grana Séria</b><span>online</span></div>
              <div className="b voce">gastei 35 no mercado no pix</div>
              <div className="b bot">✅ Anotado: <b>Mercado R$ 35</b> no Pix.<br />Hoje ainda dá para gastar <b>R$ 82</b>.</div>
              <div className="b voce">contas</div>
              <div className="b bot">📅 Vence amanhã: <b>Luz R$ 140</b>.<br />Depois: Internet R$ 99 no dia 15.</div>
              <small>Exemplo ilustrativo</small>
            </div>
          </Revela>
        </div>
      </section>

      {/* ===== por que funciona ===== */}
      <section className="lx-seg">
        <Revela className="lx-seg-in">
          {[[Lock, 'Sem senha de banco', 'Nenhuma conta bancária é conectada. Você digita ou manda por mensagem.'], [ShieldCheck, 'Os dados são seus', 'Só você acessa. Exporte tudo ou apague quando quiser, em Meus dados.'], [Smartphone, 'No seu celular', 'Instale na tela inicial e use como um aplicativo, sem baixar nada pesado.'], [MessageCircle, 'Anote pelo WhatsApp', 'Mande “mercado 35” e o gasto aparece no app, e o mês também no WhatsApp.']].map(([I, t, d]) => {
            const Icone = I as typeof Lock;
            return <div key={t as string} className="lx-seg-i"><i aria-hidden="true"><Icone size={20} /></i><b>{t as string}</b><span>{d as string}</span></div>;
          })}
        </Revela>
      </section>

      {/* ===== oferta e acesso ===== */}
      <section className="lx-sec escura" id="acesso">
        <Revela><span className="lx-eyebrow ouro">Planos</span><h2>Menos de <em>R$ 1 por dia</em> para ter o mês sob controle</h2>
          <p className="lx-sub">São {brl0(PRECO_MENSAL)} por mês, o mesmo que o preço de um lanche. Escolha o plano, pague e o acesso é liberado.</p></Revela>
        <Revela atraso={40} className="lx-ancora">
          <div className="lx-ancora-i">
            <small>Grana Séria, plano anual</small>
            <b>{(PRECO_ANUAL / 365).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} por dia</b>
            <span>{brl(PRECO_ANUAL)} por ano, menos que um café</span>
          </div>
          <i aria-hidden="true">vs.</i>
          <div className="lx-ancora-i ruim">
            <small>Um mês de rotativo em R$ 1.000</small>
            <b>R$ 120 só de juros</b>
            <span>com 12% ao mês (taxa de exemplo), sem abater um real da dívida</span>
          </div>
        </Revela>
        <Revela atraso={100} className="lx-planos"><CartoesPlanos semNota /></Revela>
        <Revela atraso={120} className="lx-garantia-forte">
          <ShieldCheck size={36} aria-hidden="true" />
          <div>
            <b>Garantia de 7 dias: ou faz sentido para você, ou o dinheiro volta</b>
            <p>Use com calma. Se em 7 dias não for para você, peça o reembolso pela própria Cakto e você recebe 100% de volta. E dá para cancelar quando quiser, sem perder o que registrou.</p>
          </div>
        </Revela>
        <Revela atraso={140} className="lx-comeca">
          <h3>Como você começa</h3>
          <ol>
            <li><b>1</b><span><strong>Escolha o plano e pague</strong>no Pix ou no cartão, com o seu WhatsApp.</span></li>
            <li><b>2</b><span><strong>Entre com o e-mail da compra</strong>e receba o link de acesso, sem senha. Ele também chega no seu WhatsApp.</span></li>
            <li><b>3</b><span><strong>Diga quanto você ganha</strong>e veja na hora quanto pode gastar hoje.</span></li>
          </ol>
        </Revela>
      </section>

      {/* ===== dúvidas ===== */}
      <section className="lx-sec estreita">
        <Revela><span className="lx-eyebrow">Dúvidas</span><h2>O que as pessoas <em>perguntam antes</em></h2></Revela>
        <Revela atraso={60}><Sanfona itens={FAQ} /></Revela>
      </section>

      {/* ===== fechamento ===== */}
      <section className="lx-fim">
        <Revela>
          <Moeda tamanho={56} />
          <h2>O próximo mês pode ser <em>diferente</em></h2>
          <p>Quem sabe o número decide melhor. Daqui a 30 dias você pode estar lendo o seu mês inteiro, ou se perguntando de novo para onde ele foi.</p>
          <div className="lx-acoes centro">
            <button type="button" className="lx-btn ouro" onClick={() => ir('acesso')}>Quero assinar agora <ArrowRight size={18} aria-hidden="true" /></button>
            <Link to="/entrar" className="lx-btn claro">Já sou membro</Link>
          </div>
          {resume !== null && <button type="button" className="lx-link" onClick={onResume}>Continuar meu diagnóstico ({resume} de 7)</button>}
          {resume === null && <button type="button" className="lx-link" onClick={onStart}>Fazer o diagnóstico financeiro</button>}
          <small>Conteúdo educativo, não é consultoria financeira.</small>
        </Revela>
      </section>

      <BarraFixa aoClicar={() => ir('acesso')} />
    </div>
  );
}

const DEPOIMENTOS = [
  'Comecei hoje e já tô com dinheiro todo controlado.',
  'Melhor coisa que já fiz foi começar a usar, já organizei até o que eu nem sabia que gastava.',
  'Que ferramenta boa, já deixei meu dinheiro organizado, tudo separado aqui.',
  'Já deixei o dinheiro do décimo terceiro organizado pra não gastar.',
  'Acabei de fazer a compra do app e colocar meus dados, agora já tenho mais confiança pra juntar dinheiro nesse 2027.',
];

const CONFIANCA: [typeof Lock, string, string][] = [
  [Lock, 'Nunca pedimos senha de banco', 'O app não se conecta à sua conta bancária. Você anota os gastos e vê os números. Só isso.'],
  [ShieldCheck, 'Seus dados são só seus', 'Não vendemos o que você registra nem usamos para publicidade. Seguimos a LGPD.'],
  [Download, 'Leve tudo com você', 'Baixe os seus dados quando quiser, em Meus dados, dentro do app.'],
  [Trash2, 'Apague quando quiser', 'Quer sair? Você apaga a sua conta e tudo o que registrou, direto no app.'],
  [Building2, 'Empresa de verdade', 'Operado por empresa com CNPJ 69.557.683/0001-89. Pagamento pela Cakto, que guarda o cartão, não nós.'],
  [MessageCircle, 'Suporte de gente de verdade', 'Deu problema? Fale com a gente pelo WhatsApp.'],
];

const FAQ_CURTO: [string, string][] = [
  FAQ[1],
  ['Posso cancelar quando quiser?', 'Sim. Você tem 7 dias de garantia para pedir o reembolso, e depois pode cancelar a assinatura quando quiser, sem perder o que registrou.'],
  FAQ[4],
  FAQ[2],
  ['Serve para quem ganha valor diferente todo mês?', 'Serve. Você informa o que entrou e o app mostra o que sobra e quanto dá para gastar por dia, mesmo com renda que muda.'],
  FAQ[6],
];

const VITRINE_TELAS: { id: string; aba: string; t: string; d: string; pontos: string[] }[] = [
  { id: 'inicio', aba: 'Início', t: 'Seu mês num relance', d: 'Abriu o app, já sabe quanto dá para gastar hoje, o que vence primeiro e para onde o dinheiro está indo.', pontos: ['Quanto pode gastar hoje', 'Contas que vencem logo', 'Atalho para anotar um gasto'] },
  { id: 'contas', aba: 'Contas', t: 'Contas sem susto', d: 'Veja o que falta pagar no mês, marque como pago com um toque e receba aviso antes de vencer.', pontos: ['Falta pagar em cada mês', 'Aviso antes do vencimento', 'Cartão e fatura no mesmo lugar'] },
  { id: 'gastos', aba: 'Gastos', t: 'Para onde foi o dinheiro', d: 'Cada gasto anotado vira um número claro: quanto sobra, média por dia e a categoria que mais pesa.', pontos: ['Sobra do mês em verde ou vermelho', 'Média por dia', 'Onde dá para cortar'] },
  { id: 'dividas', aba: 'Dívidas', t: 'Uma data para sair das dívidas', d: 'O app mostra o mês em que você fica livre e quanto pagar por mês para chegar lá, na ordem que mais economiza.', pontos: ['Mês em que você fica livre', 'Quanto pagar por mês', 'Ajuda para negociar'] },
  { id: 'guardar', aba: 'Guardar', t: 'Reserva e metas', d: 'Quanto guardar por mês e em quanto tempo a sua reserva de emergência fica pronta.', pontos: ['Reserva de emergência', 'Metas com prazo', 'Para onde vai o dinheiro extra'] },
  { id: 'online', aba: 'Compras online', t: 'Compras online sob controle', d: 'Defina quanto aceita gastar por mês nas lojas da internet e veja quanto já foi, com aviso quando chegar perto.', pontos: ['Limite mensal à sua escolha', 'Gasto por loja', 'Parcelas que ainda vêm'] },
  { id: 'relatorios', aba: 'Relatórios', t: 'Relatórios simples', d: 'Receitas, despesas e categorias, mês a mês. Sem gráfico complicado e sem precisar entender de finanças.', pontos: ['Quanto entrou e saiu', 'Comparação com o mês passado', 'Onde o dinheiro mais vai'] },
  { id: 'midas', aba: 'Midas', t: 'Midas, o assistente', d: 'Conte o problema com as suas palavras, ou escreva “mercado 35”. Ele anota e leva você até a ferramenta certa.', pontos: ['Responde com os seus números', 'Anota gastos falando', 'Sugere o próximo passo'] },
];

/** Vitrine: mostra as telas reais do app, uma por vez. Troca sozinha até a pessoa tocar. */
function Vitrine() {
  const [i, setI] = useState(0);
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (manual || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % VITRINE_TELAS.length), 5200);
    return () => window.clearInterval(t);
  }, [manual]);
  const a = VITRINE_TELAS[i];
  return (
    <div className="lx-vit">
      <div className="lx-vit-abas" role="tablist" aria-label="Telas do app">
        {VITRINE_TELAS.map((x, k) => (
          <button key={x.id} type="button" role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => { setI(k); setManual(true); }}>{x.aba}</button>
        ))}
      </div>
      <div className="lx-vit-corpo">
        <div className="lx-vit-fone">
          <div className="lx-fone lx-fone-claro">
            {VITRINE_TELAS.map((x, k) => (
              <img key={x.id} className={k === i ? 'on' : ''} src={`/telas/${x.id}.webp`} width={600} height={1298} alt={k === i ? `Tela do app: ${x.t}` : ''} aria-hidden={k !== i} loading={k === 0 ? 'eager' : 'lazy'} decoding="async" />
            ))}
          </div>
        </div>
        <div className="lx-vit-txt" key={a.id} aria-live="polite">
          <span className="lx-eyebrow">{a.aba}</span>
          <h3>{a.t}</h3>
          <p>{a.d}</p>
          <ul>{a.pontos.map((x) => <li key={x}><Check size={17} strokeWidth={3} aria-hidden="true" />{x}</li>)}</ul>
          <div className="lx-vit-barra" aria-hidden="true"><i key={`${a.id}-${manual}`} className={manual ? 'parou' : ''} /></div>
        </div>
      </div>
    </div>
  );
}

function VideoVenda() {
  const [tocando, setTocando] = useState(false);
  const v = useRef<HTMLVideoElement>(null);
  return (
    <div className="lx-vd">
      <div className="lx-fone lx-fone-claro lx-vd-fone">
        <video ref={v} playsInline controls={tocando} preload="none" poster="/video-venda-poster-v5.jpg" src="/video-venda-v5.mp4" aria-label="Vídeo: o Grana Séria em 40 segundos" onEnded={() => setTocando(false)} />
        {!tocando && (
          <button type="button" className="lx-vd-play" aria-label="Assistir ao vídeo de 40 segundos" onClick={() => { setTocando(true); void v.current?.play(); }}>
            <span><Play size={28} fill="currentColor" aria-hidden="true" /></span>
            <b>Assistir (40 s)</b>
          </button>
        )}
      </div>
    </div>
  );
}

const RECURSOS: { i: typeof Wallet; t: string; d: string }[] = [
  { i: Wallet, t: 'Quanto posso gastar hoje', d: 'Um número por dia, já descontando contas, parcelas e a reserva.' },
  { i: MessageCircle, t: 'Anote pelo WhatsApp', d: 'Mande “mercado 35” em texto ou áudio. Em 3 segundos está no painel.' },
  { i: Bell, t: 'Avisos de contas', d: 'Lembrete antes de vencer, para não pagar multa nem juros à toa.' },
  { i: Target, t: 'Data para sair das dívidas', d: 'O mês em que você fica livre e quanto pagar para chegar lá.' },
  { i: CreditCard, t: 'Cartão e fatura', d: 'Quanto vem na fatura e o que já está comprometido nos próximos meses.' },
  { i: ShoppingBag, t: 'Compras online', d: 'Um limite mensal só seu e o gasto por loja, para não estourar.' },
  { i: PiggyBank, t: 'Reserva e metas', d: 'Guardar sem depender de força de vontade, com prazo e valor.' },
  { i: Bot, t: 'Midas, o assistente', d: 'Conte o problema com as suas palavras e ele acha a ferramenta certa.' },
];

const PUBLICOS: { t: string; d: string; i: typeof Wallet }[] = [
  { i: CalendarClock, t: 'Salário fixo', d: 'Todo dia 5 cai o salário? O app divide o mês em dias e mostra quanto pode gastar em cada um.' },
  { i: TrendingUp, t: 'Renda que varia', d: 'Autônomo, entregador, comissão, bico. Ative “mês fraco” e o app planeja com o que é seguro receber.' },
  { i: Mic, t: 'Pouco tempo', d: 'Sem planilha e sem digitar muito: manda um áudio no WhatsApp e pronto.' },
];

const COMPARA: [string, boolean, boolean, boolean][] = [
  ['Diz quanto dá para gastar hoje', false, false, true],
  ['Mostra o mês em que você sai das dívidas', false, false, true],
  ['Anota gastos por mensagem ou áudio', false, false, true],
  ['Avisa antes das contas vencerem', false, true, true],
  ['Funciona com renda que varia', true, false, true],
  ['Não pede senha do banco', true, false, true],
];


const ZAP_ROTEIRO: { de: 'voce' | 'bot'; t: ReactNode }[] = [
  { de: 'voce', t: 'gastei 35 no mercado' },
  { de: 'bot', t: <>✅ Anotado em <b>Mercado</b>. Hoje ainda dá para gastar <b>R$ 82</b>.</> },
  { de: 'voce', t: 'recebi 300 do freela' },
  { de: 'bot', t: <>💰 Receita anotada. Seu mês subiu <b>R$ 300</b>.</> },
  { de: 'bot', t: <>🔔 A conta de luz vence em <b>3 dias</b>. Quer que eu marque como paga quando você pagar?</> },
];

/** Conversa do WhatsApp que se escreve sozinha: mensagem por mensagem, com "digitando…". Recomeça ao terminar. */
function ZapAnimado() {
  const raiz = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  const [digitando, setDigitando] = useState(false);
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(ZAP_ROTEIRO.length); return; }
    let vivo = true;
    const ts: ReturnType<typeof setTimeout>[] = [];
    const espera = (ms: number) => new Promise<void>((r) => { ts.push(setTimeout(r, ms)); });
    const rodar = async () => {
      while (vivo) {
        setN(0);
        await espera(700);
        for (let i = 0; i < ZAP_ROTEIRO.length && vivo; i++) {
          if (ZAP_ROTEIRO[i].de === 'bot') { setDigitando(true); await espera(1100); setDigitando(false); }
          else await espera(500);
          if (!vivo) return;
          setN(i + 1);
          await espera(900);
        }
        await espera(3600);
      }
    };
    const off = observar(el, () => { void rodar(); });
    return () => { vivo = false; off(); ts.forEach(clearTimeout); };
  }, []);
  return (
    <div className="zp" ref={raiz} role="img" aria-label="Exemplo de conversa: você diz que gastou 35 no mercado e o Grana Séria anota e mostra quanto ainda dá para gastar hoje">
      <div className="zp-topo"><Moeda tamanho={26} /><span><b>Grana Séria</b><small>{digitando ? 'digitando…' : 'online'}</small></span></div>
      <div className="zp-msgs">
        {ZAP_ROTEIRO.slice(0, n).map((m, i) => <div key={i} className={`zp-b ${m.de}`}>{m.t}</div>)}
        {digitando && <div className="zp-b bot zp-dig"><i /><i /><i /></div>}
      </div>
      <div className="zp-barra"><span>Mensagem</span><Mic size={18} aria-hidden="true" /></div>
    </div>
  );
}

/** Três mini-telas de exemplo que se animam quando aparecem. */
function CartoesValor() {
  const contas: [string, string, boolean][] = [['Luz', 'vence em 3 dias', true], ['Internet', 'vence em 8 dias', false], ['Cartão', 'vence em 12 dias', false]];
  return (
    <div className="cv-grade">
      <Revela className="cv cv-a">
        <span className="cv-et">Todo dia</span>
        <h3>Um número só: <em>quanto pode gastar hoje</em></h3>
        <p>Sem fazer conta. O app desconta contas, parcelas e reserva e te mostra o que sobra por dia.</p>
        <div className="cv-mock cv-num"><small>Hoje você pode gastar</small><b><Numero v={82} /></b><i><u /></i></div>
      </Revela>
      <Revela atraso={90} className="cv cv-b">
        <span className="cv-et">Sem susto</span>
        <h3>Avisa <em>antes</em> de a conta vencer</h3>
        <p>Você não paga juros por esquecimento. As contas do mês ficam em ordem de vencimento.</p>
        <div className="cv-mock cv-contas">
          {contas.map(([n, d, u]) => <div key={n} className={u ? 'urg' : ''}><span>{n}</span><small>{d}</small></div>)}
        </div>
      </Revela>
      <Revela atraso={180} className="cv cv-c">
        <span className="cv-et">Dívidas</span>
        <h3>Uma <em>data</em> para sair do vermelho</h3>
        <p>Cadastre o que deve e veja o dia em que acaba, e quanto cada atalho economiza.</p>
        <div className="cv-mock cv-div"><small>Livre das dívidas em</small><b>jan/2027</b><i><u /></i><span>Exemplo com dados fictícios</span></div>
      </Revela>
    </div>
  );
}

type PilulaRW = [typeof Wallet, string];
/** Linha de recurso: título grande e leve de um lado, painel claro com a tela de exemplo do outro. */
function LinhaRecurso({ id, sobre, titulo, texto, cta, aoClicar, pilulas, painel, inverte, calido }: { id?: string; sobre: string; titulo: ReactNode; texto: string; cta: string; aoClicar: () => void; pilulas: PilulaRW[]; painel: ReactNode; inverte?: boolean; calido?: boolean }) {
  return (
    <section className={`rw${inverte ? ' inv' : ''}`} id={id}>
      <Revela className="rw-txt">
        <span className="rw-sobre">{sobre}</span>
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <button type="button" className="rw-cta" onClick={aoClicar}>{cta} <ArrowRight size={18} aria-hidden="true" /></button>
        <ul className="rw-pil">{pilulas.map(([Ic, t]) => <li key={t}><Ic size={16} aria-hidden="true" />{t}</li>)}</ul>
      </Revela>
      <Revela atraso={100} className={`rw-painel${calido ? ' calido' : ''}`}>{painel}</Revela>
    </section>
  );
}

function HeroLimpo({ ir }: { ir: (id: string) => void }) {
  return (
      <section className="lx-hero lx-hero3" id="topo-lx">
        <div className="lx-h3-topo">
          <span className="lx-selo"><Sparkles size={14} aria-hidden="true" />Assine hoje e comece em minutos</span>
          <h1>Seu dinheiro some todo mês. <em>Descubra para onde.</em></h1>
          <p>Em 2 minutos você descobre quanto pode gastar hoje, o que pagar primeiro e o dia em que sai das dívidas. Sem planilha, sem senha de banco.</p>
          <div className="lx-acoes centro">
            <button type="button" className="lx-btn ouro lx-pilula" onClick={() => ir('acesso')}>Quero assinar agora <ArrowRight size={18} aria-hidden="true" /></button>
            <button type="button" className="lx-btn claro lx-pilula" onClick={() => ir('teste-hoje')}>Ver quanto posso gastar hoje</button>
          </div>
          <p className="lx-escassez"><span className="lx-ponto" aria-hidden="true" /><b>{brl0(PRECO_MENSAL)}</b>&nbsp;por mês · garantia de 7 dias · acesso liberado logo após o pagamento</p>
        </div>
        <div className="lx-painel">
          <button type="button" className="lx-prompt" onClick={() => ir('teste-hoje')} aria-label="Fazer o teste: quanto posso gastar hoje">
            <span className="lx-prompt-mais" aria-hidden="true">+</span>
            <span className="lx-prompt-txt"><Digitando /></span>
            <span className="lx-prompt-mic" aria-hidden="true"><Mic size={18} /></span>
            <span className="lx-prompt-env" aria-hidden="true"><ArrowRight size={18} /></span>
          </button>
          <div className="lx-sugestoes" role="group" aria-label="Sugestões">
            <button type="button" onClick={() => ir('teste-hoje')}><Wallet size={16} aria-hidden="true" />Quanto posso gastar hoje?</button>
            <button type="button" onClick={() => ir('como-funciona')}><Landmark size={16} aria-hidden="true" />Quando saio das dívidas?</button>
            <button type="button" onClick={() => ir('como-funciona')}><CalendarClock size={16} aria-hidden="true" />O que pago primeiro?</button>
          </div>
          <div className="lx-h3-fones"><CelularesHero /></div>
        </div>
        <ul className="lx-ganhos-hero lx-h3-ganhos">
          <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Pare de se perguntar</b> “para onde foi?”</span></li>
          <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Tenha uma data</b> para sair das dívidas</span></li>
          <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Guarde dinheiro</b> sem depender de força de vontade</span></li>
        </ul>
      </section>
  );
}

/** Página inicial: promessa, vídeo, o app por dentro, recursos, preço, garantia e dúvidas. */
export function Landing({ resume, onStart, onResume }: { resume: number | null; onStart: () => void; onResume: () => void }) {
  const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  // prova real: quantos gastos já foram anotados (só aparece se o servidor devolver um número verdadeiro)
  const [gastosAnotados, setGastosAnotados] = useState<number | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch('/api/fila?prova=1').then((r) => (r.ok ? r.json() : null)).then((j: { gastos?: number | null } | null) => { if (vivo && j && typeof j.gastos === 'number') setGastosAnotados(j.gastos); }).catch(() => undefined);
    return () => { vivo = false; };
  }, []);
  return (
    <div className="lx lx-claro">
      <HeroLimpo ir={ir} />

      <ul className="lx-faixa2" aria-label="Em números">
        <li><b>2 min</b><span>para configurar</span></li>
        <li><b>3 s</b><span>para anotar um gasto</span></li>
        <li><b>0</b><span>senha de banco</span></li>
        <li><b>7 dias</b><span>de garantia</span></li>
        {gastosAnotados !== null && <li><b>+{gastosAnotados.toLocaleString('pt-BR')}</b><span>gastos anotados por clientes</span></li>}
      </ul>

      <section className="lx-sec lx-video-sec" id="video">
        <div className="lx-duo">
          <Revela className="lx-duo-txt">
            <span className="lx-eyebrow">Em 40 segundos</span>
            <h2>Mesmo salário. <em>Dois meses bem diferentes.</em></h2>
            <p>Veja, dia a dia, o que muda quando o dinheiro tem um plano. Sem planilha, sem complicação.</p>
            <ol className="lx-passos3">
              <li><b>1</b><span><strong>Assine e entre</strong>O acesso libera logo após o pagamento.</span></li>
              <li><b>2</b><span><strong>Diga quanto ganha e o que paga</strong>Leva 2 minutos. O app monta o seu mês.</span></li>
              <li><b>3</b><span><strong>Anote pelo WhatsApp</strong>“mercado 35”. O painel atualiza e avisa as contas.</span></li>
            </ol>
          </Revela>
          <Revela atraso={80}><VideoVenda /></Revela>
        </div>
      </section>

      <div className="rw-wrap">
        <LinhaRecurso
          id="whatsapp"
          sobre="Pelo WhatsApp"
          titulo={<>Anotou.<br />Está feito.</>}
          texto="Mande o gasto do jeito que você fala, em texto ou áudio. O Grana Séria anota, faz a conta e responde na hora."
          cta="Quero assinar" aoClicar={() => ir('acesso')}
          pilulas={[[MessageCircle, 'Texto'], [Mic, 'Áudio'], [Bell, 'Avisos de conta'], [Wallet, 'Quanto sobra hoje']]}
          painel={<ZapAnimado />}
          calido
        />
        <LinhaRecurso
          sobre="Todo dia"
          titulo={<>Seu dinheiro,<br />sem os pontos<br />de interrogação.</>}
          texto="O app desconta contas, parcelas e reserva e mostra um número só: quanto você pode gastar hoje. Sem fazer conta."
          cta="Quero assinar" aoClicar={() => ir('acesso')}
          pilulas={[[Wallet, 'Quanto pode gastar hoje'], [TrendingUp, 'Sobra do mês'], [Target, 'Metas']]}
          painel={<div className="rw-card rw-grande"><small>Hoje você pode gastar</small><b><Numero v={82} /></b><i><u /></i><span>Exemplo com dados fictícios</span></div>}
          inverte
        />
        <LinhaRecurso
          sobre="Sem susto"
          titulo={<>Conta chegando?<br />Você já sabia.</>}
          texto="As contas do mês ficam em ordem de vencimento e o app avisa antes de vencer. Você não paga juros por esquecimento."
          cta="Quero assinar" aoClicar={() => ir('acesso')}
          pilulas={[[Bell, 'Aviso antes de vencer'], [CalendarClock, 'Calendário'], [CreditCard, 'Cartão e fatura']]}
          painel={<div className="rw-card"><small>Contas do mês</small>{[['Luz', 'vence em 3 dias', true], ['Internet', 'vence em 8 dias', false], ['Cartão', 'vence em 12 dias', false]].map(([n, d, u]) => <div key={String(n)} className={`rw-conta${u ? ' urg' : ''}`}><span>{n}</span><em>{d}</em></div>)}</div>}
        />
        <LinhaRecurso
          sobre="Dívidas"
          titulo={<>Uma data para<br />sair do vermelho.</>}
          texto="Cadastre o que deve e veja o mês em que você fica livre, quanto pagar por mês e em que ordem pagar para economizar mais."
          cta="Quero assinar" aoClicar={() => ir('acesso')}
          pilulas={[[Landmark, 'Ordem que mais economiza'], [Target, 'Mês livre'], [ShieldCheck, 'Ajuda para negociar']]}
          painel={<div className="rw-card rw-grande"><small>Você fica livre das dívidas em</small><b className="esc">jan/2027</b><i><u /></i><span>Exemplo com dados fictícios</span></div>}
          inverte
        />
      </div>

      <section className="lx-sec lx-teste" id="teste-hoje">
        <div className="lx-duo">
          <Revela className="lx-duo-txt">
            <span className="lx-eyebrow">Simulador</span>
            <h2>Quanto você pode gastar <em>hoje</em>?</h2>
            <p>Coloque três números e veja. Nada é enviado nem guardado.</p>
          </Revela>
          <Revela atraso={80}><TestePodeGastar aoClicar={() => ir('acesso')} /></Revela>
        </div>
      </section>

      <section className="lx-sec lx-pra" id="pra-quem">
        <Revela className="lx-centro"><span className="lx-eyebrow">Para quem é</span><h2>Feito para quem <em>quer clareza</em></h2></Revela>
        <Revela atraso={60}>
          <div className="lx-pra-grid">
            <div><b>Ganha salário fixo</b><p>Veja quanto sobra depois das contas e quanto pode gastar por dia sem estourar o mês.</p></div>
            <div><b>Renda que varia</b><p>Autônomo, comissão ou bico: anote o que entrou e o app ajusta o que dá para gastar.</p></div>
            <div><b>Quer sair das dívidas</b><p>Cadastre o que deve e veja a ordem de pagamento e a data de ficar livre.</p></div>
          </div>
        </Revela>
      </section>

      <section className="lx-sec lx-vs" id="por-que">
        <Revela className="lx-centro"><span className="lx-eyebrow">Por que o Grana Séria</span><h2>Planilha dá trabalho. <em>Banco só mostra o que já saiu.</em></h2>
          <p className="lx-sub">O Grana Séria responde o que você realmente quer saber: quanto ainda dá para gastar.</p></Revela>
        <Revela atraso={60}>
          <div className="lx-vs-tab" role="table" aria-label="Comparação">
            <div role="row" className="lx-vs-cab"><span role="columnheader" /><span role="columnheader">Planilha</span><span role="columnheader">App do banco</span><span role="columnheader" className="gs">Grana Séria</span></div>
            {([
              ['Diz quanto você pode gastar hoje', '✕', '✕', '✓'],
              ['Anota por mensagem ou áudio', '✕', '✕', '✓'],
              ['Avisa antes da conta vencer', '✕', '~', '✓'],
              ['Mostra a data de sair das dívidas', '✕', '✕', '✓'],
              ['Pronto em 2 minutos, sem montar nada', '✕', '✓', '✓'],
              ['Funciona sem ligar sua conta do banco', '✓', '✕', '✓'],
            ] as const).map((l) => (
              <div role="row" key={l[0]}><span role="rowheader">{l[0]}</span>{l.slice(1).map((c, i) => <span role="cell" key={i} className={`${c === '✓' ? 'sim' : c === '✕' ? 'nao' : 'meio'}${i === 2 ? ' gs' : ''}`} aria-label={c === '✓' ? 'sim' : c === '✕' ? 'não' : 'em parte'}>{c === '~' ? '•' : c}</span>)}</div>
            ))}
          </div>
          <p className="lx-vs-nota">Comparação geral: cada banco e cada planilha é diferente. O “em parte” indica que alguns bancos avisam vencimentos.</p>
        </Revela>
      </section>

      <section className="lx-sec lx-planos-sec" id="acesso">
        <Revela className="lx-centro"><span className="lx-eyebrow">Planos</span><h2>Menos de <em>R$ 1 por dia</em></h2>
          <p className="lx-sub">Escolha o plano, pague e o acesso chega no seu WhatsApp.</p></Revela>
        <Revela atraso={100} className="lx-planos"><CartoesPlanos semNota /></Revela>
        <Revela atraso={120} className="lx-garantia-forte">
          <ShieldCheck size={36} aria-hidden="true" />
          <div>
            <b>Garantia de 7 dias: ou faz sentido para você, ou o dinheiro volta</b>
            <p>Se em 7 dias não for para você, peça o reembolso pela Cakto e receba 100% de volta. Cancele quando quiser.</p>
          </div>
        </Revela>
        <ul className="lx-conf lx-conf-claro"><li><Lock size={15} aria-hidden="true" />Sem senha de banco</li><li><ShieldCheck size={15} aria-hidden="true" />Seus dados são só seus</li><li><Smartphone size={15} aria-hidden="true" />Funciona no celular</li></ul>
      </section>

      <section className="lx-sec lx-por-dentro2" id="o-app">
        <Revela className="lx-centro"><span className="lx-eyebrow">O app por dentro</span><h2>Telas de verdade, <em>do jeito que você vai usar</em></h2></Revela>
        <Revela atraso={60}><Vitrine /></Revela>
      </section>

      <section className="lx-sec lx-depo" id="quem-usa">
        <Revela className="lx-centro"><span className="lx-eyebrow">Quem já usa</span><h2>Mensagens de <em>clientes de verdade</em></h2>
          <p className="lx-sub">Palavras deles, enviadas por WhatsApp. Sem nomes, para proteger a privacidade.</p></Revela>
        <div className="lx-depo-grade">
          {DEPOIMENTOS.map((t, k) => (
            <Revela key={t} atraso={k * 60} className="lx-depo-i"><p>“{t}”</p><span>Cliente do Grana Séria</span></Revela>
          ))}
        </div>
      </section>

      <section className="lx-sec lx-confianca" id="confianca">
        <Revela className="lx-centro"><span className="lx-eyebrow">Segurança e confiança</span><h2>Seu dinheiro é assunto sério. <em>Seus dados também.</em></h2>
          <p className="lx-sub">O que fazemos, em português claro e sem letra miúda.</p></Revela>
        <div className="lx-conf-grade">
          {CONFIANCA.map(([Icone, t, d], k) => (
            <Revela key={t} atraso={k * 60} className="lx-conf-i"><i aria-hidden="true"><Icone size={22} /></i><b>{t}</b><p>{d}</p></Revela>
          ))}
        </div>
        <p className="lx-nota-c">Leia a <Link to="/politica-de-privacidade">política de privacidade</Link> e os <Link to="/termos-de-uso">termos de uso</Link>.</p>
      </section>

      <section className="lx-sec estreita">
        <Revela><span className="lx-eyebrow">Dúvidas</span><h2>O que perguntam <em>antes</em></h2></Revela>
        <Revela atraso={60}><Sanfona itens={FAQ_CURTO} /></Revela>
        <p className="lx-mais"><Link to="/faq">Ver todas as perguntas</Link> · <Link to="/conheca-o-app">Conheça o app por dentro</Link></p>
      </section>

      <section className="lx-fim">
        <Revela>
          <h2>O próximo mês pode ser <em>diferente</em></h2>
          <p className="lx-fim-p">R$ 30 por mês · garantia de 7 dias · cancele quando quiser</p>
          <div className="lx-acoes centro">
            <button type="button" className="lx-btn ouro" onClick={() => ir('acesso')}>Quero assinar <ArrowRight size={18} aria-hidden="true" /></button>
          </div>
          {resume !== null && <button type="button" className="lx-link" onClick={onResume}>Continuar meu diagnóstico ({resume} de 7)</button>}
          {resume === null && <button type="button" className="lx-link" onClick={onStart}>Fazer o diagnóstico financeiro</button>}
          <small>Conteúdo educativo, não é consultoria financeira.</small>
        </Revela>
      </section>

      <BarraFixa aoClicar={() => ir('acesso')} />
    </div>
  );
}
