import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Spec aics "Stato AICS delle richieste partecipanti" e "Segnare fatto su AICS", spec registro-direttivo
// "Voci AICS nel registro" (change attivazione-assicurazione-aics). Solo dati inventati.

beforeEach(async () => {
  await svuota();
});

async function richiesta(campi: { stato?: string; tessera?: string; cf?: string | null } = {}) {
  const r = await env.DB.prepare(
    `INSERT INTO richieste (nome, cognome, email, telefono, tessera, privacy, stato, data_nascita, codice_fiscale)
     VALUES ('Laura', 'Bianchi', ?, '3771234567', ?, 1, ?, '1990-01-01', ?) RETURNING id`,
  )
    .bind(
      `r${Math.random()}@esempio.it`,
      campi.tessera ?? 'partecipante',
      campi.stato ?? 'approvata',
      campi.cf === undefined ? 'BNCLRA90A41E715K' : campi.cf,
    )
    .first<{ id: number }>();
  return r?.id ?? 0;
}

const aics = (id: number, azione: string, cookie: string, origin?: string) =>
  chiama(`/api/admin/richieste/${id}/aics`, { method: 'POST', body: { azione }, cookie, origin });

const riga = (id: number) =>
  env.DB.prepare('SELECT aics, aics_da FROM richieste WHERE id = ?')
    .bind(id)
    .first<{ aics: string | null; aics_da: number | null }>();

const registro = async () =>
  (
    await env.DB.prepare('SELECT azione, oggetto, dettaglio FROM registro_direttivo ORDER BY id').all<{
      azione: string;
      oggetto: string;
      dettaglio: string;
    }>()
  ).results;

describe('stato AICS delle richieste', () => {
  it('"Fatto su AICS" salva data e autore, con la voce di registro senza dati anagrafici', async () => {
    const d = await creaDirettivo();
    const id = await richiesta();
    const r = await aics(id, 'fatto', d);
    expect(r.status).toBe(200);
    const dopo = await riga(id);
    expect(dopo?.aics).toMatch(/^\d{4}-\d{2}-\d{2} /);
    const io = await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id');
    expect(dopo?.aics_da).toBe(io);
    expect(await registro()).toEqual([{ azione: 'aics', oggetto: 'Laura Bianchi', dettaglio: 'fatto su AICS' }]);
    expect(JSON.stringify(await registro())).not.toContain('BNCLRA');
  });

  it('"Compila AICS" lascia solo la voce di registro', async () => {
    const d = await creaDirettivo();
    const id = await richiesta();
    expect((await aics(id, 'copiato', d)).status).toBe(200);
    expect((await riga(id))?.aics).toBeNull();
    expect((await registro())[0]?.dettaglio).toBe('dati copiati per AICS');
  });

  it('il segno si può annullare', async () => {
    const d = await creaDirettivo();
    const id = await richiesta();
    await aics(id, 'fatto', d);
    expect((await aics(id, 'annulla', d)).status).toBe(200);
    expect(await riga(id)).toEqual({ aics: null, aics_da: null });
    expect((await registro()).map((v) => v.dettaglio)).toEqual(['fatto su AICS', 'segno AICS annullato']);
  });

  it('l’elenco delle richieste mostra lo stato AICS', async () => {
    const d = await creaDirettivo();
    const id = await richiesta();
    await aics(id, 'fatto', d);
    const elenco = await (await chiama('/api/admin/richieste', { cookie: d })).json<{ id: number; aics: string }[]>();
    expect(elenco.find((x) => x.id === id)?.aics).toBeTruthy();
  });

  it('rifiuta sostenitori, richieste non approvate e senza dati anagrafici', async () => {
    const d = await creaDirettivo();
    expect((await aics(await richiesta({ tessera: 'sostenitore' }), 'fatto', d)).status).toBe(400);
    expect((await aics(await richiesta({ stato: 'nuova' }), 'fatto', d)).status).toBe(400);
    expect((await aics(await richiesta({ cf: null }), 'copiato', d)).status).toBe(400);
    expect((await aics(await richiesta(), 'boh', d)).status).toBe(400);
    expect((await aics(9999, 'fatto', d)).status).toBe(404);
    expect(await registro()).toEqual([]);
  });

  it('un socio senza ruolo direttivo riceve 403 e nulla cambia', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const id = await richiesta();
    expect((await aics(id, 'fatto', s.cookie)).status).toBe(403);
    expect((await riga(id))?.aics).toBeNull();
  });

  it('una chiamata da un altro sito riceve 403', async () => {
    const d = await creaDirettivo();
    const id = await richiesta();
    expect((await aics(id, 'fatto', d, 'https://altro.example')).status).toBe(403);
    expect((await riga(id))?.aics).toBeNull();
  });
});
