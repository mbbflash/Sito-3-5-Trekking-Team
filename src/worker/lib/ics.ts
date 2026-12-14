import { intervalloEvento } from '../../shared/orari-evento';
import type { RigaEvento } from '../../shared/tipi';

/** Feed iCalendar delle uscite, o di una sola (spec calendario-ics). */
export function ics(eventi: RigaEvento[], urlBase: string, nome = 'Tre Quinti Trekking'): string {
  const esc = (s: unknown) =>
    String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  const righe = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tre Quinti Trekking//Calendario//IT',
    `X-WR-CALNAME:${esc(nome)}`,
    'X-WR-TIMEZONE:Europe/Rome',
  ];
  for (const e of eventi) {
    const pagina = `${urlBase}/eventi/${e.id}`;
    righe.push(
      'BEGIN:VEVENT',
      `UID:evento-${e.id}@trequinti`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    );
    const t = intervalloEvento(e.data, e.ora);
    if (t.tipo === 'ore') {
      righe.push(`DTSTART;TZID=Europe/Rome:${t.inizio}`, `DTEND;TZID=Europe/Rome:${t.fine}`);
    } else {
      righe.push(`DTSTART;VALUE=DATE:${t.inizio}`);
    }
    righe.push(`SUMMARY:${esc(e.titolo)}`);
    if (e.ritrovo) righe.push(`LOCATION:${esc(e.ritrovo)}`);
    // change pagina-evento-strumenti: il calendario mostra barrata l'uscita annullata
    if (e.stato === 'annullata') righe.push('STATUS:CANCELLED');
    const desc = [
      e.difficolta && `Difficoltà: ${e.difficolta}`,
      e.km && `${e.km} km`,
      e.dislivello && `${e.dislivello} m D+`,
      e.descrizione,
      pagina,
    ]
      .filter(Boolean)
      .join('\n');
    righe.push(`DESCRIPTION:${esc(desc)}`, `URL:${pagina}`, 'END:VEVENT');
  }
  righe.push('END:VCALENDAR');
  return righe.join('\r\n');
}
