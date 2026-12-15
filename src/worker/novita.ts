// Riepilogo "Nuovi eventi" del lunedì (change area-soci-nuove-funzioni, spec iscrizioni-uscite "Riepilogo settimanale
// Nuovi eventi"). Dal giro orario: il lunedì dalle 9 (ora italiana), una sola volta a settimana, accoda un'email per
// ogni socio attivo che l'ha chiesta nel Profilo, nella coda email_conferme già usata dalle conferme. Gli eventi
// elencati restano segnati come annunciati, così il lunedì dopo non tornano. Senza eventi nuovi non parte nulla.

import { funzioneAccesa } from './funzioni';
import { oraRomaInUtc } from './lista-attesa';

export const ORA_NOVITA = 9;
const CHIAVE_ULTIMO = 'novita:ultimo';
/** Eventi annunciati in un giro al massimo; gli altri restano per il lunedì dopo. */
const MAX_EVENTI = 40;

const giornoRoma = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const eLunedi = (giorno: string) => new Date(`${giorno}T12:00:00Z`).getUTCDay() === 1;

/** Accoda il riepilogo se è il momento; restituisce quante email ha accodato. */
export async function accodaNovita(env: Env, adesso = new Date()): Promise<number> {
  const oggi = giornoRoma(adesso);
  if (!eLunedi(oggi) || adesso < oraRomaInUtc(oggi, ORA_NOVITA)) return 0;
  if (!(await funzioneAccesa(env.DB, 'email_novita'))) return 0;
  // una volta sola a settimana, anche se due giri orari si sovrappongono: vince chi scrive per primo la data
  const presa = await env.DB.prepare(
    `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?1, ?2, datetime('now'))
     ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato
     WHERE impostazioni.valore <> excluded.valore`,
  )
    .bind(CHIAVE_ULTIMO, oggi)
    .run();
  if (!presa.meta.changes) return 0;
  const { results: eventi } = await env.DB.prepare(
    `SELECT id, data, titolo, difficolta FROM eventi_pubblicati
     WHERE data >= ? AND stato = '' AND annunciato IS NULL ORDER BY data, ora, id LIMIT ?`,
  )
    .bind(oggi, MAX_EVENTI)
    .all<{ id: number; data: string; titolo: string; difficolta: string | null }>();
  if (!eventi.length) return 0;
  const elenco = JSON.stringify(eventi.map(({ data, titolo, difficolta }) => ({ data, titolo, difficolta })));
  const [accodate] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO email_conferme (tipo, destinatario, dati)
       SELECT 'novita', email, json_object('nome', nome, 'eventi', json(?)) FROM utenti
       WHERE attivo = 1 AND email_novita = 1`,
    ).bind(elenco),
    env.DB.prepare("UPDATE eventi SET annunciato = datetime('now') WHERE id IN (SELECT value FROM json_each(?))").bind(
      JSON.stringify(eventi.map((e) => e.id)),
    ),
  ]);
  return accodate?.meta.changes ?? 0;
}
