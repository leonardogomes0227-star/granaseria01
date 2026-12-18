import { ensureFonts, wrapLines, spaced, roundRect } from './storyCard';

// Cartão da "Frase do dia": story (1080×1920) ou post do feed (1080×1350).

export type QuoteFormat = 'story' | 'feed';
export type QuoteTheme = 'minimal' | 'salvia' | 'rose' | 'ouro' | 'areia' | 'lapis' | 'terracota';

interface QuotePalette {
  label: string;
  bg: [string, string];
  fg: string;
  accent: string;
  muted: string;
  line: string;
}

export const QUOTE_THEMES: Record<QuoteTheme, QuotePalette> = {
  minimal: { label: 'Minimal', bg: ['#fbfbfb', '#f7f7f7'], fg: '#101010', accent: '#313131', muted: '#5c5c5c', line: 'rgba(21, 21, 21,0.14)' },
  salvia: { label: 'Sálvia', bg: ['#C9D3C0', '#9FAF97'], fg: '#22301F', accent: '#fbfbfb', muted: '#3F5139', line: 'rgba(34,48,31,0.2)' },
  rose: { label: 'Rosé', bg: ['#F3DFD6', '#cacaca'], fg: '#2b2b2b', accent: '#5f5f5f', muted: '#4c4c4c', line: 'rgba(43, 43, 43,0.18)' },
  ouro: { label: 'Noite dourada', bg: ['#131313', '#060606'], fg: '#fbfbfb', accent: '#616161', muted: '#595959', line: 'rgba(224,176,74,0.28)' },
  areia: { label: 'Areia', bg: ['#f6f6f6', '#e7e7e7'], fg: '#141414', accent: '#212121', muted: '#242424', line: 'rgba(122,83,17,0.22)' },
  lapis: { label: 'Lápis-lazúli', bg: ['#1F5A82', '#0A2133'], fg: '#f6f6f6', accent: '#5d5d5d', muted: '#AFC6DA', line: 'rgba(232,194,90,0.26)' },
  terracota: { label: 'Terracota', bg: ['#D88A69', '#7C3A24'], fg: '#FFF6EC', accent: '#efefef', muted: '#F6D2C0', line: 'rgba(255,224,168,0.3)' },
};

export const QUOTE_SIZES: Record<QuoteFormat, { w: number; h: number; label: string }> = {
  story: { w: 1080, h: 1920, label: 'Story' },
  feed: { w: 1080, h: 1350, label: 'Feed' },
};

function drawOrnament(ctx: CanvasRenderingContext2D, cx: number, y: number, color: string) {
  // linha — losango — linha, no espírito das inscrições antigas
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 110, y);
  ctx.lineTo(cx - 22, y);
  ctx.moveTo(cx + 22, y);
  ctx.lineTo(cx + 110, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, y - 11);
  ctx.lineTo(cx + 11, y);
  ctx.lineTo(cx, y + 11);
  ctx.lineTo(cx - 11, y);
  ctx.closePath();
  ctx.fill();
}

export async function renderQuoteCard(
  quote: string,
  opts: { theme: QuoteTheme; format: QuoteFormat; dateLabel: string; siteUrl: string }
): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const p = QUOTE_THEMES[opts.theme];
  const { w, h } = QUOTE_SIZES[opts.format];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const cx = w / 2;
  const isStory = opts.format === 'story';

  const bg = ctx.createLinearGradient(0, 0, w * 0.3, h);
  bg.addColorStop(0, p.bg[0]);
  bg.addColorStop(1, p.bg[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // textura de grão bem leve — dá cara de papel/foto
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 10;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = p.line;
  ctx.lineWidth = 2;
  roundRect(ctx, 48, 48, w - 96, h - 96, 32);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // topo
  const top = isStory ? 190 : 150;
  ctx.fillStyle = p.muted;
  ctx.font = '500 28px "IBM Plex Sans", system-ui, sans-serif';
  spaced(ctx, `FRASE DO DIA · ${opts.dateLabel.toUpperCase()}`, cx, top, 5);

  // frase, com fonte que se ajusta ao tamanho do texto
  const maxW = w - 220;
  const areaTop = isStory ? 420 : 300;
  const areaBottom = isStory ? 1500 : 1050;
  let size = isStory ? 92 : 82;
  let lines: string[] = [];
  let lineH = 0;
  for (; size >= 48; size -= 4) {
    ctx.font = `500 ${size}px "EB Garamond", Georgia, serif`;
    lines = wrapLines(ctx, quote, maxW);
    lineH = size * 1.22;
    if (lines.length * lineH <= areaBottom - areaTop - 140) break;
  }
  const blockH = lines.length * lineH;
  let y = areaTop + (areaBottom - areaTop - blockH) / 2 + size * 0.8;

  // aspas grandes
  ctx.fillStyle = p.accent;
  ctx.font = `500 ${Math.round(size * 2.2)}px Cinzel, Georgia, serif`;
  ctx.fillText('“', cx, y - size * 0.9);

  ctx.fillStyle = p.fg;
  ctx.font = `500 ${size}px "EB Garamond", Georgia, serif`;
  for (const l of lines) {
    ctx.fillText(l, cx, y);
    y += lineH;
  }

  drawOrnament(ctx, cx, y + 40, p.accent);

  // rodapé
  const footY = h - (isStory ? 210 : 150);
  ctx.fillStyle = p.accent;
  ctx.font = '600 30px "IBM Plex Sans", system-ui, sans-serif';
  spaced(ctx, 'GRANA SÉRIA', cx, footY, 9);
  ctx.fillStyle = p.muted;
  ctx.font = '500 27px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText(opts.siteUrl, cx, footY + 50);

  return canvas;
}
