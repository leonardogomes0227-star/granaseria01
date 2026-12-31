/* Destaque automático nos números do painel (valores, porcentagens, dias, contagens): mais pesados e na cor do significado.
 * Usa a CSS Custom Highlight API: só estiliza o texto, não mexe no HTML (o React continua dono dele).
 * Em navegador sem suporte, simplesmente não faz nada. */
const NUM = /R\$\s?-?\d[\d.]*(?:,\d{1,2})?|-?\d+(?:[.,]\d+)?\s?%|\b\d{1,3}(?:\.\d{3})+\b|\b\d+(?:\s?(?:dias?|meses|mês|gastos?|contas?|dívidas?|parcelas?|vezes|min|anos?|x))\b|\b\d+\/\d+\b|\b[Dd]ia \d+\b|\b\d{1,2}\s(?:de\s)?(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\b/g;
const PULAR = '.rv-hoje-v, button, input, textarea, select, svg, script, style, a.gs-btn, .cm-novo, .rv-ouro, [role="button"], nav, [contenteditable]';
const NEG = /atras|deve\b|devo|falta|juros|d[ií]vida|multa|venc|perig|risco|saiu|gast|corte|cobra/i;
const POS = /sobr|livre|guard|pag[ou]|receb|entrou|econom|meta|reserva|ganh|lucro|renda/i;
const LIMITE = 4000;

/** Fundo escuro ou bem colorido (faixa vermelha, botão preto): ali o número fica como o CSS da própria faixa manda. */
function fundoForte(el: Element): boolean {
  let e: Element | null = el;
  for (let i = 0; e && i < 6; i++, e = e.parentElement) {
    const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
    if (!m || m.length < 3 || (m.length > 3 && Number(m[3]) < 0.5)) continue;
    const [r, g, b] = [Number(m[0]), Number(m[1]), Number(m[2])];
    if (0.299 * r + 0.587 * g + 0.114 * b < 125) return true;
    if (r > 150 && g < 90 && b < 90) return true;
    return false; // achou o primeiro fundo visível e ele é claro
  }
  return false;
}

type Balde = 'neg' | 'pos' | 'aviso' | 'neu';
function baldeDaCor(cor: string): Balde | null {
  const m = cor.match(/\d+(\.\d+)?/g);
  if (!m || m.length < 3) return null;
  const [r, g, b] = [Number(m[0]), Number(m[1]), Number(m[2])];
  if (Math.max(r, g, b) - Math.min(r, g, b) < 40) return null; // cinza/preto/branco: sem cor própria
  if (r > g + 40 && r > b + 40) return g > 90 ? 'aviso' : 'neg';
  if (g > r + 20 && g > b) return 'pos';
  return null;
}

export function iniciarDestaqueNumeros() {
  const css = (globalThis as unknown as { CSS?: { highlights?: Map<string, unknown> } }).CSS;
  const H = (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
  if (!css?.highlights || !H) return;
  let agendado = 0;
  const pintar = () => {
    agendado = 0;
    const raiz = document.querySelector('.gs-principal') ?? document.querySelector('main');
    const baldes: Record<Balde, Range[]> = { neg: [], pos: [], aviso: [], neu: [] };
    let total = 0;
    if (raiz) {
      // agrupa os textos de cada elemento (o React divide "R$ {valor}" em vários pedaços de texto)
      const porPai = new Map<Element, Text[]>();
      const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const pai = (n as Text).parentElement;
        if (!pai || !n.nodeValue || pai.closest(PULAR)) continue;
        const l = porPai.get(pai); if (l) l.push(n as Text); else porPai.set(pai, [n as Text]);
      }
      for (const [pai, nos] of porPai) {
        if (total >= LIMITE) break;
        const junto = nos.map((x) => x.nodeValue ?? '').join('');
        if (!/\d/.test(junto)) continue;
        if (fundoForte(pai)) continue;
        NUM.lastIndex = 0;
        let m = NUM.exec(junto);
        if (!m) continue;
        let balde = baldeDaCor(getComputedStyle(pai).color);
        if (!balde) {
          const contexto = (pai.closest('li, p, div, section, small, span')?.textContent ?? junto).slice(0, 160);
          balde = NEG.test(contexto) ? 'neg' : POS.test(contexto) ? 'pos' : 'neu';
        }
        const ponto = (pos: number): [Text, number] => {
          let acc = 0;
          for (const x of nos) { const len = (x.nodeValue ?? '').length; if (pos <= acc + len) return [x, pos - acc]; acc += len; }
          const u = nos[nos.length - 1]; return [u, (u.nodeValue ?? '').length];
        };
        for (; m; m = NUM.exec(junto)) {
          const r = document.createRange();
          const [n1, o1] = ponto(m.index); const [n2, o2] = ponto(m.index + m[0].length);
          r.setStart(n1, o1); r.setEnd(n2, o2);
          baldes[balde].push(r); total++;
        }
      }
    }
    for (const k of Object.keys(baldes) as Balde[]) css.highlights!.set(`gs-num-${k}`, new H(...baldes[k]));
  };
  const agendar = () => { if (!agendado) agendado = window.setTimeout(pintar, 120); };
  new MutationObserver(agendar).observe(document.body, { childList: true, characterData: true, subtree: true });
  agendar();
}
