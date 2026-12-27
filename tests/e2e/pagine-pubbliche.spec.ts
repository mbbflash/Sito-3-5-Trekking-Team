import { expect, test, type Page } from '@playwright/test';

// Schermate pubbliche del frontend React (change migrazione-stack), con le stesse funzioni del sito storico.

const senzaErrori = (page: Page) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  return errori;
};

test(
  'la home React mostra il blocco in alto, le uscite successive e la cena del seed',
  { tag: '@telefono' },
  async ({ page }) => {
    const errori = senzaErrori(page);
    await page.goto('/');
    await expect(page).toHaveTitle('Tre Quinti Trekking | Escursioni e trekking in compagnia');
    await expect(page.getByRole('heading', { level: 1, name: /Camminiamo insieme dal 2018/ })).toBeVisible();
    await expect(page.locator('.cartello')).toContainText('Cena di fine anno');
    await expect(page.getByRole('heading', { name: 'Gli eventi successivi' })).toBeVisible();
    await expect(page.locator('main')).not.toContainText('Caricamento');
    expect(errori).toEqual([]);
  },
);

test('il menu porta alle uscite e le viste cambiano indirizzo', { tag: '@telefono' }, async ({ page }) => {
  await page.goto('/');
  // da telefono Eventi sta nella barra in basso (change menu-telefono)
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Eventi' }).click();
  await expect(page).toHaveURL(/\/eventi$/);
  await expect(page.getByRole('heading', { name: 'Prossimi eventi' })).toBeVisible();
  // il pulsante del feed dice che gli eventi vanno in un'app esterna (change etichetta-importa-calendario)
  await expect(page.getByRole('link', { name: 'Importa in Google, Apple, Outlook' })).toHaveAttribute(
    'href',
    '/calendario.ics',
  );
  await page.getByRole('button', { name: 'Archivio' }).click();
  await expect(page).toHaveURL(/vista=archivio/);
  await expect(page.locator('table')).toContainText('Monte Fiocca');
  await page.getByRole('button', { name: 'Mese' }).click();
  await expect(page.locator('.navmese')).toBeVisible();
});

test('un indirizzo profondo si apre anche ricaricando la pagina', async ({ page }) => {
  const errori = senzaErrori(page);
  await page.goto('/faq');
  await expect(page.getByRole('heading', { name: 'Domande frequenti' })).toBeVisible();
  await page.goto('/contatti');
  await expect(page.getByRole('heading', { name: 'Contatti e social' })).toBeVisible();
  await page.goto('/pagina-che-non-esiste');
  await expect(page.getByRole('heading', { name: 'Pagina non trovata' })).toBeVisible();
  expect(errori).toEqual([]);
});

// Spec sito-pubblico, "Nessuna conversione dei vecchi indirizzi" (change migrazione-stack, decisione 6b).
test('i vecchi link con hash portano alla home e /nuovo/ non esiste più', async ({ page }) => {
  const errori = senzaErrori(page);
  await page.goto('/#uscita-12');
  await expect(page.getByRole('heading', { level: 1, name: /Camminiamo insieme dal 2018/ })).toBeVisible();
  await page.goto('/nuovo/uscite');
  await expect(page.getByRole('heading', { name: 'Pagina non trovata' })).toBeVisible();
  expect(errori).toEqual([]);
});

test('il menu da computer non ha la voce Home e il logo porta alla home', { tag: '@telefono' }, async ({ page }) => {
  await page.goto('/faq');
  // Home c'è solo nella barra in basso da telefono (change menu-telefono)
  await expect(page.locator('nav#menu').getByRole('link', { name: 'Home', exact: true })).toHaveCount(0);
  await page.locator('.logo').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /Camminiamo insieme dal 2018/ })).toBeVisible();
});

test("l'ospite si iscrive alla cena dal modulo", async ({ page }) => {
  await page.goto('/eventi');
  const card = page.locator('.card.evento', { hasText: 'Cena di fine anno' });
  await expect(card).toBeVisible();
  const pulsante = card.getByRole('button', { name: 'Iscriviti a questo evento' });
  await pulsante.click();
  const email = `ospite-${Date.now()}-${Math.floor(Math.random() * 1e6)}@esempio.it`;
  await page.getByLabel('Nome e cognome *').fill('Ospite Di Prova');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel(/Acconsento/).check();
  await page.getByRole('button', { name: 'Invia iscrizione' }).click();
  await expect(page.getByRole('heading', { name: 'Iscrizione ricevuta' })).toBeVisible();
});

test(
  "il modulo d'iscrizione React guida in 3 passaggi e mostra IBAN e causale",
  { tag: '@telefono' },
  async ({ page }) => {
    const errori = senzaErrori(page);
    await page.goto('/associazione');
    const modulo = page.locator('.modulo-isc');
    await expect(modulo.getByRole('button', { name: 'Indietro' })).toHaveCount(0);
    await expect(modulo.getByRole('button', { name: 'Invia la richiesta' })).toHaveCount(0);

    await page.locator('#i-email').fill(`prova-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`);
    await modulo.getByRole('button', { name: 'Avanti' }).click();
    await expect(modulo.getByRole('alert')).toContainText('maggiorenne');
    await page.locator('[name=maggiorenne]').check();
    await modulo.getByRole('button', { name: 'Avanti' }).click();

    await page.locator('[name=nome]').fill('Mario');
    await modulo.getByRole('button', { name: 'Avanti' }).click();
    await expect(modulo.getByRole('alert')).toContainText('il cognome');
    await expect(page.locator('[name=cognome]')).toBeFocused();
    for (const [nome, valore] of [
      ['cognome', 'Rossi'],
      ['luogo_nascita', 'Lucca'],
      ['data_nascita', '1985-12-10'],
      ['indirizzo', 'Via Roma 1'],
      ['cap', '55100'],
      ['comune', 'Lucca'],
      ['provincia', 'LU'],
      ['codice_fiscale', 'RSSMRA85T10A562S'],
      ['telefono', '3331234567'],
    ] as const)
      await page.locator(`[name=${nome}]`).fill(valore);
    // carattere di controllo sbagliato: si dice subito, non dopo il pagamento (change errori-chiari)
    // senza scorrimento animato: il test preme "Avanti" mentre la pagina si starebbe ancora muovendo verso il campo
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('[name=codice_fiscale]').fill('RSSMRA85T10A562X');
    await modulo.getByRole('button', { name: 'Avanti' }).click();
    await expect(modulo.getByRole('alert')).toContainText('codice fiscale non è valido');
    await expect(page.locator('[name=codice_fiscale]')).toBeFocused();
    await page.locator('[name=codice_fiscale]').fill('RSSMRA85T10A562S');
    await modulo.getByRole('button', { name: 'Avanti' }).click();

    await page.locator('[name=accetta_condizioni]').check();
    await page.locator('[name=foto_riprese][value=si]').check();
    await page.locator('[name=pubblicazione][value=no]').check();
    await page.locator('[name=bonifico_confermato]').check();
    await modulo.getByRole('button', { name: 'Invia la richiesta' }).click();

    await expect(page.getByRole('heading', { name: 'Richiesta inviata' })).toBeVisible();
    await expect(modulo).toContainText('IT28D0503470110000000001860');
    await expect(modulo).toContainText('Partecipante - Mario Rossi');
    await expect(modulo).toContainText('RSSMRA85T10A562S');
    expect(errori).toEqual([]);
  },
);

test(
  'da telefono la barra in basso porta alle pagine e Altro apre le altre',
  { tag: '@telefono' },
  async ({ page, isMobile }) => {
    await page.goto('/');
    const barra = page.locator('.barra-sotto');
    if (!isMobile) {
      // sul computer resta il menu in alto (change menu-telefono)
      await expect(barra).toBeHidden();
      await expect(page.locator('nav#menu')).toBeVisible();
      return;
    }
    await expect(page.locator('nav#menu')).toBeHidden();
    await expect(barra.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await barra.getByRole('button', { name: 'Altro' }).click();
    const altro = page.locator('.pannello-altro');
    await expect(altro).toBeVisible();
    for (const voce of ['Convenzioni', 'FAQ', 'Contatti', 'Diventa socio'])
      await expect(altro.getByRole('link', { name: voce })).toBeVisible();
    await altro.getByRole('link', { name: 'FAQ' }).click();
    await expect(page).toHaveURL(/\/faq$/);
    await expect(altro).toBeHidden();
    await expect(barra.getByRole('button', { name: 'Altro' })).toHaveClass(/acceso/);
    // tocco fuori dal pannello: si chiude e la pagina resta quella
    await barra.getByRole('button', { name: 'Altro' }).click();
    await expect(altro).toBeVisible();
    await page.mouse.click(200, 80);
    await expect(altro).toBeHidden();
    await expect(page).toHaveURL(/\/faq$/);
    await barra.getByRole('link', { name: 'Area soci' }).click();
    await expect(barra.getByRole('link', { name: 'Area soci' })).toHaveAttribute('aria-current', 'page');
  },
);

test('Diventa socio nel menu apre il modulo React già in vista', { tag: '@telefono' }, async ({ page, isMobile }) => {
  await page.goto('/faq');
  // da telefono "Diventa socio" sta nel pannello Altro della barra in basso (change menu-telefono)
  if (isMobile) {
    await page.locator('.barra-sotto').getByRole('button', { name: 'Altro' }).click();
    await page.locator('.pannello-altro').getByRole('link', { name: 'Diventa socio' }).click();
  } else await page.locator('nav .cta-nav').click();
  await expect(page).toHaveURL(/\/associazione#adesione$/);
  await expect(page.getByRole('heading', { name: 'Iscriviti a Tre Quinti Trekking' })).toBeVisible();
  await expect(page.locator('#adesione')).toBeInViewport();
});

test('il riquadro della ricevuta React mostra il file scelto, lo toglie e rifiuta i file troppo grandi', async ({
  page,
}) => {
  await page.goto('/associazione');
  const modulo = page.locator('.modulo-isc');
  await page.locator('#i-email').fill('prova@example.com');
  await page.locator('[name=maggiorenne]').check();
  await modulo.getByRole('button', { name: 'Avanti' }).click();
  for (const [nome, valore] of [
    ['nome', 'Mario'],
    ['cognome', 'Rossi'],
    ['luogo_nascita', 'Lucca'],
    ['data_nascita', '1985-12-10'],
    ['indirizzo', 'Via Roma 1'],
    ['cap', '55100'],
    ['comune', 'Lucca'],
    ['provincia', 'LU'],
    ['codice_fiscale', 'RSSMRA85T10A562S'],
    ['telefono', '3331234567'],
  ] as const)
    await page.locator(`[name=${nome}]`).fill(valore);
  await modulo.getByRole('button', { name: 'Avanti' }).click();

  await page
    .locator('#i-ric')
    .setInputFiles({ name: 'ricevuta.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 prova') });
  await expect(page.locator('.drop-nome')).toContainText('ricevuta.pdf');
  await page.getByRole('button', { name: 'Togli', exact: true }).click();
  await expect(page.locator('.drop-vuoto')).toBeVisible();

  await page
    .locator('#i-ric')
    .setInputFiles({ name: 'grande.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(6 * 1024 * 1024) });
  await expect(modulo.getByRole('alert')).toContainText('5 MB');
  await expect(page.locator('.drop-vuoto')).toBeVisible();
});

test(
  'fasce fotografiche in home e intestazione con foto in Convenzioni (React)',
  { tag: '@telefono' },
  async ({ page }) => {
    const errori = senzaErrori(page);
    await page.goto('/');
    await expect(page.locator('main .fascia')).toHaveCount(2);
    await expect(page.locator('main .fascia img').first()).toHaveAttribute('srcset', /fascia-valle-800\.jpg 800w/);
    await page.goto('/convenzioni');
    await expect(page.getByRole('heading', { level: 1, name: 'Convenzioni' })).toBeVisible();
    await expect(page.locator('.hero.hero-corto')).toHaveClass(/foto/);
    expect(errori).toEqual([]);
  },
);

test(
  'la foto della home è un vero <img> a priorità alta, da 800 px sul telefono (change foto-home-subito)',
  { tag: '@telefono' },
  async ({ page, isMobile }) => {
    const errori = senzaErrori(page);
    await page.goto('/');
    const foto = page.locator('.hero .hero-foto');
    await expect(foto).toHaveAttribute('fetchpriority', 'high');
    await expect(foto).not.toHaveAttribute('loading', 'lazy');
    await expect(foto).toHaveAttribute('srcset', /home-800\.webp 800w, .*home-1200\.webp 1200w, .*home\.webp 1600w/);
    await expect(page.locator('.hero').first()).toHaveClass(/foto/);
    const scelta = await foto.evaluate((el) => (el as HTMLImageElement).currentSrc);
    // telefono (Pixel 7: 412 px a densità 2,6, cioè 1081 pixel veri): la copia da 1200; computer a 1280 px: la grande
    expect(scelta).toMatch(isMobile ? /home-1200\.webp$/ : /home\.webp$/);
    expect(errori).toEqual([]);
  },
);
