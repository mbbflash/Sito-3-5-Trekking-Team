// Impaginazione comune delle email (change email-conferme-iscrizioni): intestazione bordeaux, etichetta di stato,
// paragrafi, riquadro dei dati, pulsanti e firma. Restituisce testo semplice e HTML con stili in linea, perché i
// programmi di posta ignorano i fogli di stile. Il punto <!--nota--> riceve la nota "email automatica".

import { COLORI as C } from '../../shared/colori';

export const NOME_MITTENTE = '3/5 Trekking Team';
const BORDEAUX = C.marchio;

export const escHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);

export type Tono = 'ok' | 'attesa' | 'info' | 'spento';
const TONI: Record<Tono, [string, string]> = {
  ok: [C.ok, C.okBg],
  attesa: [C.attenzione, C.attenzioneBg],
  info: [C.info, C.infoBg],
  spento: [C.grigio, C.pietra],
};

export interface Pulsante {
  testo: string;
  url: string;
  /** contorno invece del pieno, per l'azione meno importante */
  secondario?: boolean;
}

export interface Corpo {
  saluto: string;
  etichetta?: { testo: string; tono: Tono };
  paragrafi: string[];
  /** riquadro con etichetta e valore, nell'ordine */
  dati?: [string, string][];
  /** paragrafi più piccoli dopo i dati */
  dopo?: string[];
  pulsanti?: Pulsante[];
  /** parti dei paragrafi da mettere in grassetto nell'HTML (per esempio il titolo dell'uscita) */
  evidenzia?: string[];
}

/** Paragrafo HTML con le parti evidenziate in grassetto; tutto il resto è escapato. */
function conGrassetto(t: string, evidenzia: string[]): string {
  let html = escHtml(t);
  for (const e of evidenzia.filter(Boolean).sort((a, b) => b.length - a.length)) {
    const x = escHtml(e);
    html = html.split(x).join(`<b>${x}</b>`);
  }
  return html;
}

export function impagina(c: Corpo): { testo: string; html: string } {
  const ev = c.evidenzia ?? [];
  const dati = c.dati ?? [];
  const dopo = c.dopo ?? [];
  const pulsanti = c.pulsanti ?? [];
  const testo = [
    c.saluto,
    '',
    ...c.paragrafi.flatMap((p) => [p, '']),
    ...(dati.length ? [...dati.map(([k, v]) => `${k}: ${v}`), ''] : []),
    ...dopo.flatMap((p) => [p, '']),
    ...pulsanti.flatMap((p) => [`${p.testo}: ${p.url}`, '']),
    'A presto sui sentieri!',
    NOME_MITTENTE,
  ].join('\n');

  const par = (t: string) => `<p style="font-size:16px;line-height:1.55;margin:0 0 16px">${conGrassetto(t, ev)}</p>`;
  const piccolo = (t: string) =>
    `<p style="font-size:15px;line-height:1.55;margin:0 0 20px;color:${C.grigio}">${conGrassetto(t, ev)}</p>`;
  const etichetta = c.etichetta
    ? (() => {
        const [col, sfondo] = TONI[c.etichetta.tono];
        return `<p style="margin:0 0 18px"><span style="display:inline-block;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${col};background:${sfondo};padding:5px 12px;border-radius:999px">${escHtml(c.etichetta.testo)}</span></p>`;
      })()
    : '';
  const riquadro = dati.length
    ? `<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 20px;background:${C.pietra};border-radius:8px"><tr><td style="padding:14px 16px"><table role="presentation" style="border-collapse:collapse">${dati
        .map(
          ([k, v]) =>
            `<tr><td style="padding:4px 12px 4px 0;color:${C.grigio};font-size:14px;white-space:nowrap;vertical-align:top">${escHtml(k)}</td><td style="padding:4px 0;font-size:15px;font-weight:600;color:${C.testo}">${escHtml(v)}</td></tr>`,
        )
        .join('')}</table></td></tr></table>`
    : '';
  const bottoni = pulsanti
    .map((p) =>
      p.secondario
        ? `<p style="text-align:center;margin:0 0 20px"><a href="${escHtml(p.url)}" style="display:inline-block;border:2px solid ${BORDEAUX};color:${BORDEAUX};text-decoration:none;font-weight:600;padding:10px 22px;border-radius:999px">${escHtml(p.testo)}</a></p>`
        : `<p style="text-align:center;margin:0 0 20px"><a href="${escHtml(p.url)}" style="display:inline-block;background:${BORDEAUX};color:${C.bianco};text-decoration:none;font-weight:600;padding:12px 26px;border-radius:999px">${escHtml(p.testo)}</a></p>`,
    )
    .join('\n');
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:20px 12px;background:${C.pietra};font-family:Barlow,Arial,sans-serif;color:${C.testo}">
<div style="max-width:520px;margin:0 auto;background:${C.bianco};border-radius:10px;overflow:hidden">
<div style="background:${BORDEAUX};color:${C.bianco};padding:14px 24px;font-weight:700;letter-spacing:.02em;font-size:15px">${NOME_MITTENTE}</div>
<div style="padding:24px 24px 26px">
${etichetta}
${par(c.saluto)}
${c.paragrafi.map(par).join('\n')}
${riquadro}
${dopo.map(piccolo).join('\n')}
${bottoni}
<p style="font-size:15px;line-height:1.5;color:${C.grigio};margin:0">A presto sui sentieri!<br>${NOME_MITTENTE}</p>
<!--nota-->
</div></div></body></html>`;
  return { testo, html };
}

const MESI_LUNGHI = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];
const GIORNI_LUNGHI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

/** "domenica 20 dicembre" da "2026-12-20". */
export function giornoUscita(s: string): string {
  const [a, m, g] = s.split('-').map(Number);
  if (!a || !m || !g) return s;
  return `${GIORNI_LUNGHI[new Date(Date.UTC(a, m - 1, g)).getUTCDay()]} ${g} ${MESI_LUNGHI[m - 1]}`;
}
