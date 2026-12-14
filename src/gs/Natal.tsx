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
      <div className="nt-intro-neve" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 47) % 100}%`, animationDelay: `${-(i % 7)}s`, fontSize: 12 + (i % 5) * 4 }}>❄</i>)}</div>
      <div className="nt-noel" aria-hidden="true">
        <span className="nt-noel-cara">🎅</span>
        <span className="nt-noel-trenó">🛷</span>
      </div>
      <div className="nt-intro-txt">
        <b>Ho ho ho!</b>
        <strong>Feliz Natal!</strong>
        <span>Que o próximo ano comece com as contas em ordem.</span>
        <small>Toque para entrar</small>
      </div>
    </div>,
    document.body,
  );
}
