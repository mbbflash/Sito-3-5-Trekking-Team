// "Porta un amico" (change area-soci-nuove-funzioni, spec porta-un-amico). Il codice del link di un socio collega
// l'iscrizione da ospite o la domanda di adesione a chi ha invitato. Chi invita riceve solo numeri e date di
// approvazione per il badge "Cicerone": mai nomi, email, telefoni o uscite degli amici.

import { ALFABETO_AMICO, LUNGHEZZA_AMICO, codiceAmico } from '../shared/amici';
import type { App } from './app';
import { funzioneAccesa } from './funzioni';
import { json } from './lib/risposte';
import { caratteriCasuali } from './lib/password';

export interface MieiAmici {
  acceso: boolean;
  codice: string | null;
  /** amici diversi (per email) iscritti come ospiti a un'uscita, senza disdette né lista d'attesa */
  venuti: number;
  /** date (AAAA-MM-GG) in cui gli amici sono diventati soci, dalla più vecchia */
  soci: string[];
}

const nuovoCodice = () =>
  // estrazione con rifiuto: ogni carattere ha la stessa probabilità (revisione del 16 dicembre)
  caratteriCasuali(ALFABETO_AMICO, LUNGHEZZA_AMICO);

/** Codice del socio, creato la prima volta; resta sempre lo stesso. */
export async function codiceDelSocio(db: D1Database, id: number): Promise<string | null> {
  for (let tentativo = 0; tentativo < 4; tentativo++) {
    const u = await db
      .prepare('SELECT codice_amico FROM utenti WHERE id = ?')
      .bind(id)
      .first<{ codice_amico: string | null }>();
    if (!u) return null;
    if (u.codice_amico) return u.codice_amico;
    try {
      await db
        .prepare('UPDATE utenti SET codice_amico = ? WHERE id = ? AND codice_amico IS NULL')
        .bind(nuovoCodice(), id)
        .run();
    } catch {
      // codice già usato da un altro socio (indice unico): se ne prova un altro
    }
  }
  return null;
}

/**
 * Socio attivo che possiede il codice, se il codice è valido ed è di un'altra persona rispetto a `email` (chi si
 * iscrive o chiede l'adesione). Un codice sconosciuto vale come nessun codice.
 */
export async function socioDelCodice(db: D1Database, valore: unknown, email: string): Promise<number | null> {
  const codice = codiceAmico(valore);
  if (!codice) return null;
  const u = await db
    .prepare(
      `SELECT u.id FROM utenti u WHERE u.codice_amico = ? AND u.attivo = 1
         AND lower(u.email) <> ?2 AND NOT EXISTS (SELECT 1 FROM email_utenti e WHERE e.utente_id = u.id AND e.email = ?2)`,
    )
    .bind(codice, email.toLowerCase())
    .first<{ id: number }>();
  return u?.id ?? null;
}

/**
 * Collega una domanda di adesione a chi ha invitato: dal codice del link oppure, senza codice, dall'ultima iscrizione
 * da ospite con la stessa email portata da un socio. Così il legame resta anche quando le iscrizioni degli ospiti si
 * cancellano dopo 12 mesi.
 */
export async function collegaRichiesta(
  db: D1Database,
  richiestaId: number,
  email: string,
  valore: unknown,
): Promise<void> {
  const em = email.toLowerCase();
  let amico = await socioDelCodice(db, valore, em);
  if (!amico) {
    const r = await db
      .prepare(
        `SELECT i.amico_di FROM iscrizioni i JOIN utenti u ON u.id = i.amico_di
         WHERE i.utente_id IS NULL AND lower(i.email_ospite) = ? AND lower(u.email) <> ?
           AND i.da_verificare = 0 ORDER BY i.id DESC LIMIT 1`,
      )
      .bind(em, em)
      .first<{ amico_di: number }>();
    amico = r?.amico_di ?? null;
  }
  if (amico) await db.prepare('UPDATE richieste SET amico_di = ? WHERE id = ?').bind(amico, richiestaId).run();
}

/** Rotte del socio collegato, prima della chiusura delle API dei soci. */
export function rotteAmici(app: App): void {
  app.get('/api/mie/amici', async (c) => {
    const vuoto: MieiAmici = { acceso: false, codice: null, venuti: 0, soci: [] };
    if (!(await funzioneAccesa(c.env.DB, 'porta_amico'))) return json(vuoto);
    const id = c.var.io.id;
    const [codice, venuti, soci] = await Promise.all([
      codiceDelSocio(c.env.DB, id),
      c.env.DB.prepare(
        `SELECT COUNT(DISTINCT lower(email_ospite)) AS n FROM iscrizioni
         WHERE amico_di = ? AND utente_id IS NULL AND in_attesa = 0 AND disdetto IS NULL AND da_verificare = 0`,
      )
        .bind(id)
        .first<{ n: number }>(),
      c.env.DB.prepare(
        `SELECT MIN(substr(deciso, 1, 10)) AS giorno FROM richieste
         WHERE amico_di = ? AND stato = 'approvata' AND deciso IS NOT NULL GROUP BY lower(email) ORDER BY giorno`,
      )
        .bind(id)
        .all<{ giorno: string }>(),
    ]);
    return json({
      acceso: true,
      codice,
      venuti: venuti?.n ?? 0,
      soci: soci.results.map((r) => r.giorno),
    } satisfies MieiAmici);
  });
}
