import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari delle spec gestione-direttivo, solleciti-rinnovo e registro-direttivo (change strumenti-direttivo, gruppo 2).
// Solo dati inventati.

beforeEach(async () => {
  await svuota();
});

interface RigaSocio {
  id: number;
  tessera_preparata: number;
  tessera_consegnata: number;
  nota: string | null;
  scadenza: string | null;
  numero_tessera: string | null;
  sollecito_data: string | null;
  sollecito_canale: string | null;
  sollecito_autore: string | null;
  ritrovo_abituale: string | null;
  passaggio_abituale: number | null;
}

async function elenco(cookie: string): Promise<RigaSocio[]> {
  const r = await chiama('/api/admin/soci', { cookie });
  expect(r.status).toBe(200);
  return r.json<RigaSocio[]>();
}
const registro = () =>
  env.DB.prepare('SELECT azione, oggetto, dettaglio FROM registro_direttivo ORDER BY id').all<{
    azione: string;
    oggetto: string;
    dettaglio: string | null;
  }>();

describe('scheda del socio', () => {
  it('consegnata implica preparata; togliere preparata toglie anche consegnata; tutto nel registro', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const r = await chiama(`/api/admin/soci/${s.id}/scheda`, {
      method: 'POST',
      cookie: d,
      body: { tessera_consegnata: true },
    });
    expect(r.status).toBe(200);
    let riga = (await elenco(d)).find((x) => x.id === s.id);
    expect([riga?.tessera_preparata, riga?.tessera_consegnata]).toEqual([1, 1]);
    await chiama(`/api/admin/soci/${s.id}/scheda`, { method: 'POST', cookie: d, body: { tessera_preparata: false } });
    riga = (await elenco(d)).find((x) => x.id === s.id);
    expect([riga?.tessera_preparata, riga?.tessera_consegnata]).toEqual([0, 0]);
    expect((await registro()).results.map((v) => v.dettaglio)).toEqual(['tessera consegnata', 'tessera da preparare']);
  });

  it('la nota interna si salva, svuotata si cancella, non finisce nel registro e il socio non la vede', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await chiama(`/api/admin/soci/${s.id}/scheda`, {
      method: 'POST',
      cookie: d,
      body: { nota: 'Paga sempre in contanti' },
    });
    expect((await elenco(d)).find((x) => x.id === s.id)?.nota).toBe('Paga sempre in contanti');
    expect(JSON.stringify((await registro()).results)).not.toContain('contanti');
    // il socio non vede la nota da nessuna parte
    for (const p of ['/api/me', '/api/mie-iscrizioni']) {
      const r = await chiama(p, { cookie: s.cookie });
      expect(await r.text()).not.toContain('contanti');
    }
    expect(
      (await chiama(`/api/admin/soci/${s.id}/scheda`, { method: 'POST', cookie: s.cookie, body: {} })).status,
    ).toBe(403);
    await chiama(`/api/admin/soci/${s.id}/scheda`, { method: 'POST', cookie: d, body: { nota: '  ' } });
    expect((await elenco(d)).find((x) => x.id === s.id)?.nota).toBeNull();
  });

  it('ritrovo e passaggio abituali; mai con se stesso', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const altro = await creaSocio(d, 'autista@esempio.it');
    const r = await chiama(`/api/admin/soci/${s.id}/scheda`, {
      method: 'POST',
      cookie: d,
      body: { ritrovo_abituale: 'Lucca stadio', passaggio_abituale: altro.id },
    });
    expect(r.status).toBe(200);
    const riga = (await elenco(d)).find((x) => x.id === s.id);
    expect([riga?.ritrovo_abituale, riga?.passaggio_abituale]).toEqual(['Lucca stadio', altro.id]);
    const no = await chiama(`/api/admin/soci/${s.id}/scheda`, {
      method: 'POST',
      cookie: d,
      body: { passaggio_abituale: s.id },
    });
    expect(no.status).toBe(400);
  });

  it('socio inesistente: 404', async () => {
    const d = await creaDirettivo();
    expect((await chiama('/api/admin/soci/9999/scheda', { method: 'POST', cookie: d, body: {} })).status).toBe(404);
  });
});

describe('solleciti', () => {
  it('registra il sollecito e mostra ultimo sollecito con canale e autore', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    expect(
      (await chiama(`/api/admin/soci/${s.id}/solleciti`, { method: 'POST', cookie: d, body: { canale: 'copia' } }))
        .status,
    ).toBe(400);
    await chiama(`/api/admin/soci/${s.id}/solleciti`, { method: 'POST', cookie: d, body: { canale: 'whatsapp' } });
    await chiama(`/api/admin/soci/${s.id}/solleciti`, { method: 'POST', cookie: d, body: { canale: 'email' } });
    const riga = (await elenco(d)).find((x) => x.id === s.id);
    expect(riga?.sollecito_canale).toBe('email');
    expect(riga?.sollecito_autore).toBe('Anna Direttivo');
    expect(riga?.sollecito_data).toMatch(/^\d{4}-\d{2}-\d{2} /);
  });

  it('sollecito di gruppo: un sollecito email_gruppo per socio, una voce di registro', async () => {
    const d = await creaDirettivo();
    const a = await creaSocio(d, 'a@esempio.it');
    const b = await creaSocio(d, 'b@esempio.it');
    const r = await chiama('/api/admin/solleciti/gruppo', {
      method: 'POST',
      cookie: d,
      body: { ids: [a.id, b.id, b.id, 'x', 99999] },
    });
    expect(await r.json()).toEqual({ ok: true, registrati: 2 });
    expect(await env.DB.prepare("SELECT COUNT(*) n FROM solleciti WHERE canale = 'email_gruppo'").first('n')).toBe(2);
    expect((await registro()).results).toEqual([
      { azione: 'sollecito', oggetto: '2 soci', dettaglio: 'email di gruppo' },
    ]);
  });

  it('sollecito di gruppo con più di 100 soci (limite dei parametri di D1)', async () => {
    const d = await creaDirettivo();
    await env.DB.prepare(
      `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 150)
       INSERT INTO utenti (email, nome, cognome, hash, salt) SELECT 'g' || i || '@esempio.it', 'Socio', 'N' || i, 'x', 'x' FROM n`,
    ).run();
    const { results } = await env.DB.prepare("SELECT id FROM utenti WHERE email LIKE 'g%@esempio.it'").all<{
      id: number;
    }>();
    const r = await chiama('/api/admin/solleciti/gruppo', {
      method: 'POST',
      cookie: d,
      body: { ids: results.map((x) => x.id) },
    });
    expect(await r.json()).toEqual({ ok: true, registrati: 150 });
  });

  it('riservato al direttivo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const r = await chiama('/api/admin/solleciti/gruppo', { method: 'POST', cookie: s.cookie, body: { ids: [s.id] } });
    expect(r.status).toBe(403);
  });
});

describe('curriculum', () => {
  it('conta le uscite passate valide; esclude annullate, coda, disdette e assenti', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const fatta = await nuovoEvento({ titolo: 'Pania', data: traGiorni(-30), km: 12, dislivello: 900, ore: 5 });
    const annullata = await nuovoEvento({ titolo: 'Annullata', data: traGiorni(-20), stato: 'annullata' });
    const coda = await nuovoEvento({ titolo: 'Coda', data: traGiorni(-15) });
    const disdetta = await nuovoEvento({ titolo: 'Disdetta', data: traGiorni(-10) });
    const assente = await nuovoEvento({ titolo: 'Assente', data: traGiorni(-5) });
    const futura = await nuovoEvento({ titolo: 'Futura', data: traGiorni(10) });
    const ins = (ev: number, u: number, extra = '') =>
      env.DB.prepare(
        `INSERT INTO iscrizioni (evento_id, utente_id${extra ? ', ' + extra.split('=')[0] : ''}) VALUES (?, ?${extra ? ', ?' : ''})`,
      )
        .bind(ev, u, ...(extra ? [extra.split('=')[1]] : []))
        .run();
    await ins(fatta, s.id);
    await ins(annullata, s.id);
    await ins(coda, s.id, 'in_attesa=1');
    await ins(disdetta, s.id, 'disdetto=2026-01-01 10:00:00');
    await ins(assente, s.id, 'assente=1');
    await ins(futura, s.id);
    const r = await chiama(`/api/admin/soci/${s.id}/curriculum`, { cookie: d });
    const { uscite, totali } = await r.json<{ uscite: { titolo: string }[]; totali: Record<string, number> }>();
    expect(uscite.map((u) => u.titolo)).toEqual(['Pania']);
    // totali dal database, senza il foglio Wrapped (change wrapped-dal-sito)
    expect(totali).toEqual({ ore: 5, km: 12, disl: 900 });
  });
});
