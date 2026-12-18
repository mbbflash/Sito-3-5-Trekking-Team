import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import type { PresenzeOggi } from '../../src/shared/tipi';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota } from './utenti';

// Scenari della change uscita-senza-rete (spec gestione-direttivo "Presenze al ritrovo in Bacheca" e "Nomi delle
// presenze sul dispositivo"; area-soci "Diario scritto senza rete", che riusa la rotta del diario). Solo dati inventati.

const oggi = (): string => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
function giorno(n: number): string {
  const d = new Date(`${oggi()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

let direttivo = '';
let socio = { id: 0, cookie: '' };
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  socio = await creaSocio(direttivo, 'socio-montagna@esempio.it');
});

const iscrivi = (ev: number, utente: number | null, extra: Record<string, string | number> = {}) =>
  env.DB.prepare(
    `INSERT INTO iscrizioni (evento_id, utente_id, nome_ospite, email_ospite${Object.keys(extra)
      .map((k) => `, ${k}`)
      .join('')}) VALUES (?, ?, ?, ?${Object.keys(extra)
      .map(() => ', ?')
      .join('')}) RETURNING id`,
  )
    .bind(
      ev,
      utente,
      utente ? null : 'Gino Ospitato',
      utente ? null : 'gino.ospitato@esempio.it',
      ...Object.values(extra),
    )
    .first<{ id: number }>()
    .then((r) => r?.id ?? 0);

const presenzeOggi = (cookie = direttivo) => chiama('/api/admin/presenze-oggi', { cookie });
const funzione = (acceso: boolean) =>
  chiama('/api/admin/impostazioni/funzioni', {
    method: 'PUT',
    cookie: direttivo,
    body: { chiave: 'uscita_offline', acceso },
  });

describe('presenze al ritrovo', () => {
  it('solo le uscite di oggi, solo iscritti con il posto, solo id, nome e presenza', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania della Croce', data: oggi(), ora: '07:30', ritrovo: 'Piazzale' });
    await nuovoEvento({ titolo: 'Domani', data: giorno(1) });
    const ieri = await nuovoEvento({ titolo: 'Ieri', data: giorno(-1) });
    await iscrivi(ieri, socio.id);
    const io = await iscrivi(ev, socio.id, { nota_direttivo: 'nota riservata' });
    const ospite = await iscrivi(ev, null, { assente: 1 });
    await iscrivi(ev, null, { in_attesa: 1 });
    await iscrivi(ev, null, { disdetto: '2026-01-01 10:00:00' });
    const r = await presenzeOggi();
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('no-store');
    const d = await r.json<PresenzeOggi[]>();
    expect(d).toEqual([
      {
        id: ev,
        titolo: 'Pania della Croce',
        ora: '07:30',
        ritrovo: 'Piazzale',
        iscritti: [
          { id: ospite, nome: 'Gino Ospitato', presente: false },
          { id: io, nome: 'Mario Socio', presente: true },
        ],
        // arrivi in diretta, ancora nessuno (change presenze-in-diretta)
        diretta: { data: oggi(), arrivi: {}, partiti: null },
      },
    ]);
    // nessun contatto o nota nella risposta
    const testo = JSON.stringify(d);
    expect(testo).not.toContain('@');
    expect(testo).not.toContain('nota riservata');
  });

  it('uscite annullate, in bozza o senza iscritti non compaiono', async () => {
    const annullata = await nuovoEvento({ titolo: 'Annullata', data: oggi(), stato: 'annullata' });
    const bozza = await nuovoEvento({ titolo: 'Bozza', data: oggi(), bozza: 1 });
    await nuovoEvento({ titolo: 'Vuota', data: oggi() });
    await iscrivi(annullata, socio.id);
    await iscrivi(bozza, null);
    expect(await (await presenzeOggi()).json()).toEqual([]);
  });

  it('il socio riceve 403', async () => {
    expect((await presenzeOggi(socio.cookie)).status).toBe(403);
  });

  it('a funzione spenta la risposta è vuota', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    await iscrivi(ev, socio.id);
    expect((await funzione(false)).status).toBe(200);
    expect(await (await presenzeOggi()).json()).toEqual([]);
  });

  it('la stessa presenza inviata due volte dalla coda non cambia il risultato né il registro', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    const io = await iscrivi(ev, socio.id);
    const segna = (presente: boolean) =>
      chiama(`/api/admin/iscrizioni/${io}/direttivo`, { method: 'POST', cookie: direttivo, body: { presente } });
    expect((await segna(false)).status).toBe(200);
    expect((await segna(false)).status).toBe(200);
    const d = await (await presenzeOggi()).json<PresenzeOggi[]>();
    expect(d[0]?.iscritti[0]?.presente).toBe(false);
    const voci = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM registro_direttivo WHERE azione = 'presenza'",
    ).first<number>('n');
    expect(voci).toBe(1);
  });
});

describe('diario dalla coda', () => {
  it('la stessa nota inviata due volte resta una sola', async () => {
    const ev = await nuovoEvento({ titolo: 'Pania', data: oggi() });
    await iscrivi(ev, socio.id);
    const scrivi = () =>
      chiama(`/api/mie/${ev}/diario`, { method: 'PUT', cookie: socio.cookie, body: { testo: 'Vista fino al mare' } });
    expect((await scrivi()).status).toBe(200);
    expect((await scrivi()).status).toBe(200);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM diario WHERE evento_id = ?').bind(ev).first<number>('n');
    expect(n).toBe(1);
  });
});
