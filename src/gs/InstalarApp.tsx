import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Download, ExternalLink, MoreVertical, Share, PlusSquare, Smartphone, X } from 'lucide-react';

/* ---------- Instalar como aplicativo (atalho na tela inicial), enquanto não há app nas lojas ----------
   Cada aparelho tem um caminho: Android (Chrome) instala com um toque; iPhone pelo Safari; dentro do Instagram/Facebook
   é preciso abrir no navegador antes. Já instalado: nada aparece. */

interface EventoInstalar extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const DISPENSADO = 'grana-seria:instalar-dispensado';

// o navegador avisa uma vez só, logo ao abrir: guardamos para usar quando a pessoa tocar no botão
let pedido: EventoInstalar | null = null;
const ouvintes = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e as EventoInstalar; ouvintes.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { pedido = null; ouvintes.forEach((f) => f()); });
}

type Aparelho = 'instalado' | 'dentro-de-app' | 'iphone' | 'android' | 'computador';
export function aparelho(): Aparelho {
  if (typeof window === 'undefined') return 'computador';
  const nav = navigator as Navigator & { standalone?: boolean };
  if (window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone) return 'instalado';
  const ua = navigator.userAgent;
  if (/Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat|Twitter/i.test(ua)) return 'dentro-de-app';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  if (/Android/i.test(ua)) return 'android';
  return 'computador';
}

function usePedidoInstalar() {
  const [, forcar] = useState(0);
  useEffect(() => { const f = () => forcar((n) => n + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);
  return pedido;
}

/** O passo a passo para o aparelho de quem está vendo. */
export function PassosInstalar() {
  const ap = aparelho();
  const ev = usePedidoInstalar();
  const [feito, setFeito] = useState(false);
  if (ap === 'instalado' || feito) return <p className="in-ok"><Smartphone size={18} aria-hidden="true" /> O Grana Séria já está na sua tela inicial. É só abrir pelo ícone.</p>;
  if (ev) return (
    <div className="in-passos">
      <p>Um toque e o Grana Séria fica na tela inicial do seu celular, com ícone, como um aplicativo.</p>
      <button type="button" className="gs-btn" onClick={() => void ev.prompt().then(() => ev.userChoice).then((r) => { if (r.outcome === 'accepted') setFeito(true); })}><Download size={18} aria-hidden="true" /> Instalar agora</button>
    </div>
  );
  if (ap === 'dentro-de-app') return (
    <ol className="in-passos">
      <li><b>Primeiro, abra no navegador.</b> Você está dentro do Instagram (ou outro app), e por aqui não dá para instalar.</li>
      <li>Toque nos <b>três pontinhos</b> <MoreVertical size={16} aria-label="três pontinhos" /> no canto da tela e escolha <b>Abrir no navegador</b> (ou "Abrir no Chrome" / "Abrir no Safari") <ExternalLink size={15} aria-hidden="true" />.</li>
      <li>No navegador, abra esta mesma página de novo e siga o passo a passo que vai aparecer.</li>
    </ol>
  );
  if (ap === 'iphone') return (
    <ol className="in-passos">
      <li>Abra o site no <b>Safari</b> (o navegador da bússola azul).</li>
      <li>Toque em <b>Compartilhar</b> <Share size={16} aria-label="ícone de compartilhar" />, o quadrado com a seta para cima, na barra de baixo.</li>
      <li>Role a lista e toque em <b>Adicionar à Tela de Início</b> <PlusSquare size={16} aria-hidden="true" />.</li>
      <li>Toque em <b>Adicionar</b>. Pronto: o ícone do Grana Séria aparece junto com os seus apps.</li>
    </ol>
  );
  if (ap === 'android') return (
    <ol className="in-passos">
      <li>Abra o site no <b>Chrome</b>.</li>
      <li>Toque nos <b>três pontinhos</b> <MoreVertical size={16} aria-label="três pontinhos" /> no canto de cima.</li>
      <li>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li>
      <li>Confirme. O ícone do Grana Séria aparece junto com os seus apps.</li>
    </ol>
  );
  return (
    <ol className="in-passos">
      <li>No celular, abra <b>granaseria.com.br</b> no Chrome (Android) ou no Safari (iPhone).</li>
      <li>Entre na sua conta e volte a esta página: o passo a passo do seu celular aparece aqui.</li>
      <li>No computador, no Chrome ou no Edge, clique no ícone de instalar <Download size={15} aria-hidden="true" /> na barra de endereço.</li>
    </ol>
  );
}

/** Página /instalar: aberta para todos (o comprador vê logo depois de pagar). */
export function PaginaInstalar() {
  return (
    <section className="in-pagina">
      <span className="cm-eyebrow">Como um aplicativo</span>
      <h1>Coloque o Grana Séria na tela inicial</h1>
      <p>Fica com ícone, abre em tela cheia e entra direto na sua conta. Não ocupa espaço como um app de loja e se atualiza sozinho.</p>
      <PassosInstalar />
      <Link to="/inicio" className="gs-btn sec" style={{ marginTop: 18 }}>Voltar para o app</Link>
    </section>
  );
}

/** Cartão no Início: aparece até a pessoa instalar ou dispensar. */
export function InstalarApp() {
  const { pathname } = useLocation();
  const [fora, setFora] = useState(() => { try { return Boolean(localStorage.getItem(DISPENSADO)); } catch { return false; } });
  usePedidoInstalar();
  const ap = aparelho();
  if (fora || ap === 'instalado' || ap === 'computador' || !['/', '/inicio'].includes(pathname)) return null;
  const fechar = () => { try { localStorage.setItem(DISPENSADO, '1'); } catch { /* ok */ } setFora(true); };
  return (
    <aside className="in-cartao" aria-label="Instalar o app">
      <button type="button" className="in-x" aria-label="Agora não" onClick={fechar}><X size={16} aria-hidden="true" /></button>
      <b><Smartphone size={18} aria-hidden="true" /> Baixe o app no seu celular (grátis, 20 segundos)</b>
      <PassosInstalar />
    </aside>
  );
}
