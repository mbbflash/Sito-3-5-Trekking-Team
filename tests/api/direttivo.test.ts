import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { annoRoma } from '../../src/shared/testo';
import { chiama } from './helpers';
import {
  creaDirettivo,
  creaSocio,
  entra,
  PW_DIRETTIVO,
  nuovoEvento,
  richiestaValida,
  svuota,
  traGiorni,
} from './utenti';

// Scenari dalle spec gestione-direttivo e adesione-soci.

let d = '';
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
});

async function richiesta(email = 'nuovo@esempio.it'): Promise<number> {
  const r = await chiama('/api/richiesta', {
    method: 'POST',
    body: richiestaValida({ nome: 'Luca', cognome: 'Bianchi', email, tessera: 'sostenitore' }),
  });
  expect(r.status).toBe(200);
  const x = await env.DB.prepare('SELECT id FROM richieste WHERE email = ?').bind(email).first<{ id: number }>();
  return x?.id ?? 0;
}

describe('Richieste di adesione', () => {
  it("approvazione: crea il socio con tessera e quota dell'anno e restituisce la password una volta", async () => {
    const id = await richiesta();
    const r = await chiama(`/api/admin/richieste/${id}/approva`, { method: 'POST', cookie: d });
    expect(r.status).toBe(200);
    const b = await r.json<{ ok: boolean; email: string; nome: string; password: string }>();
    expect(b).toMatchObject({ ok: true, email: 'nuovo@esempio.it', nome: 'Luca' });
    const u = await env.DB.prepare('SELECT tessera, quota_anno, cambio_password, ruolo FROM utenti WHERE email = ?')
      .bind('nuovo@esempio.it')
      .first();
    expect(u).toEqual({
      tessera: 'sostenitore',
      quota_anno: annoRoma(),
      cambio_password: 1,
      ruolo: 'socio',
    });
    await entra('nuovo@esempio.it', b.password);
    const lista = await (await chiama('/api/admin/richieste', { cookie: d })).json<{ stato: string }[]>();
    expect(lista[0]?.stato).toBe('approvata');
  });

  describe("a Capodanno vale l'anno italiano, anche se in UTC è ancora il 31 dicembre", () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
    afterEach(() => vi.useRealTimers());

    it.each([
      ['2030-12-31T22:59:00Z', 2030], // 23:59 in Italia
      ['2030-12-31T23:30:00Z', 2031], // 00:30 in Italia
    ])('%s: quota %i per adesione approvata e socio aggiunto a mano', async (ora, anno) => {
      vi.setSystemTime(new Date(ora));
      const cookie = await entra('presidente@esempio.it', PW_DIRETTIVO);
      const id = await richiesta();
      expect((await chiama(`/api/admin/richieste/${id}/approva`, { method: 'POST', cookie })).status).toBe(200);
      await creaSocio(cookie, 'a-mano@esempio.it', { cambia: false });
      const { results } = await env.DB.prepare(
        "SELECT email, quota_anno FROM utenti WHERE email <> 'presidente@esempio.it' ORDER BY email",
      ).all();
      expect(results).toEqual([
        { email: 'a-mano@esempio.it', quota_anno: anno },
        { email: 'nuovo@esempio.it', quota_anno: anno },
      ]);
    });
  });

  it('non approva se esiste già un socio con la stessa email', async () => {
    await creaSocio(d, 'nuovo@esempio.it');
    const id = await richiesta();
    const r = await chiama(`/api/admin/richieste/${id}/approva`, { method: 'POST', cookie: d });
    expect(await r.json()).toEqual({ errore: 'Esiste già un socio con questa email.' });
  });

  it('due richieste con la stessa email approvate insieme: un socio solo e nessun errore 500', async () => {
    const prima = await richiesta();
    const { id: seconda } = (await env.DB.prepare(
      `INSERT INTO richieste (nome, cognome, email, telefono, tessera, privacy)
       SELECT nome, cognome, email, telefono, tessera, privacy FROM richieste WHERE id = ? RETURNING id`,
    )
      .bind(prima)
      .first<{ id: number }>()) ?? { id: 0 };
    const esiti = await Promise.all(
      [prima, seconda].map((id) => chiama(`/api/admin/richieste/${id}/approva`, { method: 'POST', cookie: d })),
    );
    const stati = esiti.map((r) => r.status).sort();
    expect(stati[0]).toBe(200);
    expect([400, 409]).toContain(stati[1]);
    expect(await env.DB.prepare("SELECT COUNT(*) FROM utenti WHERE email = 'nuovo@esempio.it'").first('COUNT(*)')).toBe(
      1,
    );
  });

  it('rifiuta una richiesta', async () => {
    const id = await richiesta();
    await chiama(`/api/admin/richieste/${id}/rifiuta`, { method: 'POST', cookie: d });
    const x = await env.DB.prepare('SELECT stato FROM richieste WHERE id = ?').bind(id).first();
    expect(x).toEqual({ stato: 'rifiutata' });
    expect((await chiama('/api/admin/richieste/999/rifiuta', { method: 'POST', cookie: d })).status).toBe(404);
  });

  // change dati-soci-coerenti: due membri del direttivo con la stessa pagina aperta
  it('una richiesta già decisa non si decide di nuovo', async () => {
    const decidi = (id: number, azione: string) =>
      chiama(`/api/admin/richieste/${id}/${azione}`, { method: 'POST', cookie: d });
    const stato = (id: number) => env.DB.prepare('SELECT stato FROM richieste WHERE id = ?').bind(id).first('stato');
    const si = await richiesta();
    await decidi(si, 'approva');
    expect((await decidi(si, 'rifiuta')).status).toBe(409);
    expect(await stato(si)).toBe('approvata');
    const no = await richiesta('altro@esempio.it');
    const esiti = await Promise.all([decidi(no, 'rifiuta'), decidi(no, 'approva')]);
    expect(esiti.map((r) => r.status).sort()).toEqual([200, 409]);
    const socio = await env.DB.prepare("SELECT 1 FROM utenti WHERE email = 'altro@esempio.it'").first();
    expect(await stato(no)).toBe(socio ? 'approvata' : 'rifiutata');
  });
});

describe('Gestione soci', () => {
  it('elenca i soci senza hash né sale', async () => {
    await creaSocio(d);
    const soci = await (await chiama('/api/admin/soci', { cookie: d })).json<Record<string, unknown>[]>();
    expect(soci).toHaveLength(2);
    expect(soci[0]).not.toHaveProperty('hash');
    expect(soci[0]).not.toHaveProperty('salt');
  });

  it('include metodi e ultimo accesso di ogni socio', async () => {
    await creaSocio(d);
    const soci = await (await chiama('/api/admin/soci', { cookie: d })).json<Record<string, unknown>[]>();
    const io = soci.find((x) => x.email === 'presidente@esempio.it');
    expect(io).toMatchObject({ ha_password: 1, google: 0, ultimo_metodo: 'password' });
    expect(io?.ultimo_accesso).toEqual(expect.any(String));
    const altro = soci.find((x) => x.email !== 'presidente@esempio.it');
    expect(altro).toHaveProperty('ultimo_accesso');
    expect(altro).toHaveProperty('ultimo_metodo');
  });

  it('aggiunta manuale: rifiuta dati mancanti o email doppia', async () => {
    expect((await chiama('/api/admin/soci', { method: 'POST', cookie: d, body: { email: 'x@y.it' } })).status).toBe(
      400,
    );
    const r = await chiama('/api/admin/soci', {
      method: 'POST',
      cookie: d,
      body: { email: 'presidente@esempio.it', nome: 'A', cognome: 'B' },
    });
    expect(await r.json()).toEqual({ errore: 'Esiste già un socio con questa email.' });
  });

  it('modifica tessera, quota, ruolo e disattivazione con chiusura delle sessioni', async () => {
    const s = await creaSocio(d);
    await chiama(`/api/admin/soci/${s.id}`, {
      method: 'POST',
      cookie: d,
      body: { tessera: 'sostenitore', quota_anno: 2027, ruolo: 'direttivo' },
    });
    const u = await env.DB.prepare('SELECT tessera, quota_anno, ruolo FROM utenti WHERE id = ?').bind(s.id).first();
    expect(u).toEqual({ tessera: 'sostenitore', quota_anno: 2027, ruolo: 'direttivo' });
    await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: d, body: { attivo: 0 } });
    expect((await chiama('/api/mie', { cookie: s.cookie })).status).toBe(401);
    // data di disattivazione salvata, tolta alla riattivazione (change soglia-foglio-soci)
    const disattivato = () =>
      env.DB.prepare('SELECT disattivato FROM utenti WHERE id = ?').bind(s.id).first<string | null>('disattivato');
    expect(await disattivato()).not.toBeNull();
    await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: d, body: { attivo: 1 } });
    expect(await disattivato()).toBeNull();
  });

  it('non permette di togliersi il ruolo o disattivarsi', async () => {
    const me = await env.DB.prepare('SELECT id FROM utenti').first<{ id: number }>();
    const r = await chiama(`/api/admin/soci/${me?.id ?? 0}`, { method: 'POST', cookie: d, body: { ruolo: 'socio' } });
    expect(await r.json()).toEqual({ errore: 'Non puoi togliere a te stesso il ruolo o disattivarti.' });
  });

  it('reset password: nuova temporanea, obbligo di cambio, sessioni chiuse', async () => {
    const s = await creaSocio(d);
    const r = await chiama(`/api/admin/soci/${s.id}/reset`, { method: 'POST', cookie: d });
    const b = await r.json<{ password: string }>();
    expect(b.password).toMatch(/^\w{4}-\w{4}-\w{4}$/);
    expect((await chiama('/api/mie', { cookie: s.cookie })).status).toBe(401);
    const nuovo = await entra('socio@esempio.it', b.password);
    expect((await chiama('/api/mie', { cookie: nuovo })).status).toBe(403);
  });
});

describe('Gestione uscite', () => {
  it("crea e modifica un'uscita normalizzando i campi", async () => {
    const base = {
      titolo: 'Monte Prana',
      data: traGiorni(10),
      tipo: 'boh',
      ora: '07:45',
      km: '12.5',
      dislivello: '900',
      posti: '20',
      aperto_non_soci: 1,
      prezzo: '5',
      scadenza: 'domani',
      ore: '5,5',
    };
    expect((await chiama('/api/admin/eventi', { method: 'POST', cookie: d, body: base })).status).toBe(200);
    const e = await env.DB.prepare(
      'SELECT id, tipo, km, dislivello, ore, posti, aperto_non_soci, prezzo, scadenza FROM eventi',
    ).first<{ id: number }>();
    expect(e).toMatchObject({
      tipo: 'escursione',
      km: 12.5,
      dislivello: 900,
      ore: 5.5,
      posti: 20,
      aperto_non_soci: 1,
      prezzo: 5,
      scadenza: null,
    });
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: d,
      body: { ...base, id: e?.id, titolo: 'Monte Prana bis', tipo: 'evento' },
    });
    const e2 = await env.DB.prepare('SELECT titolo, tipo FROM eventi').first();
    expect(e2).toEqual({ titolo: 'Monte Prana bis', tipo: 'evento' });
  });

  it('chiede titolo e data validi', async () => {
    const r = await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: d,
      body: { titolo: 'X', data: '10/12/2026' },
    });
    expect(await r.json()).toEqual({ errore: 'Servono titolo e data.' });
  });

  it("elimina un'uscita con le sue iscrizioni", async () => {
    const id = await nuovoEvento({ titolo: 'Da togliere', data: traGiorni(4) });
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite) VALUES (?, 'X', 'x@x.it')")
      .bind(id)
      .run();
    await chiama(`/api/admin/eventi/${id}`, { method: 'DELETE', cookie: d });
    const n = await env.DB.prepare(
      'SELECT (SELECT COUNT(*) FROM eventi) + (SELECT COUNT(*) FROM iscrizioni) AS n',
    ).first();
    expect(n).toEqual({ n: 0 });
  });

  it('elenca tutte le uscite e gli iscritti con soci e ospiti', async () => {
    const s = await creaSocio(d);
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(4), aperto_non_soci: 1 });
    await chiama(`/api/eventi/${id}/iscrivi`, {
      method: 'POST',
      cookie: s.cookie,
      body: { auto: true, posti_auto: 2 },
    });
    await chiama(`/api/eventi/${id}/ospite`, {
      method: 'POST',
      body: { nome: 'Ospite Uno', email: 'o@x.it', telefono: '1', privacy: true },
    });
    const tutte = await (await chiama('/api/admin/eventi?passate=1', { cookie: d })).json<{ iscritti: number }[]>();
    expect(tutte[0]?.iscritti).toBe(2);
    const iscritti = await (
      await chiama(`/api/admin/eventi/${id}/iscritti`, { cookie: d })
    ).json<{ id: number; nome: string; ospite: number; email: string }[]>();
    // creato ha la precisione del secondo: l'ordine tra iscrizioni dello stesso secondo non è garantito
    const righe = iscritti.map((x) => [x.nome, x.ospite, x.email]).sort((a, b) => Number(a[1]) - Number(b[1]));
    expect(righe).toEqual([
      ['Mario Socio', 0, 'socio@esempio.it'],
      ['Ospite Uno', 1, 'o@x.it'],
    ]);
    const daTogliere = iscritti.find((x) => x.ospite === 1);
    await chiama(`/api/admin/iscrizioni/${daTogliere?.id ?? 0}`, { method: 'DELETE', cookie: d });
    expect(await (await chiama(`/api/admin/eventi/${id}/iscritti`, { cookie: d })).json()).toHaveLength(1);
  });
});

describe('Proposte, avvisi e documenti', () => {
  it('legge ed elimina le proposte con autore e contatti', async () => {
    const s = await creaSocio(d);
    await chiama('/api/proposte', { method: 'POST', cookie: s.cookie, body: { titolo: 'Giro', descrizione: 'Bello' } });
    const p = await (
      await chiama('/api/admin/proposte', { cookie: d })
    ).json<{ id: number; autore: string; email: string }[]>();
    expect(p[0]).toMatchObject({ autore: 'Mario Socio', email: 'socio@esempio.it' });
    await chiama(`/api/admin/proposte/${p[0]?.id ?? 0}`, { method: 'DELETE', cookie: d });
    expect(await (await chiama('/api/admin/proposte', { cookie: d })).json()).toEqual([]);
  });

  it('documenti: solo link https, categoria predefinita Varie', async () => {
    expect(
      (await chiama('/api/admin/documenti', { method: 'POST', cookie: d, body: { titolo: 'X', url: 'http://a.it' } }))
        .status,
    ).toBe(400);
    await chiama('/api/admin/documenti', {
      method: 'POST',
      cookie: d,
      body: { titolo: 'Verbale', url: 'https://a.it/v.pdf' },
    });
    const docs = await (await chiama('/api/documenti', { cookie: d })).json<{ id: number; categoria: string }[]>();
    expect(docs[0]?.categoria).toBe('Varie');
    await chiama(`/api/admin/documenti/${docs[0]?.id ?? 0}`, { method: 'DELETE', cookie: d });
    expect(await (await chiama('/api/documenti', { cookie: d })).json()).toEqual([]);
  });

  it('avvisi: crea ed elimina', async () => {
    expect((await chiama('/api/admin/avvisi', { method: 'POST', cookie: d, body: { titolo: 'X' } })).status).toBe(400);
    await chiama('/api/admin/avvisi', { method: 'POST', cookie: d, body: { titolo: 'Quote', testo: 'Entro marzo' } });
    const a = await (await chiama('/api/avvisi', { cookie: d })).json<{ id: number }[]>();
    await chiama(`/api/admin/avvisi/${a[0]?.id ?? 0}`, { method: 'DELETE', cookie: d });
    expect(await (await chiama('/api/avvisi', { cookie: d })).json()).toEqual([]);
  });
});
