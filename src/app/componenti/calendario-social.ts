/**
 * Calendario del mese per i social (change calendario-social): post 1080×1350 e storia 1080×1920 su canvas,
 * cornice bordeaux e fondo bianco come il prototipo scelto dal direttivo. Nessuna risorsa esterna.
 */
import { img as percorsoImg } from '../img';
import { preparaRisorse, TESTO, TITOLO } from './copertine';
import { nomeMese, type RigaCalendario } from './calendario-dati';

export type FormatoCalendario = 'post' | 'storia';
export const MISURE_CALENDARIO: Record<FormatoCalendario, { w: number; h: number }> = {
  post: { w: 1080, h: 1350 },
  storia: { w: 1080, h: 1920 },
};

const BORDEAUX = '#730B2D';
const CURVE = '#7e1437';
const RIGA = '#F8F4F3';
const TESTO_SCURO = '#33292C';
const GRIGIO = '#6B5F63';
const OCRA = '#7A4F0C';
const CREMA = '#F6ECD9';
const ROSA = '#F2A7BE';

function immagine(nome: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = percorsoImg(nome);
  });
}
let loghi: Promise<[HTMLImageElement | null, HTMLImageElement | null]> | null = null;
/** Logo Tre Quinti a colori e logo AICS (se il file c'è). */
const preparaLoghi = () => (loghi ??= Promise.all([immagine('logo-completo.png'), immagine('logo-aics.png')]));

export async function disegnaCalendario(
  mese: string,
  righe: RigaCalendario[],
  soloSoci: boolean,
  f: FormatoCalendario,
): Promise<HTMLCanvasElement> {
  await preparaRisorse();
  const [logo, aics] = await preparaLoghi();
  const { w, h } = MISURE_CALENDARIO[f];
  const storia = f === 'storia';
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // cornice bordeaux con curve di livello tono su tono, poi il foglio bianco
  ctx.fillStyle = BORDEAUX;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = CURVE;
  ctx.lineWidth = 2;
  for (let r = 0; r < Math.max(w, h) * 2; r += 46) {
    ctx.beginPath();
    ctx.arc(w * 0.85, -h * 0.2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const cor = storia ? 48 : 40;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(cor, cor, w - cor * 2, h - cor * 2, 36);
  ctx.fill();

  // loghi in alto ai lati
  const altLoghi = storia ? 90 : 72;
  if (aics) ctx.drawImage(aics, cor + 34, cor + 30, (aics.width * altLoghi) / aics.height, altLoghi);
  if (logo) {
    const lw = (logo.width * altLoghi) / logo.height;
    ctx.drawImage(logo, w - cor - 34 - lw, cor + 26, lw, altLoghi);
  }

  // titolo
  let y = cor + (storia ? 210 : 170);
  ctx.textAlign = 'center';
  ctx.fillStyle = GRIGIO;
  ctx.font = TESTO(storia ? 40 : 34, 600);
  ctx.fillText('LE USCITE DI', w / 2, y);
  ctx.fillStyle = BORDEAUX;
  let px = storia ? 150 : 124;
  ctx.font = TITOLO(px);
  const titolo = nomeMese(mese).toUpperCase();
  while (ctx.measureText(titolo).width > w - cor * 2 - 80 && px > 60) ctx.font = TITOLO((px -= 4));
  y += px * 1.0;
  ctx.fillText(titolo, w / 2, y);
  y += storia ? 40 : 32;
  ctx.fillStyle = ROSA;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 70, y, 140, 8, 4);
  ctx.fill();
  ctx.textAlign = 'left';
  y += storia ? 60 : 44;

  // righe: si stringono se le uscite sono tante
  const m = cor + 70;
  const fine = h - cor - (storia ? 470 : 170);
  const passo = Math.min(storia ? 225 : 190, (fine - y) / Math.max(1, righe.length));
  const bh = passo - Math.max(14, passo * 0.16);
  // poche uscite: il blocco sta al centro dello spazio libero invece di lasciare un vuoto in fondo
  y += Math.max(0, (fine - y - passo * righe.length) / 2.5);
  for (const r of righe) {
    ctx.fillStyle = RIGA;
    ctx.beginPath();
    ctx.roundRect(m, y, w - m * 2, bh, 22);
    ctx.fill();
    const db = bh - 24;
    ctx.fillStyle = BORDEAUX;
    ctx.beginPath();
    ctx.roundRect(m + 12, y + 12, db, db, 16);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = TITOLO(db * 0.5);
    ctx.fillText(r.numero, m + 12 + db / 2, y + 12 + db * 0.6);
    ctx.fillStyle = ROSA;
    ctx.font = TESTO(db * 0.15, 600);
    ctx.fillText(r.giorno, m + 12 + db / 2, y + 12 + db * 0.86);
    ctx.textAlign = 'left';
    const x = m + 12 + db + 26;
    let tp = bh * 0.27;
    ctx.font = TITOLO(tp);
    while (ctx.measureText(r.titolo.toUpperCase()).width > w - m - 30 - x && tp > 18) ctx.font = TITOLO((tp -= 2));
    ctx.fillStyle = TESTO_SCURO;
    ctx.fillText(r.titolo.toUpperCase(), x, y + bh * 0.12 + tp * 0.85);
    if (r.luogo) {
      ctx.fillStyle = GRIGIO;
      ctx.font = TESTO(bh * 0.15, 500);
      ctx.fillText(r.luogo, x, y + bh * 0.12 + tp * 0.85 + bh * 0.19);
    }
    if (r.difficolta) {
      const t = r.difficolta.toUpperCase();
      const fp = bh * 0.12;
      ctx.font = TESTO(fp, 600);
      const ph = bh * 0.22;
      const pw = ctx.measureText(t).width + ph * 0.8;
      const py = y + bh - ph - bh * 0.1;
      ctx.fillStyle = CREMA;
      ctx.beginPath();
      ctx.roundRect(x, py, pw, ph, ph / 2);
      ctx.fill();
      ctx.fillStyle = OCRA;
      ctx.textBaseline = 'middle';
      ctx.fillText(t, x + ph * 0.4, py + ph / 2 + 1);
      ctx.textBaseline = 'alphabetic';
    }
    y += passo;
  }

  // "riservati ai soci" e invito al link
  ctx.textAlign = 'center';
  if (soloSoci) {
    const t = 'EVENTI RISERVATI AI SOCI';
    ctx.font = TESTO(storia ? 30 : 26, 600);
    const ph = storia ? 60 : 52;
    const pw = ctx.measureText(t).width + 56;
    const py = y + 6;
    ctx.fillStyle = BORDEAUX;
    ctx.beginPath();
    ctx.roundRect(w / 2 - pw / 2, py, pw, ph, ph / 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, w / 2, py + ph / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    y += ph + 20;
  }
  if (storia) {
    // sopra i 250 px coperti in basso da Instagram
    const zy = Math.min(y + 80, h - 250 - 130);
    ctx.fillStyle = BORDEAUX;
    ctx.font = TESTO(32, 600);
    ctx.fillText('PROGRAMMA E ISCRIZIONI DAL LINK', w / 2, zy - 22);
    ctx.strokeStyle = BORDEAUX;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(140, zy, w - 280, 120, 30);
    ctx.stroke();
  } else {
    ctx.fillStyle = GRIGIO;
    ctx.font = TESTO(26, 500);
    ctx.fillText(`Programma e iscrizioni su ${location.host.replace(/^www\./, '')}`, w / 2, h - cor - 34);
  }
  ctx.textAlign = 'left';
  return c;
}
