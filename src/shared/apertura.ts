// Ora di apertura delle iscrizioni di un'uscita (change avvisami-iscrizioni, spec iscrizioni-uscite "Ora di apertura
// delle iscrizioni"). Nel database è un istante UTC nel formato di SQLite ("2026-12-18 19:00:00"); il direttivo la
// scrive e la legge in ora italiana ("2026-12-18T20:00", campo datetime-local).

const ROMA = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/;
const UTC = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = [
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

// uno solo: crearlo a ogni data costa molto più che usarlo
const PARTI_ROMA = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
});

/** Parti di un istante in ora italiana. */
function partiRoma(d: Date): { a: number; m: number; g: number; h: number; min: number; gs: number } {
  const p = Object.fromEntries(PARTI_ROMA.formatToParts(d).map((x) => [x.type, x.value])) as Record<string, string>;
  const gs = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday ?? '');
  return { a: +(p.year ?? 0), m: +(p.month ?? 0), g: +(p.day ?? 0), h: +(p.hour ?? 0), min: +(p.minute ?? 0), gs };
}

const due = (n: number) => String(n).padStart(2, '0');

/** "2026-12-18T20:00" (ora italiana) → "2026-12-18 19:00:00" (UTC); null se non è una data valida. */
export function romaInUtc(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const m = ROMA.exec(v.trim());
  if (!m) return null;
  const [, giorno, hh, mm] = m;
  const prova = new Date(`${giorno}T${hh}:${mm}:00Z`);
  if (Number.isNaN(prova.getTime())) return null;
  // differenza tra l'ora scritta e quella che Roma mostra per lo stesso istante UTC (1 o 2 ore); la seconda
  // prova sull'istante trovato corregge l'ora sbagliata nelle notti del cambio d'ora (change date-e-orari)
  const scartoA = (t: Date) => {
    const r = partiRoma(t);
    return Date.UTC(r.a, r.m - 1, r.g, r.h, r.min) - t.getTime();
  };
  const primo = scartoA(prova);
  const secondo = scartoA(new Date(prova.getTime() - primo));
  const d = new Date(prova.getTime() - secondo);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

/** "2026-12-18 19:00:00" (UTC) → "2026-12-18T20:00" (ora italiana), per il campo del pannello. */
export function utcInRoma(utc: string | null | undefined): string {
  if (!utc || !UTC.test(utc)) return '';
  const r = partiRoma(new Date(utc.replace(' ', 'T') + 'Z'));
  return `${r.a}-${due(r.m)}-${due(r.g)}T${due(r.h)}:${due(r.min)}`;
}

/** "giovedì 18 dicembre alle 20:00" in ora italiana. */
export function quandoApre(utc: string): string {
  const r = partiRoma(new Date(utc.replace(' ', 'T') + 'Z'));
  return `${GIORNI[r.gs] ?? ''} ${r.g} ${MESI[r.m - 1] ?? ''} alle ${due(r.h)}:${due(r.min)}`;
}

/** Solo l'ora, "20:00", in ora italiana. */
export function oraApertura(utc: string): string {
  const r = partiRoma(new Date(utc.replace(' ', 'T') + 'Z'));
  return `${due(r.h)}:${due(r.min)}`;
}

/** Vero se l'uscita ha un'apertura ancora da venire. */
export function nonAncoraAperte(e: { iscrizioni_dal?: string | null }, adesso: Date = new Date()): boolean {
  if (!e.iscrizioni_dal || !UTC.test(e.iscrizioni_dal)) return false;
  return new Date(e.iscrizioni_dal.replace(' ', 'T') + 'Z').getTime() > adesso.getTime();
}

export const messaggioApertura = (utc: string): string => `Le iscrizioni aprono ${quandoApre(utc)}.`;
