// Registro delle modifiche del direttivo (change strumenti-direttivo, spec registro-direttivo).
// Le rotte che modificano aggiungono la voce nella stessa batch della modifica: o entrambe o nessuna. Gli import
// lunghi (storico presenze, vecchia app, Wrapped) scrivono la voce subito dopo: se la richiesta si interrompe a
// metà la modifica può restare senza voce.
// Mai il testo delle note: solo chi, quando, cosa e su chi o quale uscita.

/** Mesi dopo cui solleciti e voci del registro vengono cancellati dalla pulizia giornaliera. */
export const MESI_REGISTRO = 24;

export type AzioneRegistro =
  | 'tessera'
  | 'nota'
  | 'abituali'
  | 'sollecito'
  | 'conferma'
  | 'nota_iscritto'
  | 'disdetto'
  | 'auto'
  | 'stato_uscita'
  | 'foglio_statistiche'
  | 'importazione'
  /** voce del Log della vecchia app, importata con la sua data (change registro-vecchia-app) */
  | 'vecchia_app'
  /** pagina del sito creata, pubblicata o eliminata (change pagine-modificabili) */
  | 'pagina'
  /** dati copiati per AICS, socio segnato fatto su AICS o segno annullato (change attivazione-assicurazione-aics) */
  | 'aics'
  /** richiesta sui dati personali segnata come gestita: nome del socio e tipo, mai il testo (change area-socio-arricchita) */
  | 'richiesta_dati'
  /** rinnovo della tessera registrato o scartato: nome del socio ed esito (change rinnovo-con-ricevuta) */
  | 'rinnovo'
  /** foto non usata eliminata dal direttivo, con il nome del file (change manutenzione-codice) */
  | 'foto'
  /** iscritto segnato presente o assente nel registro presenze (change registro-presenze) */
  | 'presenza'
  /** "Tutti presenti" o "Presenze a posto" su un'uscita (change registro-presenze) */
  | 'presenze'
  /** badge speciale creato, modificato o eliminato (change livelli-badge-sfide) */
  | 'badge'
  /** badge speciale o punti dati o tolti a un socio: nome del socio, mai il motivo (change livelli-badge-sfide) */
  | 'riconoscimento'
  /** obiettivi del gruppo dell'anno o del mese (change livelli-badge-sfide) */
  | 'obiettivi'
  /** proposta mostrata ai soci, tolta, chiusa o diventata un evento: titolo, mai l'autore (change area-soci-nuove-funzioni) */
  | 'proposta'
  /**
   * accesso di un socio cambiato dal direttivo: nuova password, Google tolto, ruolo Direttivo dato o tolto,
   * disattivazione, email aggiunta, tolta o cambiata, unione di due righe; nome del socio e cosa, mai la password né
   * l'indirizzo (change accessi-robusti e login-robusto)
   */
  | 'account'
  /** ricevuta di donazione o di quota emessa o annullata: numero ed esito, mai codice fiscale né importo (change ricevute-direttivo) */
  | 'ricevuta'
  /** nome paypal.me dell'associazione cambiato o tolto (change login-robusto) */
  | 'paypal';

/** Istruzione che aggiunge una voce al registro, da mettere nella batch della modifica. */
export function voceRegistro(
  db: D1Database,
  autoreId: number,
  azione: AzioneRegistro,
  oggetto: string,
  dettaglio: string | null = null,
): D1PreparedStatement {
  return db
    .prepare('INSERT INTO registro_direttivo (autore_id, azione, oggetto, dettaglio) VALUES (?, ?, ?, ?)')
    .bind(autoreId, azione, oggetto.slice(0, 200), dettaglio === null ? null : dettaglio.slice(0, 200));
}

/** Cancella solleciti e voci del registro più vecchi di MESI_REGISTRO mesi. */
export async function pulisciRegistro(db: D1Database): Promise<{ solleciti: number; registro: number }> {
  const limite = `-${MESI_REGISTRO} months`;
  const [s, r] = await db.batch([
    db.prepare("DELETE FROM solleciti WHERE creato < datetime('now', ?)").bind(limite),
    db.prepare("DELETE FROM registro_direttivo WHERE creato < datetime('now', ?)").bind(limite),
  ]);
  return { solleciti: s?.meta.changes ?? 0, registro: r?.meta.changes ?? 0 };
}
