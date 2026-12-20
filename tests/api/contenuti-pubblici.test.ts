import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change sito-leggibile-ai (spec sito-pubblico "Testo delle pagine per chi non esegue JavaScript",
// "Testo del server sicuro e nascosto a chi usa l'app", "Indice per gli assistenti AI" e "Indicazioni per i motori di
// ricerca"). Solo dati inventati.

beforeEach(async () => {
  await svuota();
});

const SITO = 'https://trequintitrekking.it';

/** Contenuto di #radice: quello che legge chi non esegue JavaScript. */
const radice = async (indirizzo: string) => {
  const html = await (await chiama(indirizzo)).text();
  return /<div id="radice">([\s\S]*?)<\/div>\s*<script/.exec(html)?.[1] ?? '';
};

const evento = (campi: Record<string, string | number | null> = {}) =>
  nuovoEvento({
    tipo: 'escursione',
    titolo: 'Monte Prova',
    data: traGiorni(9),
    ora: '08:00',
    ritrovo: 'Piazzale di prova',
    difficolta: 'E',
    km: 12.5,
    dislivello: 800,
    descrizione: 'Anello panoramico di prova.',
    pagina: JSON.stringify([{ tipo: 'testo', testo: 'Pranzo al sacco in vetta.' }]),
    pagina_pubblicata: 1,
    ...campi,
  });

describe('testo delle pagine per chi non esegue JavaScript', () => {
  it('home: testo della pagina e prossimi eventi con il link alla loro pagina', async () => {
    const id = await evento();
    const testo = await radice(`${SITO}/`);
    expect(testo).toContain('class="testo-server"');
    expect(testo.match(/<h1>/g)).toHaveLength(1);
    expect(testo).toContain('<h1>Tre Quinti Trekking APS</h1>');
    expect(testo).toContain(`<a href="/eventi/${id}">Monte Prova</a>`);
    expect(testo).toContain('<a href="/associazione">Associazione</a>');
  });

  it('pagina di un evento: dati, descrizione e testi della pagina, senza i nomi degli iscritti', async () => {
    const id = await evento();
    await env.DB.prepare(
      "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite) VALUES (?, 'Ospite Inventato', 'ospite@esempio.it', '3330000000')",
    )
      .bind(id)
      .run();
    const testo = await radice(`${SITO}/eventi/${id}`);
    expect(testo).toContain('<h1>Monte Prova</h1>');
    expect(testo).toContain('12,5 km');
    expect(testo).toContain('Ritrovo: Piazzale di prova');
    expect(testo).toContain('Anello panoramico di prova.');
    expect(testo).toContain('Pranzo al sacco in vetta.');
    expect(testo).not.toContain('Ospite Inventato');
    expect(testo).not.toContain('ospite@esempio.it');
  });

  it('eventi e archivio: elenco con i link', async () => {
    const futuro = await evento({ titolo: 'Uscita futura' });
    const passato = await evento({ titolo: 'Uscita passata', data: traGiorni(-30) });
    const eventi = await radice(`${SITO}/eventi`);
    expect(eventi).toContain(`<a href="/eventi/${futuro}">Uscita futura</a>`);
    expect(eventi).not.toContain('Uscita passata');
    const archivio = await radice(`${SITO}/eventi?vista=archivio`);
    expect(archivio).toContain(`<a href="/eventi/${passato}">Uscita passata</a>`);
  });

  it('pagina del sito pubblicata: testi dei blocchi escapati', async () => {
    await env.DB.prepare(
      "INSERT INTO pagine (slug, titolo, pubblicata, di_base, nel_menu) VALUES ('rifugi', 'Rifugi amici', ?, 0, 1)",
    )
      .bind(JSON.stringify([{ tipo: 'testo', testo: 'I rifugi <script>alert(1)</script> dove ci fermiamo.' }]))
      .run();
    const testo = await radice(`${SITO}/rifugi`);
    expect(testo).toContain('<h1>Rifugi amici</h1>');
    expect(testo).toContain('&lt;script&gt;');
    expect(testo).not.toContain('<script>');
  });

  it('area soci, privacy, pagine inesistenti ed eventi in bozza: nessun testo', async () => {
    const bozza = await evento({ bozza: 1, titolo: 'Uscita in bozza' });
    for (const p of ['/area', '/area/profilo', '/privacy', '/statuto', '/pagina-che-non-esiste', `/eventi/${bozza}`])
      expect(await radice(`${SITO}${p}`), p).toBe('');
  });
});

describe('indice per gli assistenti AI', () => {
  it('llms.txt: nome, pagine e prossimi eventi con indirizzi assoluti', async () => {
    const id = await evento();
    const r = await chiama(`${SITO}/llms.txt`);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/plain');
    const testo = await r.text();
    expect(testo.startsWith('# Tre Quinti Trekking APS\n')).toBe(true);
    expect(testo).toContain(`(${SITO}/eventi)`);
    expect(testo).toContain(`[Monte Prova](${SITO}/eventi/${id})`);
    expect(testo).toContain(`${SITO}/llms-full.txt`);
    expect(testo).not.toContain('/area');
    expect(testo).not.toContain('/api/');
  });

  it('pagine in bozza ed eventi in bozza restano fuori da llms.txt e llms-full.txt', async () => {
    await env.DB.prepare(
      "INSERT INTO pagine (slug, titolo, bozza, pubblicata, di_base, nel_menu) VALUES ('segreta', 'Pagina segreta', '[]', NULL, 0, 0)",
    ).run();
    await evento({ bozza: 1, titolo: 'Uscita in bozza' });
    const id = await evento();
    for (const f of ['/llms.txt', '/llms-full.txt']) {
      const testo = await (await chiama(`${SITO}${f}`)).text();
      expect(testo, f).not.toContain('Pagina segreta');
      expect(testo, f).not.toContain('Uscita in bozza');
    }
    const completo = await (await chiama(`${SITO}/llms-full.txt`)).text();
    expect(completo).toContain(`Indirizzo: ${SITO}/eventi/${id}`);
    expect(completo).toContain('Pranzo al sacco in vetta.');
    expect(completo).toContain('# Domande frequenti');
  });

  it('robots.txt: segnali per le AI e nessuna esclusione delle pagine pubbliche', async () => {
    const testo = await (await chiama(`${SITO}/robots.txt`)).text();
    expect(testo).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes');
    expect(testo).toContain('Disallow: /area');
    expect(testo).not.toMatch(/^Disallow: \/$/m);
    expect(testo).not.toMatch(/GPTBot|ClaudeBot/);
  });
});
