import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { SCADUTA_SQL } from '../../src/worker/lista-attesa';
import { svuota } from './utenti';

// Change indici-database: le query più frequenti usano un indice e c'è una sola partita del quiz aperta.

beforeEach(svuota);

async function piano(sql: string): Promise<string> {
  const { results } = await env.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`).all<{ detail: string }>();
  return results.map((r) => r.detail).join(' | ');
}

describe('indici del database', () => {
  it('accesso, iscrizioni del socio, ospiti, sessioni e avvisi usano un indice', async () => {
    expect(await piano("SELECT id FROM utenti WHERE lower(email) = 'a@b.it'")).toContain('utenti_email_minuscola');
    expect(await piano('SELECT id FROM iscrizioni WHERE utente_id = 1')).toContain('iscrizioni_utente');
    expect(
      await piano("SELECT id FROM iscrizioni WHERE utente_id IS NULL AND lower(email_ospite) = 'a@b.it'"),
    ).toContain('iscrizioni_email_ospite');
    expect(await piano('SELECT token FROM sessioni WHERE utente_id = 1')).toContain('sessioni_utente');
    expect(await piano('SELECT id FROM avvisi_email WHERE iscrizione_id = 1')).toContain('avvisi_email_iscrizione');
    expect(await piano("SELECT id FROM richieste WHERE email = 'a@b.it' AND stato = 'nuova'")).toContain(
      'richieste_email',
    );
  });

  // change rifiniture-backend: si cercano a ogni lettura degli eventi
  it('i subentri non confermati in tempo usano il loro indice, per cercarli e per toglierli', async () => {
    for (const sql of [
      `SELECT 1 FROM iscrizioni WHERE ${SCADUTA_SQL} LIMIT 1`,
      `DELETE FROM iscrizioni WHERE ${SCADUTA_SQL}`,
    ])
      expect(await piano(sql)).toContain('iscrizioni_conferma');
  });

  it('una sola partita del quiz aperta', async () => {
    await env.DB.prepare("INSERT INTO quiz_partite (titolo, stato) VALUES ('Prima', 'aperta')").run();
    await expect(
      env.DB.prepare("INSERT INTO quiz_partite (titolo, stato) VALUES ('Seconda', 'aperta')").run(),
    ).rejects.toThrow(/UNIQUE/);
    // le partite chiuse e le bozze non hanno limiti
    await env.DB.prepare(
      "INSERT INTO quiz_partite (titolo, stato) VALUES ('Terza', 'chiusa'), ('Quarta', 'chiusa')",
    ).run();
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM quiz_partite').first<{ n: number }>();
    expect(n?.n).toBe(3);
  });
});
