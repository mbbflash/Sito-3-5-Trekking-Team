import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { pulisciRegistro, voceRegistro } from '../../src/worker/registro';
import type { Novita } from '../../src/shared/novita';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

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

const oreFa = (h: number) => new Date(Date.now() - h * 36e5).toISOString().replace('T', ' ').slice(0, 19);

describe('scheda Registro', () => {
  it('mostra le voci dalla più recente con il nome di chi ha modificato, 100 per pagina', async () => {
    const d = await creaDirettivo();
    const id = (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id')) ?? 0;
    await env.DB.batch(Array.from({ length: 101 }, (_, i) => voceRegistro(env.DB, id, 'nota', `Socio ${i + 1}`)));
    const r = await chiama('/api/admin/registro', { cookie: d });
    expect(r.status).toBe(200);
    const p1 = await r.json<{ voci: { oggetto: string; autore: string; azione: string }[]; altre: boolean }>();
    expect(p1.voci).toHaveLength(100);
    expect(p1.altre).toBe(true);
    expect(p1.voci[0]?.oggetto).toBe('Socio 101');
    expect(p1.voci[0]?.autore).toBeTruthy();
    const p2 = await (
      await chiama('/api/admin/registro?pagina=2', { cookie: d })
    ).json<{
      voci: { oggetto: string }[];
      altre: boolean;
    }>();
    expect(p2.voci.map((v) => v.oggetto)).toEqual(['Socio 1']);
    expect(p2.altre).toBe(false);
  });

  it('un socio semplice riceve 403', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    for (const via of ['/api/admin/registro', '/api/admin/novita']) {
      const r = await chiama(via, { cookie: s.cookie });
      expect(r.status).toBe(403);
      expect((await r.json<{ errore: string }>()).errore).toBe('Riservato al direttivo.');
    }
  });
});

describe('novità per la campanella', () => {
  it("riporta iscrizioni con titolo, nome breve e totale, richieste e proposte arrivate dopo l'ultimo controllo", async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const ev = await nuovoEvento({ titolo: 'Pania della Croce', data: traGiorni(10) });
    await env.DB.batch([
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, creato) VALUES (?, ?, ?)').bind(ev, s.id, oreFa(3)),
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(
        ev,
        (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id')) ?? 0,
      ),
      env.DB.prepare(
        "INSERT INTO richieste (nome, cognome, email, privacy) VALUES ('Anna', 'Nuova', 'anna@esempio.it', 1)",
      ),
      env.DB.prepare("INSERT INTO proposte (utente_id, titolo, descrizione) VALUES (?, 'Giro', 'Bello')").bind(s.id),
    ]);
    const r = await chiama(`/api/admin/novita?dal=${encodeURIComponent(oreFa(1))}`, { cookie: d });
    expect(r.status).toBe(200);
    const n = await r.json<Novita>();
    expect(n.adesso).toMatch(/^\d{4}-\d{2}-\d{2} /);
    expect(n.iscrizioni).toHaveLength(1);
    expect(n.iscrizioni[0]?.titolo).toBe('Pania della Croce');
    expect(n.iscrizioni[0]?.totale).toBe(2);
    expect(n.iscrizioni[0]?.nome).toMatch(/^\S+ \S\.$/);
    expect(n.richieste).toBe(1);
    expect(n.proposte).toBe(1);
    expect(JSON.stringify(n)).not.toContain('@');
  });

  it('senza istante valido parte da adesso e non riporta nulla', async () => {
    const d = await creaDirettivo();
    await env.DB.prepare(
      "INSERT INTO richieste (nome, cognome, email, privacy) VALUES ('Anna', 'Nuova', 'anna@esempio.it', 1)",
    ).run();
    const n = await (await chiama('/api/admin/novita?dal=ieri', { cookie: d })).json<Novita>();
    expect(n.richieste).toBe(0);
    expect(n.iscrizioni).toEqual([]);
  });
});
