// Orari di un evento nei calendari (spec calendario-ics, change pagina-evento-strumenti): usati dal feed .ics del
// Worker e dal link a Google Calendar della pagina dell'evento, così i due calendari coincidono.

export type Intervallo =
  | { tipo: 'ore'; inizio: string; fine: string } // AAAAMMGGTHHMMSS in ora italiana
  | { tipo: 'giorno'; inizio: string; fine: string }; // AAAAMMGG, fine esclusa (giorno dopo)

/** Con l'ora: dall'ora di ritrovo a 8 ore dopo, non oltre le 23. Senza: giorno intero. */
export function intervalloEvento(data: string, ora: string | null | undefined): Intervallo {
  const d = data.replace(/-/g, '');
  if (ora) {
    const [h = '00', m = '00'] = ora.split(':');
    const fine = String(Math.min(23, +h + 8)).padStart(2, '0');
    return { tipo: 'ore', inizio: `${d}T${h.padStart(2, '0')}${m}00`, fine: `${d}T${fine}${m}00` };
  }
  const dopo = new Date(data + 'T12:00:00Z');
  dopo.setUTCDate(dopo.getUTCDate() + 1);
  return { tipo: 'giorno', inizio: d, fine: dopo.toISOString().slice(0, 10).replace(/-/g, '') };
}
