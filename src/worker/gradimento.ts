// Gradimento dopo le uscite (change gradimento-uscite, spec iscrizioni-uscite "Gradimento dopo l'uscita",
// statistiche-uscite "Gradimento delle uscite", privacy "Gradimento anonimo"). Il direttivo vede solo medie e note,
// mai chi ha votato; il collegamento al socio si cancella 30 giorni dopo l'uscita.

import { oggiRoma } from '../shared/testo';
import { uscitaFatta } from './uscite-fatte';

/** Giorni dopo l'uscita in cui si può votare. */
export const GIORNI_VOTO = 14;
/** Giorni dopo l'uscita in cui il voto resta collegato al socio. */
export const GIORNI_ANONIMO = 30;

/** "AAAA-MM-GG" spostata di n giorni. */
const sposta = (data: string, n: number) => {
  const d = new Date(data + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export interface DomandaGradimento {
  id: number;
  titolo: string;
  data: string;
}

/** Uscite fatte dal socio tra 1 e 14 giorni fa (ora italiana), non ancora votate. */
export async function domandeAperte(db: D1Database, io: number): Promise<DomandaGradimento[]> {
  const oggi = oggiRoma();
  const { results } = await db
    .prepare(
      `SELECT e.id, e.titolo, e.data FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
       WHERE i.utente_id = ?1 AND e.data < ?2 AND e.data >= ?3 AND ${uscitaFatta()}
         AND NOT EXISTS (SELECT 1 FROM gradimenti g WHERE g.evento_id = e.id AND g.utente_id = ?1)
       ORDER BY e.data DESC, e.id`,
    )
    .bind(io, oggi, sposta(oggi, -GIORNI_VOTO))
    .all<DomandaGradimento>();
  return results;
}

/** Salva o aggiorna il voto. Restituisce un messaggio d'errore, oppure null se è andato. */
export async function vota(
  db: D1Database,
  io: number,
  evento: number,
  voto: number,
  nota: string,
): Promise<string | null> {
  if (!Number.isInteger(voto) || voto < 1 || voto > 5) return 'Scegli un voto da 1 a 5.';
  const oggi = oggiRoma();
  const fatta = await db
    .prepare(
      `SELECT e.data FROM iscrizioni i JOIN eventi_pubblicati e ON e.id = i.evento_id
       WHERE i.utente_id = ? AND e.id = ? AND ${uscitaFatta()}`,
    )
    .bind(io, evento)
    .first<{ data: string }>();
  if (!fatta) return 'Puoi dare un voto solo alle uscite a cui hai partecipato.';
  if (fatta.data >= oggi || fatta.data < sposta(oggi, -GIORNI_VOTO))
    return `Il voto si dà dal giorno dopo l'uscita e per ${GIORNI_VOTO} giorni.`;
  await db
    .prepare(
      `INSERT INTO gradimenti (evento_id, utente_id, voto, nota) VALUES (?, ?, ?, ?)
       ON CONFLICT (evento_id, utente_id) DO UPDATE SET voto = excluded.voto, nota = excluded.nota,
         aggiornato = datetime('now')`,
    )
    .bind(evento, io, voto, nota)
    .run();
  return null;
}

export interface GradimentoUscita {
  id: number;
  titolo: string;
  data: string;
  media: number;
  voti: number;
  note: string[];
}

/** Riepilogo anonimo per il direttivo: uscite degli ultimi 12 mesi con almeno un voto, dalla più recente. */
export async function riepilogoGradimento(db: D1Database): Promise<GradimentoUscita[]> {
  const { results } = await db
    .prepare(
      `SELECT e.id, e.titolo, e.data, ROUND(AVG(g.voto), 1) AS media, COUNT(*) AS voti,
              -- solo i testi, in ordine alfabetico: né chi né quando
              (SELECT json_group_array(n.nota) FROM (SELECT nota FROM gradimenti WHERE evento_id = e.id AND nota <> ''
                 ORDER BY nota) n) AS note
       FROM gradimenti g JOIN eventi e ON e.id = g.evento_id
       WHERE e.data >= date('now', '-12 months')
       GROUP BY e.id ORDER BY e.data DESC, e.id DESC`,
    )
    .all<Omit<GradimentoUscita, 'note'> & { note: string }>();
  return results.map((r) => ({ ...r, note: JSON.parse(r.note) as string[] }));
}

/** Pulizia notturna: toglie il collegamento al socio dai voti delle uscite di più di 30 giorni fa. */
export async function anonimizzaGradimenti(db: D1Database): Promise<{ gradimenti_anonimi: number }> {
  const r = await db
    .prepare(
      `UPDATE gradimenti SET utente_id = NULL WHERE utente_id IS NOT NULL
         AND evento_id IN (SELECT id FROM eventi WHERE data < ?)`,
    )
    .bind(sposta(oggiRoma(), -GIORNI_ANONIMO))
    .run();
  return { gradimenti_anonimi: r.meta.changes };
}
