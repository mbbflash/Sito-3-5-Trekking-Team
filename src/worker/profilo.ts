// Dati facoltativi del Profilo del socio (change area-socio-arricchita, spec area-soci): avatar da escursionista,
// preferenze per le auto, zona di partenza e contatto di emergenza. Sono scelte del socio salvate solo sul sito:
// valgono subito anche con il foglio soci collegato e non vanno mai nei fogli Google (spec privacy "Dati del
// profilo fuori dai Fogli Google"). Li vedono solo il socio stesso e il direttivo.

import { avatarNormale } from '../shared/quiz/avatar';

export interface DatiProfilo {
  avatar: string | null;
  auto_abituale: number;
  posti_abituali: number | null;
  zona_partenza: string | null;
  emergenza_nome: string | null;
  emergenza_telefono: string | null;
  /** email non essenziali (change area-soci-nuove-funzioni) */
  email_promemoria: number;
  email_novita: number;
}

const VUOTO: DatiProfilo = {
  avatar: null,
  auto_abituale: 0,
  posti_abituali: null,
  zona_partenza: null,
  emergenza_nome: null,
  emergenza_telefono: null,
  email_promemoria: 1,
  email_novita: 0,
};

/**
 * Dati del Profilo del socio. Si leggono a parte, fuori dalla sessione: login e sessioni restano come sono e, se
 * le colonne non ci sono ancora (anteprima di una PR prima della migrazione), si risponde con i valori vuoti.
 */
export async function datiProfilo(db: D1Database, id: number): Promise<DatiProfilo> {
  try {
    const r = await db
      .prepare(
        `SELECT avatar, auto_abituale, posti_abituali, zona_partenza, emergenza_nome, emergenza_telefono,
                email_promemoria, email_novita
         FROM utenti WHERE id = ?`,
      )
      .bind(id)
      .first<DatiProfilo>();
    return r ?? { ...VUOTO };
  } catch {
    return { ...VUOTO };
  }
}

/** Salva l'avatar normalizzato, o null per tornare alle iniziali; restituisce il valore salvato. */
export async function salvaAvatar(db: D1Database, id: number, valore: string | null): Promise<string | null> {
  const avatar = valore === null ? null : avatarNormale(valore);
  await db.prepare('UPDATE utenti SET avatar = ? WHERE id = ?').bind(avatar, id).run();
  return avatar;
}

/** Giorni dalla disattivazione dopo cui si cancella il contatto di emergenza (change soglia-foglio-soci). */
export const GIORNI_PRIMA_DI_CANCELLARE = 30;

/** Pulizia giornaliera: il contatto di emergenza di chi non è più attivo da 30 giorni si cancella (spec privacy). */
export async function pulisciProfili(db: D1Database): Promise<{ emergenze: number }> {
  const r = await db
    .prepare(
      // 30 giorni dopo la disattivazione, non subito: una disattivazione sbagliata (foglio letto male) si corregge
      // prima di perdere il contatto (change soglia-foglio-soci); chi non ha la data è disattivato da prima
      `UPDATE utenti SET emergenza_nome = NULL, emergenza_telefono = NULL
       WHERE attivo = 0 AND COALESCE(disattivato, '2000-01-01') < datetime('now', ?)
         AND (emergenza_nome IS NOT NULL OR emergenza_telefono IS NOT NULL)`,
    )
    .bind(`-${GIORNI_PRIMA_DI_CANCELLARE} days`)
    .run();
  return { emergenze: r.meta.changes ?? 0 };
}
