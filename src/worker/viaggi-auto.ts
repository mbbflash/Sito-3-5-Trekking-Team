// Auto salvate delle uscite passate e compagni di viaggio (change area-socio-arricchita, spec iscrizioni-uscite
// "Auto salvate delle uscite passate", "Compagni di viaggio"). Le auto si formano con formaEquipaggi, come
// nell'elenco iscritti del direttivo, e si salvano una sola volta per uscita: solo coppie di soci, mai ospiti.

import { formaEquipaggi, type PersonaAuto } from '../shared/auto';
import { uscitaFatta } from './uscite-fatte';

/** Uscite salvate al massimo per notte: la prima esecuzione recupera anche tutte le uscite vecchie. */
const PER_NOTTE = 500;

interface RigaIscritto extends PersonaAuto {
  evento_id: number;
}

/** Salva le auto delle uscite passate non ancora salvate. Restituisce quante uscite e coppie ha salvato. */
export async function salvaAutoUscite(db: D1Database): Promise<{ uscite: number; coppie: number }> {
  const { results: uscite } = await db
    .prepare(
      `SELECT id FROM eventi WHERE data < date('now') AND stato = '' AND bozza = 0 AND auto_salvate IS NULL
       ORDER BY data, id LIMIT ?`,
    )
    .bind(PER_NOTTE)
    .all<{ id: number }>();
  if (!uscite.length) return { uscite: 0, coppie: 0 };
  // iscritti come nell'elenco del direttivo: non in coda né disdetti, in ordine di iscrizione
  const { results: iscritti } = await db
    .prepare(
      `SELECT i.evento_id, i.id, COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite, '') AS nome, i.utente_id,
              i.auto, i.posti_auto, i.partenza, i.passaggio_id, u.passaggio_abituale
       FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.evento_id IN (SELECT value FROM json_each(?)) AND i.in_attesa = 0 AND i.disdetto IS NULL
       ORDER BY i.evento_id, i.creato, i.id`,
    )
    .bind(JSON.stringify(uscite.map((u) => u.id)))
    .all<RigaIscritto>();
  const coppie: [number, number, number][] = [];
  for (const { id } of uscite) {
    const eq = formaEquipaggi(iscritti.filter((x) => x.evento_id === id));
    for (const a of eq.auto) {
      if (a.autista.utente_id === null) continue;
      for (const p of a.passeggeri)
        if (p.utente_id !== null && p.utente_id !== a.autista.utente_id)
          coppie.push([id, a.autista.utente_id, p.utente_id]);
    }
  }
  // due sole istruzioni, qualunque sia il numero di coppie: il piano gratuito limita le query per esecuzione
  await db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO viaggi_auto (evento_id, autista_id, passeggero_id)
         SELECT value ->> 0, value ->> 1, value ->> 2 FROM json_each(?)`,
      )
      .bind(JSON.stringify(coppie)),
    db
      .prepare("UPDATE eventi SET auto_salvate = datetime('now') WHERE id IN (SELECT value FROM json_each(?))")
      .bind(JSON.stringify(uscite.map((u) => u.id))),
  ]);
  return { uscite: uscite.length, coppie: coppie.length };
}

export interface Compagno {
  /** "Giulia R.", oppure null per chi ha scelto di non comparire o non è più attivo */
  nome: string | null;
  volte: number;
}

/** "Giulia Maria" e "Rossi" diventano "Giulia Maria R.". */
export const nomeCompagno = (nome: string, cognome: string): string => {
  const iniziale = cognome.trim().charAt(0).toUpperCase();
  return iniziale ? `${nome.trim()} ${iniziale}.` : nome.trim();
};

/**
 * Compagni di viaggio del socio: chi è stato nella sua stessa auto (come autista, passeggero o altro passeggero),
 * contato una volta per uscita e solo nelle uscite fatte da entrambi. Al massimo tre, più quanti soci diversi.
 * Con `anno` solo le uscite di quell'anno (change anno-con-tre-quinti).
 */
export async function compagniDi(
  db: D1Database,
  io: number,
  anno?: number,
): Promise<{ compagni: Compagno[]; diversi: number }> {
  const { results } = await db
    .prepare(
      `WITH c AS (
         SELECT v.evento_id, CASE WHEN v.autista_id = ?1 THEN v.passeggero_id ELSE v.autista_id END AS altro
         FROM viaggi_auto v WHERE v.autista_id = ?1 OR v.passeggero_id = ?1
         UNION
         SELECT v1.evento_id, v2.passeggero_id FROM viaggi_auto v1
         JOIN viaggi_auto v2 ON v2.evento_id = v1.evento_id AND v2.autista_id = v1.autista_id AND v2.passeggero_id <> ?1
         WHERE v1.passeggero_id = ?1
       )
       SELECT c.altro, COUNT(DISTINCT c.evento_id) AS volte, MAX(e.data) AS ultima,
              u.nome, u.cognome, u.nascondi_compagni, u.attivo
       FROM c JOIN eventi e ON e.id = c.evento_id JOIN utenti u ON u.id = c.altro
       JOIN iscrizioni i ON i.evento_id = e.id AND i.utente_id = ?1
       JOIN iscrizioni i2 ON i2.evento_id = e.id AND i2.utente_id = c.altro
       WHERE c.altro <> ?1 AND ${uscitaFatta('i', 'e')} AND ${uscitaFatta('i2', 'e')}
         AND (?2 IS NULL OR substr(e.data, 1, 4) = ?2)
       GROUP BY c.altro ORDER BY volte DESC, ultima DESC, c.altro`,
    )
    .bind(io, anno ? String(anno) : null)
    .all<{ volte: number; nome: string; cognome: string; nascondi_compagni: number; attivo: number }>();
  return {
    compagni: results.slice(0, 3).map((r) => ({
      // il nome di chi non vuole comparire o non è più attivo non esce mai dal server
      nome: r.nascondi_compagni || !r.attivo ? null : nomeCompagno(r.nome, r.cognome),
      volte: r.volte,
    })),
    diversi: results.length,
  };
}
