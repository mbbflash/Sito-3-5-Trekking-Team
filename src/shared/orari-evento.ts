// Orari di un evento nei calendari (spec calendario-ics, change pagina-evento-strumenti): usati dal feed .ics del
// Worker e dal link a Google Calendar della pagina dell'evento, così i due calendari coincidono.

export type Intervallo =
  | { tipo: 'ore'; inizio: string; fine: string } // AAAAMMGGTHHMMSS in ora italiana
  | { tipo: 'giorno'; inizio: string; fine: string }; // AAAAMMGG, fine esclusa (giorno dopo)

const due = (n: number) => String(n).padStart(2, '0');

/**
 * Ora di ritrovo scritta in modi diversi ("8:30", "8.30", "08,30", "8") in "HH:MM", oppure null se non è un'ora
 * del giorno (change date-e-orari).
 */
export function oraValida(v: unknown): string | null {
  const m = /^(\d{1,2})(?:[:.,h](\d{2}))?$/.exec(typeof v === 'string' ? v.trim() : '');
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  return h <= 23 && min <= 59 ? `${due(h)}:${due(min)}` : null;
}

/** Con l'ora: dall'ora di ritrovo a 8 ore dopo, non oltre le 23:59. Senza (o con un'ora non valida): giorno intero. */
export function intervalloEvento(data: string, ora: string | null | undefined): Intervallo {
  const d = data.replace(/-/g, '');
  const valida = oraValida(ora);
  if (valida) {
    const inizio = Number(valida.slice(0, 2)) * 60 + Number(valida.slice(3));
    // fine 8 ore dopo, entro le 23:59; con il ritrovo alle 23:59 la fine è 59 secondi dopo, mai uguale all'inizio
    const fine = Math.min(inizio + 8 * 60, 23 * 60 + 59);
    const hhmm = (t: number) => `${due(Math.floor(t / 60))}${due(t % 60)}`;
    return { tipo: 'ore', inizio: `${d}T${hhmm(inizio)}00`, fine: `${d}T${hhmm(fine)}${fine > inizio ? '00' : '59'}` };
  }
  const dopo = new Date(data + 'T12:00:00Z');
  dopo.setUTCDate(dopo.getUTCDate() + 1);
  return { tipo: 'giorno', inizio: d, fine: dopo.toISOString().slice(0, 10).replace(/-/g, '') };
}
