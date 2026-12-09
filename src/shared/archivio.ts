// Import dell'archivio escursioni del vecchio sito (change import-vecchio-sito).
// Funzioni pure, usate da scripts/importa-archivio.ts e dai test: nessun import, così Node le esegue senza build.

export interface VoceArchivio {
  data: string; // AAAA-MM-GG
  titolo: string;
  foto: string; // nome del file senza estensione in import/vecchio-sito/foto/
  tipo?: 'escursione' | 'evento';
  giorni?: string;
  nota?: string;
}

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

/** Minuscole senza accenti, ogni altro carattere diventa un trattino, massimo 60 caratteri. */
export function riduci(testo: string): string {
  return testo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}

/** Nome della foto in R2 (sotto foto/): vs-<data>-<titolo>.<estensione>. */
export function nomeFoto(v: VoceArchivio, estensione: string): string {
  return `vs-${v.data}-${riduci(v.titolo)}.${estensione.toLowerCase().replace('jpeg', 'jpg')}`;
}

/** "5 settembre 2026", oppure i giorni come scritti nel vecchio sito per le uscite di più giorni. */
export function dataItaliana(v: VoceArchivio): string {
  const [a, m, g] = v.data.split('-').map(Number);
  if (v.giorni) {
    const gg = v.giorni.split('/')[0];
    return `${gg} ${MESI[(m ?? 1) - 1]} ${a}`;
  }
  return `${g} ${MESI[(m ?? 1) - 1]} ${a}`;
}

/** Blocchi della pagina dell'uscita importata (stesso formato salvato dall'editor; il titolo è già in testa alla pagina). */
export function blocchiPagina(v: VoceArchivio, foto: string): unknown[] {
  return [
    { tipo: 'foto', url: `/foto/${foto}`, didascalia: 'Dal nostro archivio' },
    {
      tipo: 'riquadro',
      testo: `${v.tipo === 'evento' ? 'Evento' : 'Escursione'} del ${dataItaliana(v)}, riportata dal vecchio sito.`,
      icona: 'calendario',
      stile: 'info',
    },
  ];
}

const q = (s: string): string => `'${s.replace(/'/g, "''")}'`;

/** Istruzione SQL idempotente: inserisce l'uscita solo se non c'è già una con la stessa data e lo stesso titolo. */
export function sqlVoce(v: VoceArchivio, foto: string): string {
  const pagina = JSON.stringify(blocchiPagina(v, foto));
  return (
    `INSERT INTO eventi (titolo, tipo, data, pagina, pagina_pubblicata) ` +
    `SELECT ${q(v.titolo)}, ${q(v.tipo ?? 'escursione')}, ${q(v.data)}, ${q(pagina)}, 1 ` +
    `WHERE NOT EXISTS (SELECT 1 FROM eventi WHERE data = ${q(v.data)} AND titolo = ${q(v.titolo)});`
  );
}
