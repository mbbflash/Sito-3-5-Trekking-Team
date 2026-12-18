/**
 * Storia animata "Il tuo anno con 3/5" (change anno-storia-animata). Ogni schermata disegna su un canvas 1080 × 1920
 * il fotogramma a un certo secondo: la storia mostra quel canvas e il video registra lo stesso, quindi ciò che il socio
 * vede è ciò che condivide. Le schermate "private" (compagni di viaggio) non entrano mai nel video.
 */
import { paragoneEverest, type RiepilogoAnno } from '../../shared/anno';
import type { AnnoGruppo } from '../../shared/gioco';
import { migliaia } from '../../shared/traguardi';
import { dataIt } from '../date';
import { ICONE } from './icone-svg';
import { BORDEAUX, CHIARO, GIALLO, ROSA, SCURO, TESTO, TITOLO, preparaRisorse } from './copertine';

export const W = 1080;
export const H = 1920;
/** secondi di una schermata nella storia e nel video */
export const DURATA_STORIA = 5;
export const DURATA_VIDEO = 2.4;
/** entro questo secondo ogni animazione di entrata è finita */
export const FINE_ANIMAZIONI = 1.8;

export interface DatiStoria {
  r: RiepilogoAnno;
  nome: string;
  /** livello del gioco (funzione "gioco" accesa), altrimenti null */
  livello: { nome: string; avanzamento: number; prossimo: string | null } | null;
  /** compagni di viaggio dell'anno: solo nella storia, mai nel video */
  compagni: { nome: string | null; volte: number }[];
  gruppo: AnnoGruppo | null;
}

export interface Schermata {
  id: string;
  /** true = solo nella storia, mai nel video né nell'immagine */
  privata: boolean;
  /** testo letto dai lettori di schermo */
  testo: string;
  disegna: (ctx: CanvasRenderingContext2D, sec: number) => void;
}

const MESI_BREVI = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'];
const M = 96;
const LARG = W - M * 2;

// ---------------------------------------------------------------- animazioni

const limita = (x: number) => Math.max(0, Math.min(1, x));
const morbido = (x: number) => 1 - Math.pow(1 - limita(x), 3);
/** avanzamento 0-1 di un'entrata che parte a `da` secondi e dura `dura` */
const entra = (sec: number, da: number, dura = 0.6) => morbido((sec - da) / dura);

/** disegna con dissolvenza e salita dal basso */
function comparsa(ctx: CanvasRenderingContext2D, p: number, f: () => void) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(0, (1 - p) * 48);
  f();
  ctx.restore();
}

// ---------------------------------------------------------------- disegno comune

let icone: Record<string, HTMLImageElement> = {};
let logo: HTMLImageElement | null = null;

/** Caratteri, logo e icone dei traguardi, una volta sola. */
export async function preparaStoria(nomiIcone: string[]): Promise<void> {
  logo = await preparaRisorse();
  await Promise.all(
    nomiIcone
      .filter((n) => ICONE[n] && !icone[n])
      .map(
        (n) =>
          new Promise<void>((ok) => {
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="${BORDEAUX}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONE[n]}</svg>`;
            const img = new Image();
            img.onload = () => {
              icone = { ...icone, [n]: img };
              ok();
            };
            img.onerror = () => ok();
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
          }),
      ),
  );
}

function fondo(ctx: CanvasRenderingContext2D, creste = true) {
  ctx.fillStyle = BORDEAUX;
  ctx.fillRect(0, 0, W, H);
  if (!creste) return;
  ctx.fillStyle = 'rgba(40,6,15,.45)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  const p: [number, number][] = [
    [0, 1780],
    [140, 1700],
    [260, 1735],
    [420, 1620],
    [560, 1680],
    [700, 1590],
    [840, 1670],
    [960, 1640],
    [1080, 1700],
  ];
  for (const [x, y] of p) ctx.lineTo(x, y);
  ctx.lineTo(W, H);
  ctx.fill();
}

function occhiello(ctx: CanvasRenderingContext2D, t: string, y: number, colore = ROSA) {
  ctx.fillStyle = colore;
  ctx.font = TESTO(40, 600);
  ctx.letterSpacing = '5px';
  ctx.fillText(t.toUpperCase(), M, y);
  ctx.letterSpacing = '0px';
}

/** Va a capo sulle parole e restituisce le righe con il corpo che ci sta. */
function righe(ctx: CanvasRenderingContext2D, t: string, larg: number, px: number, max: number, font = TITOLO) {
  for (let p = px; p >= 40; p -= 4) {
    ctx.font = font(p);
    const out: string[] = [];
    let cur = '';
    for (const parola of t.split(/\s+/).filter(Boolean)) {
      const prova = cur ? `${cur} ${parola}` : parola;
      if (ctx.measureText(prova).width <= larg || !cur) cur = prova;
      else {
        out.push(cur);
        cur = parola;
      }
    }
    if (cur) out.push(cur);
    if (out.length <= max && out.every((r) => ctx.measureText(r).width <= larg)) return { righe: out, px: p };
  }
  return { righe: [t], px: 40 };
}

/** Titolo su più righe; restituisce la y sotto l'ultima riga. */
function titolo(ctx: CanvasRenderingContext2D, t: string, y: number, px = 112, max = 3) {
  const { righe: rr, px: p } = righe(ctx, t, LARG, px, max);
  ctx.fillStyle = '#fff';
  ctx.font = TITOLO(p);
  rr.forEach((r, i) => ctx.fillText(r, M, y + i * p * 1.04));
  return y + (rr.length - 1) * p * 1.04;
}

/** Linea spezzata disegnata fino alla frazione `p` della sua lunghezza. */
function linea(ctx: CanvasRenderingContext2D, punti: [number, number][], p: number) {
  if (p <= 0 || punti.length < 2) return;
  const tratti = punti.slice(1).map((q, i) => {
    const a = punti[i] ?? q;
    return Math.hypot(q[0] - a[0], q[1] - a[1]);
  });
  let resta = tratti.reduce((s, x) => s + x, 0) * limita(p);
  ctx.beginPath();
  ctx.moveTo(punti[0]?.[0] ?? 0, punti[0]?.[1] ?? 0);
  for (let i = 1; i < punti.length && resta > 0; i++) {
    const a = punti[i - 1] ?? [0, 0];
    const b = punti[i] ?? a;
    const l = tratti[i - 1] ?? 0;
    const f = l ? Math.min(1, resta / l) : 1;
    ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
    resta -= l;
  }
  ctx.stroke();
}

function riquadro(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 36) {
  ctx.fillStyle = 'rgba(40,6,15,.5)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function scudo(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, icona: string | undefined) {
  const h = w * 1.13;
  const x = cx - w / 2;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(x + w, y + h * 0.14);
  ctx.lineTo(x + w, y + h * 0.52);
  ctx.bezierCurveTo(x + w, y + h * 0.78, x + w * 0.74, y + h * 0.93, cx, y + h);
  ctx.bezierCurveTo(x + w * 0.26, y + h * 0.93, x, y + h * 0.78, x, y + h * 0.52);
  ctx.lineTo(x, y + h * 0.14);
  ctx.closePath();
  ctx.fill();
  // la banda del segnavia
  ctx.fillStyle = BORDEAUX;
  ctx.fillRect(x, y + h * 0.3, w, h * 0.13);
  const img = icona ? icone[icona] : undefined;
  if (img) ctx.drawImage(img, cx - w * 0.22, y + h * 0.5, w * 0.44, w * 0.44);
}

const conNumero = (n: number, uno: string, tanti: string) => `${migliaia(n)} ${n === 1 ? uno : tanti}`;
const maiuscola = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------------------------------------------------------------- schermate

/** Schermate dell'anno in ordine, senza quelle che non hanno dati. */
export function schermate(d: DatiStoria, iconaTraguardo: (id: string) => string | undefined): Schermata[] {
  const { r } = d;
  const out: Schermata[] = [];

  out.push({
    id: 'copertina',
    privata: false,
    testo: `Il tuo anno con 3/5, ${r.anno}. ${d.nome}.`,
    disegna(ctx, sec) {
      fondo(ctx, false);
      if (logo) {
        const lw = 260;
        comparsa(
          ctx,
          entra(sec, 0),
          () => logo && ctx.drawImage(logo, (W - lw) / 2, 150, lw, (lw * logo.height) / logo.width),
        );
      }
      ctx.textAlign = 'center';
      comparsa(ctx, entra(sec, 0.1), () => {
        ctx.fillStyle = ROSA;
        ctx.font = TESTO(44, 600);
        ctx.letterSpacing = '6px';
        ctx.fillText('IL TUO ANNO CON 3/5', W / 2, 560);
        ctx.letterSpacing = '0px';
      });
      comparsa(ctx, entra(sec, 0.25, 0.8), () => {
        ctx.fillStyle = '#fff';
        ctx.font = TITOLO(330);
        ctx.fillText(String(r.anno), W / 2, 860);
      });
      comparsa(ctx, entra(sec, 0.5), () => {
        ctx.fillStyle = CHIARO;
        const { righe: rr, px } = righe(ctx, d.nome, LARG, 60, 1, (p) => TESTO(p, 600));
        ctx.font = TESTO(px, 600);
        ctx.fillText(rr[0] ?? '', W / 2, 970);
        ctx.fillStyle = ROSA;
        ctx.fillRect(W / 2 - 80, 1010, 160, 12);
      });
      comparsa(ctx, entra(sec, 0.9), () => {
        ctx.fillStyle = CHIARO;
        ctx.font = TESTO(44, 500);
        ctx.fillText('Un anno di sentieri, salite', W / 2, 1150);
        ctx.fillText('e compagnia. Ripercorriamolo.', W / 2, 1212);
      });
      ctx.textAlign = 'left';
      const cresta: [number, number][] = [
        [0, 1760],
        [110, 1680],
        [200, 1715],
        [340, 1540],
        [430, 1600],
        [540, 1430],
        [650, 1580],
        [740, 1520],
        [850, 1640],
        [960, 1570],
        [1080, 1660],
      ];
      const p = entra(sec, 0.2, 1.5);
      ctx.fillStyle = `rgba(40,6,15,${0.55 * p})`;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (const [x, y] of cresta) ctx.lineTo(x, y);
      ctx.lineTo(W, H);
      ctx.fill();
      ctx.strokeStyle = ROSA;
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      linea(ctx, cresta, p);
    },
  });

  out.push({
    id: 'numeri',
    privata: false,
    testo: `Quest'anno hai fatto ${conNumero(r.fatte, 'evento', 'eventi')}, ${migliaia(r.km)} km a piedi e ${migliaia(r.salita)} metri di salita.`,
    disegna(ctx, sec) {
      fondo(ctx);
      comparsa(ctx, entra(sec, 0), () => occhiello(ctx, "Quest'anno hai fatto", 420));
      const voci: [number, string][] = [
        [r.fatte, r.fatte === 1 ? 'EVENTO' : 'EVENTI'],
        [r.km, 'KM A PIEDI'],
        [r.salita, 'METRI DI SALITA'],
      ];
      voci.forEach(([n, et], i) => {
        const da = 0.2 + i * 0.2;
        const y = 690 + i * 340;
        comparsa(ctx, entra(sec, da), () => {
          ctx.fillStyle = '#fff';
          ctx.font = TITOLO(250);
          ctx.fillText(migliaia(Math.round(n * morbido((sec - da) / 1.1))), M - 8, y);
          ctx.fillStyle = GIALLO;
          ctx.font = TESTO(48, 600);
          ctx.letterSpacing = '4px';
          ctx.fillText(et, M, y + 72);
          ctx.letterSpacing = '0px';
        });
      });
    },
  });

  const everest = paragoneEverest(r.salita);
  if (everest)
    out.push({
      id: 'everest',
      privata: false,
      testo: `${migliaia(r.salita)} metri di salita sono ${everest.frase}.`,
      disegna(ctx, sec) {
        fondo(ctx, false);
        comparsa(ctx, entra(sec, 0), () => occhiello(ctx, `${migliaia(r.salita)} metri di salita sono`, 330));
        comparsa(ctx, entra(sec, 0.15), () => titolo(ctx, maiuscola(everest.frase), 470, 112, 3));
        const base = 1760;
        const alto = 820;
        const tu = everest.rapporto >= 1 ? alto : alto * everest.rapporto;
        const ev = everest.rapporto >= 1 ? alto / everest.rapporto : alto;
        const colW = (LARG - 70) / 2;
        const colonne: [number, number, string, string, number][] = [
          [M, ev, 'rgba(255,255,255,.2)', 'Everest 8.849 m', 0.3],
          [M + colW + 70, tu, GIALLO, `Tu ${migliaia(r.salita)} m`, 0.5],
        ];
        for (const [x, h, c, et, da] of colonne) {
          const hh = h * morbido((sec - da) / 0.9);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.roundRect(x, base - hh, colW, hh, [24, 24, 0, 0]);
          ctx.fill();
          comparsa(ctx, entra(sec, da + 0.6), () => {
            ctx.fillStyle = c === GIALLO ? GIALLO : CHIARO;
            ctx.font = TESTO(42, 700);
            ctx.textAlign = 'center';
            ctx.fillText(et, x + colW / 2, base - h - 30);
            ctx.textAlign = 'left';
          });
        }
      },
    });

  const ps = r.piuSalita;
  if (ps)
    out.push({
      id: 'salita',
      privata: false,
      testo: `La salita più grande: ${ps.titolo}, ${dataIt(ps.data)}, ${migliaia(ps.dislivello)} metri di dislivello.`,
      disegna(ctx, sec) {
        fondo(ctx, false);
        comparsa(ctx, entra(sec, 0), () => occhiello(ctx, 'La salita più grande', 330));
        let y = 460;
        comparsa(ctx, entra(sec, 0.15), () => {
          y = titolo(ctx, ps.titolo, 460, 104, 3);
        });
        y = Math.max(y, 460);
        comparsa(ctx, entra(sec, 0.3), () => {
          ctx.fillStyle = CHIARO;
          ctx.font = TESTO(44, 500);
          ctx.fillText(dataIt(ps.data), M, y + 90);
        });
        comparsa(ctx, entra(sec, 0.45), () => {
          ctx.fillStyle = GIALLO;
          ctx.font = TITOLO(200);
          ctx.fillText(`${migliaia(ps.dislivello)} m`, M - 6, y + 330);
          ctx.fillStyle = CHIARO;
          ctx.font = TESTO(40, 600);
          ctx.letterSpacing = '4px';
          ctx.fillText('DI DISLIVELLO IN UN GIORNO', M, y + 400);
          ctx.letterSpacing = '0px';
        });
        const profilo: [number, number][] = [
          [0, 1840],
          [90, 1830],
          [180, 1790],
          [270, 1775],
          [360, 1700],
          [450, 1680],
          [540, 1570],
          [620, 1520],
          [690, 1440],
          [745, 1400],
          [800, 1460],
          [880, 1540],
          [960, 1640],
          [1080, 1740],
        ];
        const p = entra(sec, 0.3, 1.3);
        ctx.fillStyle = `rgba(40,6,15,${0.5 * p})`;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (const [x, yy] of profilo) ctx.lineTo(x, yy);
        ctx.lineTo(W, H);
        ctx.fill();
        ctx.strokeStyle = GIALLO;
        ctx.lineWidth = 10;
        ctx.lineJoin = 'round';
        linea(ctx, profilo, p);
        const c = entra(sec, 1.4, 0.4);
        if (c > 0) {
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(745, 1400, 22 * c, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });

  const mesiAttivi = r.mesi.filter((n) => n > 0).length;
  if (mesiAttivi >= 2) {
    const max = Math.max(...r.mesi);
    const frase = r.mese
      ? `${maiuscola(r.mese.nome)} è stato il tuo mese: ${r.mese.uscite} eventi`
      : `${mesiAttivi} mesi in cammino`;
    out.push({
      id: 'mesi',
      privata: false,
      testo: `Il tuo anno mese per mese. ${frase}. Passaporto: ${mesiAttivi} timbri su 12.`,
      disegna(ctx, sec) {
        fondo(ctx, false);
        comparsa(ctx, entra(sec, 0), () => occhiello(ctx, 'Il tuo anno mese per mese', 330));
        comparsa(ctx, entra(sec, 0.15), () => titolo(ctx, frase, 460, 104, 2));
        const base = 1120;
        const alto = 360;
        const gap = 14;
        const bw = (LARG - gap * 11) / 12;
        r.mesi.forEach((n, i) => {
          const x = M + i * (bw + gap);
          const h = Math.max(10, (n / max) * alto) * morbido((sec - 0.3 - i * 0.05) / 0.7);
          ctx.fillStyle = r.mese && r.mese.mese === i + 1 ? GIALLO : 'rgba(255,255,255,.35)';
          ctx.beginPath();
          ctx.roundRect(x, base - h, bw, h, [14, 14, 0, 0]);
          ctx.fill();
          ctx.fillStyle = CHIARO;
          ctx.font = TESTO(34, 600);
          ctx.textAlign = 'center';
          ctx.fillText(MESI_BREVI[i] ?? '', x + bw / 2, base + 52);
          ctx.textAlign = 'left';
        });
        comparsa(ctx, entra(sec, 0.9), () => occhiello(ctx, `Passaporto ${r.anno} · ${mesiAttivi} timbri su 12`, 1330));
        const cw = (LARG - 5 * 26) / 6;
        r.mesi.forEach((n, i) => {
          const p = entra(sec, 1 + i * 0.05, 0.4);
          if (p <= 0) return;
          const cx = M + (i % 6) * (cw + 26) + cw / 2;
          const cy = 1440 + Math.floor(i / 6) * (cw + 26) + cw / 2;
          const rr = (cw / 2) * (0.6 + 0.4 * p);
          ctx.globalAlpha = p;
          ctx.beginPath();
          ctx.arc(cx, cy, rr - 3, 0, Math.PI * 2);
          if (n > 0) {
            ctx.fillStyle = GIALLO;
            ctx.fill();
          } else {
            ctx.strokeStyle = 'rgba(255,255,255,.35)';
            ctx.lineWidth = 5;
            ctx.stroke();
          }
          ctx.fillStyle = n > 0 ? BORDEAUX : 'rgba(255,255,255,.75)';
          ctx.font = TITOLO(46);
          ctx.textAlign = 'center';
          ctx.fillText(MESI_BREVI[i] ?? '', cx, cy + 16);
          ctx.textAlign = 'left';
          ctx.globalAlpha = 1;
        });
      },
    });
  }

  const tr = r.traguardi.slice(0, 6);
  if (tr.length || d.livello) {
    const lv = d.livello;
    out.push({
      id: 'traguardi',
      privata: false,
      testo:
        (tr.length ? `Traguardi di quest'anno: ${tr.map((t) => t.nome).join(', ')}. ` : '') +
        (lv ? `Il tuo livello: ${lv.nome}.${lv.prossimo ? ` ${lv.prossimo}.` : ''}` : ''),
      disegna(ctx, sec) {
        fondo(ctx);
        let y = 330;
        if (tr.length) {
          comparsa(ctx, entra(sec, 0), () => occhiello(ctx, "Traguardi di quest'anno", y));
          const col = 3;
          const cw = LARG / col;
          tr.forEach((t, i) => {
            const p = entra(sec, 0.2 + i * 0.15, 0.5);
            if (p <= 0) return;
            const cx = M + (i % col) * cw + cw / 2;
            const sy = y + 70 + Math.floor(i / col) * 380;
            ctx.save();
            ctx.globalAlpha = p;
            ctx.translate(cx, sy + 110);
            const s = 0.5 + 0.5 * p + Math.sin(p * Math.PI) * 0.1;
            ctx.scale(s, s);
            ctx.translate(-cx, -(sy + 110));
            scudo(ctx, cx, sy, 190, iconaTraguardo(t.id));
            ctx.restore();
            ctx.globalAlpha = p;
            ctx.fillStyle = '#fff';
            ctx.font = TESTO(38, 600);
            ctx.textAlign = 'center';
            const { righe: rr } = righe(ctx, t.nome, cw - 24, 38, 2, (q) => TESTO(q, 600));
            rr.forEach((riga, k) => ctx.fillText(riga, cx, sy + 266 + k * 46));
            ctx.textAlign = 'left';
            ctx.globalAlpha = 1;
          });
          y += 70 + Math.ceil(tr.length / col) * 380 + 60;
        }
        if (lv) {
          const ly = Math.max(y, tr.length ? 0 : 520);
          comparsa(ctx, entra(sec, 0.6), () => {
            riquadro(ctx, M, ly, LARG, 360);
            ctx.fillStyle = ROSA;
            ctx.font = TESTO(36, 600);
            ctx.letterSpacing = '5px';
            ctx.fillText('IL TUO LIVELLO', M + 56, ly + 84);
            ctx.letterSpacing = '0px';
            ctx.fillStyle = '#fff';
            ctx.font = TITOLO(120);
            ctx.fillText(lv.nome, M + 52, ly + 200);
            ctx.fillStyle = 'rgba(255,255,255,.2)';
            ctx.beginPath();
            ctx.roundRect(M + 56, ly + 240, LARG - 112, 24, 12);
            ctx.fill();
            ctx.fillStyle = GIALLO;
            const w = (LARG - 112) * limita(lv.avanzamento) * morbido((sec - 0.9) / 0.9);
            if (w > 0) {
              ctx.beginPath();
              ctx.roundRect(M + 56, ly + 240, Math.max(24, w), 24, 12);
              ctx.fill();
            }
            if (lv.prossimo) {
              ctx.fillStyle = CHIARO;
              ctx.font = TESTO(38, 500);
              ctx.fillText(lv.prossimo, M + 56, ly + 320);
            }
          });
        }
      },
    });
  }

  const compagni = d.compagni.filter((c) => c.nome).slice(0, 3);
  if (compagni.length)
    out.push({
      id: 'compagni',
      privata: true,
      testo: `Con chi hai camminato di più: ${compagni.map((c) => `${c.nome}, ${c.volte} volte`).join('; ')}. Questa schermata la vedi solo tu.`,
      disegna(ctx, sec) {
        fondo(ctx);
        comparsa(ctx, entra(sec, 0), () => occhiello(ctx, 'Con chi hai camminato di più', 330));
        const colori = [ROSA, CHIARO, GIALLO];
        compagni.forEach((c, i) => {
          comparsa(ctx, entra(sec, 0.2 + i * 0.2), () => {
            const y = 470 + i * 200;
            ctx.fillStyle = colori[i] ?? ROSA;
            ctx.beginPath();
            ctx.arc(M + 70, y + 70, 70, 0, Math.PI * 2);
            ctx.fill();
            const iniziali = (c.nome ?? '')
              .split(/\s+/)
              .map((p) => p.charAt(0))
              .join('')
              .slice(0, 2)
              .toUpperCase();
            ctx.fillStyle = BORDEAUX;
            ctx.font = TITOLO(56);
            ctx.textAlign = 'center';
            ctx.fillText(iniziali, M + 70, y + 90);
            ctx.textAlign = 'left';
            ctx.fillStyle = '#fff';
            const { righe: rr, px } = righe(ctx, c.nome ?? '', LARG - 420, 72, 1);
            ctx.font = TITOLO(px);
            ctx.fillText(rr[0] ?? '', M + 180, y + 96);
            ctx.fillStyle = GIALLO;
            ctx.font = TESTO(44, 600);
            ctx.textAlign = 'right';
            ctx.fillText(`${c.volte} ${c.volte === 1 ? 'volta' : 'volte'}`, W - M, y + 92);
            ctx.textAlign = 'left';
          });
        });
        comparsa(ctx, entra(sec, 1), () => {
          const y = 470 + compagni.length * 200 + 40;
          riquadro(ctx, M, y, LARG, 200, 28);
          ctx.fillStyle = CHIARO;
          ctx.font = TESTO(38, 500);
          ctx.fillText('Questa schermata la vedi solo tu: nel video', M + 48, y + 86);
          ctx.fillText('i nomi degli altri soci non ci sono.', M + 48, y + 140);
        });
      },
    });

  const g = d.gruppo;
  if (g && g.presenze > 0)
    out.push({
      id: 'gruppo',
      privata: false,
      testo: `E insieme, nel ${g.anno}: ${conNumero(g.escursioni, 'escursione', 'escursioni')}, ${conNumero(g.persone, 'persona', 'persone')}, ${migliaia(g.km)} km camminati da tutti sommati.`,
      disegna(ctx, sec) {
        fondo(ctx);
        comparsa(ctx, entra(sec, 0), () => occhiello(ctx, `E insieme, nel ${g.anno}`, 330));
        comparsa(ctx, entra(sec, 0.15), () => titolo(ctx, `Abbiamo camminato ${migliaia(g.km)} km`, 460, 112, 2));
        const half = (LARG - 40) / 2;
        const box: [number, number, number, number, string, number][] = [
          [M, 780, half, g.escursioni, 'ESCURSIONI', 0.4],
          [M + half + 40, 780, half, g.persone, 'PERSONE', 0.55],
          [M, 1080, LARG, g.salita, 'METRI DI SALITA, TUTTI INSIEME', 0.7],
        ];
        for (const [x, y, w, n, et, da] of box)
          comparsa(ctx, entra(sec, da), () => {
            riquadro(ctx, x, y, w, 260);
            ctx.fillStyle = '#fff';
            ctx.font = TITOLO(130);
            ctx.fillText(migliaia(Math.round(n * morbido((sec - da) / 1))), x + 48, y + 150);
            ctx.fillStyle = GIALLO;
            ctx.font = TESTO(36, 600);
            ctx.letterSpacing = '4px';
            ctx.fillText(et, x + 52, y + 214);
            ctx.letterSpacing = '0px';
          });
        comparsa(ctx, entra(sec, 1.1), () => {
          ctx.fillStyle = CHIARO;
          ctx.font = TESTO(44, 500);
          ctx.fillText('Grazie per aver fatto parte di 3/5.', M, 1470);
          ctx.fillText(`Ci vediamo sul sentiero nel ${g.anno + 1}.`, M, 1532);
        });
      },
    });

  out.push({
    id: 'finale',
    privata: false,
    testo: `Il mio ${r.anno} con 3/5: ${conNumero(r.fatte, 'evento', 'eventi')}, ${migliaia(r.km)} km, ${migliaia(r.salita)} metri di salita.`,
    disegna(ctx, sec) {
      fondo(ctx, false);
      ctx.fillStyle = SCURO;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      comparsa(ctx, entra(sec, 0), () => {
        ctx.fillStyle = ROSA;
        ctx.font = TESTO(40, 600);
        ctx.letterSpacing = '6px';
        ctx.fillText(`IL MIO ANNO CON 3/5`, W / 2, 230);
        ctx.letterSpacing = '0px';
        ctx.fillStyle = '#fff';
        ctx.font = TITOLO(240);
        ctx.fillText(String(r.anno), W / 2, 450);
        ctx.fillStyle = CHIARO;
        const { righe: rr, px } = righe(ctx, d.nome, LARG, 52, 1, (p) => TESTO(p, 600));
        ctx.font = TESTO(px, 600);
        ctx.fillText(rr[0] ?? '', W / 2, 540);
      });
      const voci: [number, string][] = [
        [r.fatte, r.fatte === 1 ? 'EVENTO' : 'EVENTI'],
        [r.km, 'KM A PIEDI'],
        [r.salita, 'METRI DI SALITA'],
      ];
      voci.forEach(([n, et], i) =>
        comparsa(ctx, entra(sec, 0.2 + i * 0.12), () => {
          const y = 760 + i * 220;
          ctx.fillStyle = '#fff';
          ctx.font = TITOLO(160);
          ctx.fillText(migliaia(n), W / 2, y);
          ctx.fillStyle = GIALLO;
          ctx.font = TESTO(38, 600);
          ctx.letterSpacing = '4px';
          ctx.fillText(et, W / 2, y + 58);
          ctx.letterSpacing = '0px';
        }),
      );
      comparsa(ctx, entra(sec, 0.6), () => {
        const extra = [
          d.livello ? `Livello ${d.livello.nome}` : '',
          r.traguardi.length ? conNumero(r.traguardi.length, 'traguardo', 'traguardi') : '',
        ]
          .filter(Boolean)
          .join(' · ');
        if (extra) {
          ctx.fillStyle = CHIARO;
          ctx.font = TESTO(42, 600);
          ctx.fillText(extra, W / 2, 1450);
        }
      });
      ctx.fillStyle = BORDEAUX;
      ctx.beginPath();
      ctx.moveTo(0, H);
      const p: [number, number][] = [
        [0, 1730],
        [160, 1650],
        [300, 1700],
        [470, 1560],
        [600, 1630],
        [760, 1520],
        [900, 1620],
        [1080, 1580],
      ];
      for (const [x, y] of p) ctx.lineTo(x, y);
      ctx.lineTo(W, H);
      ctx.fill();
      ctx.fillStyle = CHIARO;
      ctx.font = TESTO(36, 600);
      ctx.fillText('trequintitrekking.it', W / 2, 1850);
      ctx.textAlign = 'left';
    },
  });

  return out;
}

// ---------------------------------------------------------------- video

/** Tipo di video che il browser sa registrare da un canvas, in ordine di preferenza; null se non sa farlo. */
export function tipoVideo(): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement.prototype.captureStream !== 'function')
    return null;
  for (const t of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'])
    if (MediaRecorder.isTypeSupported(t)) return t;
  return null;
}

/** "il-mio-2026-con-tre-quinti.mp4" */
export const nomeFileVideo = (anno: number, tipo: string) =>
  `il-mio-${anno}-con-tre-quinti.${tipo.startsWith('video/mp4') ? 'mp4' : 'webm'}`;

/**
 * Registra le schermate pubblicabili sul canvas dato, DURATA_VIDEO secondi ciascuna (il finale un secondo in più).
 * `avanza` riceve l'indice della schermata e l'avanzamento totale 0-1. Restituisce il video.
 */
export function registraVideo(
  canvas: HTMLCanvasElement,
  elenco: Schermata[],
  tipo: string,
  avanza: (indice: number, totale: number) => void,
  annulla: AbortSignal,
): Promise<Blob> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('canvas'));
  const pubbliche = elenco.filter((s) => !s.privata);
  const durate = pubbliche.map((s) => (s.id === 'finale' ? DURATA_VIDEO + 1 : DURATA_VIDEO));
  const totale = durate.reduce((a, b) => a + b, 0);
  const stream = canvas.captureStream(30);
  const reg = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 6_000_000 });
  const pezzi: Blob[] = [];
  reg.ondataavailable = (e) => e.data.size && pezzi.push(e.data);
  return new Promise((ok, ko) => {
    let inizio = 0;
    let raf = 0;
    const fine = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
    };
    reg.onstop = () => {
      fine();
      if (annulla.aborted) ko(new DOMException('annullato', 'AbortError'));
      else ok(new Blob(pezzi, { type: tipo.split(';')[0] }));
    };
    reg.onerror = () => {
      fine();
      ko(new Error('registrazione'));
    };
    annulla.addEventListener('abort', () => reg.state !== 'inactive' && reg.stop(), { once: true });
    const giro = (ora: number) => {
      inizio ||= ora;
      let t = (ora - inizio) / 1000;
      if (t >= totale) {
        reg.stop();
        return;
      }
      let i = 0;
      while (i < durate.length - 1 && t >= (durate[i] ?? 0)) t -= durate[i++] ?? 0;
      avanza(i, (ora - inizio) / 1000 / totale);
      pubbliche[i]?.disegna(ctx, t);
      raf = requestAnimationFrame(giro);
    };
    pubbliche[0]?.disegna(ctx, 0);
    reg.start(250);
    raf = requestAnimationFrame(giro);
  });
}
