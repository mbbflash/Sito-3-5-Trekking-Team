import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { pulisciRegistro, voceRegistro } from '../../src/worker/registro';
import { creaDirettivo, svuota } from './utenti';

// Spec registro-direttivo e privacy "Cancellazione automatica dei dati scaduti" (change strumenti-direttivo).
// Solo dati inventati.

beforeEach(async () => {
  await svuota();
});

const MESE = 30.5;
const mesiFa = (m: number) => new Date(Date.now() - m * MESE * 864e5).toISOString().replace('T', ' ').slice(0, 19);

describe('registro del direttivo', () => {
  it('scrive chi, cosa e su chi, tagliando i testi lunghi', async () => {
    await creaDirettivo();
    const id = (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id')) ?? 0;
    await env.DB.batch([voceRegistro(env.DB, id, 'nota', 'Mario Rossi', 'x'.repeat(500))]);
    const v = await env.DB.prepare('SELECT autore_id, azione, oggetto, dettaglio FROM registro_direttivo').first<{
      autore_id: number;
      azione: string;
      oggetto: string;
      dettaglio: string;
    }>();
    expect(v?.autore_id).toBe(id);
    expect(v?.azione).toBe('nota');
    expect(v?.oggetto).toBe('Mario Rossi');
    expect(v?.dettaglio).toHaveLength(200);
  });

  it('la pulizia toglie solleciti e voci di più di 24 mesi e tiene le altre', async () => {
    await creaDirettivo();
    const id = (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id')) ?? 0;
    for (const m of [25, 23]) {
      await env.DB.prepare("INSERT INTO solleciti (utente_id, canale, autore_id, creato) VALUES (?, 'voce', ?, ?)")
        .bind(id, id, mesiFa(m))
        .run();
      await env.DB.prepare(
        "INSERT INTO registro_direttivo (autore_id, azione, oggetto, creato) VALUES (?, 'sollecito', 'Socio', ?)",
      )
        .bind(id, mesiFa(m))
        .run();
    }
    expect(await pulisciRegistro(env.DB)).toEqual({ solleciti: 1, registro: 1 });
    expect(await env.DB.prepare('SELECT COUNT(*) n FROM solleciti').first('n')).toBe(1);
    expect(await env.DB.prepare('SELECT COUNT(*) n FROM registro_direttivo').first('n')).toBe(1);
  });
});
