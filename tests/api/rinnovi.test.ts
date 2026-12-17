import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, richiestaValida, svuota } from './utenti';
import { contenutoCoerente } from '../../src/worker/lib/ricevute';
import { linkPaypal, nomePaypal } from '../../src/shared/ricevute';
import { pulisciDatiScaduti } from '../../src/worker/iscrizione';

// Scenari dalle spec della change rinnovo-con-ricevuta (area-soci, adesione-soci, gestione-direttivo, privacy,
// piattaforma-sicurezza). Solo dati inventati.

beforeEach(svuota);

const PDF = () => new File(['%PDF-1.7 ricevuta di prova'], 'ricevuta.pdf', { type: 'application/pdf' });
const WEBP = () =>
  new File(
    [new Uint8Array([0x52, 0x49, 0x46, 0x46, 4, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20])],
    's.webp',
    {
      type: 'image/webp',
    },
  );

async function inviaRinnovo(cookie: string, campi: Record<string, string | File>): Promise<Response> {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campi)) fd.set(k, v);
  return exports.default.fetch(
    new Request(BASE + '/api/rinnovo', { method: 'POST', body: fd, headers: { cookie, origin: BASE } }),
  );
}

async function imposta(chiave: string, valore: string): Promise<void> {
  await env.DB.prepare('INSERT OR REPLACE INTO impostazioni (chiave, valore) VALUES (?, ?)').bind(chiave, valore).run();
}

describe('rinnovo dal Profilo', () => {
  it('Invio della ricevuta di rinnovo: salvata in uno spazio non pubblico, da controllare', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    const r = await inviaRinnovo(cookie, { tessera: 'partecipante', pagamento: 'bonifico', ricevuta: PDF() });
    expect(r.status).toBe(200);
    const d = await r.json<{ ricevuta_caricata: boolean; rinnovo: { stato: string; tessera: string } }>();
    expect(d.ricevuta_caricata).toBe(true);
    expect(d.rinnovo).toMatchObject({ stato: 'da_controllare', tessera: 'partecipante' });
    const riga = await env.DB.prepare('SELECT ricevuta FROM rinnovi').first<{ ricevuta: string }>();
    expect(riga?.ricevuta).toMatch(/^ricevute\/rinnovi\/.+\.pdf$/);
    expect(await env.FOTO.get(riga?.ricevuta ?? '')).not.toBeNull();
    expect((await chiama('/' + (riga?.ricevuta ?? ''))).status).not.toBe(200);
    const mio = await (await chiama('/api/rinnovo', { cookie })).json<{ rinnovo: { stato: string } }>();
    expect(mio.rinnovo.stato).toBe('da_controllare');
  });

  it('Secondo invio prima del controllo: un solo rinnovo, con la ricevuta nuova', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() });
    const prima = await env.DB.prepare('SELECT ricevuta FROM rinnovi').first<{ ricevuta: string }>();
    await inviaRinnovo(cookie, { tessera: 'sostenitore', ricevuta: WEBP() });
    const { results } = await env.DB.prepare('SELECT tessera, ricevuta FROM rinnovi').all<{
      tessera: string;
      ricevuta: string;
    }>();
    expect(results).toHaveLength(1);
    expect(results[0]?.tessera).toBe('sostenitore');
    expect(results[0]?.ricevuta).toMatch(/\.webp$/);
    expect(await env.FOTO.get(prima?.ricevuta ?? '')).toBeNull();
    const lista = await (await chiama('/api/admin/rinnovi', { cookie: dir })).json<unknown[]>();
    expect(lista).toHaveLength(1);
  });

  it('due invii insieme: un solo rinnovo e nessuna ricevuta orfana nello spazio privato', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    const chiavi = async () => (await env.FOTO.list({ prefix: 'ricevute/rinnovi/' })).objects.map((o) => o.key);
    const prima = new Set(await chiavi());
    await Promise.all([
      inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() }),
      inviaRinnovo(cookie, { tessera: 'sostenitore', ricevuta: WEBP() }),
    ]);
    const { results } = await env.DB.prepare('SELECT ricevuta FROM rinnovi').all<{ ricevuta: string }>();
    expect(results).toHaveLength(1);
    expect((await chiavi()).filter((k) => !prima.has(k))).toEqual([results[0]?.ricevuta]);
  });

  it('Rinnovo senza ricevuta: errore e nulla salvato', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    const r = await inviaRinnovo(cookie, { tessera: 'partecipante' });
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ campo: 'ricevuta' });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM rinnovi').first('n')).toBe(0);
  });

  it('File travestito: un HTML dichiarato PNG viene rifiutato', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    const falso = new File(['<html><script>alert(1)</script></html>'], 'r.png', { type: 'image/png' });
    const r = await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: falso });
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ errore: 'La ricevuta deve essere un PDF, JPG, PNG o WebP fino a 5 MB.' });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM rinnovi').first('n')).toBe(0);
  });

  it('chi non è socio non può rinnovare', async () => {
    const dir = await creaDirettivo();
    await env.DB.prepare("UPDATE utenti SET socio = 0 WHERE email = 'presidente@esempio.it'").run();
    const r = await inviaRinnovo(dir, { tessera: 'partecipante', ricevuta: PDF() });
    expect(r.status).toBe(403);
  });

  it('Rinnovo spento: il server rifiuta nuovi invii', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await imposta('funzione:rinnovo', '0');
    const r = await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() });
    expect(r.status).toBe(403);
    const imp = await (await chiama('/api/impostazioni')).json<{ funzioni: { rinnovo: boolean } }>();
    expect(imp.funzioni.rinnovo).toBe(false);
  });

  it('senza accesso: 401', async () => {
    const r = await inviaRinnovo('', { tessera: 'partecipante', ricevuta: PDF() });
    expect(r.status).toBe(401);
  });
});

describe('rinnovi da controllare', () => {
  it('Rinnovo registrato: il socio lo vede, il registro lo ricorda, una seconda decisione è rifiutata', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() });
    const [riga] = await (
      await chiama('/api/admin/rinnovi', { cookie: dir })
    ).json<{ id: number; nome: string; ricevuta: boolean; pagamento: string }[]>();
    expect(riga).toMatchObject({ nome: 'Mario', ricevuta: true, pagamento: 'bonifico' });
    const file = await chiama(`/api/admin/rinnovi/${riga?.id}/ricevuta`, { cookie: dir });
    expect(file.status).toBe(200);
    expect(file.headers.get('cache-control')).toBe('private, no-store');
    expect(file.headers.get('x-content-type-options')).toBe('nosniff');
    const ok = await chiama(`/api/admin/rinnovi/${riga?.id}`, {
      method: 'POST',
      cookie: dir,
      body: { stato: 'registrato' },
    });
    expect(ok.status).toBe(200);
    const mio = await (await chiama('/api/rinnovo', { cookie })).json<{ rinnovo: { stato: string } }>();
    expect(mio.rinnovo.stato).toBe('registrato');
    const voce = await env.DB.prepare(
      "SELECT oggetto, dettaglio FROM registro_direttivo WHERE azione = 'rinnovo'",
    ).first();
    expect(voce).toEqual({ oggetto: 'Mario Socio', dettaglio: 'registrato' });
    const di_nuovo = await chiama(`/api/admin/rinnovi/${riga?.id}`, {
      method: 'POST',
      cookie: dir,
      body: { stato: 'scartato' },
    });
    expect(di_nuovo.status).toBe(400);
  });

  it('Ricevuta per un socio: 403', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() });
    const id = await env.DB.prepare('SELECT id FROM rinnovi').first<number>('id');
    expect((await chiama(`/api/admin/rinnovi/${id}/ricevuta`, { cookie })).status).toBe(403);
    expect((await chiama('/api/admin/rinnovi', { cookie })).status).toBe(403);
  });

  it('Notifica di un rinnovo: la campanella conta i rinnovi arrivati', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    const dal = await env.DB.prepare("SELECT datetime('now', '-1 minute') AS t").first<string>('t');
    await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() });
    const n = await (
      await chiama(`/api/admin/novita?dal=${encodeURIComponent(dal ?? '')}`, { cookie: dir })
    ).json<{
      rinnovi: number;
    }>();
    expect(n.rinnovi).toBe(1);
  });
});

describe('PayPal', () => {
  it('nome dal link incollato e link con l’importo', () => {
    expect(nomePaypal('https://www.paypal.com/paypalme/TreQuintiProva')).toBe('TreQuintiProva');
    expect(nomePaypal('paypal.me/TreQuintiProva/15EUR')).toBe('TreQuintiProva');
    expect(nomePaypal('TreQuintiProva')).toBe('TreQuintiProva');
    expect(nomePaypal('nome con spazi')).toBeNull();
    expect(nomePaypal('https://esempio.it/x')).toBeNull();
    expect(linkPaypal('TreQuintiProva', 'sostenitore')).toBe('https://paypal.me/TreQuintiProva/10EUR');
  });

  it('Link incollato: il direttivo salva il nome, che compare solo con PayPal acceso', async () => {
    const dir = await creaDirettivo();
    const r = await chiama('/api/admin/impostazioni/paypal', {
      method: 'PUT',
      cookie: dir,
      body: { nome: 'https://www.paypal.com/paypalme/TreQuintiProva' },
    });
    expect(await r.json()).toEqual({ nome: 'TreQuintiProva' });
    expect((await (await chiama('/api/impostazioni')).json<{ paypal: string | null }>()).paypal).toBeNull();
    await imposta('funzione:paypal', '1');
    expect((await (await chiama('/api/impostazioni')).json<{ paypal: string | null }>()).paypal).toBe('TreQuintiProva');
  });

  it('Nome non valido: errore e nulla salvato', async () => {
    const dir = await creaDirettivo();
    const r = await chiama('/api/admin/impostazioni/paypal', {
      method: 'PUT',
      cookie: dir,
      body: { nome: 'tre quinti!' },
    });
    expect(r.status).toBe(400);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM impostazioni WHERE chiave = 'paypal_nome'").first('n')).toBe(
      0,
    );
  });

  it('PayPal acceso: la richiesta di adesione salva il modo di pagamento; spento resta bonifico', async () => {
    await imposta('paypal_nome', 'TreQuintiProva');
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida({ pagamento: 'paypal' }) });
    expect(await env.DB.prepare('SELECT pagamento FROM richieste').first('pagamento')).toBe('bonifico');
    await env.DB.exec('DELETE FROM richieste');
    await imposta('funzione:paypal', '1');
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida({ pagamento: 'paypal' }) });
    expect(await env.DB.prepare('SELECT pagamento FROM richieste').first('pagamento')).toBe('paypal');
  });

  it('il rinnovo con PayPal spento resta bonifico', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await inviaRinnovo(cookie, { tessera: 'partecipante', pagamento: 'paypal', ricevuta: PDF() });
    expect(await env.DB.prepare('SELECT pagamento FROM rinnovi').first('pagamento')).toBe('bonifico');
  });
});

describe('file e conservazione', () => {
  it('primi byte dei tipi ammessi', () => {
    const b = (s: number[]) => new Uint8Array([...s, ...new Array<number>(16).fill(0)]);
    expect(contenutoCoerente('application/pdf', b([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBe(true);
    expect(contenutoCoerente('image/jpeg', b([0xff, 0xd8, 0xff]))).toBe(true);
    expect(contenutoCoerente('image/png', b([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
    expect(contenutoCoerente('image/png', b([0xff, 0xd8, 0xff]))).toBe(false);
    expect(contenutoCoerente('text/html', b([0x3c]))).toBe(false);
  });

  it('Screenshot WebP nel modulo di adesione: accettato', async () => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(richiestaValida())) fd.set(k, String(v));
    fd.set('ricevuta', WEBP());
    const r = await exports.default.fetch(new Request(BASE + '/api/richiesta', { method: 'POST', body: fd }));
    expect(r.status).toBe(200);
    expect(await env.DB.prepare('SELECT ricevuta FROM richieste').first('ricevuta')).toMatch(/\.webp$/);
  });

  it('Rinnovo registrato 13 mesi fa: riga e ricevuta cancellate alla pulizia', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() });
    const chiave = await env.DB.prepare('SELECT ricevuta FROM rinnovi').first<string>('ricevuta');
    await env.DB.prepare("UPDATE rinnovi SET stato = 'registrato', deciso = datetime('now', '-13 months')").run();
    const esito = await pulisciDatiScaduti(env);
    expect(esito.rinnovi).toBe(1);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM rinnovi').first('n')).toBe(0);
    expect(await env.FOTO.get(chiave ?? '')).toBeNull();
  });

  it('Dati scaricati dal socio: il rinnovo c’è, senza indirizzo del file', async () => {
    const dir = await creaDirettivo();
    const { cookie } = await creaSocio(dir);
    await inviaRinnovo(cookie, { tessera: 'partecipante', ricevuta: PDF() });
    const r = await chiama('/api/profilo/dati', { cookie });
    const testo = await r.text();
    expect(testo).not.toContain('ricevute/');
    const d = JSON.parse(testo) as { rinnovi_della_tessera: { ricevuta_caricata: boolean; stato: string }[] };
    expect(d.rinnovi_della_tessera).toEqual([
      expect.objectContaining({ ricevuta_caricata: true, stato: 'da_controllare' }),
    ]);
  });
});
