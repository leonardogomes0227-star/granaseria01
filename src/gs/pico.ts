/* Estratégia do pico e do fim, no site todo.
 * Pico: o número que importa na tela sobe animado e brilha ao chegar. Fim: toda conclusão ganha um fecho (confete, pulso, vibração).
 * No meio, tudo entra com transições suaves. Nada aqui mexe no que o React renderiza (só classes e o texto dos números, com cuidado).
 * Quem pediu menos movimento no aparelho não vê nada disso. */

const reduz = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** O que aparece suavemente ao rolar (app + site de vendas). */
const REVELAR = [
  '.gs-principal .rv-card', '.gs-principal .pu-kpi', '.gs-principal .gs-card', '.gs-principal .rv-trio > div',
  '.gs-principal .cm-resposta', '.gs-principal .cm-destino', '.gs-principal .cm-item-lista', '.gs-principal .dv-card',
  '.lx-sec h2', '.lx-sec .lx-pra-grid > *', '.lx-sec .lx-vs-tab', '.lx-sec .lx-passo', '.lx-sec .rw-card', '.lx-faixa2 > *',
  '.lx-planos-sec .lx-plano', '.lx-depo blockquote', '.lx-confianca li', '.lx-faq details', '.lx-fim > *',
].join(',');
/** Números que sobem do zero até o valor (o pico de cada tela). */
const CONTAR = ['.gs-principal .pu-kpi b', '.gs-principal .rv-trio > div b', '.gs-principal b.ini-valor', '.gs-principal .gs-grande', '.gs-principal .dv-saldo', '.lx-faixa2 b', '.lx-faixa b'].join(',');
/** O número principal da tela: depois de contar, brilha uma vez. */
const PICO = '.gs-principal .rv-hoje-v, .gs-principal b.ini-valor, .gs-principal .dv-hero .gs-grande, .gs-principal .cm-destino h2 b';

const NUM = /^(\D*?)(-?\d[\d.]*(?:,\d+)?)(\D*)$/;
function parse(txt: string) {
  const m = NUM.exec(txt.trim());
  if (!m) return null;
  const bruto = m[2];
  const dec = bruto.includes(',') ? bruto.split(',')[1].length : 0;
  const milhar = bruto.includes('.') && /\.\d{3}/.test(bruto);
  const valor = Number(bruto.replace(/\./g, '').replace(',', '.'));
  if (!Number.isFinite(valor) || valor === 0) return null;
  return { pre: m[1], suf: m[3], valor, dec, milhar };
}
function formatar(v: number, dec: number, milhar: boolean) {
  const s = v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: milhar });
  return s;
}

function contar(el: Element) {
  if (el.childNodes.length !== 1 || el.firstChild?.nodeType !== 3) return;
  const no = el.firstChild as Text;
  const original = no.nodeValue ?? '';
  const p = parse(original);
  if (!p) return;
  const lead = original.match(/^\s*/)?.[0] ?? '';
  const t0 = performance.now();
  const dur = Math.min(1100, 600 + Math.log10(Math.abs(p.valor) + 1) * 120);
  let ultimo = '';
  const passo = (t: number) => {
    // se o React trocou o texto no meio do caminho, larga a animação e deixa o dele
    if (no.nodeValue !== (ultimo || original)) return;
    const k = Math.min(1, (t - t0) / dur);
    if (k >= 1) { no.nodeValue = original; el.classList.add('pf-chegou'); return; }
    const v = p.valor * (1 - (1 - k) ** 3);
    ultimo = lead + p.pre + formatar(v, p.dec, p.milhar) + p.suf;
    no.nodeValue = ultimo;
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

export function iniciarPicoFim() {
  if (typeof window === 'undefined' || reduz() || typeof IntersectionObserver === 'undefined') return;
  const html = document.documentElement;
  html.classList.add('pf-on');

  const visto = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      visto.unobserve(e.target);
      e.target.classList.add('pf-visto');
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

  const contador = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      contador.unobserve(e.target);
      contar(e.target);
      if (e.target.matches(PICO)) e.target.classList.add('pf-pico');
    }
  }, { threshold: 0.4 });

  const marcados = new WeakSet<Element>();
  const varrer = () => {
    document.querySelectorAll(REVELAR).forEach((el, i) => {
      if (marcados.has(el)) return;
      marcados.add(el);
      const irmaos = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : i;
      (el as HTMLElement).style.setProperty('--pf-i', String(Math.min(irmaos, 6)));
      el.classList.add('pf-rev');
      visto.observe(el);
    });
    document.querySelectorAll(CONTAR).forEach((el) => {
      if (marcados.has(el)) return;
      marcados.add(el);
      contador.observe(el);
    });
  };

  // entrada de página: a cada troca de rota o conteúdo desliza e aparece
  const entrar = () => {
    const alvo = document.querySelector('.gs-principal');
    if (!alvo) return;
    alvo.classList.remove('pf-rota'); void (alvo as HTMLElement).offsetWidth; alvo.classList.add('pf-rota');
  };
  let ultimaRota = location.pathname;
  let t = 0;
  const agendar = () => {
    if (t) return;
    t = window.setTimeout(() => {
      t = 0;
      if (location.pathname !== ultimaRota) { ultimaRota = location.pathname; entrar(); }
      varrer();
    }, 90);
  };
  new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', agendar);
  agendar();
}
