import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalle spec iscrizioni-uscite e area-soci.

let socio = '';
let socioId = 0;
let direttivo = '';

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  const s = await creaSocio(direttivo);
  socio = s.cookie;
  socioId = s.id;
});

describe('Iscrizione del socio', () => {
  it('iscrive con auto e posti, limitati a 8', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    const r = await chiama(`/api/eventi/${id}/iscrivi`, {
      method: 'POST',
      cookie: socio,
      body: { auto: true, posti_auto: 20, note: 'ok' },
    });
    expect(r.status).toBe(200);
    const i = await env.DB.prepare('SELECT auto, posti_auto, note FROM iscrizioni WHERE utente_id = ?')
      .bind(socioId)
      .first();
    expect(i).toEqual({ auto: 1, posti_auto: 8, note: 'ok' });
  });

  it('una seconda iscrizione aggiorna i dati invece di duplicare', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio, body: { auto: true, posti_auto: 3 } });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio, body: { auto: false, posti_auto: 3 } });
    const { results } = await env.DB.prepare('SELECT auto, posti_auto FROM iscrizioni').all();
    expect(results).toEqual([{ auto: 0, posti_auto: 0 }]);
  });

  it('rifiuta uscite passate, iscrizioni chiuse e posti esauriti', async () => {
    const passata = await nuovoEvento({ titolo: 'Ieri', data: traGiorni(-1) });
    expect(
      await (await chiama(`/api/eventi/${passata}/iscrivi`, { method: 'POST', cookie: socio, body: {} })).json(),
    ).toEqual({
      errore: 'Uscita già passata.',
    });
    const chiusa = await nuovoEvento({ titolo: 'Chiusa', data: traGiorni(5), scadenza: traGiorni(-1) });
    expect(
      await (await chiama(`/api/eventi/${chiusa}/iscrivi`, { method: 'POST', cookie: socio, body: {} })).json(),
    ).toEqual({
      errore: 'Le iscrizioni sono chiuse.',
    });
    const piena = await nuovoEvento({ titolo: 'Piena', data: traGiorni(5), posti: 1 });
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite) VALUES (?, 'X', 'x@x.it')")
      .bind(piena)
      .run();
    expect(
      await (await chiama(`/api/eventi/${piena}/iscrivi`, { method: 'POST', cookie: socio, body: {} })).json(),
    ).toEqual({
      errore: 'Posti esauriti.',
    });
    expect((await chiama('/api/eventi/9999/iscrivi', { method: 'POST', cookie: socio, body: {} })).status).toBe(404);
  });

  // chi è nel direttivo è anche socio: si iscrive come tutti, con qualunque combinazione di ruoli e quota
  it('anche il direttivo si iscrive, con o senza il ruolo Socio e la quota', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    const dirId = (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<{ id: number }>())?.id;
    await env.DB.prepare('UPDATE utenti SET socio = 0, quota_anno = NULL WHERE id = ?').bind(dirId).run();
    const r = await chiama(`/api/eventi/${id}/iscrivi`, {
      method: 'POST',
      cookie: direttivo,
      body: { auto: true, posti_auto: 3 },
    });
    expect(r.status).toBe(200);
    const mie = await (await chiama('/api/mie', { cookie: direttivo })).json<{ id: number; auto: number }[]>();
    expect(mie).toMatchObject([{ id, auto: 1 }]);
  });

  // change iscrizioni-rifiniture: il socio vede la disdetta e, se si iscrive di nuovo, torna iscritto
  it("chi è stato segnato come disdetto lo vede e iscrivendosi di nuovo torna iscritto, se c'è posto", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1 });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio, body: {} });
    const riga = await env.DB.prepare('SELECT id FROM iscrizioni WHERE utente_id = ?')
      .bind(socioId)
      .first<{ id: number }>();
    await chiama(`/api/admin/iscrizioni/${riga?.id}/direttivo`, {
      method: 'POST',
      cookie: direttivo,
      body: { disdetto: true },
    });
    expect(await (await chiama('/api/mie', { cookie: socio })).json()).toMatchObject([{ id, disdetto: 1 }]);
    // nel frattempo il posto libero va a un altro: la nuova iscrizione trova l'uscita piena
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: altro.cookie, body: {} });
    expect(
      await (await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio, body: {} })).json(),
    ).toEqual({ errore: 'Posti esauriti.' });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: altro.cookie });
    expect((await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio, body: {} })).status).toBe(200);
    expect(await (await chiama('/api/mie', { cookie: socio })).json()).toMatchObject([{ id, disdetto: 0 }]);
  });

  it("annulla l'iscrizione", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio, body: {} });
    const r = await chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: socio });
    expect(r.status).toBe(200);
    expect(await (await chiama('/api/mie', { cookie: socio })).json()).toEqual([]);
  });

  it('le mie uscite elencano le iscrizioni dalla più recente', async () => {
    const a = await nuovoEvento({ titolo: 'Prima', data: traGiorni(3), ora: '08:00', ritrovo: 'Lucca' });
    const b = await nuovoEvento({ titolo: 'Dopo', data: traGiorni(9) });
    await chiama(`/api/eventi/${a}/iscrivi`, { method: 'POST', cookie: socio, body: {} });
    await chiama(`/api/eventi/${b}/iscrivi`, { method: 'POST', cookie: socio, body: {} });
    const mie = await (
      await chiama('/api/mie', { cookie: socio })
    ).json<{ titolo: string; ora: string | null; ritrovo: string | null }[]>();
    expect(mie.map((x) => x.titolo)).toEqual(['Dopo', 'Prima']);
    expect(mie[1]).toMatchObject({ ora: '08:00', ritrovo: 'Lucca' });
  });

  // spec iscrizioni-uscite "Le mie uscite" e "Uscite fatte del socio" (change area-socio-arricchita)
  it('le mie uscite dicono km, dislivello e quali contano come fatte, con la regola del direttivo', async () => {
    const iscrivi = (evento: number, utente: number, confermato = 0) =>
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, confermato) VALUES (?, ?, ?)')
        .bind(evento, utente, confermato)
        .run();
    const pania = await nuovoEvento({
      titolo: 'Pania',
      data: traGiorni(-30),
      tipo: 'escursione',
      difficolta: 'EE',
      km: 14.5,
      dislivello: 1100,
    });
    const senzaKm = await nuovoEvento({ titolo: 'Cena', data: traGiorni(-25), tipo: 'evento' });
    const annullata = await nuovoEvento({ titolo: 'Annullata', data: traGiorni(-20), km: 10, stato: 'annullata' });
    const conConferme = await nuovoEvento({ titolo: 'Confermata', data: traGiorni(-10), km: 8 });
    const futura = await nuovoEvento({ titolo: 'Futura', data: traGiorni(10), km: 9 });
    for (const e of [pania, senzaKm, annullata, conConferme, futura]) await iscrivi(e, socioId);
    // in "Confermata" il direttivo ha confermato un altro socio ma non questo: non conta, come per il direttivo
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    await iscrivi(conConferme, altro.id, 1);
    const mie = await (
      await chiama('/api/mie', { cookie: socio })
    ).json<
      {
        titolo: string;
        tipo: string;
        difficolta: string | null;
        km: number | null;
        dislivello: number | null;
        fatta: number;
      }[]
    >();
    const per = Object.fromEntries(mie.map((x) => [x.titolo, x]));
    expect(per.Pania).toMatchObject({ tipo: 'escursione', difficolta: 'EE', km: 14.5, dislivello: 1100, fatta: 1 });
    expect(per.Cena).toMatchObject({ km: null, dislivello: null, fatta: 1 });
    expect(per.Annullata?.fatta).toBe(0);
    expect(per.Confermata?.fatta).toBe(0);
    expect(per.Futura?.fatta).toBe(0);
    // stesso numero che il direttivo vede accanto al socio nell'elenco iscritti
    const elenco = await (
      await chiama(`/api/admin/eventi/${futura}/iscritti`, { cookie: direttivo })
    ).json<{ utente_id: number | null; uscite_fatte: number }[]>();
    const fatte = mie.filter((x) => x.fatta).length;
    expect(elenco.find((x) => x.utente_id === socioId)?.uscite_fatte).toBe(fatte);
  });
});

describe('Area soci', () => {
  it('aggiorna il telefono dal profilo', async () => {
    await chiama('/api/profilo', { method: 'POST', cookie: socio, body: { telefono: '  3471234567  ' } });
    const u = await env.DB.prepare('SELECT telefono FROM utenti WHERE id = ?').bind(socioId).first();
    expect(u).toEqual({ telefono: '3471234567' });
  });

  it('invia una proposta solo con titolo e descrizione', async () => {
    expect((await chiama('/api/proposte', { method: 'POST', cookie: socio, body: { titolo: 'X' } })).status).toBe(400);
    const r = await chiama('/api/proposte', {
      method: 'POST',
      cookie: socio,
      body: { titolo: 'Monte Croce', descrizione: 'Al tramonto', periodo: 'maggio' },
    });
    expect(r.status).toBe(200);
    const p = await env.DB.prepare('SELECT titolo, periodo FROM proposte').first();
    expect(p).toEqual({ titolo: 'Monte Croce', periodo: 'maggio' });
  });

  it('legge documenti e avvisi', async () => {
    await env.DB.exec(
      "INSERT INTO documenti (titolo, url, categoria) VALUES ('Statuto', 'https://esempio.it/s.pdf', 'Statuto')",
    );
    await env.DB.exec("INSERT INTO avvisi (titolo, testo) VALUES ('Quote', 'Rinnovo entro marzo')");
    const d = await (await chiama('/api/documenti', { cookie: socio })).json<{ titolo: string }[]>();
    const a = await (await chiama('/api/avvisi', { cookie: socio })).json<{ titolo: string }[]>();
    expect(d.map((x) => x.titolo)).toEqual(['Statuto']);
    expect(a.map((x) => x.titolo)).toEqual(['Quote']);
  });

  it('un socio non entra nelle API del direttivo', async () => {
    const r = await chiama('/api/admin/soci', { cookie: socio });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Riservato al direttivo.' });
  });

  it('una rotta sconosciuta risponde 404', async () => {
    expect((await chiama('/api/non-esiste', { cookie: socio })).status).toBe(404);
  });
});
