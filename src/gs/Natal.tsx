import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { NATAL } from '../temaSazonal';

/* ---------- Tema de Natal: neve caindo e Papai Noel na abertura. Tudo some quando NATAL = false (node scripts/tema.mjs classico) ---------- */

export const temaNatalAtivo = NATAL;

/** Liga a classe "natal" no <html>, que ativa as cores e enfeites de src/gs/natal.css. */
export function aplicarTemaSazonal() {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('natal', NATAL);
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
  if (!NATAL) return null;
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
