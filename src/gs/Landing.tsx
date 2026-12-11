import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Compass, Landmark, Lock, MessageCircle, ShieldCheck, Smartphone, Sparkles, Wallet } from 'lucide-react';
import { CampoDinheiro } from './ui';
import { Moeda } from '../components/ui/Moeda';
import { CartoesPlanos } from './Planos';
import { PRECO_ANUAL, PRECO_MENSAL } from '../config';
import { brl0 } from './datas';
import { useContagem } from './base';
import { FERRAMENTAS } from './registroFerramentas';
import './landing.css';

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
  { img: 'ferramentas', t: 'Cada ferramenta no seu lugar', d: 'Busca, filtro por área e o estado de cada uma na hora.' },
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

/** Os blocos entram já visíveis. Animar na rolagem travava o toque em celular comum. */
function Revela({ children, className = '', atraso: _atraso = 0 }: { children: ReactNode; atraso?: number; className?: string }) {
  void _atraso;
  return <div className={`lx-rev vis ${className}`}>{children}</div>;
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
  const agora = new Date();
  const ultimo = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate();
  const dias = Math.max(1, ultimo - agora.getDate() + 1);
  const livre = renda - fixas - gasto;
  const porDia = livre / dias;
  return (
    <div className="lx-calc">
      <div className="lx-calc-campos">
        <CampoDinheiro rotulo="Quanto você ganha por mês?" valor={renda} onChange={setRenda} />
        <CampoDinheiro rotulo="Contas fixas do mês (aluguel, luz, internet…)" valor={fixas} onChange={setFixas} />
        <CampoDinheiro rotulo="Quanto já gastou neste mês?" valor={gasto} onChange={setGasto} />
      </div>
      <div className="lx-calc-res" aria-live="polite">
        {renda > 0 ? (
          livre > 0 ? (
            <><span>Hoje você pode gastar</span><b>{brl(Math.floor(porDia))}</b><span>Até o fim do mês sobram {brl(livre)} para {dias} {dias === 1 ? 'dia' : 'dias'}.</span></>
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
      <section className="lx-hero" id="topo-lx">
        <div className="lx-hero-in">
          <div className="lx-hero-txt">
            <span className="lx-selo"><Sparkles size={14} aria-hidden="true" />Assine hoje e comece em minutos</span>
            <h1>Seu dinheiro some todo mês. <em>Descubra para onde.</em></h1>
            <p>Em 2 minutos você descobre quanto pode gastar hoje, o que pagar primeiro e o dia em que sai das dívidas. Sem planilha, sem senha de banco.</p>
            <ul className="lx-ganhos-hero">
              <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Pare de se perguntar</b> “para onde foi?”</span></li>
              <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Tenha uma data</b> para sair das dívidas</span></li>
              <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Guarde dinheiro</b> sem depender de força de vontade</span></li>
            </ul>
            <div className="lx-acoes">
              <button type="button" className="lx-btn ouro" onClick={() => ir('acesso')}>Quero assinar agora <ArrowRight size={18} aria-hidden="true" /></button>
              <button type="button" className="lx-btn claro" onClick={() => ir('teste-hoje')}>Fazer o teste grátis</button>
            </div>
            <p className="lx-escassez"><span className="lx-ponto" aria-hidden="true" />Acesso liberado logo após o pagamento.</p>
          </div>
          <div className="lx-hero-vis"><CelularesHero /></div>
        </div>
      </section>

      {/* ===== como funciona + vídeo ===== */}
      <section className="lx-sec lx-como" id="como-funciona">
        <Revela className="lx-centro"><span className="lx-eyebrow">Como funciona</span><h2>Três passos. <em>Sem planilha.</em></h2></Revela>
        <div className="lx-como-grade">
          <ol className="lx-passos3">
            <li><b>1</b><span><strong>Assine e entre</strong>Com o e-mail da compra. O acesso libera na hora.</span></li>
            <li><b>2</b><span><strong>Diga quanto ganha e o que paga</strong>Leva 2 minutos. Eu monto o seu mês.</span></li>
            <li><b>3</b><span><strong>Mande os gastos pelo WhatsApp</strong>“mercado 35”. O painel atualiza e eu aviso as contas.</span></li>
          </ol>
          <video className="lx-video" controls playsInline preload="none" poster="/video-venda-poster.jpg" src="/video-venda-grana-seria.mp4" aria-label="Vídeo: o Grana Séria em 36 segundos" />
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

const AREAS_LISTA: { id: string; nome: string }[] = [
  { id: 'pagar', nome: 'Pagar' },
  { id: 'gastos', nome: 'Gastos' },
  { id: 'guardar', nome: 'Guardar' },
  { id: 'caminho', nome: 'Caminho' },
  { id: 'perfil', nome: 'Sua conta' },
];

function TelaReal({ img, alt, prioridade = false }: { img: string; alt: string; prioridade?: boolean }) {
  return (
    <div className="lx-fone">
      <img
        src={`/telas/${img}.webp`}
        width={600}
        height={1298}
        alt={alt}
        decoding="async"
        loading={prioridade ? 'eager' : 'lazy'}
        {...(prioridade ? { fetchPriority: 'high' as const } : {})}
      />
    </div>
  );
}

/** Página de venda: o app inteiro, com as telas reais, o Midas, o preço e a compra na Cakto. */
export function Landing({ resume, onStart, onResume }: { resume: number | null; onStart: () => void; onResume: () => void }) {
  const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const porDia = (PRECO_ANUAL / 365).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return (
    <div className="lx lx-claro">
      <section className="lx-hero" id="topo-lx">
        <div className="lx-hero-in">
          <div className="lx-hero-txt">
            <span className="lx-selo"><Sparkles size={14} aria-hidden="true" />O app inteiro, no celular e no WhatsApp</span>
            <h1>A sua vida financeira, inteira, no celular. <em>Do gasto de hoje até o dia de investir.</em></h1>
            <p>O painel mostra quanto entra, quanto sai e quanto você pode gastar hoje. Você cuida das contas e das dívidas, guarda para uma meta e segue um caminho até investir. O Midas ajuda a decidir, dentro do app e no WhatsApp.</p>
            <ul className="lx-ganhos-hero">
              <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Um número por dia:</b> quanto ainda dá para gastar</span></li>
              <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Uma data</b> para sair das dívidas</span></li>
              <li><Check size={18} strokeWidth={3} aria-hidden="true" /><span><b>Metas, reserva e investir</b> em passos, sem pular a base</span></li>
            </ul>
            <div className="lx-preco-hero"><b>{brl0(PRECO_MENSAL)}</b><span>por mês · ou {brl0(PRECO_ANUAL)} por ano ({porDia} por dia) · garantia de 7 dias</span></div>
            <div className="lx-acoes">
              <button type="button" className="lx-btn ouro" onClick={() => ir('acesso')}>Quero assinar <ArrowRight size={18} aria-hidden="true" /></button>
              <button type="button" className="lx-btn claro" onClick={() => ir('por-dentro')}>Ver o app por dentro</button>
            </div>
            <p className="lx-mini"><button type="button" onClick={() => ir('teste-hoje')}>Ver quanto posso gastar hoje (teste grátis)</button> · <Link to="/entrar">Já sou membro</Link></p>
          </div>
          <div className="lx-hero-vis">
            <div className="lx-hero-app">
              <TelaReal img="funil" alt="Tela real do painel: funil do mês, com saldo, receitas, despesas e quanto dá para gastar hoje" prioridade />
              <span className="lx-orbe" role="img" aria-label="Midas, a bolinha dourada com dois olhos"><i /><i /></span>
            </div>
            <small className="lx-ex-hero">Tela real do painel, com dados de exemplo</small>
          </div>
        </div>
      </section>

      <section className="lx-sec" id="o-que-faz">
        <div className="lx-centro">
          <span className="lx-eyebrow">O que o app faz</span>
          <h2>Não é só anotar no WhatsApp. <em>É o mês inteiro.</em></h2>
          <p className="lx-sub">O WhatsApp é um jeito rápido de anotar. O app é onde você vê, decide e acompanha.</p>
        </div>
        <ul className="lx-faz">
          {[
            ['Painel', 'O funil do mês: o que entrou, o que saiu, o que sobrou e quanto você pode gastar hoje.'],
            ['Lançamentos', 'Cada gasto anotado no app ou por mensagem. Dá para buscar, corrigir e ver o mapa dos dias.'],
            ['Contas e dívidas', 'O que vence, o que está atrasado, o cartão, o empréstimo e a data em que você fica livre.'],
            ['Metas', 'Um nome, um valor e quanto já foi guardado. A reserva de emergência vem antes do sonho.'],
            ['Investir', 'Um caminho em passos. Mercado com CDI, Selic e outros índices, com a fonte de cada número.'],
            ['Midas', 'Você conta o problema. Ele aponta a ferramenta certa, no app (por texto) e no WhatsApp (texto ou áudio).'],
          ].map(([t, d]) => (
            <li key={t}><b>{t}</b><span>{d}</span></li>
          ))}
        </ul>
      </section>

      <section className="lx-sec lx-por-dentro" id="por-dentro">
        <div className="lx-centro">
          <span className="lx-eyebrow">Por dentro</span>
          <h2>As telas de verdade. <em>Uma função de cada vez.</em></h2>
          <p className="lx-sub">Onde a imagem é uma captura do app, está escrito. Onde é um exemplo desenhado no formato da tela, também.</p>
        </div>

        <article className="lx-feat">
          <div className="lx-feat-txt">
            <span className="lx-eyebrow">Painel</span>
            <h3>Para onde foi cada real</h3>
            <p>O funil do mês junta saldo, receitas, despesas e o que foi guardado. No alto, o número do dia: quanto ainda dá para gastar. Dá para comparar com o mês passado.</p>
          </div>
          <TelaReal img="funil" alt="Painel Funil do mês, com saldo, receitas, despesas e guardado" />
        </article>

        <article className="lx-feat inv">
          <div className="lx-feat-txt">
            <span className="lx-eyebrow">Lançamentos</span>
            <h3>Anote no app ou do jeito que você fala</h3>
            <p>No celular, o botão de mais registra o gasto. No WhatsApp, uma frase basta: “mercado 35” ou “gastei 35 no mercado no pix”. O mapa do mês mostra a média por dia, o dia que mais pesa e os dias sem gastar.</p>
          </div>
          <TelaReal img="mapa" alt="Mapa do mês: média por dia, maior gasto e dias sem gastar" />
        </article>

        <article className="lx-feat">
          <div className="lx-feat-txt">
            <span className="lx-eyebrow">Contas, cartão e dívidas</span>
            <h3>O que pagar primeiro, e quando isso acaba</h3>
            <p>As contas atrasadas e as que vencem ficam juntas, com um toque para pagar. O calendário mostra se o dinheiro chega até o próximo salário. O cartão lê fatura em PDF, foto ou texto. Nas dívidas, você vê o plano mês a mês e a data em que fica livre. Também dá para comparar um empréstimo e ver o que o banco pode cobrar.</p>
          </div>
          <TelaReal img="contas" alt="Tela de contas: aluguel atrasado e o botão de pagar" />
        </article>

        <article className="lx-feat inv">
          <div className="lx-feat-txt">
            <span className="lx-eyebrow">Reserva e metas</span>
            <h3>Guardar com nome e prazo</h3>
            <p>Você cria a meta (viagem, carro, reserva), informa o valor e, se quiser, uma data. O app mostra quanto já guardou e cerca de quanto por mês para chegar a tempo. Um dinheiro extra, como o 13º, já chega com um rumo sugerido.</p>
          </div>
          <div className="lx-mock" role="img" aria-label="Exemplo no formato da tela de metas: viagem com parte já guardada">
            <small>Metas · exemplo no formato da tela</small>
            <b>Fazer uma viagem</b>
            <p>Você já guardou R$ 600 de R$ 2.000</p>
            <div className="lx-barra-meta" aria-hidden="true"><i style={{ width: '30%' }} /></div>
            <span>Para chegar a tempo: cerca de R$ 200 por mês</span>
            <p className="lx-mock-nota">A reserva de emergência é outra tela: quanto guardar e em quantos meses você fica protegido.</p>
          </div>
        </article>

        <article className="lx-feat">
          <div className="lx-feat-txt">
            <span className="lx-eyebrow">Investir</span>
            <h3>Primeiro a base. Depois o rendimento.</h3>
            <p>O caminho não começa na bolsa. A ordem é colocar as contas em dia, quitar a dívida cara, montar a reserva, descobrir o seu perfil e só então investir todo mês. Nas abas: Caminho, Mercado, Perguntar e Treinar. No mercado aparecem CDI, Selic, poupança, dólar, Ibovespa e Bitcoin, cada um com a fonte do dado.</p>
          </div>
          <div className="lx-mock" role="img" aria-label="Exemplo do caminho de investir, com os cinco passos reais do app">
            <small>Investir · Caminho</small>
            <div className="lx-abas-mock" aria-hidden="true"><b>Caminho</b><span>Mercado</span><span>Perguntar</span><span>Treinar</span></div>
            <ol>
              <li>Pôr as contas em dia</li>
              <li className="agora">Quitar a dívida cara</li>
              <li>Montar a reserva de emergência</li>
              <li>Descobrir o seu perfil</li>
              <li>Investir todo mês</li>
            </ol>
            <p className="lx-mock-nota">Exemplo da ordem. O passo em destaque é o que o app marca como “agora”, conforme os seus números.</p>
          </div>
        </article>

        <article className="lx-feat inv">
          <div className="lx-feat-txt">
            <span className="lx-eyebrow">Antes de decidir</span>
            <h3>Orçamento, corte, compra e relatório</h3>
            <p>O orçamento dá um limite por categoria. “Onde cortar” mostra o que dá para reduzir. “Posso comprar isso?” e “À vista ou parcelado?” respondem antes do impulso. Os relatórios comparam um mês com o outro. O check-in fecha o mês em poucos minutos.</p>
          </div>
          <TelaReal img="ferramentas" alt="Lista de ferramentas do app, com busca e filtro por área" />
        </article>

        <details className="lx-todas">
          <summary>Ver as {FERRAMENTAS.length} ferramentas, nas 5 áreas</summary>
          <div className="lx-lista-fer">
            {AREAS_LISTA.map((area) => (
              <div key={area.id}>
                <b>{area.nome}</b>
                <ul>
                  {FERRAMENTAS.filter((f) => f.area === area.id).map((f) => (
                    <li key={f.id}><span>{f.titulo}</span><small>{f.resolve}</small></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
        <p className="lx-mais"><Link to="/conheca-o-app">Conheça o app por dentro <ArrowRight size={15} aria-hidden="true" /></Link></p>
      </section>

      <section className="lx-sec" id="midas">
        <div className="lx-duo">
          <div className="lx-duo-txt">
            <span className="lx-orbe lx-orbe-lg" aria-hidden="true"><i /><i /></span>
            <span className="lx-eyebrow">Midas</span>
            <h2>Conte o problema. <em>Ele acha o caminho.</em></h2>
            <p>O Midas é a bolinha dourada com dois olhos. No app, você escreve. Ele entende a frase, aponta a ferramenta e também anota um gasto, como “mercado 35”. As dicas usam os seus números: conta atrasada, orçamento, dívida, meta e quanto ainda dá para gastar hoje.</p>
            <ul className="lx-pontos">
              <li><MessageCircle size={16} aria-hidden="true" />No app: texto. No WhatsApp: texto ou áudio.</li>
              <li><Compass size={16} aria-hidden="true" />No áudio, ele repete o que entendeu antes de anotar. O áudio não fica gravado aqui.</li>
              <li><Wallet size={16} aria-hidden="true" />Se não conseguir ouvir, pede para você escrever. Foto de cupom ou de comprovante de Pix entra quando a leitura está ligada.</li>
            </ul>
            <p className="lx-nota-calc">O Coach é outra conversa: um problema por vez, com os seus números, e um passo no caminho. Nove assuntos já funcionam por regras. A conversa livre usa inteligência artificial só quando ela está ligada no servidor.</p>
          </div>
          <div className="lx-midas-col">
            <TelaReal img="midas" alt="Conversa real com o Midas: a pessoa diz que está com conta atrasada e ele aponta as ferramentas" />
            <div className="lx-chat lx-zap">
              <div className="lx-chat-in" role="img" aria-label="Exemplo de conversa no WhatsApp, por texto e por áudio">
                <div className="lx-zap-topo"><span className="lx-orbe lx-orbe-sm" aria-hidden="true"><i /><i /></span><b>Midas no WhatsApp</b><span>texto e áudio</span></div>
                <div className="b voce">🎤 gastei 35 no mercado no pix</div>
                <div className="b bot">🎧 Entendi: “gastei 35 no mercado no pix”<br />✅ Anotado: <b>Mercado R$ 35</b> no Pix.</div>
                <small>Exemplo ilustrativo, no formato da resposta</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lx-seg" id="seguranca">
        <div className="lx-centro" style={{ maxWidth: 760, margin: '0 auto 28px' }}>
          <span className="lx-eyebrow">Segurança e privacidade</span>
          <h2>Os seus números não viram anúncio. <em>E o banco fica de fora.</em></h2>
        </div>
        <div className="lx-seg-in">
          <div className="lx-seg-i"><i aria-hidden="true"><Lock size={20} /></i><b>Sem senha de banco</b><span>Nenhuma conta bancária é conectada. Você digita os valores ou manda por mensagem.</span></div>
          <div className="lx-seg-i"><i aria-hidden="true"><ShieldCheck size={20} /></i><b>No aparelho, e na sua conta</b><span>Sem login, fica só neste navegador. Com e-mail ou WhatsApp, uma cópia fica na sua conta para abrir em outro aparelho. Só você, autenticado, acessa essa cópia.</span></div>
          <div className="lx-seg-i"><i aria-hidden="true"><Smartphone size={20} /></i><b>Pagamento na Cakto</b><span>Cartão e Pix não passam por nós. O plano só libera quando o servidor confirma o pagamento. Uma opção salva no celular não abre o app pago.</span></div>
          <div className="lx-seg-i"><i aria-hidden="true"><Wallet size={20} /></i><b>Exportar ou apagar</b><span>Em Meus dados você exporta um arquivo ou apaga o aparelho e a cópia. O pedido de exclusão da conta é atendido em até 15 dias.</span></div>
        </div>
        <p className="lx-sub" style={{ maxWidth: 760, margin: '22px auto 0' }}>Mensagens simples do WhatsApp, como “gastei 35 no mercado”, são entendidas aqui. A leitura da fatura e as frases mais complexas vão só para entender e responder: o arquivo da fatura não fica guardado, e o número, o nome e o e-mail não são enviados. O áudio, quando a escuta está ligada, segue para a transcrição e não fica gravado. Não vendemos os seus dados. <Link to="/politica-de-privacidade">Política de privacidade</Link>.</p>
      </section>

      <section className="lx-sec lx-teste" id="teste-hoje">
        <div className="lx-duo">
          <div className="lx-duo-txt">
            <span className="lx-eyebrow">Teste grátis</span>
            <h2>Quanto você pode gastar <em>hoje</em>?</h2>
            <p>É a pergunta que o painel responde todo dia. Coloque três números e veja uma conta simples. Nada é enviado nem guardado.</p>
            <p className="lx-nota-calc">No app a conta é mais completa: desconta as contas que ainda vão vencer, as parcelas e a reserva, e se atualiza a cada gasto anotado.</p>
          </div>
          <TestePodeGastar aoClicar={() => ir('acesso')} />
        </div>
      </section>

      <section className="lx-sec lx-planos-sec" id="acesso">
        <div className="lx-centro">
          <span className="lx-eyebrow">Planos</span>
          <h2>{brl0(PRECO_MENSAL)} por mês. <em>O ano sai a {porDia} por dia.</em></h2>
          <p className="lx-sub">O mesmo acesso nos dois planos: painel, lançamentos, contas, dívidas, metas, investir, Midas e WhatsApp. Escolha e pague na Cakto. O acesso libera quando o pagamento é confirmado.</p>
        </div>
        <div className="lx-planos"><CartoesPlanos semNota /></div>
        <div className="lx-garantia-forte">
          <ShieldCheck size={36} aria-hidden="true" />
          <div>
            <b>Garantia de 7 dias: ou faz sentido para você, ou o dinheiro volta</b>
            <p>Se em 7 dias não for para você, peça o reembolso pela Cakto e receba 100% de volta. Cancele quando quiser, sem perder o que registrou.</p>
          </div>
        </div>
        <ol className="lx-comeca lx-comeca-claro">
          <li><b>1</b><span><strong>Escolha o plano e pague</strong>no Pix ou no cartão, na Cakto.</span></li>
          <li><b>2</b><span><strong>Entre com o e-mail da compra</strong>e receba o link de acesso, sem senha. O link também pode chegar no WhatsApp do número da compra.</span></li>
          <li><b>3</b><span><strong>Diga quanto você ganha</strong>e veja na hora quanto pode gastar hoje.</span></li>
        </ol>
        <ul className="lx-conf lx-conf-claro"><li><Lock size={15} aria-hidden="true" />Sem senha de banco</li><li><ShieldCheck size={15} aria-hidden="true" />Seus dados são só seus</li><li><Smartphone size={15} aria-hidden="true" />Funciona no celular</li></ul>
      </section>

      <section className="lx-sec estreita" id="duvidas">
        <div><span className="lx-eyebrow">Dúvidas</span><h2>O que perguntam <em>antes de assinar</em></h2></div>
        <Sanfona itens={FAQ} />
        <p className="lx-mais"><Link to="/faq">Ver a página de perguntas</Link></p>
      </section>

      <section className="lx-fim">
        <div>
          <span className="lx-orbe lx-orbe-lg" aria-hidden="true"><i /><i /></span>
          <h2>O próximo mês pode ser <em>diferente</em></h2>
          <p>Quem vê o número decide melhor. Daqui a 30 dias você pode estar lendo o mês inteiro, ou se perguntando de novo para onde ele foi.</p>
          <div className="lx-acoes centro">
            <button type="button" className="lx-btn ouro" onClick={() => ir('acesso')}>Quero assinar <ArrowRight size={18} aria-hidden="true" /></button>
          </div>
          {resume !== null && <button type="button" className="lx-link" onClick={onResume}>Continuar meu diagnóstico ({resume} de 7)</button>}
          {resume === null && <button type="button" className="lx-link" onClick={onStart}>Fazer o diagnóstico financeiro</button>}
          <small>Conteúdo educativo, não é consultoria financeira.</small>
        </div>
      </section>

      <BarraFixa aoClicar={() => ir('acesso')} />
    </div>
  );
}
