import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { accendi, collega, strumento } from './connettore-aiuti';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scritture del connettore (change connettore-mcp-direttivo, PR 2): permesso del collegamento, scritture normali con
// annulla per 10 minuti, importanti con anteprima e codice, tetti, stesso risultato del pannello. Solo dati inventati.

let direttivo = '';
let token = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  expect((await accendi(direttivo)).status).toBe(200);
  token = (await collega(direttivo, 'modifiche')).token;
});

/** Uscita di oggi con un socio iscritto: restituisce gli id. */
async function uscitaConIscritto(campi: Record<string, string | number | null> = {}) {
  const socio = await creaSocio(direttivo, 'iscritto@esempio.it', { cambia: false });
  const evento = await nuovoEvento({
    titolo: 'Anello di prova',
    data: traGiorni(0),
    ora: '08:00',
    ritrovo: 'Piazza',
    ...campi,
  });
  const i = await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?) RETURNING id')
    .bind(evento, socio.id)
    .first<number>('id');
  return { evento, iscrizione: i ?? 0, socio: socio.id };
}

const riga = (id: number) =>
  env.DB.prepare('SELECT assente, nota_direttivo FROM iscrizioni WHERE id = ?')
    .bind(id)
    .first<{ assente: number; nota_direttivo: string | null }>();

/** Il codice dell'anteprima dal testo della risposta. */
const codiceDa = (t: string) => /codice "([A-Z0-9]{6})"/.exec(t)?.[1] ?? '';

describe('Permesso scelto al collegamento', () => {
  it('in sola lettura una modifica è rifiutata e nulla cambia', async () => {
    const sola = (await collega(direttivo, 'lettura')).token;
    const { evento, iscrizione } = await uscitaConIscritto();
    const r = await strumento(sola, 'aggiorna_iscritto', {
      evento_id: evento,
      iscrizione_id: iscrizione,
      presente: false,
    });
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('sola lettura');
    expect((await riga(iscrizione))?.assente).toBe(0);
    const reg = await env.DB.prepare(
      "SELECT esito FROM registro_connettore WHERE strumento = 'aggiorna_iscritto'",
    ).first('esito');
    expect(reg).toBe('rifiutata: sola lettura');
  });

  it('passando a "Lettura e modifiche" dal Profilo la chiamata successiva modifica', async () => {
    const { token: t, clientId } = await collega(direttivo, 'lettura');
    const { evento, iscrizione } = await uscitaConIscritto();
    const args = { evento_id: evento, iscrizione_id: iscrizione, nota_direttivo: 'porta i bastoncini' };
    expect((await strumento(t, 'aggiorna_iscritto', args)).errore).toBe(true);
    const p = await chiama('/api/collegamenti', {
      method: 'PUT',
      cookie: direttivo,
      body: { client_id: clientId, permesso: 'modifiche' },
    });
    expect(p.status).toBe(200);
    expect((await strumento(t, 'aggiorna_iscritto', args)).errore).toBe(false);
    expect((await riga(iscrizione))?.nota_direttivo).toBe('porta i bastoncini');
  });
});

describe('Scritture normali e annulla', () => {
  it('la presenza parte subito, come dal pannello, e finisce nel registro delle modifiche', async () => {
    const { evento, iscrizione } = await uscitaConIscritto();
    const r = await strumento(token, 'aggiorna_iscritto', {
      evento_id: evento,
      iscrizione_id: iscrizione,
      presente: false,
    });
    expect(r.errore).toBe(false);
    expect(r.testo).toContain('annulla_modifica');
    expect((await riga(iscrizione))?.assente).toBe(1);
    const voce = await env.DB.prepare("SELECT dettaglio FROM registro_direttivo WHERE azione = 'presenza'").first(
      'dettaglio',
    );
    expect(voce).toBe('assente');
  });

  it('annulla_modifica rimette la nota com’era e lo scrive nel registro', async () => {
    const { evento, iscrizione } = await uscitaConIscritto();
    await env.DB.prepare("UPDATE iscrizioni SET nota_direttivo = 'vecchia' WHERE id = ?").bind(iscrizione).run();
    await strumento(token, 'aggiorna_iscritto', {
      evento_id: evento,
      iscrizione_id: iscrizione,
      nota_direttivo: 'nuova',
    });
    expect((await riga(iscrizione))?.nota_direttivo).toBe('nuova');
    const a = await strumento(token, 'annulla_modifica');
    expect(a.errore).toBe(false);
    expect((await riga(iscrizione))?.nota_direttivo).toBe('vecchia');
    expect((await strumento(token, 'annulla_modifica')).errore).toBe(true);
    const esiti = await env.DB.prepare(
      "SELECT esito FROM registro_connettore WHERE strumento = 'annulla_modifica'",
    ).all();
    expect(esiti.results).toEqual([{ esito: 'ok' }, { esito: 'rifiutata' }]);
  });

  it('se un collega ha cambiato di nuovo lo stesso dato, non annulla e lo spiega', async () => {
    const { evento, iscrizione } = await uscitaConIscritto();
    await strumento(token, 'aggiorna_iscritto', { evento_id: evento, iscrizione_id: iscrizione, presente: false });
    // un collega lo rimette presente dal pannello
    const p = await chiama(`/api/admin/iscrizioni/${iscrizione}/direttivo`, {
      method: 'POST',
      cookie: direttivo,
      body: { presente: true },
    });
    expect(p.status).toBe(200);
    await chiama(`/api/admin/iscrizioni/${iscrizione}/direttivo`, {
      method: 'POST',
      cookie: direttivo,
      body: { nota_direttivo: 'cambiata dal pannello' },
    });
    const a = await strumento(token, 'annulla_modifica');
    expect(a.errore).toBe(true);
    expect(a.testo).toContain('qualcuno ha cambiato');
    expect((await riga(iscrizione))?.nota_direttivo).toBe('cambiata dal pannello');
  });

  it('dopo 10 minuti non si annulla più', async () => {
    const { evento, iscrizione } = await uscitaConIscritto();
    await strumento(token, 'aggiorna_iscritto', { evento_id: evento, iscrizione_id: iscrizione, presente: false });
    await env.DB.prepare('UPDATE modifiche_connettore SET scade = ?')
      .bind(Date.now() - 1)
      .run();
    const a = await strumento(token, 'annulla_modifica');
    expect(a.errore).toBe(true);
    expect(a.testo).toContain('10 minuti');
    expect((await riga(iscrizione))?.assente).toBe(1);
  });

  it('"Annulla" nella card del sito vale per tutto il direttivo', async () => {
    const r = await strumento(token, 'documento', { titolo: 'Statuto', url: 'https://esempio.it/statuto.pdf' });
    expect(r.errore).toBe(false);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM documenti').first('n')).toBe(1);
    const card = await (
      await chiama('/api/admin/connettore', { cookie: direttivo })
    ).json<{
      annullabili: { id: number; titolo: string }[];
    }>();
    expect(card.annullabili).toEqual([expect.objectContaining({ titolo: 'Aggiunge un documento (link)' })]);
    const a = await chiama(`/api/admin/connettore/modifiche/${card.annullabili[0]?.id ?? 0}/annulla`, {
      method: 'POST',
      cookie: direttivo,
    });
    expect(a.status).toBe(200);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM documenti').first('n')).toBe(0);
    const dopo = await (
      await chiama('/api/admin/connettore', { cookie: direttivo })
    ).json<{ annullabili: unknown[] }>();
    expect(dopo.annullabili).toEqual([]);
  });

  it('crea un evento in bozza e la creazione si annulla', async () => {
    const r = await strumento(token, 'crea_evento', { titolo: 'Monte di prova', data: traGiorni(20) });
    expect(r.errore).toBe(false);
    const e = await env.DB.prepare('SELECT bozza FROM eventi WHERE titolo = ?').bind('Monte di prova').first('bozza');
    expect(e).toBe(1);
    expect((await strumento(token, 'annulla_modifica')).errore).toBe(false);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM eventi').first('n')).toBe(0);
  });

  it('una scrittura senza inverso lo dice nella risposta', async () => {
    const { evento, iscrizione } = await uscitaConIscritto({ data: traGiorni(5) });
    const r = await strumento(token, 'conferma_iscrizione', { evento_id: evento, iscrizione_id: iscrizione });
    expect(r.errore).toBe(false);
    expect(r.testo).toContain('Non si annulla');
  });

  it('dà lo stesso errore del pannello', async () => {
    const { evento, iscrizione } = await uscitaConIscritto({ data: traGiorni(3) });
    const r = await strumento(token, 'aggiorna_iscritto', {
      evento_id: evento,
      iscrizione_id: iscrizione,
      presente: false,
    });
    expect(r.errore).toBe(true);
    expect(r.testo).toBe("Le presenze si segnano dal giorno dell'uscita.");
  });
});

describe('Anteprima delle scritture importanti', () => {
  it('spostare il ritrovo di un evento senza iscritti: anteprima con vecchio e nuovo, poi via con il codice', async () => {
    const { evento } = await uscitaConIscritto({
      data: traGiorni(4),
      bozza: 0,
      descrizione: 'Giro ad anello',
      posti: 20,
    });
    await env.DB.prepare('DELETE FROM iscrizioni WHERE evento_id = ?').bind(evento).run();
    const args = { id: evento, ritrovo: 'Parcheggio del ponte' };
    const a = await strumento(token, 'modifica_evento', args);
    expect(a.errore).toBe(false);
    expect(a.testo).toContain('Piazza → Parcheggio del ponte');
    expect(a.testo).toContain('Nessuna email in partenza');
    // nulla è cambiato
    expect(await env.DB.prepare('SELECT ritrovo FROM eventi WHERE id = ?').bind(evento).first('ritrovo')).toBe(
      'Piazza',
    );
    const codice = codiceDa(a.testo);
    expect(codice).toMatch(/^[A-Z0-9]{6}$/);
    // argomenti diversi: il codice non vale
    expect((await strumento(token, 'modifica_evento', { ...args, ritrovo: 'Altrove', codice })).errore).toBe(true);
    const via = await strumento(token, 'modifica_evento', { ...args, codice });
    expect(via.errore).toBe(false);
    const e = await env.DB.prepare('SELECT ritrovo, descrizione, posti FROM eventi WHERE id = ?')
      .bind(evento)
      .first<{ ritrovo: string; descrizione: string; posti: number }>();
    // i campi non mandati restano come erano
    expect(e).toEqual({ ritrovo: 'Parcheggio del ponte', descrizione: 'Giro ad anello', posti: 20 });
    // il codice vale una volta sola
    expect((await strumento(token, 'modifica_evento', { ...args, codice })).errore).toBe(true);
  });

  it('il codice di un altro strumento o scaduto non vale', async () => {
    const { evento } = await uscitaConIscritto({ data: traGiorni(4), bozza: 1 });
    const a = await strumento(token, 'pubblica_evento', { id: evento, cosa: 'evento' });
    expect(a.testo).toContain('compare nel calendario');
    const codice = codiceDa(a.testo);
    expect((await strumento(token, 'nascondi_pagina_evento', { id: evento, codice })).errore).toBe(true);
    await env.DB.prepare('UPDATE conferme_connettore SET scade = ?')
      .bind(Date.now() - 1)
      .run();
    expect((await strumento(token, 'pubblica_evento', { id: evento, cosa: 'evento', codice })).errore).toBe(true);
    expect(await env.DB.prepare('SELECT bozza FROM eventi WHERE id = ?').bind(evento).first('bozza')).toBe(1);
  });

  it("l'interruttore del connettore non si cambia dal connettore", async () => {
    const a = await strumento(token, 'funzioni_del_sito', { chiave: 'connettore_mcp', acceso: false });
    const codice = codiceDa(a.testo);
    const r = await strumento(token, 'funzioni_del_sito', { chiave: 'connettore_mcp', acceso: false, codice });
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('solo dal sito');
  });
});

describe('Tetti di sicurezza sulle modifiche', () => {
  it('la 31esima modifica nella stessa ora è rifiutata con l’invito a usare il pannello', async () => {
    const ins = env.DB.prepare(
      "INSERT INTO registro_connettore (utente_id, client, strumento, livello, esito) SELECT id, 'Claude', 'documento', 'scrittura', 'ok' FROM utenti",
    );
    await env.DB.batch(Array.from({ length: 30 }, () => ins));
    const r = await strumento(token, 'documento', { titolo: 'Uno in più', url: 'https://esempio.it/x.pdf' });
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('pannello');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM documenti').first('n')).toBe(0);
    const ultimo = await env.DB.prepare('SELECT esito FROM registro_connettore ORDER BY id DESC LIMIT 1').first(
      'esito',
    );
    expect(ultimo).toBe('limite');
  });

  it('le letture non contano nel tetto', async () => {
    const ins = env.DB.prepare(
      "INSERT INTO registro_connettore (utente_id, client, strumento, livello, esito) SELECT id, 'Claude', 'eventi_elenco', 'lettura', 'ok' FROM utenti",
    );
    await env.DB.batch(Array.from({ length: 40 }, () => ins));
    const r = await strumento(token, 'documento', { titolo: 'Regolamento', url: 'https://esempio.it/r.pdf' });
    expect(r.errore).toBe(false);
  });
});

describe('Stesso risultato del pannello, per area', () => {
  it('soci: scheda del socio con voce nel registro e annulla', async () => {
    const { id } = await creaSocio(direttivo, 'tessera@esempio.it', { cambia: false });
    const r = await strumento(token, 'scheda_socio', { id, tessera_preparata: true, nota: 'ha pagato in contanti' });
    expect(r.errore).toBe(false);
    const s = await env.DB.prepare('SELECT tessera_preparata, nota FROM schede_soci WHERE utente_id = ?')
      .bind(id)
      .first();
    expect(s).toEqual({ tessera_preparata: 1, nota: 'ha pagato in contanti' });
    const voci = await env.DB.prepare(
      "SELECT azione FROM registro_direttivo WHERE azione IN ('tessera', 'nota') ORDER BY azione",
    ).all();
    expect(voci.results).toEqual([{ azione: 'nota' }, { azione: 'tessera' }]);
    expect((await strumento(token, 'annulla_modifica')).errore).toBe(false);
    const dopo = await env.DB.prepare('SELECT tessera_preparata, nota FROM schede_soci WHERE utente_id = ?')
      .bind(id)
      .first();
    expect(dopo).toEqual({ tessera_preparata: 0, nota: null });
  });

  it('soci: modifica_socio non tocca il ruolo Direttivo nemmeno se l’assistente lo manda', async () => {
    const { id } = await creaSocio(direttivo, 'ruoli@esempio.it', { cambia: false });
    const a = await strumento(token, 'modifica_socio', { id, volontario: true, direttivo: true });
    const r = await strumento(token, 'modifica_socio', {
      id,
      volontario: true,
      direttivo: true,
      codice: codiceDa(a.testo),
    });
    expect(r.errore).toBe(false);
    const u = await env.DB.prepare('SELECT ruolo FROM utenti WHERE id = ?').bind(id).first('ruolo');
    expect(u).toBe('socio');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM volontari WHERE utente_id = ?').bind(id).first('n')).toBe(1);
  });

  it('sito: stato di una proposta e annulla', async () => {
    const { id: autore } = await creaSocio(direttivo, 'idee@esempio.it', { cambia: false });
    const p = await env.DB.prepare(
      "INSERT INTO proposte (utente_id, titolo, descrizione, stato) VALUES (?, 'Notturna', 'Sotto la luna', 'nuova') RETURNING id",
    )
      .bind(autore)
      .first<number>('id');
    expect((await strumento(token, 'stato_proposta', { id: p, stato: 'pubblicata' })).errore).toBe(false);
    expect(await env.DB.prepare('SELECT stato FROM proposte WHERE id = ?').bind(p).first('stato')).toBe('pubblicata');
    expect((await strumento(token, 'annulla_modifica')).errore).toBe(false);
    expect(await env.DB.prepare('SELECT stato FROM proposte WHERE id = ?').bind(p).first('stato')).toBe('nuova');
  });

  it('statistiche: obiettivi del gruppo e annulla', async () => {
    const mesi = Array.from({ length: 12 }, (_, i) => (i === 0 ? 40 : null));
    expect((await strumento(token, 'obiettivi_del_gioco', { anno: 2027, obiettivo: 15000, mesi })).errore).toBe(false);
    const g = await (await chiama('/api/admin/gioco?anno=2027', { cookie: direttivo })).json<{ obiettivo: number }>();
    expect(g.obiettivo).toBe(15000);
    expect((await strumento(token, 'annulla_modifica')).errore).toBe(false);
    const dopo = await (
      await chiama('/api/admin/gioco?anno=2027', { cookie: direttivo })
    ).json<{ obiettivo: unknown }>();
    expect(dopo.obiettivo).toBeNull();
  });

  it('eventi: tutti presenti si annulla rimettendo gli assenti', async () => {
    const { evento, iscrizione } = await uscitaConIscritto();
    await env.DB.prepare('UPDATE iscrizioni SET assente = 1 WHERE id = ?').bind(iscrizione).run();
    expect((await strumento(token, 'tutti_presenti', { id: evento })).errore).toBe(false);
    expect((await riga(iscrizione))?.assente).toBe(0);
    expect((await strumento(token, 'annulla_modifica')).errore).toBe(false);
    expect((await riga(iscrizione))?.assente).toBe(1);
  });
});
