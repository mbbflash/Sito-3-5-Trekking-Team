// Dati di un nuovo socio nel formato del modulo Nuovo socio del portale AICS (change attivazione-assicurazione-aics).
// Funzioni pure: il pannello del direttivo prepara il testo da copiare, il segnalibro lo legge sul portale AICS.

/** Prefisso del testo copiato negli appunti: il segnalibro riconosce così i dati del sito e la versione del formato. */
export const PREFISSO_AICS = 'TQAICS1:';

/** Valori fissi del circolo nel modulo AICS (codici delle voci delle tendine). */
export const QUALIFICA_AICS = 'SO'; // "Socio"
export const ATTIVITA_AICS = 'T0005'; // "TURISMO - Escursionismo turistico - T0005"

export interface DatiAics {
  v: 1;
  cognome: string;
  nome: string;
  sesso: 'M' | 'F';
  /** gg/mm/aaaa */
  nascita: string;
  /** codice catastale del comune o dello stato estero di nascita, dal codice fiscale */
  catastale: string;
  /** sigla della provincia di nascita (EE per l'estero), null se il codice non è in tabella */
  provinciaNascita: string | null;
  cf: string;
  indirizzo: string;
  cap: string;
  provincia: string;
  comune: string;
  email: string;
  cellulare: string;
  qualifica: string;
  attivita: string;
  daStampare: true;
}

export interface DecodificaCf {
  sesso: 'M' | 'F';
  giorno: number;
  mese: number;
  /** anno a due cifre */
  anno: number;
  catastale: string;
}

const OMOCODIA = 'LMNPQRSTUV';
const MESI = 'ABCDEHLMPRST';

/** Sesso, data di nascita (anno a due cifre) e codice catastale da un codice fiscale; null se il formato non va. */
export function decodificaCf(codice: string): DecodificaCf | null {
  const cf = codice.trim().toUpperCase();
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf)) return null;
  // le lettere dell'omocodia stanno al posto delle cifre nelle posizioni numeriche
  const c = [...cf]
    .map((ch, i) =>
      [6, 7, 9, 10, 12, 13, 14].includes(i) && OMOCODIA.includes(ch) ? String(OMOCODIA.indexOf(ch)) : ch,
    )
    .join('');
  const giornoCf = Number(c.slice(9, 11));
  const sesso = giornoCf > 40 ? 'F' : 'M';
  const giorno = sesso === 'F' ? giornoCf - 40 : giornoCf;
  const mese = MESI.indexOf(c.charAt(8)) + 1;
  if (giorno < 1 || giorno > 31) return null;
  return { sesso, giorno, mese, anno: Number(c.slice(6, 8)), catastale: c.slice(11, 15) };
}

/** Sigla di provincia del codice catastale nella tabella (sigla → codici di 4 caratteri attaccati); EE per l'estero. */
export function provinciaDaCatastale(catastale: string, tabella: Record<string, string>): string | null {
  if (catastale.startsWith('Z')) return 'EE';
  for (const [sigla, codici] of Object.entries(tabella)) {
    for (let i = 0; i < codici.length; i += 4) if (codici.slice(i, i + 4) === catastale) return sigla;
  }
  return null;
}

/** Cellulare come lo vuole AICS: solo cifre, senza prefisso italiano; un prefisso estero diventa 00. */
export function cellulareAics(t: string | null | undefined): string {
  const s = (t ?? '').trim();
  let cifre = s.replace(/\D/g, '');
  if (s.startsWith('+') || cifre.startsWith('00')) {
    if (cifre.startsWith('00')) cifre = cifre.slice(2);
    return cifre.startsWith('39') ? cifre.slice(2) : cifre ? '00' + cifre : '';
  }
  // prefisso scritto senza "+": un cellulare italiano ha 10 cifre
  return /^393\d{9}$/.test(cifre) ? cifre.slice(2) : cifre;
}

const due = (n: number) => String(n).padStart(2, '0');

export interface RichiestaPerAics {
  nome: string;
  cognome: string;
  email: string;
  telefono: string | null;
  data_nascita?: string | null;
  indirizzo?: string | null;
  cap?: string | null;
  comune?: string | null;
  provincia?: string | null;
  codice_fiscale?: string | null;
}

export type EsitoAics = { ok: true; dati: DatiAics; avvisi: string[] } | { ok: false; errore: string };

/**
 * Dati per il modulo AICS da una richiesta di adesione. La data di nascita è quella della richiesta; se il codice
 * fiscale dice altro, un avviso la mette a confronto (spec aics, "Controllo della data di nascita").
 */
export function datiAics(r: RichiestaPerAics, tabella: Record<string, string>): EsitoAics {
  const cf = (r.codice_fiscale ?? '').trim().toUpperCase();
  const d = decodificaCf(cf);
  if (!d) return { ok: false, errore: 'Il codice fiscale della richiesta manca o non è valido.' };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(r.data_nascita ?? '');
  if (!m) return { ok: false, errore: 'La data di nascita della richiesta manca.' };
  const [, aaaa, mm, gg] = m as unknown as [string, string, string, string];
  const avvisi: string[] = [];
  if (Number(gg) !== d.giorno || Number(mm) !== d.mese || Number(aaaa.slice(2)) !== d.anno) {
    const secolo = Number(aaaa.slice(0, 2));
    avvisi.push(
      `La data di nascita della richiesta (${gg}/${mm}/${aaaa}) non coincide con quella del codice fiscale ` +
        `(${due(d.giorno)}/${due(d.mese)}/${secolo}${due(d.anno)}).`,
    );
  }
  const provinciaNascita = provinciaDaCatastale(d.catastale, tabella);
  if (!provinciaNascita)
    avvisi.push(
      `Il comune di nascita (codice ${d.catastale}) non è in tabella: provincia e luogo vanno scelti a mano.`,
    );
  return {
    ok: true,
    avvisi,
    dati: {
      v: 1,
      cognome: r.cognome.trim(),
      nome: r.nome.trim(),
      sesso: d.sesso,
      nascita: `${gg}/${mm}/${aaaa}`,
      catastale: d.catastale,
      provinciaNascita,
      cf,
      indirizzo: (r.indirizzo ?? '').trim(),
      cap: (r.cap ?? '').trim(),
      provincia: (r.provincia ?? '').trim().toUpperCase(),
      comune: (r.comune ?? '').trim(),
      email: r.email.trim(),
      cellulare: cellulareAics(r.telefono),
      qualifica: QUALIFICA_AICS,
      attivita: ATTIVITA_AICS,
      daStampare: true,
    },
  };
}

/** Testo da copiare negli appunti. */
export const testoAppuntiAics = (d: DatiAics): string => PREFISSO_AICS + JSON.stringify(d);
