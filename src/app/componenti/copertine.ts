/**
 * Copertine social delle uscite (change copertine-social): post 1280×720 e storia Instagram 1080×1920,
 * disegnate nel browser su canvas. Nessuna risorsa esterna: logo e caratteri vengono dal sito,
 * la foto è un file scelto sul dispositivo e non lascia il browser.
 */
import { giorno } from '../date';
import { etichette, MESI, riga, dataLunga, type DatiCopertina, type Formato } from './copertine-dati';

export { nomeFile, type DatiCopertina, type Formato } from './copertine-dati';
import { img as percorsoImg } from '../img';
import { COLORI, conAlfa, mescola } from '../../shared/colori';

// colori e aiuti condivisi con l'immagine del proprio anno (change anno-con-tre-quinti)
export const BORDEAUX = COLORI.marchio;
export const SCURO = COLORI.profondo;
export const ROSA = COLORI.rosaFesta;
export const GIALLO = COLORI.sole;
export const CHIARO = COLORI.suMarchio;

export const MISURE: Record<Formato, { w: number; h: number }> = {
  post: { w: 1280, h: 720 },
  storia: { w: 1080, h: 1920 },
};

let risorse: Promise<HTMLImageElement | null> | null = null;
/** Caratteri del sito e logo bianco, caricati una volta (con ripiego dopo 3 secondi). */
export function preparaRisorse(): Promise<HTMLImageElement | null> {
  risorse ??= (async () => {
    const attesa = new Promise((r) => setTimeout(r, 3000));
    await Promise.race([
      Promise.all([
        document.fonts.load('700 100px "Barlow Semi Condensed"'),
        document.fonts.load('600 30px Barlow'),
      ]).catch(() => undefined),
      attesa,
    ]);
    return new Promise<HTMLImageElement | null>((ok) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => ok(null);
      img.src = percorsoImg('logo-completo-bianco.png');
    });
  })();
  return risorse;
}

export const TITOLO = (px: number) => `700 ${px}px "Barlow Semi Condensed", "Arial Narrow", sans-serif`;
export const TESTO = (px: number, peso = 600) => `${peso} ${px}px Barlow, system-ui, sans-serif`;

/** Va a capo sulle parole; riduce il corpo finché il titolo sta in `righe` righe. */
function spezza(ctx: CanvasRenderingContext2D, t: string, larg: number, px: number, righe: number) {
  for (let p = px; p >= 40; p -= 4) {
    ctx.font = TITOLO(p);
    const out: string[] = [];
    let cur = '';
    for (const parola of t.toUpperCase().split(/\s+/).filter(Boolean)) {
      const prova = cur ? cur + ' ' + parola : parola;
      if (ctx.measureText(prova).width <= larg || !cur) cur = prova;
      else {
        out.push(cur);
        cur = parola;
      }
    }
    if (cur) out.push(cur);
    if (out.length <= righe && out.every((r) => ctx.measureText(r).width <= larg)) return { righe: out, px: p };
  }
  return { righe: [t.toUpperCase()], px: 40 };
}

/** Foto ritagliata al centro ("cover"), oppure una grafica di montagne. */
export function sfondo(ctx: CanvasRenderingContext2D, w: number, h: number, foto: ImageBitmap | null) {
  if (foto) {
    const s = Math.max(w / foto.width, h / foto.height);
    const fw = foto.width * s;
    const fh = foto.height * s;
    ctx.drawImage(foto, (w - fw) / 2, (h - fh) / 2, fw, fh);
    return;
  }
  const cielo = ctx.createLinearGradient(0, 0, 0, h);
  cielo.addColorStop(0, mescola(COLORI.marchio, COLORI.profondo, 0.35));
  cielo.addColorStop(1, mescola(COLORI.profondo, COLORI.inchiostro, 0.5));
  ctx.fillStyle = cielo;
  ctx.fillRect(0, 0, w, h);
  const creste: [number, string][] = [
    [0.52, mescola(COLORI.marchio, COLORI.profondo, 0.55)],
    [0.62, mescola(COLORI.marchio, COLORI.profondo, 0.75)],
    [0.74, mescola(COLORI.profondo, COLORI.inchiostro, 0.3)],
  ];
  creste.forEach(([b, c], i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 8) {
      const y = h * b - ((Math.sin(x / (w / 5) + i * 2) + 1) * h * 0.06 + (x % (w / 4) < w / 8 ? h * 0.05 : 0));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.fill();
  });
}

/**
 * Velo bordeaux scuro sotto i testi (contrasto, change copertine-social). In alto un velo leggero per il logo,
 * in basso la zona dei testi quasi opaca: il bianco e il giallo restano sopra 4,5:1 anche su una foto chiara.
 */
function velo(ctx: CanvasRenderingContext2D, w: number, h: number, f: Formato) {
  // come l'esempio scelto dal direttivo: foto libera fino a metà circa, poi velo che sale fino a quasi pieno
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const [libera, scura] = f === 'post' ? [0.42, 0.72] : [0.36, 0.6];
  g.addColorStop(0, conAlfa(COLORI.profondo, 0.55));
  g.addColorStop(0.16, conAlfa(COLORI.profondo, 0));
  g.addColorStop(libera, conAlfa(COLORI.profondo, 0));
  g.addColorStop(scura, conAlfa(COLORI.profondo, 0.84));
  g.addColorStop(1, conAlfa(COLORI.profondo, 0.96));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (f === 'post') {
    const l = ctx.createLinearGradient(0, 0, w, 0);
    l.addColorStop(0, conAlfa(COLORI.profondo, 0.5));
    l.addColorStop(0.55, conAlfa(COLORI.profondo, 0));
    ctx.fillStyle = l;
    ctx.fillRect(0, 0, w, h);
  }
}

export function pillola(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: string,
  px: number,
  sf: string,
  col: string,
) {
  ctx.font = TESTO(px, 600);
  const h = Math.round(px * 1.9);
  const w = ctx.measureText(t).width + h * 0.8;
  ctx.fillStyle = sf;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.textBaseline = 'middle';
  ctx.fillText(t, x + h * 0.4, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return { w, h };
}

/** Disegna la copertina e la restituisce come canvas. */
export async function disegna(e: DatiCopertina, f: Formato, foto: ImageBitmap | null): Promise<HTMLCanvasElement> {
  const logo = await preparaRisorse();
  const { w, h } = MISURE[f];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const storia = f === 'storia';
  const m = storia ? 80 : 60;

  sfondo(ctx, w, h, foto);
  velo(ctx, w, h, f);

  // logo
  if (logo) {
    const lw = storia ? 330 : 220;
    const lh = (lw * logo.height) / logo.width;
    ctx.drawImage(logo, storia ? (w - lw) / 2 : m - 10, storia ? 90 : 40, lw, lh);
  }

  // riquadro data
  const d = giorno(e.data);
  const bw = storia ? 220 : 150;
  const bx = storia ? (w - bw) / 2 : w - m - bw;
  const by = storia ? 360 : 50;
  ctx.fillStyle = BORDEAUX;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bw, storia ? 32 : 22);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORI.bianco;
  ctx.font = TITOLO(storia ? 128 : 88);
  ctx.fillText(String(d.getDate()), bx + bw / 2, by + bw * 0.6);
  ctx.fillStyle = ROSA;
  ctx.font = TESTO(storia ? 28 : 19, 600);
  ctx.fillText((MESI[d.getMonth()] ?? '').toUpperCase(), bx + bw / 2, by + bw * 0.86);
  ctx.textAlign = 'left';

  // titolo e righe di testo
  const larg = w - m * 2;
  const t = spezza(ctx, e.titolo, storia ? larg : larg * 0.72, storia ? 170 : 116, 2);
  let y = storia ? 785 : 260;
  ctx.fillStyle = GIALLO;
  ctx.font = TESTO(storia ? 40 : 27, 600);
  ctx.shadowColor = conAlfa(COLORI.profondo, 0.85);
  ctx.shadowBlur = 10;
  ctx.fillText(riga(e), m, y);
  ctx.shadowBlur = 0;
  y += storia ? 30 : 18;
  ctx.font = TITOLO(t.px);
  ctx.fillStyle = COLORI.bianco;
  ctx.shadowColor = conAlfa(COLORI.profondo, 0.6);
  ctx.shadowBlur = 14;
  for (const r of t.righe) {
    y += t.px * 0.95;
    ctx.fillText(r, m, y);
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = ROSA;
  ctx.fillRect(m + 4, y + (storia ? 26 : 18), storia ? 180 : 120, storia ? 10 : 7);
  y += storia ? 76 : 50;

  // etichette, a capo se non ci stanno
  const px = storia ? 36 : 24;
  let x = m;
  let hRiga = 0;
  for (const et of etichette(e)) {
    ctx.font = TESTO(px, 600);
    const wPrevista = ctx.measureText(et.testo).width + px * 1.9 * 0.8;
    if (x > m && x + wPrevista > w - m) {
      x = m;
      y += hRiga + 16;
    }
    const [sf, col] =
      et.tipo === 'grado' ? [ROSA, SCURO] : et.tipo === 'soci' ? [GIALLO, SCURO] : [COLORI.bianco, BORDEAUX];
    const p = pillola(ctx, x, y, et.testo, px, sf, col);
    x += p.w + 14;
    hRiga = p.h;
  }
  y += hRiga + (storia ? 70 : 36);

  // ritrovo e scadenza
  ctx.fillStyle = CHIARO;
  ctx.font = TESTO(storia ? 36 : 22, 500);
  const info = [
    e.ritrovo?.trim() && `Ritrovo ${e.ritrovo.trim()}`,
    e.scadenza && `Iscrizioni entro ${dataLunga(e.scadenza)}`,
  ].filter((v): v is string => !!v);
  info.forEach((r, i) => ctx.fillText(r, m, y + i * (storia ? 52 : 32)));

  // spazio per lo sticker link di Instagram, sopra i 250 px coperti in basso
  if (storia) {
    const zy = Math.min(Math.max(y + 110, 1560), 1600);
    ctx.textAlign = 'center';
    ctx.fillStyle = GIALLO;
    ctx.font = TESTO(40, 600);
    ctx.fillText('ISCRIVITI DAL LINK', w / 2 - 22, zy - 34);
    // freccia disegnata (niente emoji né caratteri speciali)
    const fx = w / 2 + ctx.measureText('ISCRIVITI DAL LINK').width / 2 + 18;
    ctx.strokeStyle = GIALLO;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, zy - 66);
    ctx.lineTo(fx, zy - 40);
    ctx.moveTo(fx - 11, zy - 51);
    ctx.lineTo(fx, zy - 40);
    ctx.lineTo(fx + 11, zy - 51);
    ctx.stroke();
    ctx.strokeStyle = COLORI.bianco;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(140, zy, w - 280, 130, 32);
    ctx.stroke();
    ctx.textAlign = 'left';
  }
  return c;
}
