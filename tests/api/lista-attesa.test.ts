import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { limiteConferma, oraRomaInUtc, scadiConferme } from '../../src/worker/lista-attesa';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalla change lista-attesa (delta spec iscrizioni-uscite, gestione-direttivo, sito-pubblico).

let direttivo = '';
const soci: { id: number; cookie: string }[] = [];

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  soci.length = 0;
  for (const n of [1, 2, 3, 4]) soci.push(await creaSocio(direttivo, `socio${n}@esempio.it`));
});

function socio(k: number): { id: number; cookie: string } {
  const s = soci[k];
  if (!s) throw new Error(`socio ${k} mancante`);
  return s;
}
const iscrivi = (k: number, id: number, attesa = true) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio(k).cookie, body: { attesa } });
const annulla = (k: number, id: number) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: socio(k).cookie });
const stato = async (id: number) =>
  (
    await env.DB.prepare(
      'SELECT utente_id, in_attesa, subentrato IS NOT NULL AS sub, conferma_entro IS NOT NULL AS conf FROM iscrizioni WHERE evento_id = ? ORDER BY id',
    )
      .bind(id)
      .all()
  ).results;

describe("Lista d'attesa per uscita", () => {
  it('di default è disattivata: a uscita piena resta "Posti esauriti." anche chiedendo l\'attesa', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1 });
    expect((await iscrivi(0, id)).status).toBe(200);
    const r = await iscrivi(1, id);
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ errore: 'Posti esauriti.' });
  });

  it('senza la richiesta di attesa la risposta resta "Posti esauriti."', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'tutti' });
    await iscrivi(0, id);
    expect(await (await iscrivi(1, id, false)).json()).toEqual({ errore: 'Posti esauriti.' });
  });

  it('a uscita piena il socio entra in coda con la sua posizione, senza contare tra gli iscritti', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    expect(await (await iscrivi(1, id)).json()).toEqual({ ok: true, in_attesa: true, posizione: 1 });
    expect(await (await iscrivi(2, id)).json()).toEqual({ ok: true, in_attesa: true, posizione: 2 });
    // una nuova chiamata aggiorna le note senza cambiare posizione
    expect(await (await iscrivi(1, id)).json()).toEqual({ ok: true, in_attesa: true, posizione: 1 });
    const ev = (await (await chiama('/api/eventi')).json<{ iscritti: number; in_attesa: number }[]>())[0];
    expect(ev).toMatchObject({ iscritti: 1, in_attesa: 2, lista_attesa: 'soci' });
  });

  // change dati-soci-coerenti: succede dal connettore per assistenti AI
  it('chi è in coda e risulta disdetto non occupa più una posizione', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'soci' });
    for (const k of [0, 1, 2]) await iscrivi(k, id);
    await env.DB.prepare("UPDATE iscrizioni SET disdetto = datetime('now') WHERE evento_id = ? AND utente_id = ?")
      .bind(id, socio(1).id)
      .run();
    expect(await (await iscrivi(2, id)).json()).toMatchObject({ in_attesa: true, posizione: 1 });
    expect((await (await chiama('/api/eventi')).json<{ in_attesa: number }[]>())[0]?.in_attesa).toBe(1);
  });

  it('con posti liberi la richiesta di attesa vale come iscrizione normale', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 3, lista_attesa: 'tutti' });
    expect(await (await iscrivi(0, id)).json()).toEqual({ ok: true });
  });

  it('dopo un annullamento subentra il primo in coda e il secondo passa in posizione 1', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await iscrivi(2, id);
    await annulla(0, id);
    expect(await stato(id)).toEqual([
      { utente_id: socio(1).id, in_attesa: 0, sub: 1, conf: 0 },
      { utente_id: socio(2).id, in_attesa: 1, sub: 0, conf: 0 },
    ]);
    const mie = await (await chiama('/api/mie', { cookie: socio(2).cookie })).json<{ posizione: number }[]>();
    expect(mie[0]).toMatchObject({ in_attesa: 1, posizione: 1 });
  });

  it('chi esce dalla coda non fa subentrare nessuno', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await iscrivi(2, id);
    await annulla(1, id);
    expect(await stato(id)).toEqual([
      { utente_id: socio(0).id, in_attesa: 0, sub: 0, conf: 0 },
      { utente_id: socio(2).id, in_attesa: 1, sub: 0, conf: 0 },
    ]);
  });

  it('"Solo soci": un ospite di un\'uscita aperta riceve "Posti esauriti."', async () => {
    const id = await nuovoEvento({
      titolo: 'Pania',
      data: traGiorni(5),
      posti: 1,
      aperto_non_soci: 1,
      lista_attesa: 'soci',
    });
    await iscrivi(0, id);
    const ospite = { nome: 'Ospite', email: 'o@esempio.it', telefono: '1', privacy: true, attesa: true };
    expect(await (await chiama(`/api/eventi/${id}/ospite`, { method: 'POST', body: ospite })).json()).toEqual({
      errore: 'Posti esauriti.',
    });
  });

  it('"Per tutti": l\'ospite entra in coda e subentra confermato subito, anche con la conferma attiva', async () => {
    const id = await nuovoEvento({
      titolo: 'Pania',
      data: traGiorni(5),
      posti: 1,
      aperto_non_soci: 1,
      lista_attesa: 'tutti',
      conferma_subentro: 1,
    });
    await iscrivi(0, id);
    const ospite = { nome: 'Ospite', email: 'o@esempio.it', telefono: '1', privacy: true, attesa: true };
    expect(await (await chiama(`/api/eventi/${id}/ospite`, { method: 'POST', body: ospite })).json()).toEqual({
      ok: true,
      in_attesa: true,
      posizione: 1,
    });
    await annulla(0, id);
    expect(await stato(id)).toEqual([{ utente_id: null, in_attesa: 0, sub: 1, conf: 0 }]);
  });
});

describe('Direttivo', () => {
  it("più posti fanno subentrare i primi in coda; la coda resta nell'elenco iscritti con la posizione", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await iscrivi(2, id);
    await iscrivi(3, id);
    const r = await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { id, titolo: 'Pania', data: traGiorni(5), posti: 3, lista_attesa: 'soci' },
    });
    expect(r.status).toBe(200);
    const lista = await (
      await chiama(`/api/admin/eventi/${id}/iscritti`, { cookie: direttivo })
    ).json<{ in_attesa: number; posizione: number | null; subentrato: string | null }[]>();
    expect(lista.map((x) => [x.in_attesa, x.posizione, !!x.subentrato])).toEqual([
      [0, null, false],
      [0, null, true],
      [0, null, true],
      [1, 1, false],
    ]);
  });

  // change iscrizioni-rifiniture: spegnere la lista ferma i nuovi ingressi, non chi era già in fila
  it('con la lista spenta chi era già in coda subentra quando si libera un posto', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { id, titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'no' },
    });
    expect(await (await iscrivi(2, id)).json()).toEqual({ errore: 'Posti esauriti.' });
    await annulla(0, id);
    expect(await stato(id)).toEqual([{ utente_id: socio(1).id, in_attesa: 0, sub: 1, conf: 0 }]);
  });

  it("eliminare un'iscrizione valida fa subentrare il primo in coda", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    const riga = await env.DB.prepare('SELECT id FROM iscrizioni WHERE utente_id = ?')
      .bind(socio(0).id)
      .first<{ id: number }>();
    await chiama(`/api/admin/iscrizioni/${riga?.id ?? 0}`, { method: 'DELETE', cookie: direttivo });
    expect(await stato(id)).toEqual([{ utente_id: socio(1).id, in_attesa: 0, sub: 1, conf: 0 }]);
  });

  it('salva le impostazioni della lista e mette "no" ai valori sconosciuti', async () => {
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { titolo: 'A', data: traGiorni(5), lista_attesa: 'tutti', conferma_subentro: true },
    });
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { titolo: 'B', data: traGiorni(6), lista_attesa: 'chiunque' },
    });
    const { results } = await env.DB.prepare(
      'SELECT titolo, lista_attesa, conferma_subentro FROM eventi ORDER BY titolo',
    ).all();
    expect(results).toEqual([
      { titolo: 'A', lista_attesa: 'tutti', conferma_subentro: 1 },
      { titolo: 'B', lista_attesa: 'no', conferma_subentro: 0 },
    ]);
  });
});

describe('Conferma del subentro', () => {
  async function subentrato(): Promise<number> {
    const id = await nuovoEvento({
      titolo: 'Pania',
      data: traGiorni(5),
      posti: 1,
      lista_attesa: 'soci',
      conferma_subentro: 1,
    });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await iscrivi(2, id);
    await annulla(0, id);
    return id;
  }

  it('il socio subentrato conferma in tempo e il posto diventa definitivo', async () => {
    const id = await subentrato();
    expect(await stato(id)).toMatchObject([{ in_attesa: 0, conf: 1 }, { in_attesa: 1 }]);
    const r = await chiama(`/api/eventi/${id}/conferma`, { method: 'POST', cookie: socio(1).cookie });
    expect(r.status).toBe(200);
    expect(await stato(id)).toMatchObject([{ in_attesa: 0, conf: 0 }, { in_attesa: 1 }]);
    const di_nuovo = await chiama(`/api/eventi/${id}/conferma`, { method: 'POST', cookie: socio(1).cookie });
    expect(await di_nuovo.json()).toEqual({ errore: 'Non hai un posto da confermare per questa uscita.' });
  });

  it('a conferma scaduta il posto passa al successivo in coda', async () => {
    const id = await subentrato();
    await env.DB.prepare("UPDATE iscrizioni SET conferma_entro = datetime('now', '-1 minute') WHERE utente_id = ?")
      .bind(socio(1).id)
      .run();
    expect(await scadiConferme(env.DB)).toBe(1);
    expect(await stato(id)).toEqual([{ utente_id: socio(2).id, in_attesa: 0, sub: 1, conf: 1 }]);
  });

  it('anche le letture fanno scadere le conferme', async () => {
    const id = await subentrato();
    await env.DB.prepare("UPDATE iscrizioni SET conferma_entro = datetime('now', '-1 minute') WHERE utente_id = ?")
      .bind(socio(1).id)
      .run();
    await chiama('/api/eventi');
    expect((await stato(id)).map((x) => x.utente_id)).toEqual([socio(2).id]);
  });

  it('il limite è il più vicino tra 24 ore e le 20 del giorno prima, in ora di Roma', () => {
    // inverno (UTC+1): le 20 a Roma sono le 19 UTC
    expect(oraRomaInUtc('2027-01-14', 20).toISOString()).toBe('2027-01-14T19:00:00.000Z');
    // estate (UTC+2)
    expect(oraRomaInUtc('2027-07-14', 20).toISOString()).toBe('2027-07-14T18:00:00.000Z');
    const adesso = new Date('2027-01-10T10:00:00Z');
    expect(limiteConferma('2027-01-20', adesso)).toBe('2027-01-11 10:00:00');
    expect(limiteConferma('2027-01-11', adesso)).toBe('2027-01-10 19:00:00');
    // uscita domani mattina e sono già le 21: confermato subito
    expect(limiteConferma('2027-01-11', new Date('2027-01-10T20:00:00Z'))).toBeNull();
  });
});

describe('Numeri e archivio', () => {
  it('chi è rimasto in coda non conta tra le presenze', async () => {
    const id = await nuovoEvento({ titolo: 'Passata', data: traGiorni(-3), posti: 1, lista_attesa: 'soci' });
    await env.DB.batch([
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(id, socio(0).id),
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, in_attesa) VALUES (?, ?, 1)').bind(id, socio(1).id),
    ]);
    expect(await (await chiama('/api/numeri')).json()).toMatchObject({ presenze: 1 });
    expect((await (await chiama('/api/archivio')).json<unknown[]>())[0]).toMatchObject({ partecipanti: 1 });
  });
});

describe('Iscrizioni contemporanee (change iscrizioni-atomiche)', () => {
  it('con un posto solo e la lista d\'attesa spenta entra uno solo, gli altri ricevono "Posti esauriti."', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'no' });
    const risposte = await Promise.all([0, 1, 2, 3].map(async (k) => (await iscrivi(k, id, false)).json()));
    const errori = risposte.filter((r) => (r as { errore?: string }).errore === 'Posti esauriti.');
    expect(errori).toHaveLength(3);
    const righe = await stato(id);
    expect(righe).toHaveLength(1);
    expect(righe[0]).toMatchObject({ in_attesa: 0 });
  });

  it('con un posto solo e la coda accesa uno entra e gli altri vanno in coda', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 1, lista_attesa: 'tutti' });
    await Promise.all([0, 1, 2, 3].map((k) => iscrivi(k, id)));
    const righe = (await stato(id)) as { in_attesa: number }[];
    expect(righe).toHaveLength(4);
    expect(righe.filter((r) => r.in_attesa === 0)).toHaveLength(1);
  });

  it('lo stesso ospite inviato due volte insieme viene iscritto una volta sola', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 10, aperto_non_soci: 1 });
    const ospite = { nome: 'Ospite', email: 'o@esempio.it', telefono: '1', privacy: true };
    await Promise.all([1, 2].map(() => chiama(`/api/eventi/${id}/ospite`, { method: 'POST', body: ospite })));
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ?')
      .bind(id)
      .first<{ n: number }>();
    expect(n?.n).toBe(1);
  });

  it("dopo la data dell'uscita il socio non può più togliere la sua iscrizione", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 10 });
    await iscrivi(0, id);
    await env.DB.prepare('UPDATE eventi SET data = ? WHERE id = ?').bind(traGiorni(-2), id).run();
    const r = await annulla(0, id);
    expect(((await r.json()) as { errore?: string }).errore).toContain('già passata');
    expect(await stato(id)).toHaveLength(1);
  });
});
