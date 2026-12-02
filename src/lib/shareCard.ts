import type { ReactElement } from 'react';

/** Draws the shareable passport card on a canvas. SVG pieces (Kiwi, stamps,
 *  souvenirs) are rendered to markup and painted as images, so the card is
 *  made entirely in the browser. */

export type ShareCardData = {
  title: string;
  subtitle: string;
  level: string;
  stats: { value: string; label: string }[];
  kiwi: ReactElement;
  stamps: ReactElement[];
  stampsLabel: string;
  souvenirs: ReactElement[];
  souvenirsLabel: string;
  footer: string;
};

const W = 1080;
const FONT = '"Nunito", "Baloo 2", "Noto Sans SC", system-ui, sans-serif';

async function svgImage(el: ReactElement, size: number): Promise<HTMLImageElement> {
  const { renderToStaticMarkup } = await import('react-dom/server');
  let svg = renderToStaticMarkup(el);
  if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  svg = svg.replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1').replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1');
  svg = svg.replace('<svg', `<svg width="${size}" height="${size}" font-family='Nunito, "Baloo 2", sans-serif'`);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  return img;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function drawShareCard(d: ShareCardData): Promise<Blob> {
  await document.fonts.ready;
  await Promise.all(
    ['800 64px "Baloo 2"', '900 64px "Noto Sans SC"', '700 32px "Noto Sans SC"'].map((f) =>
      document.fonts.load(f, d.title + d.subtitle).catch(() => []),
    ),
  );
  // layout first: the card is as tall as its content
  const nStamps = Math.min(d.stamps.length, 8);
  const sy2 = nStamps > 4 ? 1066 : nStamps ? 890 : 780;
  const contentEnd = d.souvenirs.length ? sy2 + 116 : sy2 - 40;
  const H = Math.max(1000, contentEnd + 160);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // mint background with dots
  ctx.fillStyle = '#BFE6DA';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#A9DCCB';
  for (let y = 11; y < H; y += 36) for (let x = 11; x < W; x += 36) ctx.fillRect(x, y, 5, 5);

  // cream card with candy lip
  ctx.fillStyle = '#E3D3B0';
  roundRect(ctx, 60, 70, W - 120, H - 140, 56);
  ctx.fill();
  ctx.fillStyle = '#FFF8E7';
  roundRect(ctx, 60, 60, W - 120, H - 150, 56);
  ctx.fill();

  // header: kiwi portrait + title
  const kiwi = await svgImage(d.kiwi, 300);
  ctx.drawImage(kiwi, 110, 110, 300, 300 * (78 / 86));
  ctx.fillStyle = '#5A4632';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText(d.title, 450, 190);
  ctx.font = `700 34px ${FONT}`;
  ctx.fillStyle = '#7A6248';
  ctx.fillText(d.subtitle, 452, 245);
  // level pill
  ctx.font = `800 32px ${FONT}`;
  const lw = ctx.measureText(d.level).width + 44;
  ctx.fillStyle = '#FDF0C2';
  roundRect(ctx, 450, 280, lw, 54, 27);
  ctx.fill();
  ctx.fillStyle = '#7A5410';
  ctx.fillText(d.level, 472, 318);

  // stats row
  const sy = 430;
  const sw = (W - 220 - 3 * 20) / 4;
  d.stats.slice(0, 4).forEach((s, i) => {
    const x = 110 + i * (sw + 20);
    ctx.fillStyle = '#EDE0C4';
    roundRect(ctx, x, sy + 6, sw, 140, 30);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x, sy, sw, 140, 30);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3E9E68';
    ctx.font = `800 58px ${FONT}`;
    ctx.fillText(s.value, x + sw / 2, sy + 78);
    ctx.fillStyle = '#7A6248';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(s.label, x + sw / 2, sy + 118);
    ctx.textAlign = 'left';
  });

  // stamps
  ctx.fillStyle = '#5A4632';
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(d.stampsLabel, 110, 650);
  const stamps = await Promise.all(d.stamps.slice(0, 8).map((s) => svgImage(s, 176)));
  stamps.forEach((img, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    ctx.drawImage(img, 108 + col * 222, 668 + row * 184, 176, 176);
  });
  if (!stamps.length) {
    ctx.fillStyle = '#7A6248';
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText('...', 110, 720);
  }

  // souvenirs
  if (d.souvenirs.length) {
    ctx.fillStyle = '#5A4632';
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(d.souvenirsLabel, 110, sy2);
    const items = await Promise.all(d.souvenirs.slice(0, 9).map((s) => svgImage(s, 80)));
    ctx.fillStyle = '#C9935F';
    roundRect(ctx, 100, sy2 + 102, W - 200, 14, 6);
    ctx.fill();
    items.forEach((img, i) => ctx.drawImage(img, 116 + i * 96, sy2 + 22, 80, 80));
  }

  // footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7A6248';
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText(d.footer, W / 2, H - 120);
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}

/** Share with the system sheet where files can be shared, else download. */
export async function shareOrDownload(blob: Blob, name: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
