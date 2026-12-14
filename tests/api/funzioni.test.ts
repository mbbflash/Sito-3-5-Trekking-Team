import { beforeEach, describe, expect, it } from 'vitest';
import { FUNZIONI } from '../../src/shared/funzioni';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Interruttori delle funzioni non essenziali (change funzioni-attivabili, spec gestione-direttivo).

type Imp = { funzioni: Record<string, boolean> };
const leggi = async () => (await (await chiama('/api/impostazioni')).json<Imp>()).funzioni;

describe('Funzioni del sito', () => {
  beforeEach(svuota);

  it('senza scelte del direttivo valgono i predefiniti', async () => {
    const f = await leggi();
    for (const x of FUNZIONI) expect(f[x.chiave]).toBe(x.predefinita);
  });

  it('il direttivo spegne e riaccende una funzione, il socio no', async () => {
    const direttivo = await creaDirettivo();
    const socio = await creaSocio(direttivo);
    const corpo = { chiave: 'evento_strumenti', acceso: false };
    const vietato = await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: socio.cookie,
      body: corpo,
    });
    expect(vietato.status).toBe(403);
    const r = await chiama('/api/admin/impostazioni/funzioni', { method: 'PUT', cookie: direttivo, body: corpo });
    expect(r.status).toBe(200);
    expect((await r.json<Imp>()).funzioni.evento_strumenti).toBe(false);
    expect((await leggi()).evento_strumenti).toBe(false);
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { ...corpo, acceso: true },
    });
    expect((await leggi()).evento_strumenti).toBe(true);
  });

  it('rifiuta una funzione che non esiste', async () => {
    const direttivo = await creaDirettivo();
    const r = await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'non_esiste', acceso: true },
    });
    expect(r.status).toBe(400);
  });
});
