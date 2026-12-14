import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { NATAL } from '../temaSazonal';

/* ---------- Tema de Natal: neve caindo e Papai Noel na abertura. Tudo some quando NATAL = false (node scripts/tema.mjs classico) ---------- */

export const temaNatalAtivo = NATAL;

/** Liga a classe "natal" no <html>, que ativa as cores e enfeites de src/gs/natal.css. */
export function aplicarTemaSazonal() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('natal', NATAL);
  // Visual escolhido: opção 6 "Logo viva" (padrão). ?nv=1..5 ainda mostra as outras só para comparar.
  const v = new URLSearchParams(window.location.search).get('nv');
  document.documentElement.classList.add(`nv-${v && /^[1-6]$/.test(v) ? v : '6'}`);
}

const FLOCOS = Array.from({ length: 18 }, (_, i) => ({
  esq: ((i * 53) % 100) + (i % 3) * 0.7,
  tam: 10 + ((i * 7) % 11),
  dur: 11 + ((i * 5) % 9),
  atraso: -((i * 37) % 17),
  bal: 14 + ((i * 11) % 22),
}));

/** Neve leve: poucos flocos, só movimento de transformação (não pesa na rolagem). Some para quem reduz movimento. */
export function Neve() {
  if (!NATAL) return null;
  return (
    <div className="nt-neve" aria-hidden="true">
      {FLOCOS.map((f, i) => (
        <i key={i} className={i > 9 ? 'extra' : ''} style={{ left: `${f.esq}%`, fontSize: f.tam, animationDuration: `${f.dur}s, ${f.dur / 2.4}s`, animationDelay: `${f.atraso}s, ${f.atraso}s`, ['--bal' as string]: `${f.bal}px` }}>❄</i>
      ))}
    </div>
  );
}

/** false = Natal sóbrio (sem bolas, luzes, brilhos nem emojis). Só a arte da logo, as cores e a neve leve. */
const ENFEITES = false;
export const NATAL_SOBRIO = !ENFEITES;

const CHAVE = 'gs-intro-natal';
const hojeChave = () => new Date().toISOString().slice(0, 10);

/** Abertura da página de vendas: o Papai Noel entra, deseja Feliz Natal e some sozinho. Uma vez por dia; toque para pular. */
export function IntroNatal() {
  const [ver, setVer] = useState(() => {
    if (!NATAL || typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try { return localStorage.getItem(CHAVE) !== hojeChave(); } catch { return true; }
  });
  const [saindo, setSaindo] = useState(false);
  useEffect(() => {
    if (!ver) return;
    try { localStorage.setItem(CHAVE, hojeChave()); } catch { /* sem armazenamento */ }
    const a = window.setTimeout(() => setSaindo(true), 3900);
    const b = window.setTimeout(() => setVer(false), 4500);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [ver]);
  if (!ver) return null;
  const pular = () => { setSaindo(true); window.setTimeout(() => setVer(false), 500); };
  return createPortal(
    <div className={`nt-intro${saindo ? ' saindo' : ''}`} role="presentation" onClick={pular}>
      <div className="nt-arte" aria-hidden="true" />
      <div className="nt-veu" aria-hidden="true" />
      <div className="nt-luzes" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ left: `${8 + i * 10.5}%`, width: 14 + (i % 4) * 10, height: 14 + (i % 4) * 10, animationDelay: `${-(i * 1.3)}s`, animationDuration: `${7 + (i % 4)}s` }} />)}</div>
      <div className="nt-intro-neve" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: `${(i * 31) % 100}%`, width: 3 + (i % 5) * 2, height: 3 + (i % 5) * 2, animationDelay: `${-(i % 9)}s`, animationDuration: `${6 + (i % 5)}s`, opacity: 0.55 + (i % 4) * 0.12 }} />)}</div>
      <div className="nt-intro-txt">
        <span className="nt-sel">Ho ho ho</span>
        <strong>Feliz Natal</strong>
        <span className="nt-sub">Que o próximo ano comece com as contas em ordem.</span>
        <small>Toque para entrar</small>
      </div>
    </div>,
    document.body,
  );
}

/** Bolas e pisca-pisca pendurados no topo da página de vendas. */
export function Enfeites() {
  if (!NATAL || !ENFEITES) return null;
  const bola = (id: string, c1: string, c2: string, c3: string) => (
    <radialGradient id={id} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor={c1} /><stop offset=".45" stopColor={c2} /><stop offset="1" stopColor={c3} /></radialGradient>
  );
  const Bola = ({ x, fio, r, g, d, dur }: { x: string; fio: number; r: number; g: string; d: number; dur: number }) => (
    <div className="nt-bola" style={{ left: x, animationDelay: `${d}s`, animationDuration: `${dur}s` }}>
      <svg width={r * 2 + 4} height={fio + r * 2 + 14} viewBox={`0 0 ${r * 2 + 4} ${fio + r * 2 + 14}`}>
        <defs>{bola(`g-${g}`, g === 'v' ? '#FF7B7B' : '#FFF1B0', g === 'v' ? '#D4162E' : '#E6B24A', g === 'v' ? '#6E0A17' : '#8A5A0A')}</defs>
        <line x1={r + 2} y1="0" x2={r + 2} y2={fio} stroke="#C9A24A" strokeWidth="1.2" />
        <rect x={r - 4} y={fio} width="12" height="9" rx="2" fill="#E5C46F" stroke="#8A5A0A" strokeWidth=".6" />
        <circle cx={r + 2} cy={fio + 9 + r} r={r} fill={`url(#g-${g})`} />
        <ellipse cx={r - r * 0.35 + 2} cy={fio + 9 + r - r * 0.4} rx={r * 0.28} ry={r * 0.18} fill="#fff" opacity=".7" transform={`rotate(-30 ${r - r * 0.35 + 2} ${fio + 9 + r - r * 0.4})`} />
      </svg>
    </div>
  );
  const cores = ['#E63946', '#F4C542', '#2FA05A', '#FFFFFF', '#F4C542', '#E63946', '#2FA05A', '#FFFFFF', '#E63946', '#F4C542', '#2FA05A', '#FFFFFF'];
  return (
    <div className="nt-enfeites" aria-hidden="true">
      <svg className="nt-pisca" viewBox="0 0 1200 60" preserveAspectRatio="none">
        <path d="M0 8 Q 100 52 200 14 T 400 14 T 600 14 T 800 14 T 1000 14 T 1200 8" fill="none" stroke="#3b3a36" strokeWidth="1.6" />
        {cores.map((c, i) => <circle key={i} className="nt-lampada" cx={50 + i * 100} cy={i % 2 ? 30 : 22} r="6" fill={c} style={{ animationDelay: `${(i % 4) * 0.45}s`, filter: `drop-shadow(0 0 6px ${c})` }} />)}
      </svg>
      <Bola x="3%" fio={46} r={22} g="v" d={0} dur={5.5} />
      <Bola x="9%" fio={20} r={16} g="d" d={-1.2} dur={4.6} />
      <Bola x="91%" fio={52} r={22} g="d" d={-0.6} dur={5.2} />
      <Bola x="85%" fio={24} r={16} g="v" d={-2} dur={4.8} />
    </div>
  );
}

/* ---------- PRÉVIA: decorações das opções de visual (cada uma só aparece com a sua classe nv-N no <html>) ---------- */
const PINHOS: [number, number, number][] = [[20, 120, 0], [90, 90, 1], [150, 140, 0], [230, 100, 1], [300, 130, 0], [380, 85, 1], [450, 145, 0], [530, 105, 1], [610, 125, 0], [690, 90, 1], [770, 140, 0], [850, 100, 1], [930, 128, 0], [1010, 92, 1], [1090, 138, 0], [1170, 108, 1]];
function Pinho({ x, h, f }: { x: number; h: number; f: number }) {
  const c1 = f ? '#2F8A4D' : '#1E5B33', c2 = f ? '#3C9D5B' : '#256B3E';
  const base = 170, w = h * 0.55;
  const tier = (k: number, col: string) => {
    const top = base - h + k * h * 0.3, bot = base - h + (k + 1) * h * 0.42 + 8, ww = w * (0.45 + k * 0.28);
    return <g key={k}><polygon points={`${x},${top} ${x - ww},${bot} ${x + ww},${bot}`} fill={col} /><polygon points={`${x},${top} ${x - ww * 0.55},${top + (bot - top) * 0.45} ${x - ww * 0.1},${top + (bot - top) * 0.38} ${x + ww * 0.3},${top + (bot - top) * 0.5} ${x + ww * 0.62},${top + (bot - top) * 0.42}`} fill="#fff" opacity=".85" /></g>;
  };
  return <g>{tier(0, c1)}{tier(1, c2)}{tier(2, c1)}<rect x={x - 5} y={base - 6} width="10" height="14" fill="#5a3a1c" /></g>;
}

const BOLINHAS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { x: r(1) * 100, t: 3 + r(2) * 5, d: -r(3) * 9, s: 5 + r(4) * 7, b: 10 + r(5) * 30, o: 0.55 + r(6) * 0.45 };
});

/** Neve que cai só dentro do topo da página de vendas (mais densa e visível que a neve geral). */
function NeveHero() {
  if (!ENFEITES) return null;
  return (
    <div className="nt-nh" aria-hidden="true">
      {BOLINHAS.map((b, i) => (
        <i key={i} style={{ left: `${b.x}%`, width: b.s, height: b.s, opacity: b.o, animationDuration: `${b.t + 4}s, ${b.t / 1.6}s`, animationDelay: `${b.d}s, ${b.d}s`, ['--bal' as string]: `${b.b}px` }} />
      ))}
    </div>
  );
}

const BRILHOS: [number, number, number][] = [[12, 22, 0], [30, 70, 0.6], [48, 14, 1.2], [64, 58, 0.3], [80, 26, 0.9], [90, 74, 1.5], [22, 46, 1.8], [72, 10, 2.1]];
function Brilhos() {
  if (!ENFEITES) return null;
  return <div className="nt-brilhos" aria-hidden="true">{BRILHOS.map(([x, y, d], i) => <b key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}</div>;
}

export function DecorHero() {
  if (!NATAL) return null;
  return (
    <>
      <NeveHero />
      <Brilhos />
      {/* 1: guirlanda de pinheiro com bolas douradas */}
      <svg className="nv-d nv-d1" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-20 16 Q 150 96 300 34 T 600 38 T 900 34 T 1220 22" fill="none" stroke="#1B5230" strokeWidth="22" strokeLinecap="round" />
        <path d="M-20 16 Q 150 96 300 34 T 600 38 T 900 34 T 1220 22" fill="none" stroke="#2F8A4D" strokeWidth="14" strokeLinecap="round" strokeDasharray="2 5" />
        <path d="M-20 16 Q 150 96 300 34 T 600 38 T 900 34 T 1220 22" fill="none" stroke="#0E3A21" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 7" />
        {[[120, 70, '#D4162E'], [300, 36, '#E5B64B'], [470, 50, '#D4162E'], [640, 40, '#E5B64B'], [820, 38, '#D4162E'], [1000, 34, '#E5B64B'], [1130, 30, '#D4162E']].map(([x, y, c], i) => (
          <g key={i}><circle cx={x as number} cy={(y as number) + 6} r="11" fill={c as string} /><ellipse cx={(x as number) - 4} cy={(y as number)} rx="4" ry="2.4" fill="#fff" opacity=".7" /></g>
        ))}
      </svg>
      {/* 2: floresta nevada */}
      <svg className="nv-d nv-d2" viewBox="0 0 1200 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M0 150 Q 300 120 600 148 T 1200 140 V170 H0Z" fill="#fff" />
        {PINHOS.filter((q) => q[2] === 1).map(([x, h, f]) => <Pinho key={`b${x}`} x={x} h={h} f={f} />)}
        <path d="M0 160 Q 300 134 600 158 T 1200 152 V170 H0Z" fill="#F4F9FF" />
        {PINHOS.filter((q) => q[2] === 0).map(([x, h, f]) => <Pinho key={`a${x}`} x={x} h={h * 0.8} f={f} />)}
        <path d="M0 166 Q 300 150 600 165 T 1200 160 V170 H0Z" fill="#fff" />
      </svg>
      {/* 4: moldura dourada de cartão de Natal */}
      <i className="nv-d nv-d4" aria-hidden="true" />
    </>
  );
}

export function DecorVis() {
  if (!NATAL) return null;
  return (
    <>
      {/* 3: laço dourado de presente sobre o celular */}
      <svg className="nv-d nv-d3" viewBox="0 0 220 130" aria-hidden="true">
        <defs>
          <linearGradient id="ouro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3C4" /><stop offset=".5" stopColor="#E9B94E" /><stop offset="1" stopColor="#9A6410" /></linearGradient>
          <linearGradient id="ouro2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F9DE8B" /><stop offset="1" stopColor="#B67A1A" /></linearGradient>
        </defs>
        <path d="M110 70 C 70 10 8 8 6 44 C 4 84 70 84 110 70Z" fill="url(#ouro)" stroke="#8A5A0A" strokeWidth="1.5" />
        <path d="M110 70 C 150 10 212 8 214 44 C 216 84 150 84 110 70Z" fill="url(#ouro)" stroke="#8A5A0A" strokeWidth="1.5" />
        <path d="M100 76 L 60 124 L 86 118 L 104 80Z" fill="url(#ouro2)" stroke="#8A5A0A" strokeWidth="1.2" />
        <path d="M120 76 L 160 124 L 134 118 L 116 80Z" fill="url(#ouro2)" stroke="#8A5A0A" strokeWidth="1.2" />
        <path d="M30 40 C 50 28 80 36 100 62" fill="none" stroke="#FFF6CF" strokeWidth="3" opacity=".7" strokeLinecap="round" />
        <path d="M190 40 C 170 28 140 36 120 62" fill="none" stroke="#FFF6CF" strokeWidth="3" opacity=".7" strokeLinecap="round" />
        <ellipse cx="110" cy="72" rx="17" ry="15" fill="url(#ouro2)" stroke="#8A5A0A" strokeWidth="1.5" />
        <ellipse cx="105" cy="67" rx="6" ry="4" fill="#fff" opacity=".6" />
      </svg>
      {/* 6: a arte da logo viva (bokeh, brilhos e neve por cima) */}
      <div className="nv-d nv-d6" aria-hidden="true">
        <div className="c6-arte">
          <img src="/natal/arte-natal.jpg" width={640} height={640} alt="" loading="eager" decoding="async" />
          {[[8, 12, 70, 0], [18, 40, 54, 1.4], [6, 70, 46, 2.2], [92, 16, 62, 0.8], [88, 56, 50, 2.8], [30, 6, 40, 1.9], [74, 4, 44, 3.4]].map(([x, y, t, d], i) => <i key={i} className="c6-bokeh" style={{ left: `${x}%`, top: `${y}%`, width: t, height: t, animationDelay: `${d}s` }} />)}
          {[[50, 47, 0], [42, 55, 1.1], [58, 40, 2.3], [26, 84, 0.6], [16, 87, 1.7], [86, 42, 2.9]].map(([x, y, d], i) => <b key={i} className="c6-brilho" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
          <span className="c6-reflexo" />
        </div>
      </div>
      {/* 4: a arte da logo em destaque */}
      <div className="nv-d nv-d4-arte" aria-hidden="true"><img src="/natal/arte-natal.jpg" width={560} height={560} alt="" loading="eager" decoding="async" /></div>
    </>
  );
}

/** Faixa de Natal no topo do painel do app: vermelho vivo, luzes piscando, neve e brilhos. */
export function FaixaNatal({ nome }: { nome?: string }) {
  if (!NATAL) return null;
  return (
    <div className="nt-faixa" role="presentation">
      <img className="nt-faixa-logo" src="/natal/arte-natal.jpg" width={96} height={96} alt="" loading="lazy" decoding="async" />
      <span className="nt-faixa-t">Boas festas{nome ? `, ${nome}` : ''}</span>
      <small>Que o próximo ano comece com as contas em ordem.</small>
    </div>
  );
}
