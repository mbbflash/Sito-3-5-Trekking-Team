/**
 * Immagine "Il mio anno con 3/5" (change anno-con-tre-quinti): storia verticale 1080 × 1920 disegnata nel browser,
 * con lo stile delle copertine social. Solo il nome e i numeri del socio: mai nomi di altri soci.
 */
import { migliaia } from '../../shared/traguardi';
import type { RiepilogoAnno } from '../../shared/anno';
import { dataIt } from '../date';
import { CHIARO, GIALLO, ROSA, SCURO, TESTO, TITOLO, pillola, preparaRisorse, sfondo } from './copertine';
import { COLORI, conAlfa } from '../../shared/colori';

export const W = 1080;
export const H = 1920;

/** Riduce il corpo finché il testo sta nella larghezza. */
function adatta(ctx: CanvasRenderingContext2D, t: string, larg: number, px: number, font: (p: number) => string) {
  let p = px;
  ctx.font = font(p);
  while (p > 24 && ctx.measureText(t).width > larg) {
    p -= 2;
    ctx.font = font(p);
  }
  return p;
}

export async function disegnaAnno(r: RiepilogoAnno, nome: string): Promise<HTMLCanvasElement> {
  const logo = await preparaRisorse();
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const m = 90;
  const larg = W - m * 2;

  sfondo(ctx, W, H, null);
  // velo per tenere i testi leggibili anche sulle creste delle montagne
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, conAlfa(COLORI.profondo, 0.2));
  g.addColorStop(0.5, conAlfa(COLORI.profondo, 0.35));
  g.addColorStop(1, conAlfa(COLORI.profondo, 0.8));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (logo) {
    const lw = 300;
    ctx.drawImage(logo, (W - lw) / 2, 90, lw, (lw * logo.height) / logo.width);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = ROSA;
  ctx.font = TESTO(44, 600);
  ctx.fillText('IL MIO ANNO CON 3/5', W / 2, 430);
  ctx.fillStyle = COLORI.bianco;
  ctx.font = TITOLO(300);
  ctx.fillText(String(r.anno), W / 2, 690);
  ctx.fillStyle = CHIARO;
  adatta(ctx, nome, larg, 56, (p) => TESTO(p, 600));
  ctx.fillText(nome, W / 2, 780);
  ctx.fillStyle = ROSA;
  ctx.fillRect(W / 2 - 90, 815, 180, 10);

  // tre numeri, uno per riga
  const righe: [string, string][] = [
    [migliaia(r.fatte), r.fatte === 1 ? 'EVENTO' : 'EVENTI'],
    [migliaia(r.km), 'KM A PIEDI'],
    [migliaia(r.salita), 'METRI DI SALITA'],
  ];
  let y = 990;
  for (const [n, et] of righe) {
    ctx.fillStyle = COLORI.bianco;
    ctx.font = TITOLO(150);
    ctx.fillText(n, W / 2, y);
    ctx.fillStyle = GIALLO;
    ctx.font = TESTO(40, 600);
    ctx.fillText(et, W / 2, y + 56);
    y += 210;
  }

  y = 1600;
  if (r.piuSalita) {
    ctx.fillStyle = CHIARO;
    ctx.font = TESTO(36, 500);
    ctx.fillText('La salita più grande', W / 2, y - 60);
    ctx.fillStyle = COLORI.bianco;
    const t = `${r.piuSalita.titolo}, ${migliaia(r.piuSalita.dislivello)} m`;
    adatta(ctx, t, larg, 48, (p) => TESTO(p, 700));
    ctx.fillText(t, W / 2, y);
    ctx.fillStyle = CHIARO;
    ctx.font = TESTO(30, 500);
    ctx.fillText(dataIt(r.piuSalita.data), W / 2, y + 44);
  }

  // traguardi dell'anno in pillole, centrate su una o due righe
  const nomi = r.traguardi.slice(0, 4).map((t) => t.nome.toUpperCase());
  if (nomi.length) {
    const px = 30;
    ctx.font = TESTO(px, 600);
    const spazio = 14;
    const largPill = (t: string) => ctx.measureText(t).width + px * 1.9 * 0.8;
    const file: string[][] = [[]];
    let w = 0;
    for (const t of nomi) {
      const lp = largPill(t);
      if (w && w + spazio + lp > larg) {
        file.push([]);
        w = 0;
      }
      file[file.length - 1]?.push(t);
      w += (w ? spazio : 0) + lp;
    }
    let py = 1700;
    ctx.textAlign = 'left';
    for (const fila of file) {
      const tot = fila.reduce((s, t, i) => s + largPill(t) + (i ? spazio : 0), 0);
      let x = (W - tot) / 2;
      for (const t of fila) {
        x += pillola(ctx, x, py, t, px, GIALLO, SCURO).w + spazio;
      }
      py += 70;
    }
  }
  ctx.textAlign = 'left';
  return c;
}

/** "il-mio-2026-con-tre-quinti.png" */
export const nomeFileAnno = (anno: number) => `il-mio-${anno}-con-tre-quinti.png`;
