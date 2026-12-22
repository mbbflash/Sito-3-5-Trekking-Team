import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, richiestaValida, svuota } from './utenti';

// Scenari della change limiti-moduli-pubblici (spec piattaforma-sicurezza "Dimensione delle richieste" e "Contatori per
// rete"). Solo dati inventati.

const enorme = 'a'.repeat(70 * 1024);

beforeEach(svuota);

describe('dimensione delle richieste', () => {
  it('moduli pubblici oltre 64 KB: 413 e niente salvato', async () => {
    for (const [percorso, body] of [
      ['/api/errori', { messaggio: enorme }],
      ['/api/login', { email: enorme, password: 'x' }],
      ['/api/richiesta', richiestaValida({ indirizzo: enorme })],
    ] as const) {
      const r = await chiama(percorso, { method: 'POST', body });
      expect(r.status, percorso).toBe(413);
      expect(await r.json()).toEqual({ errore: 'Quello che hai inviato è troppo grande.' });
    }
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM richieste').first('n')).toBe(0);
  });

  it('modulo di adesione con un file oltre 6 MB: 413', async () => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(richiestaValida())) fd.set(k, String(v));
    fd.set('ricevuta', new File([new Uint8Array(6.5 * 1024 * 1024)], 'r.pdf', { type: 'application/pdf' }));
    const r = await exports.default.fetch(new Request(BASE + '/api/richiesta', { method: 'POST', body: fd }));
    expect(r.status).toBe(413);
  });

  it('il direttivo può salvare più di 64 KB, un socio no', async () => {
    const direttivo = await creaDirettivo();
    const socio = await creaSocio(direttivo, 'socio@esempio.it');
    const grande = { method: 'PUT', body: { chiave: 'quiz', acceso: true, resto: enorme } };
    expect((await chiama('/api/admin/impostazioni/funzioni', { ...grande, cookie: direttivo })).status).not.toBe(413);
    // il permesso si controlla prima di leggere
    expect((await chiama('/api/admin/impostazioni/funzioni', { ...grande, cookie: socio.cookie })).status).toBe(403);
    expect(
      (await chiama('/api/profilo', { method: 'POST', body: { telefono: enorme }, cookie: socio.cookie })).status,
    ).toBe(413);
  });
});

describe('contatori per rete', () => {
  it("dieci domande da indirizzi IPv6 diversi della stessa connessione, l'undicesima riceve 429", async () => {
    const stati: number[] = [];
    for (let i = 1; i <= 11; i++) {
      const r = await chiama('/api/richiesta', {
        method: 'POST',
        // modulo incompleto: si conta comunque, prima di leggerlo
        body: {},
        headers: { 'cf-connecting-ip': `2001:db8:7:7::${i}` },
      });
      stati.push(r.status);
    }
    expect(stati).toEqual([...Array<number>(10).fill(400), 429]);
  });
});
