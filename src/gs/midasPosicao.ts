// Onde o Midas pode ficar e onde a fala cabe, sem cobrir o menu de baixo.
// Puro: sem DOM, para o mesmo cálculo valer no celular (360 e 390) e no computador.

export type Caixa = { l: number; t: number; r: number; b: number };
export type Ponto = { x: number; y: number };

const MARGEM = 8;

export function cruza(a: Caixa, b: Caixa, folga = 4): boolean {
  return !(a.r + folga <= b.l || a.l >= b.r + folga || a.b + folga <= b.t || a.t >= b.b + folga);
}

export function areaCruze(a: Caixa, b: Caixa): number {
  const l = Math.max(a.l, b.l);
  const t = Math.max(a.t, b.t);
  const r = Math.min(a.r, b.r);
  const btm = Math.min(a.b, b.b);
  if (r <= l || btm <= t) return 0;
  return (r - l) * (btm - t);
}

/** Canto de casa: acima da barra de baixo, com folga para o corpo e os botões. */
export function casaDoMidas(vw: number, vh: number, nav: Caixa | null): Ponto {
  const acima = nav ? nav.t : vh - 10;
  return {
    x: Math.max(MARGEM, vw - 78),
    y: Math.max(MARGEM, acima - 88),
  };
}

const corpoDoMascote = (p: Ponto): Caixa => ({ l: p.x - 4, t: p.y - 4, r: p.x + 64, b: p.y + 68 });

/** Ao lado do alvo, sem descer por cima da barra e sem sentar em cima do texto do card. */
export function aoLadoDoAlvo(alvo: Caixa, vw: number, vh: number, nav: Caixa | null): Ponto {
  const limite = (nav ? nav.t : vh) - 80;
  const clamp = (p: Ponto): Ponto => ({
    x: Math.max(MARGEM, Math.min(p.x, vw - 70)),
    y: Math.max(MARGEM, Math.min(p.y, Math.max(MARGEM, limite))),
  });
  let x = alvo.l - 74;
  if (x < MARGEM) x = Math.min(alvo.r + 12, vw - 74);
  const meio = clamp({ x, y: alvo.t + (alvo.b - alvo.t) / 2 - 28 });
  const candidatos = [
    meio,
    clamp({ x: vw - 78, y: alvo.t - 76 }),
    clamp({ x: MARGEM, y: alvo.t - 76 }),
    clamp({ x: vw - 78, y: alvo.b + 8 }),
    casaDoMidas(vw, vh, nav),
  ];
  for (const p of candidatos) {
    if (cruza(corpoDoMascote(p), alvo, 2)) continue;
    if (nav && cruza(corpoDoMascote(p), nav, 0)) continue;
    return p;
  }
  return meio;
}

/**
 * Canto de descanso que não cobre os cards visíveis. Sobe e, se precisar, vai para a esquerda.
 * Se a tela estiver cheia, fica no canto de casa.
 */
export function cantoSemCobrir(base: Ponto, obstaculos: Caixa[], nav: Caixa | null, vw: number, vh: number): Ponto {
  let melhor = base;
  let melhorArea = Number.POSITIVE_INFINITY;
  const considerar = (x: number, y: number) => {
    if (x < MARGEM || y < 64 || x > vw - 70) return;
    const c = corpoDoMascote({ x, y });
    if (c.r > vw - 2) return;
    if (nav && cruza(c, nav, 0)) return;
    if (!nav && c.b > vh - 4) return;
    let area = 0;
    for (const o of obstaculos) area += areaCruze(c, o);
    if (area < melhorArea) { melhorArea = area; melhor = { x, y }; }
  };
  for (let y = Math.min(base.y, (nav ? nav.t : vh) - 88); y >= 64; y -= 16) considerar(base.x, y);
  for (let x = base.x; x >= MARGEM; x -= 36) {
    for (let y = Math.min(base.y, (nav ? nav.t : vh) - 88); y >= 64; y -= 28) considerar(x, y);
  }
  return melhor;
}

/**
 * Sempre devolve um lugar. Antes a busca em grade desistia e a fala ficava invisível
 * (o guia travava, sem "Próximo"). Agora escolhe o candidato que menos cobre botões e a barra.
 */
export function lugarDaFala(
  w: number,
  h: number,
  px: number,
  py: number,
  vw: number,
  vh: number,
  obstaculos: Caixa[],
  nav: Caixa | null,
): { l: number; t: number } {
  const largura = Math.max(48, w);
  const altura = Math.max(36, h);
  const maxB = (nav ? nav.t : vh) - MARGEM;
  const maxR = vw - MARGEM;
  const maxL = Math.max(MARGEM, maxR - largura);
  const maxT = Math.max(MARGEM, maxB - altura);
  const clamp = (l: number, t: number) => ({
    l: Math.max(MARGEM, Math.min(l, maxL)),
    t: Math.max(MARGEM, Math.min(t, maxT)),
  });
  // Perto do mascote. Um canto vazio do outro lado da tela perde: a fala tem que parecer dele.
  const preferido = { l: px - largura + 36, t: py - altura - 16 };
  const brutos = [
    preferido,
    { l: px - largura - 8, t: py - altura + 8 },
    { l: px - 8, t: py - altura - 16 },
    { l: px + 58, t: py - altura - 8 },
    { l: px - largura + 20, t: py + 62 },
    { l: px + 58, t: py + 8 },
  ];
  let melhor = clamp(preferido.l, preferido.t);
  let melhorNota = Number.POSITIVE_INFINITY;
  for (const bruto of brutos) {
    const p = clamp(bruto.l, bruto.t);
    const c: Caixa = { l: p.l, t: p.t, r: p.l + largura, b: p.t + altura };
    let nota = Math.hypot(p.l - preferido.l, p.t - preferido.t) * 4;
    for (const o of obstaculos) nota += Math.min(areaCruze(c, o), 420);
    if (nav) nota += areaCruze(c, nav) * 40;
    if (c.b > maxB + 0.5) nota += 8000;
    if (c.r > vw - MARGEM + 0.5 || c.l < MARGEM - 0.5) nota += 8000;
    if (nota < melhorNota) {
      melhorNota = nota;
      melhor = p;
    }
  }
  return melhor;
}

/**
 * Prefere um lugar que não cubra botões nem a barra. Se não houver, fica no de menor cobertura,
 * ainda perto do mascote.
 */
export function lugarSemCobrir(
  w: number,
  h: number,
  px: number,
  py: number,
  vw: number,
  vh: number,
  criticos: Caixa[],
  suaves: Caixa[],
  nav: Caixa | null,
): { l: number; t: number } {
  const largura = Math.max(48, w);
  const altura = Math.max(36, h);
  const maxB = (nav ? nav.t : vh) - MARGEM;
  const maxL = Math.max(MARGEM, vw - MARGEM - largura);
  const maxT = Math.max(MARGEM, maxB - altura);
  const clamp = (l: number, t: number) => ({
    l: Math.max(MARGEM, Math.min(l, maxL)),
    t: Math.max(MARGEM, Math.min(t, maxT)),
  });
  const preferido = { l: px - largura + 28, t: py - altura - 16 };
  const seeds: { l: number; t: number }[] = [
    preferido,
    { l: px - largura - 12, t: py - 8 },
    { l: px + 8, t: py - altura - 12 },
    { l: MARGEM, t: Math.max(MARGEM, py - altura) },
    { l: MARGEM, t: maxT },
    { l: maxL, t: MARGEM },
  ];
  const passo = vw < 420 ? 16 : 24;
  for (let t = MARGEM; t <= maxT; t += passo) for (let l = MARGEM; l <= maxL; l += passo) seeds.push({ l, t });
  let melhor = clamp(preferido.l, preferido.t);
  let melhorNota = Number.POSITIVE_INFINITY;
  for (const s of seeds) {
    const p = clamp(s.l, s.t);
    const c: Caixa = { l: p.l, t: p.t, r: p.l + largura, b: p.t + altura };
    let nota = Math.hypot((p.l + largura / 2) - (px + 28), (p.t + altura) - py);
    let cobre = false;
    for (const o of criticos) if (areaCruze(c, o) > 0) { cobre = true; nota += 200000; }
    if (nav && areaCruze(c, nav) > 0) { cobre = true; nota += 200000; }
    if (!cobre) nota -= 8000;
    for (const o of suaves) nota += areaCruze(c, o) * 0.08;
    if (nota < melhorNota) { melhorNota = nota; melhor = p; }
  }
  return melhor;
}
