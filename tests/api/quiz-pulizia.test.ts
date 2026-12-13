import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { pulisciRisultatiQuiz } from '../../src/worker/quiz/foglio';
import { svuota } from './utenti';

// Spec privacy, "Cancellazione dei risultati del quiz" (change privacy-senza-terzi). Dati inventati.

async function risultato(nome: string, mesi: number) {
  const p = await env.DB.prepare(
    "INSERT INTO quiz_partite (titolo, stato) VALUES ('Cena', 'chiusa') RETURNING id",
  ).first<{ id: number }>();
  await env.DB.prepare(
    `INSERT INTO quiz_risultati (partita_id, posizione, nome, punti, corrette, risposte, salvato)
     VALUES (?, 1, ?, 100, 5, 5, datetime('now', ?))`,
  )
    .bind(p?.id, nome, `-${mesi} months`)
    .run();
}

beforeEach(svuota);

describe('Cancellazione dei risultati del quiz', () => {
  it('cancella i risultati di 25 mesi fa e tiene quelli della cena scorsa e tutte le partite', async () => {
    await risultato('Volpe', 25);
    await risultato('Camoscio', 12);
    expect(await pulisciRisultatiQuiz(env)).toEqual({ quiz: 1 });
    const nomi = await env.DB.prepare('SELECT nome FROM quiz_risultati').all<{ nome: string }>();
    expect(nomi.results.map((r) => r.nome)).toEqual(['Camoscio']);
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM quiz_partite').first<{ n: number }>())?.n).toBe(2);
  });
});
