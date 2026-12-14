// Avatar da escursionista del socio (change area-socio-arricchita, spec area-soci "Avatar da escursionista" e
// "Dove compare l'avatar"). Si salva solo il codice del quiz ricostruito dai valori ammessi, mai il testo ricevuto.

import { avatarNormale } from '../shared/quiz/avatar';

/** Avatar del socio, null se non l'ha scelto. Un errore (colonna non ancora migrata) non blocca /api/me. */
export async function avatarDi(db: D1Database, id: number): Promise<string | null> {
  try {
    const r = await db.prepare('SELECT avatar FROM utenti WHERE id = ?').bind(id).first<{ avatar: string | null }>();
    return r?.avatar ?? null;
  } catch {
    return null;
  }
}

/** Salva l'avatar normalizzato, o null per tornare alle iniziali; restituisce il valore salvato. */
export async function salvaAvatar(db: D1Database, id: number, valore: string | null): Promise<string | null> {
  const avatar = valore === null ? null : avatarNormale(valore);
  await db.prepare('UPDATE utenti SET avatar = ? WHERE id = ?').bind(avatar, id).run();
  return avatar;
}
