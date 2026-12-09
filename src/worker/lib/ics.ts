import type { RigaEvento } from '../../shared/tipi';

/** Feed iCalendar delle uscite (spec calendario-ics). */
export function ics(eventi: RigaEvento[], urlBase: string): string {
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
    'X-WR-CALNAME:Tre Quinti Trekking',
    'X-WR-TIMEZONE:Europe/Rome',
  ];
  for (const e of eventi) {
    const d = e.data.replace(/-/g, '');
    righe.push(
      'BEGIN:VEVENT',
      `UID:evento-${e.id}@trequinti`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    );
    if (e.ora) {
      const [h = '00', m = '00'] = e.ora.split(':');
      righe.push(`DTSTART;TZID=Europe/Rome:${d}T${h}${m}00`);
      const fine = String(Math.min(23, +h + 8)).padStart(2, '0');
      righe.push(`DTEND;TZID=Europe/Rome:${d}T${fine}${m}00`);
    } else {
      righe.push(`DTSTART;VALUE=DATE:${d}`);
    }
    righe.push(`SUMMARY:${esc(e.titolo)}`);
    if (e.ritrovo) righe.push(`LOCATION:${esc(e.ritrovo)}`);
    const desc = [
      e.difficolta && `Difficoltà: ${e.difficolta}`,
      e.km && `${e.km} km`,
      e.dislivello && `${e.dislivello} m D+`,
      e.descrizione,
      urlBase,
    ]
      .filter(Boolean)
      .join('\n');
    righe.push(`DESCRIPTION:${esc(desc)}`, 'END:VEVENT');
  }
  righe.push('END:VCALENDAR');
  return righe.join('\r\n');
}
