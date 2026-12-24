import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { archivioDoppio, conArchivio, spostaArchivio } from '../../src/worker/archivio';
import { svuota } from './utenti';

// Scenari dalla spec piattaforma-sicurezza "Archivio dei file nell'Unione Europea" (change archivio-in-ue).

const nuovo = env.FOTO;
const precedente = env.ARCHIVIO_DI_PRIMA;
const nomi = async (b: R2Bucket) => (await b.list()).objects.map((o) => o.key).sort();
const testo = async (o: R2ObjectBody | null) => (o ? o.text() : null);

beforeEach(async () => {
  await svuota();
  for (const b of [nuovo, precedente]) for (const k of await nomi(b)) await b.delete(k);
});

describe('Archivio unico durante il passaggio', () => {
  it('legge dal bucket nuovo e, se il file manca, dal precedente', async () => {
    await precedente.put('foto/a.jpg', 'prima');
    await precedente.put('foto/b.jpg', 'prima');
    await nuovo.put('foto/b.jpg', 'dopo');
    const a = archivioDoppio(nuovo, precedente);
    expect(await testo(await a.get('foto/a.jpg'))).toBe('prima');
    expect(await testo(await a.get('foto/b.jpg'))).toBe('dopo');
    expect((await a.head('foto/a.jpg'))?.size).toBe(5);
    expect(await a.get('foto/manca.jpg')).toBeNull();
  });

  it('scrive solo nel nuovo e cancella da entrambi', async () => {
    await precedente.put('ricevute/r.pdf', 'x');
    await precedente.put('ricevute/s.pdf', 'x');
    const { FOTO } = conArchivio({ ...env, FOTO_PRECEDENTE: precedente });
    await FOTO.put('ricevute/r.pdf', 'y');
    await FOTO.put('ricevute/t.pdf', 'z');
    expect(await nomi(precedente)).toEqual(['ricevute/r.pdf', 'ricevute/s.pdf']);
    expect((await FOTO.list({ prefix: 'ricevute/' })).objects).toHaveLength(2);
    await FOTO.delete(['ricevute/r.pdf', 'ricevute/s.pdf']);
    expect(await nomi(precedente)).toEqual([]);
    expect(await nomi(nuovo)).toEqual(['ricevute/t.pdf']);
  });

  it('senza bucket precedente non cambia nulla', () => {
    const senza = { ...env, FOTO_PRECEDENTE: undefined };
    expect(conArchivio(senza)).toBe(senza);
  });
});

describe('Copia dei file', () => {
  it('copia a gruppi con il tipo del file, non sovrascrive e poi si ferma', async () => {
    for (const n of ['a', 'b', 'c'])
      await precedente.put(`foto/${n}.webp`, `foto ${n}`, { httpMetadata: { contentType: 'image/webp' } });
    await nuovo.put('foto/a.webp', 'già qui');
    expect(await spostaArchivio(env.DB, nuovo, precedente, 1)).toEqual({ copiati: 1, mancanti: 1 });
    expect(await spostaArchivio(env.DB, nuovo, precedente, 1)).toEqual({ copiati: 1, mancanti: 0 });
    expect(await testo(await nuovo.get('foto/a.webp'))).toBe('già qui');
    const c = await nuovo.get('foto/c.webp');
    expect(c?.httpMetadata?.contentType).toBe('image/webp');
    expect(await testo(c)).toBe('foto c');
    expect(await nomi(precedente)).toHaveLength(3);
    // finita la copia il giro orario non rilegge più gli elenchi
    await precedente.put('foto/d.webp', 'tardi');
    expect(await spostaArchivio(env.DB, nuovo, precedente)).toEqual({ copiati: 0, mancanti: 0 });
    expect(await nuovo.head('foto/d.webp')).toBeNull();
  });

  it('un file cancellato durante il passaggio non ricompare', async () => {
    await precedente.put('ricevute/r.pdf', 'x');
    await archivioDoppio(nuovo, precedente).delete('ricevute/r.pdf');
    await spostaArchivio(env.DB, nuovo, precedente);
    expect(await nomi(nuovo)).toEqual([]);
  });
});
