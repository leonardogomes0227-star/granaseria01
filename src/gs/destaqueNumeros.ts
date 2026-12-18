/* Marca-texto automático nos números do painel (valores, porcentagens, dias, contagens).
 * Usa a CSS Custom Highlight API: só pinta o texto, não mexe no HTML (o React continua dono dele).
 * Em navegador sem suporte, simplesmente não faz nada. */
const NUM = /R\$\s?-?\d[\d.]*(?:,\d{1,2})?|-?\d+(?:[.,]\d+)?\s?%|\b\d{1,3}(?:\.\d{3})+\b|\b\d+(?:\s?(?:dias?|meses|mês|gastos?|contas?|dívidas?|parcelas?|vezes|min|anos?|x))\b|\b\d+\/\d+\b|\b[Dd]ia \d+\b|\b\d{1,2}\s(?:de\s)?(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\b/g;
const PULAR = 'button, input, textarea, select, svg, script, style, a.gs-btn, .cm-novo, .rv-ouro, [role="button"], nav, .gs-dock, [contenteditable]';
const LIMITE = 4000;

export function iniciarDestaqueNumeros() {
  const css = (globalThis as unknown as { CSS?: { highlights?: Map<string, unknown> } }).CSS;
  const H = (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
  if (!css?.highlights || !H) return;
  let agendado = 0;
  const pintar = () => {
    agendado = 0;
    const raiz = document.querySelector('.gs-principal') ?? document.querySelector('main');
    if (!raiz) { css.highlights!.delete('gs-num'); return; }
    const ranges: Range[] = [];
    const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n && ranges.length < LIMITE; n = walker.nextNode()) {
      const t = n.nodeValue ?? '';
      if (t.length < 1 || !/\d/.test(t)) continue;
      if ((n.parentElement as Element | null)?.closest(PULAR)) continue;
      NUM.lastIndex = 0;
      for (let m = NUM.exec(t); m; m = NUM.exec(t)) {
        const r = document.createRange();
        r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        ranges.push(r);
      }
    }
    css.highlights!.set('gs-num', new H(...ranges));
  };
  const agendar = () => { if (!agendado) agendado = window.setTimeout(pintar, 120); };
  new MutationObserver(agendar).observe(document.body, { childList: true, characterData: true, subtree: true });
  agendar();
}
