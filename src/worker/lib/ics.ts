import { intervalloEvento } from '../../shared/orari-evento';
import type { RigaEvento } from '../../shared/tipi';

/** Minuti da cui parte SEQUENCE (1 gennaio 2026): resta sotto il limite di 32 bit per migliaia di anni. */
const INIZIO_SEQUENZA = Date.UTC(2026, 0, 1);

/** Fuso di Roma (RFC 5545 vuole la definizione di ogni TZID usato), ora legale dall'ultima domenica di marzo. */
const FUSO_ROMA = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Rome',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

const codifica = new TextEncoder();

/** Righe lunghe piegate a 75 byte (RFC 5545 3.1), senza spezzare le lettere accentate. */
export function piega(riga: string): string {
  if (codifica.encode(riga).length <= 75) return riga;
  const parti: string[] = [];
  let corrente = '';
  let byte = 0;
  for (const ch of riga) {
    const n = codifica.encode(ch).length;
    // la prima riga tiene 75 byte, le altre 74 più lo spazio iniziale
    if (byte + n > (parti.length ? 74 : 75)) {
      parti.push(corrente);
      corrente = '';
      byte = 0;
    }
    corrente += ch;
    byte += n;
  }
  parti.push(corrente);
  return parti.join('\r\n ');
}

/** Numeri del percorso, testo e link: uguale nei file .ics e nel calendario del direttivo. */
export const descrizioneEvento = (
  e: Pick<RigaEvento, 'difficolta' | 'km' | 'dislivello' | 'descrizione'>,
  pagina: string,
): string =>
  [
    e.difficolta && `Difficoltà: ${e.difficolta}`,
    e.km && `${e.km} km`,
    e.dislivello && `${e.dislivello} m D+`,
    e.descrizione,
    pagina,
  ]
    .filter(Boolean)
    .join('\n');

/** Feed iCalendar delle uscite, o di una sola (spec calendario-ics). */
export function ics(eventi: RigaEvento[], urlBase: string, nome = 'Tre Quinti Trekking'): string {
  const esc = (s: unknown) =>
    String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r\n?/g, '\n')
      .replace(/\n/g, '\\n');
  const righe = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tre Quinti Trekking//Calendario//IT',
    `X-WR-CALNAME:${esc(nome)}`,
    'X-WR-TIMEZONE:Europe/Rome',
    ...FUSO_ROMA,
  ];
  // SEQUENCE cresce col tempo: chi riapre un .ics più recente (modifica, annullamento) aggiorna l'evento salvato
  const sequenza = Math.max(0, Math.floor((Date.now() - INIZIO_SEQUENZA) / 60_000));
  for (const e of eventi) {
    const pagina = `${urlBase}/eventi/${e.id}`;
    righe.push(
      'BEGIN:VEVENT',
      `UID:evento-${e.id}@trequinti`,
      `SEQUENCE:${sequenza}`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    );
    const t = intervalloEvento(e.data, e.ora);
    if (t.tipo === 'ore') {
      righe.push(`DTSTART;TZID=Europe/Rome:${t.inizio}`, `DTEND;TZID=Europe/Rome:${t.fine}`);
    } else {
      righe.push(`DTSTART;VALUE=DATE:${t.inizio}`);
    }
    // stato anche nel titolo, che ogni app di calendario mostra (change uscite-annullate-chiare)
    const prefisso = e.stato === 'annullata' ? 'Annullata: ' : e.stato === 'rimandata' ? 'Rimandata: ' : '';
    righe.push(`SUMMARY:${esc(prefisso + e.titolo)}`);
    if (e.ritrovo) righe.push(`LOCATION:${esc(e.ritrovo)}`);
    // change pagina-evento-strumenti: il calendario mostra barrata l'uscita annullata; la rimandata è provvisoria
    if (e.stato === 'annullata') righe.push('STATUS:CANCELLED');
    else if (e.stato === 'rimandata') righe.push('STATUS:TENTATIVE');
    righe.push(`DESCRIPTION:${esc(descrizioneEvento(e, pagina))}`, `URL:${pagina}`, 'END:VEVENT');
  }
  righe.push('END:VCALENDAR');
  return righe.map(piega).join('\r\n');
}
