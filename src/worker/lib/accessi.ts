import type { Condizione } from './batch';
import { b64url } from './firma';
import { casuale } from './password';

// Chiusura degli accessi di una persona (change accessi-chiusi-insieme, spec autenticazione "Chiusura degli accessi"):
// un posto solo per tutte le strade (nuova password, Google tolto, disattivazione, ruolo, email, Profilo), così nessuna
// dimentica un pezzo.

export interface Chiusura {
  /** impronta della sessione che resta aperta (quella di chi sta agendo); senza, si chiudono tutte */
  tranne?: string | undefined;
  /** account Google da togliere: tutti, alcuni per id, o quelli con un'email */
  google?: 'tutti' | number[] | { email: string } | undefined;
  /** annulla gli inviti di primo accesso ancora validi */
  inviti?: boolean;
  /** scollega gli assistenti AI: il controllo del connettore rilegge questa riga a ogni chiamata */
  assistenti?: boolean;
  /** cambia il link del calendario personale, se c'è: quello vecchio smette di funzionare */
  calendario?: boolean;
}

/** Istruzioni da mettere nella stessa batch della modifica che chiude gli accessi. */
export function chiudiAccessi(db: D1Database, uid: number, c: Chiusura): D1PreparedStatement[] {
  const istr = [
    c.tranne === undefined
      ? db.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(uid)
      : db.prepare('DELETE FROM sessioni WHERE utente_id = ? AND token != ?').bind(uid, c.tranne),
  ];
  // senza google_auto = 0 l'accesso successivo ricollegherebbe da solo l'account appena tolto
  const autoSpento = db.prepare('UPDATE utenti SET google_auto = 0 WHERE id = ?').bind(uid);
  if (c.google === 'tutti')
    istr.push(
      db.prepare("DELETE FROM accessi_esterni WHERE utente_id = ? AND provider = 'google'").bind(uid),
      autoSpento,
    );
  else if (Array.isArray(c.google)) {
    if (c.google.length)
      istr.push(
        db
          .prepare(
            "DELETE FROM accessi_esterni WHERE utente_id = ? AND provider = 'google' AND id IN (SELECT value FROM json_each(?))",
          )
          .bind(uid, JSON.stringify(c.google)),
        autoSpento,
      );
  } else if (c.google)
    istr.push(
      db
        .prepare("DELETE FROM accessi_esterni WHERE utente_id = ? AND provider = 'google' AND lower(email) = ?")
        .bind(uid, c.google.email.toLowerCase()),
    );
  if (c.inviti)
    istr.push(
      db
        .prepare(
          "UPDATE inviti SET stato = 'annullato', token_hash = NULL WHERE utente_id = ? AND stato IN ('in_coda', 'inviato')",
        )
        .bind(uid),
    );
  if (c.assistenti)
    istr.push(
      db.prepare('DELETE FROM collegamenti_connettore WHERE utente_id = ?').bind(uid),
      db.prepare("DELETE FROM conferme_connettore WHERE utente_id = ? AND stato = 'attesa'").bind(uid),
    );
  if (c.calendario)
    istr.push(
      db
        .prepare('UPDATE utenti SET calendario_token = ? WHERE id = ? AND calendario_token IS NOT NULL')
        .bind(b64url(casuale(32)), uid),
    );
  return istr;
}

/** L'utente è attivo e la sua password è ancora quella letta prima. */
export const passwordInvariata = (uid: number, hash: string): Condizione => ({
  sql: 'EXISTS (SELECT 1 FROM utenti WHERE id = ? AND attivo = 1 AND hash = ?)',
  valori: [uid, hash],
});

/** Si può ancora entrare con la password: un invito o Google possono aver spento quella temporanea nel frattempo. */
export const passwordAttiva = (uid: number): Condizione => ({
  sql: 'EXISTS (SELECT 1 FROM utenti WHERE id = ? AND ha_password = 1)',
  valori: [uid],
});

/** Il dispositivo da cui si agisce è ancora collegato. */
export const sessioneAperta = (uid: number, impronta: string): Condizione => ({
  sql: 'EXISTS (SELECT 1 FROM sessioni WHERE utente_id = ? AND token = ?)',
  valori: [uid, impronta],
});

/** L'account Google è ancora collegato a questo utente attivo. */
export const googleCollegato = (uid: number, soggetto: string): Condizione => ({
  sql: `EXISTS (SELECT 1 FROM accessi_esterni a JOIN utenti u ON u.id = a.utente_id
        WHERE a.provider = 'google' AND a.soggetto = ? AND u.id = ? AND u.attivo = 1)`,
  valori: [soggetto, uid],
});

/** Chi scrive è ancora nel direttivo e attivo: il controllo in cima alla rotta può essere di un attimo prima. */
export const direttivoAttivo = (uid: number): Condizione => ({
  sql: "EXISTS (SELECT 1 FROM utenti WHERE id = ? AND ruolo = 'direttivo' AND attivo = 1)",
  valori: [uid],
});
