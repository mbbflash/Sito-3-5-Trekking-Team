import { z } from 'zod';
import { romaInUtc } from './apertura';
import { oraValida } from './orari-evento';

// Zod senza il controllo con `new Function` (change trusted-types-osservazione): nel browser la CSP lo vieta già e
// Trusted Types lo segnala come scrittura di script; nel Worker Zod lo salta comunque. Stessa validazione, solo senza JIT.
z.config({ jitless: true });
import { DATA_ISO, testo } from './testo';

// Schemi Zod degli input delle API (in Zod 4 un campo senza .optional() è obbligatorio anche se accetta undefined). Sono volutamente tolleranti come il Worker storico:
// un campo mancante o del tipo sbagliato diventa vuoto e il messaggio d'errore lo dà la rotta.
// I limiti di lunghezza sono quelli di docs/api.md; le password qui non ne hanno: lo controllano le rotte
// (PASSWORD_MASSIMA), così il messaggio d'errore è chiaro.

/** Stringa pulita e tagliata a `max` caratteri; qualunque altro valore diventa ''. */
export const testoZ = (max = 500) =>
  z
    .unknown()
    .optional()
    .transform((v) => testo(v, max));
/** Email pulita, in minuscolo. */
const emailZ = z
  .unknown()
  .optional()
  .transform((v) => testo(v, 200).toLowerCase());
/** Valore vero/falso come lo intende JavaScript (`!!v`). */
const siNoZ = z
  .unknown()
  .optional()
  .transform((v) => Boolean(v));
/** Password: solo stringhe, altrimenti ''. */
const passwordZ = z
  .unknown()
  .optional()
  .transform((v) => (typeof v === 'string' ? v : ''));
/** Numero intero facoltativo come `parseInt`, `null` se vuoto o non numerico. */
const interoZ = z
  .unknown()
  .optional()
  .transform((v) => {
    const n = parseInt(String(v ?? ''), 10);
    return Number.isNaN(n) ? null : n;
  });

/** Corpo JSON di una richiesta: se non è un oggetto vale come oggetto vuoto. */
export const corpoZ = z.record(z.string(), z.unknown()).catch({});

export const ospiteZ = z.object({
  nome: testoZ(160),
  email: emailZ,
  telefono: testoZ(30),
  note: testoZ(500),
  privacy: siNoZ,
  sito: testoZ(),
  attesa: siNoZ,
  /** true = vado direttamente alla partenza (change strumenti-direttivo) */
  partenza: siNoZ,
  /** token del controllo anti-robot di Cloudflare Turnstile (change moduli-anti-robot) */
  'cf-turnstile-response': testoZ(2048),
  /** codice del link "Porta un amico", se l'ospite è arrivato da lì (change area-soci-nuove-funzioni) */
  amico: testoZ(12),
});

export const setupZ = z.object({
  codice: z.unknown().optional(),
  email: emailZ,
  nome: testoZ(80),
  cognome: testoZ(80),
  password: passwordZ,
});

export const loginZ = z.object({ email: emailZ, password: passwordZ });
/** Account Google da togliere insieme (change accessi-chiusi-insieme): id di `google_elenco`, valori strani ignorati. */
const scollegaZ = z.array(z.number().int()).max(20).catch([]);
export const cambioPasswordZ = z.object({
  vecchia: passwordZ,
  nuova: passwordZ,
  scollega: scollegaZ,
  nuovo_calendario: siNoZ,
});
export const esciAltreZ = z.object({ scollega: scollegaZ });
/** Primo accesso dal link dell'email (change email-primo-accesso): token del link e, per la password, la password scelta. */
export const primoAccessoZ = z.object({ token: testoZ(200), password: passwordZ });
export const profiloZ = z.object({ telefono: testoZ(30) });
/** true = non mostrare il mio nome tra i compagni di viaggio degli altri soci (change area-socio-arricchita) */
export const compagniZ = z.object({ nascondi: siNoZ });
/** Voto di gradimento dopo un'uscita (change gradimento-uscite): voto controllato nella rotta, nota di 500 caratteri. */
export const gradimentoZ = z.object({ voto: interoZ, nota: testoZ(500) });
/** Preferenze per le auto del Profilo: posti da 0 a 8, zona al massimo 60 caratteri. */
export const preferenzeZ = z.object({ auto: siNoZ, posti: interoZ, zona: testoZ(60) });
/** Contatto di emergenza: entrambi vuoti = cancella; il nome senza telefono si rifiuta nella rotta. */
export const emergenzaZ = z.object({ nome: testoZ(80), telefono: testoZ(30) });
/** Richiesta sui dati personali: tipo fra quelli previsti (altrimenti '') e testo facoltativo di 1000 caratteri. */
export const richiestaDatiZ = z.object({
  tipo: z
    .unknown()
    .optional()
    .transform((v) => (v === 'cancellazione' || v === 'correzione' || v === 'copia' || v === 'altro' ? v : '')),
  testo: testoZ(1000),
});
/** Avatar del socio: codice del quiz (normalizzato dal server) oppure null per tornare alle iniziali. */
export const avatarZ = z.object({
  avatar: z
    .unknown()
    .optional()
    .transform((v) => (typeof v === 'string' && v.trim() ? v.slice(0, 200) : null)),
});

export const iscrizioneZ = z.object({
  /** true = se l'uscita è piena, mettimi in lista d'attesa (change lista-attesa) */
  attesa: siNoZ,
  auto: siNoZ,
  posti_auto: interoZ,
  note: testoZ(500),
  /** true = vado direttamente alla partenza (change strumenti-direttivo) */
  partenza: siNoZ,
});

export const propostaZ = z.object({ titolo: testoZ(150), periodo: testoZ(100), descrizione: testoZ(3000) });

// change area-soci-nuove-funzioni
/** Voto a un'idea dei soci: true = do il voto, false = lo tolgo. */
export const votoIdeaZ = z.object({ voto: siNoZ });
/** Stato di una proposta deciso dal direttivo; un valore diverso diventa ''. */
export const statoPropostaZ = z.object({
  stato: z
    .unknown()
    .optional()
    .transform((v) => (v === 'nuova' || v === 'pubblicata' || v === 'chiusa' || v === 'realizzata' ? v : '')),
});
/** Email non essenziali scelte dal socio nel Profilo. */
export const emailSocioZ = z.object({ promemoria: siNoZ, novita: siNoZ });
/** Nota del diario di un'uscita, al massimo 500 caratteri; vuota = cancella. */
export const diarioZ = z.object({ testo: testoZ(500) });

export const nuovoSocioZ = z.object({ email: emailZ, nome: testoZ(80), cognome: testoZ(80), telefono: testoZ(30) });

export const modificaSocioZ = z.object({
  tessera: z
    .unknown()
    .optional()
    .transform((v) => (v === 'partecipante' || v === 'sostenitore' ? v : null)),
  ruolo: z
    .unknown()
    .optional()
    .transform((v) => (v === 'socio' || v === 'direttivo' ? v : null)),
  /** `undefined` = campo non inviato, quindi invariato. */
  quota_anno: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : parseInt(String(v), 10) || null)),
  attivo: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : v ? 1 : 0)),
  // ruoli con caselle (change persone-email-ruoli): `undefined` = invariato
  socio: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : !!v)),
  direttivo: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : !!v)),
  volontario: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : !!v)),
});

/** Email di una persona da aggiungere, togliere o rendere principale (change persone-email-ruoli). */
export const emailPersonaZ = z.object({ email: emailZ });
/** Unione di due righe: `altro` è la riga che sparisce. */
export const unisciZ = z.object({ altro: interoZ });
/** Gruppo di righe segnato come "non doppioni" (change doppioni-scartati). */
export const scartaDoppioniZ = z.object({ ids: z.array(interoZ).max(20) });

/** Azione sulla richiesta per il portale AICS (change attivazione-assicurazione-aics); valore sconosciuto = ''. */
export const azioneAicsZ = z.object({
  azione: z
    .unknown()
    .optional()
    .transform((v) => (v === 'copiato' || v === 'fatto' || v === 'annulla' ? v : '')),
});

/** Numero con la virgola o il punto ("12,5"), null se vuoto o non è un numero (change date-e-orari). */
const numeroDecimale = (v: unknown): number | null => {
  if (v === undefined || v === null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.'));
  return Number.isFinite(n) && n !== 0 ? n : null;
};

export const eventoZ = z.object({
  id: z.unknown().optional(),
  titolo: testoZ(150),
  tipo: z
    .unknown()
    .optional()
    .transform((v) => (v === 'evento' ? 'evento' : 'escursione')),
  data: z
    .unknown()
    .optional()
    .transform((v) => (typeof v === 'string' && DATA_ISO.test(v) ? v : '')),
  // "8.30" o "8:30" diventano "08:30"; un'ora non valida non si salva (change date-e-orari)
  ora: z
    .unknown()
    .optional()
    .transform((v) => oraValida(v)),
  ritrovo: testoZ(200),
  difficolta: testoZ(20), // "Medio-Difficile" delle schede tecniche (change uscite-guidate)
  km: z.unknown().optional().transform(numeroDecimale),
  // "1.200" sono milleduecento metri, non uno
  dislivello: z
    .unknown()
    .optional()
    .transform((v) => (v ? parseInt(String(v).replace(/^(\d{1,2})\.(\d{3})$/, '$1$2'), 10) : null)),
  // ore di cammino per il foglio Wrapped (change wrapped-dal-sito): da 0,5 a 48, altrimenti nessuna
  ore: z
    .unknown()
    .optional()
    .transform((v) => {
      const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.'));
      return Number.isFinite(n) && n > 0 && n <= 48 ? Math.round(n * 100) / 100 : null;
    }),
  descrizione: testoZ(3000),
  posti: z
    .unknown()
    .optional()
    .transform((v) => (v ? parseInt(String(v), 10) : null)),
  aperto_non_soci: z
    .unknown()
    .optional()
    .transform((v) => (v ? 1 : 0)),
  lista_attesa: z
    .unknown()
    .optional()
    .transform((v) => (v === 'tutti' || v === 'soci' ? v : 'no')),
  conferma_subentro: z
    .unknown()
    .optional()
    .transform((v) => (v ? 1 : 0)),
  prezzo: z.unknown().optional().transform(numeroDecimale),
  scadenza: z
    .unknown()
    .optional()
    .transform((v) => (typeof v === 'string' && DATA_ISO.test(v) ? v : null)),
  /** change uscite-guidate: 1 = bozza, 0 = pubblicata, assente = invariata (nuova uscita: pubblicata) */
  bozza: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined || v === null ? undefined : v === true || v === 1 || v === '1' ? 1 : 0)),
  /** blocchi della pagina, solo alla creazione dal percorso "Nuova uscita" */
  pagina: z.unknown().optional(),
  /** contatto per il giorno dell'uscita (change giorno-uscita-zaino): assente = invariato, vuoto = cancellato */
  contatto_giorno: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : testo(v, 120) || null)),
  /** partenza, ore e traccia scritte nelle box (change uscita-dalle-box): assente = invariato */
  percorso_dati: z
    .unknown()
    .optional()
    .transform((v) => {
      if (v === undefined || v === null || typeof v !== 'object') return undefined;
      const o = v as Record<string, unknown>;
      const ora = (x: unknown) => (typeof x === 'string' && /^\d{2}:\d{2}$/.test(x) ? x : '');
      const traccia = testo(o.traccia, 500);
      return {
        partenza: testo(o.partenza, 120),
        ora_partenza: ora(o.ora_partenza),
        rientro: ora(o.rientro),
        traccia: /^https?:\/\/\S+$/i.test(traccia) ? traccia : '',
      };
    }),
  /** apertura delle iscrizioni in ora italiana (change avvisami-iscrizioni): assente = invariata, vuota = aperte */
  iscrizioni_dal: z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : romaInUtc(v))),
  /** l'uscita com'era quando il modulo l'ha aperta (change uscite-modificate-bene): assente = nessun controllo */
  letta: z
    .unknown()
    .optional()
    .transform((v) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : undefined)),
});

export const documentoZ = z.object({ titolo: testoZ(200), url: testoZ(500), categoria: testoZ(60) });
export const avvisoZ = z.object({ titolo: testoZ(200), testo: testoZ(4000) });
export const paginaZ = z.object({ blocchi: z.unknown().optional(), pubblicata: siNoZ });

// ----- strumenti del direttivo (change strumenti-direttivo) -----
/** Campo facoltativo: `undefined` = non inviato, quindi invariato. */
const forse = <T>(f: (v: unknown) => T) =>
  z
    .unknown()
    .optional()
    .transform((v) => (v === undefined ? undefined : f(v)));

/** Dati del direttivo sul socio: tessera cartacea, nota interna, ritrovo e passaggio abituali. */
export const schedaSocioZ = z.object({
  tessera_preparata: forse((v) => (v ? 1 : 0)),
  tessera_consegnata: forse((v) => (v ? 1 : 0)),
  nota: forse((v) => testo(v, 1000)),
  ritrovo_abituale: forse((v) => testo(v, 80)),
  passaggio_abituale: forse((v) => {
    const n = parseInt(String(v ?? ''), 10);
    return Number.isNaN(n) || n <= 0 ? null : n;
  }),
});

export const sollecitoZ = z.object({
  canale: z
    .unknown()
    .optional()
    .transform((v) => (v === 'whatsapp' || v === 'telegram' || v === 'email' || v === 'voce' ? v : null)),
});

export const sollecitoGruppoZ = z.object({
  ids: z
    .unknown()
    .optional()
    .transform((v) =>
      Array.isArray(v)
        ? [...new Set(v.map((x) => parseInt(String(x), 10)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 500)
        : [],
    ),
});

/** Stato di un'uscita: '' (normale), rimandata o annullata; null = valore non valido. */
export const statoUscitaZ = z.object({
  stato: z
    .unknown()
    .optional()
    .transform((v) => (v === 'rimandata' || v === 'annullata' ? v : v === '' || v == null ? '' : null)),
});

/** Dati del direttivo su un iscritto: conferma, nota, disdetta, partenza, passaggio solo per l'uscita. */
export const iscrittoDirettivoZ = z.object({
  // registro presenze (change registro-presenze): spento = assente
  presente: forse((v) => (v ? 1 : 0)),
  nota_direttivo: forse((v) => testo(v, 500)),
  disdetto: forse((v) => (v ? 1 : 0)),
  partenza: forse((v) => (v ? 1 : 0)),
  passaggio_id: forse((v) => {
    const n = parseInt(String(v ?? ''), 10);
    return Number.isNaN(n) || n <= 0 ? null : n;
  }),
});

/** Azioni sul registro presenze di un'uscita (change registro-presenze). */
export const presenzeUscitaZ = z.object({
  tutti_presenti: forse((v) => v === true),
  a_posto: forse((v) => v === true),
  // ore di cammino chieste da "Presenze a posto" quando l'uscita non le ha (change wrapped-dal-sito)
  ore: z
    .unknown()
    .optional()
    .transform((v) => {
      const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.'));
      return Number.isFinite(n) && n > 0 && n <= 48 ? Math.round(n * 100) / 100 : null;
    }),
});

/** Ora del tocco dal telefono (millisecondi), `null` se manca o non è un numero: vale l'ora del server. */
const oraToccoZ = z
  .unknown()
  .optional()
  .transform((v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null));

/** Arrivo al ritrovo segnato dal direttivo (change presenze-in-diretta). */
export const arrivoZ = z.object({
  iscrizione: z.unknown().transform((v) => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null)),
  arrivato: z
    .unknown()
    .optional()
    .transform((v) => v === true),
  quando: oraToccoZ,
});

/** "Partiamo" dalla card in diretta (change presenze-in-diretta). */
export const partiamoZ = z.object({ quando: oraToccoZ });

/** Scelte del direttivo sulle differenze del foglio Wrapped (change wrapped-dal-sito). */
export const differenzeWrappedZ = z.object({
  scelte: z
    .array(
      z.object({
        chiave: z.string().max(300),
        azione: z.enum(['porta_sul_sito', 'scrivi_nel_foglio', 'segna_assente', 'aggiorna_evento', 'ignora']),
        socio: z.number().int().positive().nullish(),
      }),
    )
    .max(500)
    .catch([]),
});

/** Importazione dello storico delle presenze (change storico-presenze): link del foglio e scelte del direttivo per i
 * nomi senza un solo socio (chiave del nome -> id del socio, oppure null per saltare). */
export const storicoPresenzeZ = z.object({
  link: testoZ(500),
  scelte: z
    .unknown()
    .optional()
    .transform((v) => {
      const out: Record<string, number | null> = {};
      if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
      for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 2000))
        out[testo(k, 120)] = typeof x === 'number' && Number.isInteger(x) && x > 0 ? x : null;
      return out;
    }),
});

/** Comunicazione del direttivo ai partecipanti inviata dal sito (change comunicazioni-dal-sito). */
export const MAX_OGGETTO_COMUNICAZIONE = 150;
export const MAX_TESTO_COMUNICAZIONE = 5000;
export const comunicazioneZ = z.object({
  oggetto: testoZ(MAX_OGGETTO_COMUNICAZIONE + 1),
  testo: testoZ(MAX_TESTO_COMUNICAZIONE + 1),
  /** l'uscita in programma passa anche ad Annullata o Rimandata con lo stesso invio (change annullamento-che-annulla) */
  // qualunque altro valore vale "non cambiare lo stato" (gli schemi del sito non rifiutano, normalizzano)
  segna: z
    .unknown()
    .optional()
    .transform((v) => (v === 'annullata' || v === 'rimandata' ? v : undefined)),
});
/** Badge speciale del direttivo (change livelli-badge-sfide): icona controllata nella rotta. */
export const badgeSpecialeZ = z.object({ nome: testoZ(40), descrizione: testoZ(200), icona: testoZ(30) });
/** Badge speciale oppure punti a un socio, con il motivo che il socio vedrà. */
export const riconoscimentoZ = z.object({ badge: interoZ, punti: interoZ, motivo: testoZ(200) });
/** Obiettivi del gruppo di un anno: metri dell'anno e presenze dei 12 mesi (null = nessun obiettivo). */
export const obiettiviZ = z.object({
  anno: interoZ,
  obiettivo: interoZ,
  mesi: z
    .unknown()
    .optional()
    .transform((v) =>
      Array.from({ length: 12 }, (_, i) => {
        const n = parseInt(String(Array.isArray(v) ? (v[i] ?? '') : ''), 10);
        return Number.isNaN(n) || n <= 0 ? null : Math.min(n, 100000);
      }),
    ),
});
