import type { Server } from 'node:http';
import { expect, test } from '@playwright/test';
import { apriVoceDirettivo } from './menu-direttivo';
import { accettaConferme } from './conferma';
import { avviaAnteprima } from './anteprima-server';
import { apriProfilo } from './direttivo';

// Anteprima statica con dati di esempio (change migrazione-stack, task 3.2; spec anteprima): server comune in
// anteprima-server.ts (change impaginazione-sorvegliata).
let server: Server;
let base = '';

test.beforeAll(async () => {
  ({ base, server } = await avviaAnteprima());
});

test.afterAll(() => {
  server?.close();
});

test("l'anteprima si apre senza backend, con avviso e dati di esempio", async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(base);
  await expect(page.locator('.avviso-anteprima')).toContainText('demo@trequinti.it');
  await expect(page.getByText('Il Giro del Diavolo').first()).toBeVisible();
  await expect(page.locator('header img').first()).toHaveJSProperty('complete', true);
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))).toBe(0);

  await page.goto(base + '#/eventi/2');
  await expect(page.getByRole('heading', { name: 'Necessario' })).toBeVisible();
  expect(errori).toEqual([]);
});

test("con l'account dimostrativo si entra nel pannello e ricaricando i dati tornano quelli iniziali", async ({
  page,
}) => {
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Richieste');
  await expect(page.locator('#corpo')).toContainText('Sara');

  await apriVoceDirettivo(page, 'Uscite e pagine');
  await page.getByRole('link', { name: '+ Nuova uscita' }).click();
  await page.getByRole('radio', { name: /Da zero/ }).click();
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByLabel('Titolo *').fill('Uscita inventata in anteprima');
  await page.getByLabel('Data *').fill('2030-06-15');
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByRole('button', { name: "Pubblica l'uscita" }).click();
  await expect(page.locator('.card.evento', { hasText: 'Uscita inventata in anteprima' })).toBeVisible();

  await page.reload();
  await page.goto(base + '#/eventi');
  await expect(page.getByText('Il Giro del Diavolo').first()).toBeVisible();
  await expect(page.getByText('Uscita inventata in anteprima')).toHaveCount(0);
});

test('elenco soci: metodo di accesso, ultimo accesso, conteggi e filtro per metodo', async ({ page }) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Soci');
  const conteggi = page.getByTestId('conteggi-accesso');
  await expect(conteggi).toContainText('Solo password 1');
  // Paolo Doppio su due righe: solo quella con la casella Socio conta (change persone-email-ruoli)
  await expect(conteggi).toContainText('Solo Google 2');
  await expect(conteggi).toContainText('Google + password 1');
  await expect(conteggi).toContainText('Mai entrato 2');
  const riga = (nome: string) => page.locator('tbody tr', { hasText: nome });
  await expect(riga('Prova Luca')).toContainText('Mai entrato');
  await expect(riga('Prova Luca')).not.toContainText('Ultimo accesso'); // mai entrato: basta l'etichetta
  await expect(riga('Esempio Giulia')).toContainText('Google + password');
  await expect(riga('Esempio Giulia')).toContainText('giulia.esempio@gmail.com');
  await expect(riga('Esempio Giulia')).toContainText(/Ultimo accesso: \d{2}\/\d{2}\/\d{4} con Google/);

  await page.getByLabel('Metodo di accesso').selectOption('Solo Google');
  await expect(page.locator('tbody tr')).toHaveCount(2);
  await expect(riga('Campione Marta')).toContainText('Solo Google');
  await expect(conteggi).toContainText('Google + password 1');
});

test('una persona, più email e ruoli: caselle, email in più e unione dei doppioni', async ({ page }) => {
  page.on('dialog', (d) => void d.accept());
  const conferme = await accettaConferme(page);
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo.personale@esempio.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Soci');
  const riga = (testo: string) => page.locator('tbody tr', { hasText: testo });
  // la persona di esempio entra con la email secondaria e ha tre ruoli su una riga
  const demo = riga('Direttivo Demo');
  await expect(demo).toContainText('demo.personale@esempio.it');
  for (const r of ['Socio', 'Direttivo', 'Volontario'])
    await expect(demo.getByRole('switch', { name: r })).toBeChecked();

  // caselle: Volontario dal foglio non si toglie, Socio sì
  const luca = riga('Prova Luca');
  await luca.getByLabel('Volontario').check();
  await expect(luca.getByLabel('Volontario')).toBeChecked();
  await expect(riga('paolo.doppio@esempio.it').getByLabel('Volontario')).toBeDisabled();

  // azioni della riga in un menu che si chiude con Esc (change tabella-soci-leggibile)
  await luca.getByRole('button', { name: 'Azioni per Prova Luca' }).click();
  await expect(luca.getByRole('button', { name: 'Nuova password' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(luca.getByRole('button', { name: 'Nuova password' })).toHaveCount(0);

  // email in più
  await luca.getByRole('button', { name: 'Azioni per Prova Luca' }).click();
  await luca.getByRole('button', { name: 'Altre email' }).click();
  await page.getByLabel('Aggiungi email').fill('luca.casa@esempio.it');
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('luca.casa@esempio.it');
  await page.getByLabel('Aggiungi email').fill('giulia.r@esempio.it');
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText("già di un'altra persona");
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await expect(luca).toContainText('luca.casa@esempio.it');

  // possibili doppioni e unione
  const doppioni = page.getByTestId('doppioni');
  // il riquadro parte chiuso (change direttivo-liste-corte)
  await doppioni.locator('summary').click();
  const gruppo = (testo: string) => page.getByTestId('gruppo-doppioni').filter({ hasText: testo });
  await expect(gruppo('Doppio Paolo')).toContainText('Stesso nome e cognome');
  await gruppo('Doppio Paolo').getByRole('button', { name: 'Unisci' }).click();
  await page
    .getByRole('dialog')
    .getByLabel(/paolo\.doppio@esempio\.it/)
    .check();
  await expect(page.getByTestId('riepilogo-unione')).toContainText('paolo.lavoro@esempio.it');
  // prima di unire si vedono ruoli e stato, e l'avviso sul ruolo Direttivo (change disattivazioni-del-direttivo)
  await expect(page.getByRole('group', { name: /Quale riga tieni/ })).toContainText('Direttivo. Attivo.');
  await expect(page.getByTestId('unione-direttivo')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Unisci' }).click();
  await expect(page.locator('tbody tr', { hasText: 'Doppio Paolo' })).toHaveCount(1);
  const paolo = riga('Doppio Paolo');
  await expect(paolo).toContainText('paolo.lavoro@esempio.it');
  for (const r of ['Socio', 'Direttivo', 'Volontario']) await expect(paolo.getByLabel(r)).toBeChecked();
  await expect(gruppo('Doppio Paolo')).toHaveCount(0);

  // stesso telefono ma persone diverse: "Non è un doppione" lo toglie, "Mostrale di nuovo" lo rimette
  // (change doppioni-scartati)
  await expect(gruppo('Campione Marta')).toContainText('Stesso telefono (333 0000000)');
  await gruppo('Campione Marta').getByRole('button', { name: 'Non è un doppione' }).click();
  await expect(doppioni).toHaveCount(0);
  await expect(page.getByTestId('doppioni-scartati')).toContainText('1 coppia segnata come non doppioni');
  await page.getByRole('button', { name: 'Mostrale di nuovo' }).click();
  await expect(gruppo('Campione Marta')).toContainText('Esempio Giulia');
  await expect(page.getByTestId('doppioni-scartati')).toHaveCount(0);
  // prima di rimetterle il sito avvisa che le scelte si perdono (change conferme-azioni-irreversibili)
  expect(conferme.at(-1)).toContain('"Non è un doppione" si perdono');
});

test('email di primo accesso: stato nel pannello, invio a tutti e pagina del link', async ({ page }) => {
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Soci');
  await page.locator('details.strumenti-soci summary').click();
  const riga = (nome: string) => page.locator('tbody tr', { hasText: nome });
  await expect(riga('Nuova Giulia')).toContainText(/Email inviata il \d{2}\/\d{2}\/\d{4}/);
  await expect(riga('Nuova Giulia').getByRole('button', { name: 'Reinvia email' })).toBeVisible();
  // Luca ha la quota dell'anno scorso: niente invio a tutti, ma il pulsante sul singolo c'è
  await expect(riga('Prova Luca').getByRole('button', { name: 'Invia email' })).toBeVisible();
  await expect(riga('Campione Marta').getByRole('button', { name: /Invia email|Reinvia email/ })).toHaveCount(0);
  const inviti = page.getByTestId('inviti-primo-accesso');
  await expect(inviti.getByRole('button', { name: /Invia a tutti i soci in regola mai entrati \(0\)/ })).toBeDisabled();
  // email di prova (change email-di-prova): indirizzo scelto, poi il caso della delega mancante
  const prova = inviti.getByTestId('email-prova');
  await expect(prova.getByLabel('Email di prova a')).not.toHaveValue('');
  await prova.getByLabel('Email di prova a').fill('casella.scelta@esempio.it');
  await prova.getByRole('button', { name: 'Invia email di prova' }).click();
  await expect(prova.locator('.msg.ok')).toContainText('Email di prova inviata a casella.scelta@esempio.it');
  await prova.getByLabel('Email di prova a').fill('errore@esempio.it');
  await prova.getByRole('button', { name: 'Invia email di prova' }).click();
  await expect(prova.locator('.msg.err')).toContainText('unauthorized_client');
  await expect(prova.locator('.msg.err')).toContainText('Delega a livello di dominio');
  await riga('Prova Luca').getByRole('button', { name: 'Invia email' }).click();
  await expect(riga('Prova Luca')).toContainText('Email inviata il');

  // il link dell'email: il socio sceglie la password ed entra
  // il socio apre il link dell'email in una pagina nuova (i dati di esempio ripartono da capo)
  await page.goto(base + '#/primo-accesso?t=esempio');
  await page.reload();
  await expect(page.getByText('Ciao Giulia')).toBeVisible();
  await expect(page).not.toHaveURL(/t=esempio/);
  await page.getByLabel('Password (min. 10 caratteri)').fill('password-di-giulia');
  await page.getByLabel('Ripeti la password').fill('password-di-giulia');
  await page.getByRole('button', { name: /Crea l.accesso ed entra/ }).click();
  await expect(page.getByRole('heading', { name: 'Ciao Giulia' })).toBeVisible();
});

test('statistiche e prossima uscita con i fogli di esempio (change strumenti-direttivo)', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Statistiche');
  const totali = page.getByTestId('totali-statistiche');
  await expect(totali).toContainText('7uscite');
  await page.getByLabel('Cerca escursionista o uscita').fill('sara vetta');
  await expect(totali).toContainText('1escursionisti');
  await expect(page.locator('svg[role="img"]')).toBeVisible();

  // l'assistente ora si apre da Uscite, con "Proponi il percorso" (change direttivo-snello)
  await apriVoceDirettivo(page, 'Uscite');
  await page.getByRole('link', { name: 'Proponi il percorso' }).click();
  await expect(page.getByTestId('riepilogo-assistente')).toContainText('6 percorsi');
  await page.getByLabel('Escludi i percorsi fatti negli ultimi 12 mesi').uncheck();
  await expect(page.locator('article.proposta').first()).toBeVisible();
  await page.getByLabel('Difficoltà massima').selectOption({ label: 'Facile' });
  await expect(page.locator('article.proposta h3')).toHaveCount(2);
  expect(errori).toEqual([]);
});

test('foglio Wrapped modificato a mano: avviso nelle Uscite e differenze applicate (change wrapped-dal-sito)', async ({
  page,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  const testi = await accettaConferme(page);
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  // l'avviso non sta più in Uscite: le differenze si guardano in Statistiche (change direttivo-liste-corte)
  await apriVoceDirettivo(page, 'Uscite e pagine');
  await expect(page.getByTestId('avviso-wrapped')).toHaveCount(0);
  await apriVoceDirettivo(page, 'Statistiche');
  const card = page.getByTestId('differenze-wrapped');
  await expect(card).toContainText('Ci sono 4 differenze');
  const applica = card.getByRole('button', { name: /^Applica/ });
  await expect(applica).toBeDisabled();
  await card.getByLabel(/Cosa fare: Sara Vetta/).selectOption({ label: 'Porta sul sito' });
  await card.getByLabel(/Cosa fare: Ospite Amico/).selectOption({ label: 'Ignora sempre' });
  await card.getByLabel(/Cosa fare: Luca Sentiero/).selectOption({ label: 'Scrivi nel foglio' });
  await card.getByLabel(/Cosa fare: 10,5 km/).selectOption({ label: 'Aggiorna l’evento' });
  await applica.click();
  await expect(card).toContainText('Il foglio Wrapped coincide con il sito.');
  await expect(card).toContainText('3 applicate, 1 ignorata.');
  expect(testi.join(' ')).toContain('Applicare 4 scelte?');
  expect(errori).toEqual([]);
});

test('le mie uscite: storico, numeri sulle auto e badge (change area-socio-arricchita, livelli-badge-sfide)', async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('link', { name: 'Traguardi' }).click();

  const storico = page.getByTestId('storico');
  await expect(storico).toContainText('6eventi fatti'); // con l'evento di 3 giorni fa (change gradimento-uscite)
  await expect(storico).toContainText('57km a piedi');
  await expect(storico).toContainText('3.500metri di salita'); // punto delle migliaia sempre, come "1.000 m" dei traguardi
  const auto = page.locator('.storico-auto');
  await expect(auto.locator('li', { hasText: 'Con la tua auto' })).toContainText('2 volte');
  await expect(auto.locator('li', { hasText: 'Posti offerti' })).toContainText('5');
  await expect(auto.locator('li', { hasText: 'In auto con altri' })).toContainText('2 volte');
  await expect(auto.locator('li', { hasText: 'Direttamente alla partenza' })).toContainText('1 volta');

  // con il gioco acceso i traguardi diventano badge della collezione (change livelli-badge-sfide)
  await expect(page.getByTestId('traguardi')).toHaveCount(0);
  // i badge non presi sono dietro "Mostra tutti" (change area-soci-compatta)
  await page.getByRole('button', { name: /Mostra tutti i badge/ }).click();
  const badge = (id: string) => page.getByTestId('gioco-badge').locator(`[data-badge="${id}"]`);
  await expect(badge('primo-passo')).toHaveClass(/preso/);
  await expect(badge('mille')).toHaveClass(/preso/);
  await expect(badge('ee')).toHaveClass(/preso/);
  await expect(badge('habitue')).not.toHaveClass(/preso/);
  await expect(badge('habitue')).toContainText('ancora 4');
  await expect(badge('autista')).toContainText('ancora 3');

  // compagni di viaggio: chi ha scelto di non comparire resta contato senza nome
  const compagni = page.getByTestId('compagni');
  await expect(compagni.locator('li').first()).toContainText('Giulia R.');
  await expect(compagni.locator('li').nth(1)).toContainText("Un'altra persona");
  await expect(compagni).toContainText('4 soci diversi');

  // nel Profilo la scelta di non comparire: l'interruttore segue la risposta del server
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
  await apriProfilo(page);
  const scelta = page.getByRole('switch', {
    name: 'Non mostrare il mio nome tra i compagni di viaggio degli altri soci',
  });
  await expect(scelta).not.toBeChecked();
  await scelta.click();
  await expect(scelta).toBeChecked();
});

test('avatar da escursionista: scelta, salvataggio e ritorno alle iniziali (change area-socio-arricchita)', async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  const pulsante = page.getByRole('button', { name: /^Account di / });
  // senza avatar: iniziali di nome e cognome
  await expect(pulsante).toHaveText('DD');
  await pulsante.click();
  await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
  await apriProfilo(page);

  await page.getByRole('button', { name: 'Scegli avatar' }).click();
  const editor = page.getByRole('dialog');
  await editor.getByRole('tab', { name: 'Capelli' }).click();
  await editor.getByRole('button', { name: 'Ricci' }).click();
  await expect(editor.getByRole('button', { name: 'Ricci' })).toHaveAttribute('aria-pressed', 'true');
  await editor.getByRole('tab', { name: 'Cappello' }).click();
  await editor.getByRole('button', { name: 'Alpino' }).click();
  await editor.getByRole('button', { name: 'Salva' }).click();
  await expect(editor).toBeHidden();
  await expect(page.getByText('Avatar salvato.')).toBeVisible();

  // barra e testata mostrano il disegno al posto delle iniziali
  await expect(pulsante.locator('svg')).toBeVisible();
  await expect(pulsante).not.toHaveText('DD');
  await expect(page.locator('.area-saluto svg')).toBeVisible();

  await page.getByRole('button', { name: 'Togli avatar' }).click();
  await expect(pulsante).toHaveText('DD');
  await expect(page.getByRole('button', { name: 'Scegli avatar' })).toBeVisible();
});

test('con una finestra aperta la pagina sotto resta ferma (change pagina-ferma-con-finestre)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
  await apriProfilo(page);
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-pagina-ferma');

  await page.getByRole('button', { name: 'Scegli avatar' }).click();
  const finestra = page.getByRole('dialog');
  await expect(finestra).toBeVisible();
  await expect(html).toHaveAttribute('data-pagina-ferma', '');
  await expect(html).toHaveCSS('overflow', 'hidden');
  const prima = await page.evaluate(() => scrollY);
  // rotella sul velo scuro, fuori dalla finestra: la pagina non si muove
  await page.mouse.move(195, 4);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(prima);

  await page.keyboard.press('Escape');
  await expect(finestra).toBeHidden();
  await expect(html).not.toHaveAttribute('data-pagina-ferma');
  expect(await page.evaluate(() => scrollY)).toBe(prima);
  // chiusa la finestra la pagina torna a scorrere
  await page.mouse.wheel(0, prima > 0 ? -300 : 300);
  await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(prima);
});

test('Profilo: preferenze per le auto nel modulo di iscrizione e contatto di emergenza (change area-socio-arricchita)', async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
  await apriProfilo(page);

  // Per le uscite: auto e posti abituali, zona di partenza
  const uscite = page.locator('.impostazione-corpo > .card', {
    has: page.getByRole('heading', { name: 'Per le uscite' }),
  });
  await uscite.getByRole('switch', { name: 'Di solito vengo con la mia auto' }).click();
  await uscite.getByLabel(/Posti liberi di solito/).fill('2');
  await uscite.getByLabel(/Parto da/).fill('Capannori');
  await uscite.getByRole('button', { name: 'Salva' }).click();
  await expect(uscite.getByText('Salvato.')).toBeVisible();

  // Contatto di emergenza: il nome da solo non basta
  const emergenza = page.locator('.impostazione-corpo > .card', {
    has: page.getByRole('heading', { name: 'Contatto di emergenza' }),
  });
  await expect(emergenza).toContainText('la vede solo il direttivo');
  await emergenza.getByLabel('Nome').fill('Familiare Inventato');
  await emergenza.getByRole('button', { name: 'Salva' }).click();
  await expect(emergenza).toContainText('Scrivi anche il telefono del contatto di emergenza.');
  await emergenza.getByLabel('Telefono').fill('333 5555555');
  await emergenza.getByRole('button', { name: 'Salva' }).click();
  await expect(emergenza).toContainText('Contatto salvato.');
  await expect(emergenza.getByRole('button', { name: 'Cancella contatto' })).toBeVisible();

  // il modulo di una nuova uscita parte dalle preferenze, e cambiarle per l'uscita non tocca il Profilo
  await page.locator('.schede').getByRole('link', { name: 'Eventi', exact: true }).click();
  await page.getByRole('button', { name: 'Iscriviti' }).first().click();
  const auto = page.getByLabel(/Vengo con la mia auto/);
  await expect(auto).toBeChecked();
  await expect(page.getByLabel(/Posti liberi in auto/)).toHaveValue('2');
  await auto.uncheck();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Conferma|lista d’attesa/ })
    .click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
  await apriProfilo(page);
  await expect(page.getByRole('switch', { name: 'Di solito vengo con la mia auto' })).toBeChecked();
});

test('I tuoi dati personali: scarico, richiesta al direttivo e richiesta gestita (change area-socio-arricchita)', async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
  await apriProfilo(page);

  // scarico dei propri dati in un file JSON
  const dati = page.locator('.impostazione-corpo > .card', {
    has: page.getByRole('heading', { name: 'I tuoi dati personali' }),
  });
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    dati.getByRole('button', { name: 'Scarica i miei dati' }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^tre-quinti-miei-dati-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(dati).toContainText('File scaricato.');

  // richiesta di cancellazione: compare tra quelle in attesa, la seconda uguale è rifiutata
  await dati.getByLabel('Cosa chiedi').selectOption('cancellazione');
  await dati.getByLabel('Dettagli (facoltativo)').fill('Prova di richiesta');
  await dati.getByRole('button', { name: 'Invia richiesta' }).click();
  await expect(dati.getByTestId('richieste-aperte')).toContainText('Cancellazione');
  await expect(dati.getByTestId('richieste-aperte')).toContainText(/Richiesta inviata il \w+ \d+ \w+ \d{4}/);
  await dati.getByLabel('Cosa chiedi').selectOption('cancellazione');
  await dati.getByRole('button', { name: 'Invia richiesta' }).click();
  await expect(dati).toContainText('Hai già una richiesta di questo tipo in attesa.');

  // il direttivo la vede nella scheda Richieste e la segna come gestita
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Richieste');
  await expect(page.getByRole('heading', { name: 'Richieste sui dati personali' })).toBeVisible();
  const richiesta = page.getByTestId('richiesta-dati').filter({ hasText: 'Cancellazione' });
  await expect(richiesta).toContainText('Prova di richiesta');
  page.once('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await richiesta.getByRole('button', { name: 'Segna come gestita' }).click();
  await expect(richiesta).toHaveCount(0);
  await expect(page.getByText(/Gestite negli ultimi 30 giorni: Cancellazione di Demo/)).toBeVisible();
});

test("copertina social di un'uscita dal pannello del direttivo (change copertine-social)", async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await page.goto(base + '#/area/direttivo/uscite');
  await page.getByRole('button', { name: 'Copertina social' }).first().click();
  const finestra = page.getByRole('dialog');
  await expect(finestra.getByRole('heading', { name: 'Copertina social' })).toBeVisible();
  const storia = finestra.locator('.copertina-storia img');
  await expect(storia).toBeVisible();
  expect(await storia.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([1080, 1920]);
  const scarica = page.waitForEvent('download');
  await finestra.locator('.copertina-storia').getByRole('link', { name: 'Scarica' }).click();
  expect((await scarica).suggestedFilename()).toMatch(/^copertina-[a-z0-9-]+-storia\.png$/);
  await finestra.getByLabel('Scegli la foto della copertina').setInputFiles('public/img/home.jpg');
  await expect(finestra.getByRole('button', { name: 'Cambia foto' })).toBeVisible();
  await expect(finestra.getByLabel('Testo per Telegram')).toHaveValue(/eventi\/\d+/);
  await expect(finestra.getByRole('link', { name: 'Scarica' }).first()).toBeVisible();
  await page.waitForTimeout(500);
  await finestra.locator('.copertina-storia img').screenshot({ path: 'test-results/storia.png' });
  await page.screenshot({ path: 'test-results/copertine.png', fullPage: false });
  expect(errori).toEqual([]);
});

test("foglio iscritti di un'uscita: apri, Riprova dopo un errore e crea se manca (change fogli-iscritti-uscite)", async ({
  page,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await page.goto(base + '#/area/direttivo/uscite');
  await page
    .locator('.card.evento', { hasText: 'Il Giro del Diavolo' })
    .getByRole('button', { name: /^Iscritti/ })
    .click();
  const finestra = page.getByRole('dialog');
  const link = finestra.getByRole('link', { name: /^Apri foglio iscritti/ });
  await expect(link).toHaveAttribute('href', 'https://docs.google.com/spreadsheets/d/anteprima-2/edit');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(finestra.getByTestId('foglio-errore')).toContainText('Google Fogli: errore 503');
  await page.screenshot({ path: 'test-results/foglio-iscritti.png' });
  await finestra.getByRole('button', { name: 'Riprova' }).click();
  await expect(finestra.getByTestId('foglio-errore')).toHaveCount(0);
  await expect(finestra.getByText('Foglio iscritti aggiornato.')).toBeVisible();
  await expect(finestra.getByRole('button', { name: /Crea foglio iscritti/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  // uscita senza foglio: lo si crea dalla finestra e compare il link
  await page
    .locator('.card.evento', { hasText: 'Via Francigena' })
    .getByRole('button', { name: /^Iscritti/ })
    .click();
  const seconda = page.getByRole('dialog');
  await expect(seconda.getByRole('link', { name: /^Apri foglio iscritti/ })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/foglio-da-creare.png' });
  await seconda.getByRole('button', { name: /Crea foglio iscritti/ }).click();
  await expect(seconda.getByText('Foglio iscritti creato.')).toBeVisible();
  await expect(seconda.getByRole('link', { name: /^Apri foglio iscritti/ })).toHaveAttribute(
    'href',
    'https://docs.google.com/spreadsheets/d/anteprima-3/edit',
  );
  await expect(seconda.getByRole('button', { name: /Crea foglio iscritti/ })).toHaveCount(0);
  expect(errori).toEqual([]);
});

test('il tuo anno con 3/5: scheda a dicembre e immagine, niente scheda a marzo (change anno-con-tre-quinti)', async ({
  page,
}) => {
  // i dati finti dell'anteprima sono relativi a oggi: con l'orologio fermo al 20 dicembre le uscite fatte sono del 2026
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00'));
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('link', { name: 'Traguardi' }).click();
  const anno = page.getByTestId('tuo-anno');
  await expect(anno.getByRole('heading', { name: /Il tuo anno con 3\/5\s*,\s*2026/ })).toBeVisible();
  await expect(anno).toContainText('eventi fatti');
  await expect(anno).toContainText('Con chi hai viaggiato di più');
  await anno.getByRole('button', { name: "Crea l'immagine da condividere" }).click();
  const finestra = page.getByRole('dialog');
  await expect(finestra.getByRole('img', { name: /Il mio 2026 con 3\/5/ })).toBeVisible();
  await expect(finestra.getByRole('link', { name: 'Scarica' })).toHaveAttribute(
    'download',
    'il-mio-2026-con-tre-quinti.png',
  );
  await finestra.getByRole('button', { name: 'Chiudi' }).click();

  // il direttivo la spegne dalle funzioni del sito e la scheda sparisce
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Impostazioni');
  await page.locator('details.impostazione summary', { hasText: 'Funzioni del sito' }).click();
  // le funzioni sono divise in gruppi che si aprono (change direttivo-ordinato)
  await page.locator('details.funzioni-gruppo summary', { hasText: 'Area soci' }).click();
  const interruttore = page.getByRole('switch', { name: 'Il tuo anno con 3/5' });
  await expect(interruttore).toBeChecked();
  await interruttore.click();
  await expect(interruttore).not.toBeChecked();
  await page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: 'Area soci' }).click();
  await page.getByRole('link', { name: 'Traguardi' }).click();
  await expect(page.getByTestId('storico')).toBeVisible();
  await expect(page.getByTestId('tuo-anno')).toHaveCount(0);

  // ricaricando, l'anteprima riparte dai dati iniziali: si rientra
  await page.clock.setFixedTime(new Date('2027-03-20T10:00:00'));
  await page.reload();
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('link', { name: 'Traguardi' }).click();
  await expect(page.getByTestId('storico')).toBeVisible();
  await expect(page.getByTestId('tuo-anno')).toHaveCount(0);
});

test('il tuo anno con 3/5: storia animata a schermo intero (change anno-storia-animata)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('link', { name: 'Traguardi' }).click();
  await page.getByTestId('tuo-anno').getByRole('button', { name: 'Guarda il tuo anno' }).click();
  const storia = page.getByRole('dialog', { name: 'Il tuo 2026 con 3/5' });
  await expect(storia).toBeVisible();
  // con movimento ridotto la storia resta ferma sulla prima schermata (spec "Storia con movimento ridotto")
  await expect(storia).toContainText('Schermata 1 di');
  await expect(storia).toContainText('Il tuo anno con 3/5, 2026');
  const avanti = storia.getByRole('button', { name: 'Schermata successiva' });
  await avanti.click();
  await expect(storia).toContainText(/Quest'anno hai fatto \d+ event/);
  await storia.getByRole('button', { name: 'Schermata precedente' }).click();
  await expect(storia).toContainText('Schermata 1 di');
  await page.keyboard.press('ArrowRight');
  await expect(storia).toContainText('Schermata 2 di');
  // fino alla fine: i compagni compaiono solo nella storia, il gruppo con i soli totali
  for (let i = 0; i < 10 && (await avanti.count()); i++) await avanti.click();
  await expect(storia).toContainText('Il mio 2026 con 3/5');
  await expect(storia.getByRole('button', { name: "Salva l'immagine" })).toBeVisible();
  await storia.getByRole('button', { name: "Salva l'immagine" }).click();
  const img = page.getByRole('dialog', { name: /Il tuo 2026 in un.immagine/ });
  await expect(img.getByRole('img', { name: /Il mio 2026 con 3\/5/ })).toBeVisible();
  await img.getByRole('button', { name: 'Chiudi' }).click();
  await storia.getByRole('button', { name: 'Rivedi' }).click();
  await expect(storia).toContainText('Schermata 1 di');
  await page.keyboard.press('Escape');
  await expect(storia).toHaveCount(0);
});

test("com'è andata: voto dopo l'uscita e gradimento anonimo per il direttivo (change gradimento-uscite)", async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  const domanda = page.getByTestId('gradimento');
  await expect(domanda.getByRole('heading', { name: "Com'è andata?" })).toBeVisible();
  await expect(domanda).toContainText('Pulizia del sentiero 3');
  await domanda.getByRole('button', { name: 'Invia' }).click();
  await expect(domanda).toContainText('Scegli un voto da 1 a 5.');
  await domanda.getByRole('radio', { name: /4\s*Molto bene/ }).check();
  await domanda.getByLabel('Vuoi aggiungere qualcosa? (facoltativo)').fill('Bella mattinata');
  await domanda.getByRole('button', { name: 'Invia' }).click();
  await expect(domanda).toContainText('senza il tuo nome');
  await domanda.getByRole('button', { name: 'Chiudi' }).click();
  await expect(page.getByTestId('gradimento')).toHaveCount(0);

  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Statistiche');
  const riquadro = page.getByTestId('gradimento-uscite');
  const riga = riquadro.locator('tr', { hasText: 'Pulizia del sentiero 3' });
  await expect(riga).toContainText('4 su 5');
  await riga.getByText('1 nota').click();
  await expect(riga).toContainText('Bella mattinata');
});

test('storico delle presenze: anteprima, nomi da abbinare e importazione (change storico-presenze)', async ({
  page,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Foglio soci');
  const box = page.getByTestId('storico-presenze');
  await box
    .getByLabel('Link del foglio')
    .fill('https://docs.google.com/spreadsheets/d/esempio-di-prova-1234567890/edit');
  await box.getByRole('button', { name: 'Anteprima' }).click();
  const anteprima = page.getByTestId('anteprima-storico');
  await expect(anteprima).toContainText('2 escursioni, 8 presenze abbinate');
  await expect(anteprima).toContainText('nuovo in archivio');
  await expect(anteprima).toContainText('(2 giorni)');
  await anteprima.getByLabel('Socio per Luca Prova').selectOption({ label: 'Luca Prova' });
  await anteprima.getByRole('button', { name: 'Importa le presenze' }).click();
  await expect(box).toContainText('Salvate 8 presenze');
  await expect(box).toContainText('1 evento resta da controllare nel registro presenze');
  await expect(anteprima).toHaveCount(0);
  expect(errori).toEqual([]);
});

test('Pagine del sito da computer: elenco largo a sinistra e menu a destra (change direttivo-snello)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1167, height: 900 });
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Pagine del sito');
  const elenco = page.locator('.pagine-elenco');
  const menu = page.locator('.pagine-menu');
  await expect(elenco).toBeVisible();
  const e = await elenco.boundingBox();
  const m = await menu.boundingBox();
  // la riga di rimando a Impostazioni sta sopra, su tutta la larghezza, e non prende la colonna dell'elenco
  expect(e && m && e.width > m.width * 1.5).toBe(true);
  expect(e && m && e.x < m.x && Math.abs(e.y - m.y) < 2).toBe(true);
});

test('foto non usate: elenco, eliminazione con conferma e interruttore (change manutenzione-codice)', async ({
  page,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Pagine del sito');
  const box = page.getByTestId('foto-non-usate');
  await box.getByRole('button', { name: 'Cerca le foto non usate' }).click();
  await expect(box).toContainText('3 foto non usate');
  await expect(box.locator('.foto-griglia img')).toHaveCount(3);
  await box
    .getByRole('button', { name: /^Elimina la foto caricata/ })
    .first()
    .click();
  await expect(box).toContainText('Foto eliminata.');
  await expect(box.locator('.foto-griglia img')).toHaveCount(2);
  await box.getByRole('button', { name: 'Elimina tutte le foto mostrate' }).click();
  await expect(box).toContainText('Nessuna foto da eliminare');

  // spenta dalle funzioni del sito (in Gestione › Impostazioni), il riquadro sparisce
  await apriVoceDirettivo(page, 'Impostazioni');
  await page.locator('details.impostazione summary', { hasText: 'Funzioni del sito' }).click();
  await page.locator('details.funzioni-gruppo summary', { hasText: 'Strumenti del direttivo' }).click();
  const interruttore = page.getByRole('switch', { name: 'Foto non usate' });
  await interruttore.click();
  await expect(interruttore).not.toBeChecked();
  await apriVoceDirettivo(page, 'Pagine');
  await expect(box).toHaveCount(0);
  expect(errori).toEqual([]);
});

test('chiavi in scadenza: numero nel menu, data nuova e destinatari (change avvisi-chiavi-in-scadenza)', async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto(base + '#/area/direttivo/uscite');
  const gruppi = page.getByRole('navigation', { name: 'Gruppi del direttivo' });
  // nell'anteprima una chiave è scaduta ieri, una scade tra 12 giorni e una tra 290
  await expect(gruppi.getByRole('link', { name: 'Gestione 2 chiavi in scadenza' })).toBeVisible();
  await apriVoceDirettivo(page, 'Impostazioni');
  await expect(page.locator('.schede').getByRole('link', { name: 'Impostazioni 2 chiavi in scadenza' })).toBeVisible();
  const riga = page.locator('details.impostazione summary', { hasText: 'Avvisi tecnici' });
  await expect(riga).toContainText('2 chiavi in scadenza');
  await riga.click();
  const modulo = page.getByRole('form', { name: 'Avvisi tecnici' });
  await expect(modulo.locator('.tag')).toHaveText([
    'scaduta da 1 giorno',
    'scade tra 12 giorni',
    'scade tra 290 giorni',
  ]);
  const salva = modulo.getByRole('button', { name: 'Salva gli avvisi' });
  await expect(salva).toBeDisabled();

  // rinnovata: la data nuova la toglie da quelle in scadenza
  await modulo.getByRole('group', { name: 'Chiave 1' }).getByLabel('Scade il').fill('2099-01-10');
  await modulo.getByLabel('Chi riceve gli avvisi').fill('uno@esempio.it\ndue@');
  await salva.click();
  await expect(modulo.getByRole('alert')).toContainText('due@');
  await modulo.getByLabel('Chi riceve gli avvisi').fill('uno@esempio.it, due@esempio.it');
  await salva.click();
  await expect(modulo).toContainText('Salvati.');
  await expect(modulo.getByRole('alert')).toHaveCount(0);
  await expect(modulo.getByLabel('Chi riceve gli avvisi')).toHaveValue('uno@esempio.it\ndue@esempio.it');
  await expect(gruppi.getByRole('link', { name: 'Gestione 1 chiave in scadenza' })).toBeVisible();

  // chiave nuova senza data: il browser si ferma sul campo; tolta la riga il fuoco torna su "Aggiungi"
  await modulo.getByRole('button', { name: 'Aggiungi una chiave' }).click();
  await expect(modulo.getByRole('group', { name: 'Chiave 4' }).getByLabel('Nome')).toBeFocused();
  await page.keyboard.type('CHIAVE_NUOVA');
  await salva.click();
  await expect(modulo.getByRole('group', { name: 'Chiave 4' }).getByLabel('Scade il')).toBeFocused();
  await modulo.getByRole('button', { name: 'Togli CHIAVE_NUOVA' }).click();
  await expect(modulo.getByRole('button', { name: 'Aggiungi una chiave' })).toBeFocused();
});

test('limite delle email: si cambia da Impostazioni (change limite-email-regolabile)', async ({ page }) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto(base + '#/area/direttivo/impostazioni');
  await page.locator('details.impostazione > summary', { hasText: 'Limite delle email' }).click();
  const modulo = page.getByRole('form', { name: 'Limite delle email' });
  const campo = modulo.getByLabel('Email al massimo in 24 ore');
  await expect(campo).toHaveValue('400');
  await campo.fill('2500');
  await modulo.getByRole('button', { name: 'Salva il limite' }).click();
  await expect(modulo.getByRole('alert')).toContainText('da 200 a 450');
  await expect(campo).toBeFocused();
  await campo.fill('300');
  await modulo.getByRole('button', { name: 'Salva il limite' }).click();
  await expect(modulo).toContainText('Salvato.');
  await expect(campo).toHaveValue('300');
  await expect(modulo).toContainText('su 300');
});

test('calendario del direttivo: ID e invitati da Impostazioni (change calendario-direttivo)', async ({ page }) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto(base + '#/area/direttivo/impostazioni');
  await page.locator('details.impostazione > summary', { hasText: 'Calendario del direttivo' }).click();
  const modulo = page.getByRole('form', { name: 'Calendario del direttivo' });
  const invitati = modulo.getByLabel('Chi è invitato');
  await modulo.getByLabel('ID del calendario').fill('prova@group.calendar.google.com');
  await invitati.fill('uno@esempio.it\nsbagliato');
  await modulo.getByRole('button', { name: 'Salva il calendario' }).click();
  await expect(modulo.getByRole('alert')).toContainText('"sbagliato" non è valido');
  await invitati.fill('Uno@esempio.it, due@esempio.it');
  await modulo.getByRole('button', { name: 'Salva il calendario' }).click();
  await expect(modulo).toContainText('Salvato.');
  await expect(modulo).toContainText('Uscite future in calendario');
  await expect(invitati).toHaveValue('uno@esempio.it\ndue@esempio.it');
});

test('avvisi tecnici: spiegazioni, altri secret e modifiche dal pannello (change spiegazione-chiavi e spiegazioni-nel-database)', async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto(base + '#/area/direttivo/impostazioni');
  const riga = page.locator('details.impostazione', { has: page.locator('.avvisi-tecnici') });
  await riga.locator('> summary').click();
  const modulo = page.getByRole('form', { name: 'Avvisi tecnici' });

  const conosciuta = modulo.getByRole('group', { name: 'Chiave 1' });
  await expect(conosciuta).toContainText('minuti e spesa di Actions');
  await expect(conosciuta).toContainText('Cloudflare, Worker di produzione');
  await expect(conosciuta.getByRole('link', { name: 'Passi per rinnovarla (GH_BILLING_TOKEN)' })).toHaveAttribute(
    'href',
    /contributi-e-segreti\.md#rinnovare-un-token-github$/,
  );
  await expect(conosciuta.getByLabel('A cosa serve')).toHaveCount(0);
  // il nome più lungo si legge intero
  const nome = modulo.getByRole('group', { name: 'Chiave 3' }).getByLabel('Nome');
  await expect(nome).toHaveValue('CLOUDFLARE_API_TOKEN_ANTEPRIMA');
  const intero = (i: HTMLElement) => i.scrollWidth <= i.clientWidth && i.scrollHeight <= i.clientHeight;
  for (const width of [360, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await nome.evaluate(intero)).toBe(true);
  }

  // aperta la card non c'è niente da salvare; una chiave senza spiegazione mostra solo nome e data
  await expect(modulo.getByRole('group', { name: 'Chiave 3' }).locator('dl')).toHaveCount(0);
  const salva = modulo.getByRole('button', { name: 'Salva gli avvisi' });
  await expect(salva).toBeDisabled();
  await conosciuta.getByRole('button', { name: 'Modifica la spiegazione' }).click();
  await expect(conosciuta.getByLabel('A cosa serve')).toBeFocused();
  await conosciuta.getByLabel('Dove è salvata').fill('ghp_' + 'finto'.repeat(4));
  await salva.click();
  await expect(modulo.getByRole('alert')).toContainText('"GH_BILLING_TOKEN" contiene qualcosa che somiglia');
  await conosciuta.getByLabel('Dove è salvata').fill('Nel cassetto');
  await salva.click();
  await expect(modulo).toContainText('Salvati.');
  await expect(modulo.getByRole('alert')).toHaveCount(0);
  await expect(conosciuta).toContainText('Nel cassetto');

  await expect(modulo.getByRole('link', { name: 'Guida completa a chiavi e secret' })).toBeVisible();
  const fisse = modulo.locator('details', { hasText: 'Chiavi senza scadenza' });
  await fisse.locator('summary').click();
  await expect(fisse.getByRole('group', { name: 'Chiave senza scadenza 1' }).getByLabel('Nome')).toHaveValue(
    'GMAIL_SA_EMAIL, GMAIL_SA_KEY',
  );
  await expect(fisse.getByLabel('Scade il')).toHaveCount(0);

  // impostazione nuova senza nome: chiusa la sezione, Salva la riapre sul campo da scrivere
  const impostazioni = modulo.locator('details', { hasText: 'Impostazioni salvate come secret' });
  await impostazioni.locator('summary').click();
  await expect(impostazioni).toContainText('Foglio delle domande del quiz');
  await impostazioni.getByRole('button', { name: 'Togli QUIZ_FOGLIO_ID' }).click();
  await impostazioni.getByRole('button', { name: "Aggiungi un'impostazione" }).click();
  const nuova = impostazioni.getByRole('group').last();
  await expect(nuova.getByLabel('Nome')).toBeFocused();
  await impostazioni.locator('summary').click();
  await expect(nuova).toBeHidden();
  await salva.click();
  await expect(nuova.getByLabel('Nome')).toBeFocused();
  await page.keyboard.type('CARTELLA_FOTO');
  await nuova.getByLabel('Che cosa contiene').fill('Cartella delle foto');
  await salva.click();
  await expect(modulo).toContainText('Salvati.');
  await expect(nuova).toContainText('Cartella delle foto');
  // tolta e salvata, la voce non c'è più nemmeno riaprendo la pagina
  await page.goto(base + '#/area/direttivo/uscite');
  await expect(riga).toHaveCount(0);
  await page.goto(base + '#/area/direttivo/impostazioni');
  await riga.locator('> summary').click();
  await impostazioni.locator('summary').click();
  await expect(impostazioni).toContainText('Cartella delle foto');
  await expect(impostazioni).not.toContainText('Foglio delle domande del quiz');
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const campo of await modulo.getByLabel('Nome').all()) expect(await campo.evaluate(intero)).toBe(true);
  }
});

test('calendario del mese: immagini e testo per Telegram (change calendario-social)', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto(base + '#/area/direttivo/uscite');
  await page.getByRole('button', { name: 'Calendario del mese' }).click();
  const finestra = page.getByRole('dialog');
  const oggi = new Date();
  await finestra.locator('#cal-mese').fill(`${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}`);
  const storia = finestra.locator('.copertina-storia img');
  await expect(storia).toBeVisible();
  expect(await storia.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([1080, 1920]);
  await expect(finestra.getByLabel('Testo per Telegram')).toHaveValue(/^Le uscite di /);
  expect(errori).toEqual([]);
});

test('post social: testo proposto, carosello e didascalia (change post-social)', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto(base + '#/area/direttivo/social');
  await expect(page.getByLabel('Didascalia per Instagram e Telegram')).toHaveValue(/Lo sapevi\?/);
  await expect(page.locator('.anteprime-post img')).toHaveCount(1);
  // firma della guida a scelta (change firma-guida-curiosita)
  await expect(page.getByLabel('Firma', { exact: true })).toHaveValue('A cura di @simonettimattiaguida');
  await expect(page.getByLabel('Didascalia per Instagram e Telegram')).toHaveValue(/@simonettimattiaguida/);
  // una foto che il browser non sa aprire lo dice (change dettagli-interfaccia)
  await page
    .getByLabel('Scegli la foto del post')
    .setInputFiles({ name: 'foto.heic', mimeType: 'image/heic', buffer: Buffer.from('non è una foto') });
  await expect(page.getByRole('alert')).toContainText('prova con un JPG o un PNG');
  await page.getByLabel('Inserisci la firma della guida').uncheck();
  await expect(page.getByLabel('Didascalia per Instagram e Telegram')).not.toHaveValue(/simonettimattiaguida/);
  await page.getByRole('tab', { name: 'Annuncio' }).click();
  await expect(page.getByLabel('Inserisci la firma della guida')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Carosello' }).click();
  await expect(page.getByLabel('Inserisci la firma della guida')).not.toBeChecked();
  await page.getByLabel('Inserisci la firma della guida').check();
  await expect(page.getByLabel('Didascalia per Instagram e Telegram')).toHaveValue(/@simonettimattiaguida/);
  await page.getByLabel('Titolo').nth(1).fill('Acqua, tanta acqua');
  await expect(page.locator('.anteprime-post img')).toHaveCount(7);
  const img = page.locator('.anteprime-post img').first();
  expect(await img.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([1080, 1350]);
  expect(errori).toEqual([]);
});

test('uscendo dagli altri dispositivi si toglie anche un account Google (change accessi-chiusi-insieme)', async ({
  page,
}) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('paolo.lavoro@esempio.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.getByRole('navigation', { name: 'Sezione' }).waitFor();
  await page.goto(base + '#/area/profilo');
  await apriProfilo(page);
  await page.getByRole('button', { name: 'Esci da tutti gli altri dispositivi' }).click();
  const finestra = page.getByRole('alertdialog').or(page.getByRole('dialog'));
  await finestra.getByLabel('paolo.lavoro@esempio.it').check();
  await finestra.getByRole('button', { name: 'Fai uscire' }).click();
  await expect(finestra).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Esci da tutti gli altri dispositivi' })).toHaveCount(0);
  await expect(page.getByText('Togli gli account Google che non riconosci')).toHaveCount(0);
});
