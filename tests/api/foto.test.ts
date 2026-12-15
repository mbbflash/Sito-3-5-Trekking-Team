import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { eliminaFoto, fotoNonUsate, fotoUsate } from '../../src/worker/foto';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota } from './utenti';

// Scenari dalla spec pagine-uscite "Foto dalla cache", "Foto non usate" ed "Eliminazione delle foto non usate"
// (change manutenzione-codice). Le foto di prova sono pochi byte inventati.

const FRA_10_GIORNI = Date.now() + 10 * 864e5;
let direttivo = '';

async function svuotaFoto() {
  const r = await env.FOTO.list({ prefix: 'foto/' });
  for (const o of r.objects) await env.FOTO.delete(o.key);
}
const carica = (nome: string) =>
  env.FOTO.put('foto/' + nome, new Uint8Array([1, 2, 3, 4]), { httpMetadata: { contentType: 'image/jpeg' } });
const blocchi = (url: string) => JSON.stringify([{ tipo: 'foto', url, didascalia: '' }]);

beforeEach(async () => {
  await svuota();
  await svuotaFoto();
  direttivo = await creaDirettivo();
});

describe('Foto non usate', () => {
  it('trova le foto usate in pagine, uscite, bozze e versioni salvate', async () => {
    await nuovoEvento({ titolo: 'Con foto', data: '2026-05-01', pagina: blocchi('/foto/a1.jpg') });
    await nuovoEvento({ titolo: 'Bozza', data: '2026-05-02', pagina_bozza: blocchi('/foto/a2.webp') });
    await env.DB.prepare("INSERT INTO pagine (slug, titolo, pubblicata) VALUES ('prova', 'Prova', ?)")
      .bind(blocchi('/foto/a3.png'))
      .run();
    await env.DB.prepare(
      "INSERT INTO versioni_pagine (tipo, rif, titolo, blocchi) VALUES ('pagina', 'prova', 'Prova', ?)",
    )
      .bind(blocchi('/foto/a4.jpg'))
      .run();
    expect([...(await fotoUsate(env.DB))].sort()).toEqual(['a1.jpg', 'a2.webp', 'a3.png', 'a4.jpg']);
  });

  it('elenca solo le foto non usate e non recenti', async () => {
    await nuovoEvento({ titolo: 'Con foto', data: '2026-05-01', pagina: blocchi('/foto/usata.jpg') });
    await env.DB.prepare("INSERT INTO versioni_pagine (tipo, rif, titolo, blocchi) VALUES ('pagina', 'p', 'P', ?)")
      .bind(blocchi('/foto/in-versione.jpg'))
      .run();
    for (const n of ['usata.jpg', 'in-versione.jpg', 'orfana.jpg']) await carica(n);
    // appena caricate: troppo recenti
    expect((await fotoNonUsate(env.FOTO, env.DB)).foto).toEqual([]);
    const r = await fotoNonUsate(env.FOTO, env.DB, FRA_10_GIORNI);
    expect(r.foto.map((f) => f.nome)).toEqual(['orfana.jpg']);
    expect(r).toMatchObject({ totale: 1, spazio: 4 });
  });

  it('elimina una foto non usata, ma non una recente o tornata in uso', async () => {
    await carica('orfana.jpg');
    await carica('ripresa.jpg');
    expect(await eliminaFoto(env.FOTO, env.DB, 'orfana.jpg', 'https://esempio.it/')).toMatch(/meno di 7 giorni/);
    expect(await eliminaFoto(env.FOTO, env.DB, 'orfana.jpg', 'https://esempio.it/', FRA_10_GIORNI)).toBeNull();
    expect(await env.FOTO.head('foto/orfana.jpg')).toBeNull();
    await nuovoEvento({ titolo: 'Ripresa', data: '2026-05-01', pagina: blocchi('/foto/ripresa.jpg') });
    expect(await eliminaFoto(env.FOTO, env.DB, 'ripresa.jpg', 'https://esempio.it/', FRA_10_GIORNI)).toMatch(/usata/);
    expect(await env.FOTO.head('foto/ripresa.jpg')).not.toBeNull();
    expect(await eliminaFoto(env.FOTO, env.DB, '../segreti.txt', 'https://esempio.it/', FRA_10_GIORNI)).toMatch(
      /non valido/,
    );
  });

  it('le rotte sono solo del direttivo e rifiutano una foto recente', async () => {
    const socio = await creaSocio(direttivo);
    expect((await chiama('/api/admin/foto-non-usate', { cookie: socio.cookie })).status).toBe(403);
    const r = await chiama('/api/admin/foto-non-usate', { cookie: direttivo });
    expect(await r.json()).toEqual({ configurato: true, foto: [], totale: 0, spazio: 0 });
    await carica('nuova.jpg');
    const d = await chiama('/api/admin/foto/nuova.jpg', { method: 'DELETE', cookie: direttivo });
    expect(d.status).toBe(400);
    expect(await env.FOTO.head('foto/nuova.jpg')).not.toBeNull();
  });

  it('con la funzione spenta le rotte rispondono che è spenta', async () => {
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'foto_non_usate', acceso: false },
    });
    expect((await chiama('/api/admin/foto-non-usate', { cookie: direttivo })).status).toBe(403);
  });
});

describe('Foto dalla cache', () => {
  it('la seconda lettura arriva dalla cache con lo stesso contenuto', async () => {
    await carica('in-cache.jpg');
    const prima = await chiama('/foto/in-cache.jpg');
    expect(prima.status).toBe(200);
    expect(new Uint8Array(await prima.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4]));
    // tolta da R2: se risponde ancora, arriva dalla cache
    await env.FOTO.delete('foto/in-cache.jpg');
    await new Promise((r) => setTimeout(r, 50));
    const seconda = await chiama('/foto/in-cache.jpg');
    expect(seconda.status).toBe(200);
    expect(seconda.headers.get('cache-control')).toContain('immutable');
    expect(new Uint8Array(await seconda.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4]));
  });
});
