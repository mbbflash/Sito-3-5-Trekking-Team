/**
 * Generatore di post social (change post-social): annunci, schede di carosello, curiosità e consigli nello stile
 * delle copertine delle escursioni. Post 1080×1350 e storia 1080×1920, disegnati su canvas nel browser.
 */
import type { SchedaPost } from './testi-social';
import { CHIARO, GIALLO, ROSA, SCURO, TESTO, TITOLO, pillola, preparaRisorse, sfondo, spezza } from './copertine';
import { img as percorsoImg } from '../img';

let volpe: Promise<HTMLImageElement | null> | null = null;
/** Logo della guida, caricato solo la prima volta che serve (curiosità firmate). */
function logoGuida(): Promise<HTMLImageElement | null> {
  volpe ??= new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = percorsoImg('logo-guida.png');
  });
  return volpe;
}

export type FormatoPost = 'post' | 'storia';
export const MISURE_POST: Record<FormatoPost, { w: number; h: number }> = {
  post: { w: 1080, h: 1350 },
  storia: { w: 1080, h: 1920 },
};

export type { SchedaPost } from './testi-social';

/** Va a capo sulle parole e taglia con "…" oltre `righe` righe. */
function paragrafo(ctx: CanvasRenderingContext2D, t: string, larg: number, righe: number): string[] {
  const out: string[] = [];
  for (const blocco of t.split(/\n+/)) {
    let cur = '';
    for (const p of blocco.split(/\s+/).filter(Boolean)) {
      const prova = cur ? `${cur} ${p}` : p;
      if (ctx.measureText(prova).width <= larg || !cur) cur = prova;
      else {
        out.push(cur);
        cur = p;
      }
    }
    if (cur) out.push(cur);
  }
  if (out.length > righe) {
    const r = out.slice(0, righe);
    r[righe - 1] = `${r[righe - 1]?.replace(/[\s,.;:]+\S*$/, '')}…`;
    return r;
  }
  return out;
}

export async function disegnaPost(s: SchedaPost, f: FormatoPost, foto: ImageBitmap | null): Promise<HTMLCanvasElement> {
  const logo = await preparaRisorse();
  const { w, h } = MISURE_POST[f];
  const storia = f === 'storia';
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const m = 80;

  sfondo(ctx, w, h, foto);
  // velo come nelle copertine: leggero in alto per il logo, quasi pieno sotto i testi (contrasto ≥ 4,5:1)
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const [libera, scura] = storia ? [0.3, 0.52] : [0.24, 0.5];
  g.addColorStop(0, 'rgba(40,6,15,.55)');
  g.addColorStop(0.14, 'rgba(40,6,15,0)');
  g.addColorStop(libera, 'rgba(40,6,15,0)');
  g.addColorStop(scura, 'rgba(40,6,15,.86)');
  g.addColorStop(1, 'rgba(40,6,15,.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (logo) {
    const lw = storia ? 300 : 240;
    ctx.drawImage(logo, (w - lw) / 2, storia ? 90 : 60, lw, (lw * logo.height) / logo.width);
  }
  if (s.numero) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = TESTO(30, 600);
    ctx.fillText(s.numero, w - m, storia ? 150 : 110);
    ctx.textAlign = 'left';
  }

  // testi dal basso verso l'alto: prima si misura, poi si disegna, così il blocco sta sempre nella parte scura
  // nella storia la firma sta sopra lo spazio dello sticker link, mai dentro
  const fondo = h - (storia ? (s.link ? (s.firma ? 740 : 470) : s.firma ? 420 : 300) : s.firma ? 200 : 110);
  ctx.font = TESTO(storia ? 40 : 36, 500);
  const corpo = s.testo.trim() ? paragrafo(ctx, s.testo.trim(), w - m * 2, storia ? 9 : 7) : [];
  const ic = (storia ? 40 : 36) * 1.38;
  const t = spezza(ctx, s.titolo || ' ', w - m * 2, storia ? 140 : 124, 3);
  let y = fondo - corpo.length * ic - (corpo.length ? 30 : 0);
  if (s.dettaglio.trim()) y -= 70;
  y -= 40; // riga rosa
  y -= t.righe.length * t.px * 0.95;
  if (s.etichetta.trim()) y -= 90;
  y = Math.max(y, h * (storia ? (s.firma ? 0.22 : 0.36) : 0.3));

  if (s.etichetta.trim()) {
    pillola(ctx, m, y, s.etichetta.trim().toUpperCase(), 30, GIALLO, SCURO);
    y += 90;
  }
  ctx.font = TITOLO(t.px);
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(20,0,8,.6)';
  ctx.shadowBlur = 14;
  for (const r of t.righe) {
    y += t.px * 0.95;
    ctx.fillText(r.toUpperCase(), m, y);
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = ROSA;
  ctx.fillRect(m + 4, y + 20, 150, 8);
  y += 40;
  if (s.dettaglio.trim()) {
    ctx.fillStyle = GIALLO;
    ctx.font = TESTO(36, 600);
    ctx.fillText(s.dettaglio.trim().toUpperCase(), m, y + 44);
    y += 70;
  }
  if (corpo.length) {
    y += 30;
    ctx.fillStyle = CHIARO;
    ctx.font = TESTO(storia ? 40 : 36, 500);
    corpo.forEach((r, i) => ctx.fillText(r, m, y + i * ic + ic * 0.7));
  }

  if (s.scorri) {
    ctx.textAlign = 'right';
    ctx.fillStyle = GIALLO;
    ctx.font = TESTO(32, 600);
    ctx.fillText('SCORRI  ›', w - m, h - (storia ? 300 : 70));
    ctx.textAlign = 'left';
  }
  if (s.firma?.trim()) {
    // volpe su un cerchio bianco: il blu petrolio direttamente sul bordeaux non avrebbe contrasto
    const d = storia ? 110 : 96;
    const base = h - (storia ? (s.link ? 540 : 270) : 66); // linea di fondo della firma
    const cy = base - d / 2 + 6;
    const fox = s.guida ? await logoGuida() : null;
    let x = m;
    if (fox) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(m + d / 2, cy, d / 2, 0, Math.PI * 2);
      ctx.fill();
      const lw = d * 0.74;
      const lh = (lw * fox.height) / fox.width;
      ctx.drawImage(fox, m + (d - lw) / 2, cy - lh / 2 + 2, lw, lh);
      x = m + d + 24;
    }
    const due = !!s.ruolo;
    ctx.fillStyle = '#fff';
    ctx.font = TESTO(storia ? 34 : 30, 600);
    ctx.fillText(s.firma.trim(), x, due ? cy - 4 : cy + 10);
    if (due && s.ruolo) {
      ctx.fillStyle = ROSA;
      ctx.font = TESTO(storia ? 28 : 25, 500);
      ctx.fillText(s.ruolo, x, cy + 30);
    }
  }
  if (storia && s.link) {
    // spazio per lo sticker link, sopra i 250 px coperti in basso da Instagram
    const zy = h - 250 - 150;
    ctx.textAlign = 'center';
    ctx.fillStyle = GIALLO;
    ctx.font = TESTO(38, 600);
    ctx.fillText('SCOPRI DI PIÙ DAL LINK', w / 2, zy - 30);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(140, zy, w - 280, 130, 32);
    ctx.stroke();
    ctx.textAlign = 'left';
  }
  return c;
}
