import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { accodaPromemoria } from '../../src/worker/avvisi';
import { emailNovita } from '../../src/worker/lib/email';
import { accodaNovita } from '../../src/worker/novita';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, richiestaValida, svuota, traGiorni } from './utenti';

// Scenari della change area-soci-nuove-funzioni: spec idee-soci, porta-un-amico, area-soci ("Le email che ricevi",
// "Diario delle uscite"), iscrizioni-uscite ("Promemoria secondo la preferenza del socio", "Riepilogo settimanale
// Nuovi eventi"), gestione-direttivo ("Proposte mostrate ai soci") e privacy ("Diario privato"). Solo dati inventati.

let direttivo = '';
let io = { id: 0, cookie: '' };
let altro = { id: 0, cookie: '' };

const spegni = (chiave: string) =>
  env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES (?, '0')").bind(`funzione:${chiave}`).run();

const proposta = async (cookie: string, titolo: string) => {
  const r = await chiama('/api/proposte', {
    method: 'POST',
    cookie,
    body: { titolo, descrizione: 'Percorso ad anello' },
  });
  expect(r.status).toBe(200);
  const p = await env.DB.prepare('SELECT id FROM proposte WHERE titolo = ?').bind(titolo).first<{ id: number }>();
  return p?.id ?? 0;
};
const stato = (id: number, s: string) =>
  chiama(`/api/admin/proposte/${id}/stato`, { method: 'POST', cookie: direttivo, body: { stato: s } });
const vota = (id: number, voto: boolean, cookie = io.cookie) =>
  chiama(`/api/idee/${id}/voto`, { method: 'POST', cookie, body: { voto } });
interface Idee {
  acceso: boolean;
  idee: Record<string, unknown>[];
  mie: { id: number; stato: string; voti: number }[];
}
const idee = async (cookie = io.cookie) => (await chiama('/api/idee', { cookie })).json<Idee>();

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  io = await creaSocio(direttivo, 'socio1@esempio.it');
  altro = await creaSocio(direttivo, 'socio2@esempio.it');
});

describe('Idee dei soci', () => {
  it('una proposta mostrata ai soci arriva senza autore, si vota e si toglie il voto', async () => {
    const id = await proposta(altro.cookie, 'Anello del Procinto');
    expect((await idee()).idee).toEqual([]);
    expect((await stato(id, 'pubblicata')).status).toBe(200);
    const [idea] = (await idee()).idee;
    expect(idea).toMatchObject({ id, titolo: 'Anello del Procinto', voti: 0, votata: 0, mia: 0 });
    expect(Object.keys(idea ?? {})).not.toContain('utente_id');
    expect(JSON.stringify(idea)).not.toMatch(/Mario|socio2|Socio/);
    expect(await (await vota(id, true)).json()).toMatchObject({ voti: 1, votata: true });
    expect(await (await vota(id, true)).json()).toMatchObject({ voti: 1 }); // un voto a testa
    expect(await (await vota(id, false)).json()).toMatchObject({ voti: 0, votata: false });
    const reg = await env.DB.prepare(
      "SELECT oggetto, dettaglio FROM registro_direttivo WHERE azione = 'proposta'",
    ).all();
    expect(reg.results).toEqual([{ oggetto: 'Anello del Procinto', dettaglio: 'mostrata ai soci' }]);
  });

  it('la propria idea, una nuova o una chiusa non si votano', async () => {
    const mia = await proposta(io.cookie, 'Mia idea');
    await stato(mia, 'pubblicata');
    expect((await vota(mia, true)).status).toBe(400);
    expect((await idee()).idee[0]).toMatchObject({ mia: 1 });
    const nuova = await proposta(altro.cookie, 'Nuova');
    expect((await vota(nuova, true)).status).toBe(404);
    await stato(nuova, 'chiusa');
    expect((await vota(nuova, true)).status).toBe(404);
  });

  it('lo stato delle proprie proposte e quelle diventate eventi', async () => {
    const id = await proposta(io.cookie, 'Lago Santo');
    expect((await idee()).mie).toEqual([expect.objectContaining({ id, stato: 'nuova' })]);
    await stato(id, 'realizzata');
    const d = await idee(altro.cookie);
    expect(d.idee).toEqual([expect.objectContaining({ id, stato: 'realizzata' })]);
    expect((await idee()).mie[0]?.stato).toBe('realizzata');
  });

  it('con la funzione spenta niente elenco e niente voti, le proposte restano', async () => {
    const id = await proposta(altro.cookie, 'Forato');
    await stato(id, 'pubblicata');
    await spegni('idee_soci');
    const d = await idee();
    expect(d).toMatchObject({ acceso: false, idee: [] });
    expect((await vota(id, true)).status).toBe(403);
    expect((await idee(altro.cookie)).mie).toHaveLength(1);
  });

  it('il direttivo vede i voti, i soci no chi ha votato; archiviare cancella i voti', async () => {
    const id = await proposta(altro.cookie, 'Pania');
    await stato(id, 'pubblicata');
    await vota(id, true);
    const lista = await (await chiama('/api/admin/proposte', { cookie: direttivo })).json<Record<string, unknown>[]>();
    expect(lista[0]).toMatchObject({ id, voti: 1, stato: 'pubblicata' });
    expect(JSON.stringify(lista)).not.toContain('socio1@');
    expect((await stato(id, 'boh')).status).toBe(400);
    expect((await chiama('/api/idee/1/voto', { method: 'POST', cookie: direttivo, body: {} })).status).toBe(404);
    await chiama(`/api/admin/proposte/${id}`, { method: 'DELETE', cookie: direttivo });
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM voti_idee').first<{ n: number }>())?.n).toBe(0);
  });
});

describe('Le email che ricevi', () => {
  const sera = () => new Date(`${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })}T17:30:00Z`);
  const domani = () => {
    const d = new Date(`${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  };

  it('il profilo parte con promemoria acceso e riepilogo spento, e si salvano', async () => {
    let p = await (await chiama('/api/profilo', { cookie: io.cookie })).json<Record<string, unknown>>();
    expect(p).toMatchObject({ email_promemoria: 1, email_novita: 0 });
    const r = await chiama('/api/profilo/email', {
      method: 'POST',
      cookie: io.cookie,
      body: { promemoria: false, novita: true },
    });
    expect(r.status).toBe(200);
    p = await (await chiama('/api/profilo', { cookie: io.cookie })).json<Record<string, unknown>>();
    expect(p).toMatchObject({ email_promemoria: 0, email_novita: 1 });
  });

  it('chi spegne il promemoria non lo riceve, gli altri iscritti sì', async () => {
    const e = await nuovoEvento({ titolo: 'Monte Forato', data: domani(), ora: '07:30' });
    for (const u of [io, altro])
      await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(e, u.id).run();
    await chiama('/api/profilo/email', {
      method: 'POST',
      cookie: io.cookie,
      body: { promemoria: false, novita: false },
    });
    expect(await accodaPromemoria(env, sera())).toBe(1);
    const righe = await env.DB.prepare(
      "SELECT i.utente_id FROM avvisi_email a JOIN iscrizioni i ON i.id = a.iscrizione_id WHERE a.tipo = 'promemoria'",
    ).all<{ utente_id: number }>();
    expect(righe.results.map((r) => r.utente_id)).toEqual([altro.id]);
  });
});

describe('Riepilogo Nuovi eventi', () => {
  /** Un lunedì futuro alle 10 italiane (8 o 9 UTC) e lo stesso lunedì alle 7. */
  const lunedi = (() => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7));
    return d.toISOString().slice(0, 10);
  })();
  const alle = (ora: string) => new Date(`${lunedi}T${ora}:00Z`);
  const dopo = (giorni: number) =>
    new Date(Date.parse(`${lunedi}T12:00:00Z`) + giorni * 864e5).toISOString().slice(0, 10);

  beforeEach(async () => {
    await chiama('/api/profilo/email', { method: 'POST', cookie: io.cookie, body: { promemoria: true, novita: true } });
  });

  it('una volta a settimana, solo a chi lo chiede e solo con eventi nuovi', async () => {
    await nuovoEvento({ titolo: 'Pania della Croce', data: dopo(5), difficolta: 'EE' });
    await nuovoEvento({ titolo: 'Cena sociale', data: dopo(9) });
    await nuovoEvento({ titolo: 'In bozza', data: dopo(12), bozza: 1 });
    await nuovoEvento({ titolo: 'Annullata', data: dopo(7), stato: 'annullata' });
    expect(await accodaNovita(env, alle('05:00'))).toBe(0); // prima delle 9 italiane
    expect(await accodaNovita(env, new Date(Date.parse(`${lunedi}T10:00:00Z`) + 864e5))).toBe(0); // martedì
    expect(await accodaNovita(env, alle('10:00'))).toBe(1);
    expect(await accodaNovita(env, alle('11:00'))).toBe(0); // stessa settimana
    const riga = await env.DB.prepare("SELECT destinatario, dati FROM email_conferme WHERE tipo = 'novita'").first<{
      destinatario: string;
      dati: string;
    }>();
    expect(riga?.destinatario).toBe('socio1@esempio.it');
    const dati = JSON.parse(riga?.dati ?? '{}') as { eventi: { titolo: string }[] };
    expect(dati.eventi.map((e) => e.titolo)).toEqual(['Pania della Croce', 'Cena sociale']);
    // il lunedì dopo gli stessi eventi non tornano, la bozza pubblicata sì
    await env.DB.prepare("UPDATE eventi SET bozza = 0 WHERE titolo = 'In bozza'").run();
    const settimanaDopo = new Date(Date.parse(`${lunedi}T10:00:00Z`) + 7 * 864e5);
    expect(await accodaNovita(env, settimanaDopo)).toBe(1);
    const ultima = await env.DB.prepare(
      "SELECT dati FROM email_conferme WHERE tipo = 'novita' ORDER BY id DESC",
    ).first<{
      dati: string;
    }>();
    expect((JSON.parse(ultima?.dati ?? '{}') as { eventi: { titolo: string }[] }).eventi.map((e) => e.titolo)).toEqual([
      'In bozza',
    ]);
  });

  it('senza eventi nuovi o con la funzione spenta non parte nulla', async () => {
    expect(await accodaNovita(env, alle('10:00'))).toBe(0);
    await env.DB.exec('DELETE FROM impostazioni');
    await spegni('email_novita');
    await nuovoEvento({ titolo: 'Forato', data: dopo(3) });
    expect(await accodaNovita(env, alle('10:00'))).toBe(0);
  });

  it("l'email elenca gli eventi e dice come spegnerla", () => {
    const m = emailNovita(
      { nome: 'Mario Socio', eventi: [{ data: '2027-01-10', titolo: 'Pania', difficolta: 'EE' }] },
      'https://trequintitrekking.it',
    );
    expect(m.oggetto).toBe('Nuovo evento: Pania');
    expect(m.testo).toContain('Pania (EE)');
    expect(m.testo).toContain('https://trequintitrekking.it/area/profilo');
    expect(m.testo).toContain('Ciao Mario,');
  });
});

describe('Diario delle uscite', () => {
  const scrivi = (evento: number, testo: string, cookie = io.cookie) =>
    chiama(`/api/mie/${evento}/diario`, { method: 'PUT', cookie, body: { testo } });
  const iscrivi = (evento: number, utente = io.id, extra = '') =>
    env.DB.prepare(
      `INSERT INTO iscrizioni (evento_id, utente_id${extra ? ', ' + extra : ''}) VALUES (?, ?${extra ? ', 1' : ''})`,
    )
      .bind(evento, utente)
      .run();

  it('nota per un’uscita fatta, in I miei eventi e nello scarico dei dati, cancellata col testo vuoto', async () => {
    const e = await nuovoEvento({ titolo: 'Procinto', data: traGiorni(-3) });
    await iscrivi(e);
    expect((await scrivi(e, 'Sentiero fangoso, rifare in primavera')).status).toBe(200);
    const mie = await (await chiama('/api/mie', { cookie: io.cookie })).json<{ id: number; diario: string | null }[]>();
    expect(mie[0]?.diario).toBe('Sentiero fangoso, rifare in primavera');
    const dati = await (await chiama('/api/profilo/dati', { cookie: io.cookie })).json<{ diario: unknown[] }>();
    expect(dati.diario).toEqual([
      expect.objectContaining({ titolo: 'Procinto', testo: 'Sentiero fangoso, rifare in primavera' }),
    ]);
    expect(await (await scrivi(e, 'x'.repeat(800))).json()).toMatchObject({ testo: 'x'.repeat(500) });
    await scrivi(e, '');
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM diario').first<{ n: number }>())?.n).toBe(0);
  });

  it('niente nota per un’uscita futura, senza iscrizione o in lista d’attesa', async () => {
    const futura = await nuovoEvento({ titolo: 'Futura', data: traGiorni(5) });
    await iscrivi(futura);
    expect((await scrivi(futura, 'presto')).status).toBe(400);
    const altrui = await nuovoEvento({ titolo: 'Altrui', data: traGiorni(-2) });
    await iscrivi(altrui, altro.id);
    expect((await scrivi(altrui, 'non mia')).status).toBe(404);
    const coda = await nuovoEvento({ titolo: 'Coda', data: traGiorni(-2) });
    await iscrivi(coda, io.id, 'in_attesa');
    expect((await scrivi(coda, 'in coda')).status).toBe(404);
    await spegni('diario');
    expect((await scrivi(futura, 'spento')).status).toBe(403);
  });

  it('il direttivo non vede il diario negli iscritti', async () => {
    const e = await nuovoEvento({ titolo: 'Pania', data: traGiorni(-1) });
    await iscrivi(e);
    await scrivi(e, 'Nota segreta del socio');
    const r = await chiama(`/api/admin/eventi/${e}/iscritti`, { cookie: direttivo });
    expect(await r.text()).not.toContain('Nota segreta');
  });
});

describe('Porta un amico', () => {
  const amici = async (cookie = io.cookie) =>
    (await chiama('/api/mie/amici', { cookie })).json<{
      acceso: boolean;
      codice: string;
      venuti: number;
      soci: string[];
    }>();
  const ospite = (evento: number, email: string, amico?: string) =>
    chiama(`/api/eventi/${evento}/ospite`, {
      method: 'POST',
      body: { nome: 'Amica Prova', email, privacy: true, amico },
    });

  it('il codice è stabile e non contiene dati del socio', async () => {
    const a = await amici();
    expect(a.codice).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect((await amici()).codice).toBe(a.codice);
    expect((await amici(altro.cookie)).codice).not.toBe(a.codice);
  });

  it('ospite dal link, poi adesione da un altro telefono con la stessa email: conteggi senza nomi', async () => {
    const { codice } = await amici();
    const e = await nuovoEvento({ titolo: 'Aperta', data: traGiorni(4), aperto_non_soci: 1 });
    expect((await ospite(e, 'amica@esempio.it', codice.toLowerCase())).status).toBe(200);
    expect((await ospite(e, 'sconosciuta@esempio.it', 'ZZZZZZZZ')).status).toBe(200); // codice inventato
    let a = await amici();
    expect(a).toMatchObject({ venuti: 1, soci: [] });
    const r = await chiama('/api/richiesta', { method: 'POST', body: richiestaValida({ email: 'amica@esempio.it' }) });
    expect(r.status).toBe(200);
    const ric = await env.DB.prepare('SELECT id, amico_di FROM richieste').first<{ id: number; amico_di: number }>();
    expect(ric?.amico_di).toBe(io.id);
    await env.DB.prepare("UPDATE richieste SET stato = 'approvata', deciso = datetime('now') WHERE id = ?")
      .bind(ric?.id)
      .run();
    a = await amici();
    expect(a.venuti).toBe(1);
    expect(a.soci).toHaveLength(1);
    expect(JSON.stringify(a)).not.toMatch(/amica|Amica|Rossi/);
  });

  it('la domanda con la stessa email di chi invita non conta', async () => {
    const { codice } = await amici();
    const r = await chiama('/api/richiesta', {
      method: 'POST',
      body: richiestaValida({ email: 'socio1@esempio.it', amico: codice }),
    });
    expect(r.status).toBe(200);
    expect(
      (await env.DB.prepare('SELECT amico_di FROM richieste').first<{ amico_di: number | null }>())?.amico_di,
    ).toBeNull();
  });

  it('con la funzione spenta non c’è link', async () => {
    await spegni('porta_amico');
    expect(await amici()).toMatchObject({ acceso: false, codice: null });
  });
});
