/* Destaque automático nos números do painel (valores, porcentagens, dias, contagens): mais pesados e na cor do significado.
 * Usa a CSS Custom Highlight API: só estiliza o texto, não mexe no HTML (o React continua dono dele).
 * Em navegador sem suporte, simplesmente não faz nada. */
const MESES = '(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*';
const DATA = new RegExp(`^(?:\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?|[Dd]ia \\d+|\\d{1,2}º?\\s(?:de\\s)?${MESES})$`);
const NUM = new RegExp(`-?R\\$\\s?-?\\d[\\d.]*(?:,\\d{1,2})?(?:\\s?mil\\b)?|\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}|-?\\d+(?:[.,]\\d+)?\\s?%|\\b\\d{1,3}(?:\\.\\d{3})+\\b|\\b\\d+(?:\\s?(?:dias?|meses|mês|gastos?|contas?|dívidas?|parcelas?|vezes|min|anos?|x))\\b|\\b\\d+\\/\\d+\\b|\\b[Dd]ia \\d+\\b|\\b\\d{1,2}\\s(?:de\\s)?${MESES}\\b`, 'g');
const PULAR = '.rv-hoje-v, .pu-funil, .pu-barras, .pu-eixo, .pu-y, .gs-xp, .cm-faixa, button, input, textarea, select, svg, script, style, a.gs-btn, .cm-novo, .rv-ouro, [role="button"], nav, [contenteditable]';
const SENTIDO = /(sobr(?:a|am|ou|aram)\b|livre|guard|reserva|pagou|pag[ao]s?\b|receb|receita|entr(?:ou|aram)|econom|ganh|rend(?:e|eu|em)\b|renda de|sal[aá]rio|dispon[ií]vel|(?:pode|poder|dá para|dá pra) gastar)|(atras|dev(?:e|o|ia)\b|falt|juros|d[ií]vida|multa|venceu|vencid|risco|saiu|sai\b|gast(?:ou|ei|a|as|os|o)\b|cobra|custa|estour|vermelho|a mais do que)/gi;
export type Sentido = 'neg' | 'pos' | 'neu';

/** O que o número quer dizer, pela palavra mais perto dele na mesma frase. Datas e números sem contexto ficam neutros. */
export function sentidoDoNumero(numero: string, antes: string, depois: string): Sentido {
  if (DATA.test(numero)) return 'neu';
  if (!/[1-9]/.test(numero)) return 'neu'; // zero não é vitória nem dívida
  if (/[−–]\s?$/.test(antes)) return 'neu'; // saída num extrato: já tem o sinal
  if (/^-|\$\s?-/.test(numero)) return 'neg';
  const logo = depois.match(/^\s*(?:(menor|menos|a menos)|(maior|a mais))/i);
  if (logo) return logo[1] ? 'pos' : 'neg'; // "gastos 42% menores" é boa notícia
  const trecho = (antes.split(/[;!?·(]|[.,]\s/).pop() ?? '').slice(-60);
  let ultimo: Sentido | null = null;
  for (const m of trecho.matchAll(SENTIDO)) ultimo = m[1] ? 'pos' : 'neg';
  if (!ultimo) {
    const seguinte = (depois.split(/[;!?·)]|[.,:]\s/)[0] ?? '').slice(0, 32);
    for (const m of seguinte.matchAll(SENTIDO)) { ultimo = m[1] ? 'pos' : 'neg'; break; }
  }
  // "3 dias", "6 meses", "2 anos": só viram alerta quando falam de atraso
  if (/(?:dias?|meses|mês|min|anos?|vezes|x)$/.test(numero)) return ultimo === 'neg' && /atras|venc/i.test(trecho + depois.slice(0, 20)) ? 'neg' : 'neu';
  return ultimo ?? 'neu';
}

/** Páginas de texto corrido (lei, termos, guias): número ali não é dinheiro da pessoa. */
const SEM_DESTAQUE = /^\/(politica|termos|guias|faq|sobre)/;
const LIMITE = 4000;

/** Fundo escuro ou bem colorido (faixa vermelha, botão preto): ali o número fica como o CSS da própria faixa manda. */
function fundoForte(el: Element): boolean {
  const linha: Element[] = [];
  for (let e: Element | null = el; e && linha.length < 6; e = e.parentElement) linha.push(e);
  for (const e of linha) {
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
    if (raiz && !SEM_DESTAQUE.test(location.pathname)) {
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
        const corPropria = baldeDaCor(getComputedStyle(pai).color);
        const bloco = pai.closest('li, p, div, section, small') ?? pai;
        const inicio = document.createRange();
        inicio.setStart(bloco, 0); inicio.setEnd(nos[0], 0);
        const textoAntes = inicio.toString();
        const textoDepois = (bloco.textContent ?? '').slice(textoAntes.length + junto.length);
        const ponto = (pos: number): [Text, number] => {
          let acc = 0;
          for (const x of nos) { const len = (x.nodeValue ?? '').length; if (pos <= acc + len) return [x, pos - acc]; acc += len; }
          const u = nos[nos.length - 1]; return [u, (u.nodeValue ?? '').length];
        };
        for (; m; m = NUM.exec(junto)) {
          if (/\p{L}/u.test(junto[m.index - 1] ?? '')) continue; // "média 29" não é "dia 29"
          const fimDoNumero = m.index + m[0].length;
          const balde: Balde = corPropria ?? sentidoDoNumero(m[0], textoAntes + junto.slice(0, m.index), junto.slice(fimDoNumero) + textoDepois);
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
