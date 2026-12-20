import { expect, test, type Page } from '@playwright/test';
import { conferma, finestraConferma } from './conferma';

// Finestra di conferma del sito per le azioni irreversibili (change conferme-azioni-irreversibili, spec interfaccia
// "Conferma delle azioni irreversibili", "Conferma rafforzata per le azioni più pesanti" ed "Esc con finestre una
// sopra l'altra"). Solo dati finti, creati per ogni prova con nomi unici.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

async function uscitaConIscritto(page: Page): Promise<string> {
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('button', { name: 'Direttivo' })).toBeVisible();
  const quando = new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10);
  const titolo = `Conferme ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  expect(
    (await page.request.post('/api/admin/eventi', { data: { titolo, data: quando, aperto_non_soci: true } })).ok(),
  ).toBe(true);
  const ev = ((await (await page.request.get('/api/eventi')).json()) as { id: number; titolo: string }[]).find(
    (x) => x.titolo === titolo,
  );
  expect(
    (
      await page.request.post(`/api/eventi/${ev?.id}/ospite`, {
        data: { nome: 'Ospite Prudente', email: `prudente.${Date.now()}@example.com`, privacy: true },
      })
    ).ok(),
  ).toBe(true);
  await page.goto('/area/direttivo/uscite');
  return titolo;
}

test('Invio ed Esc non confermano e chiudono solo la conferma', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  // nessun confirm() del browser: se ne comparisse uno il test lo vedrebbe qui
  const delBrowser: string[] = [];
  page.on('dialog', (d) => (delBrowser.push(d.message()), void d.dismiss()));
  const titolo = await uscitaConIscritto(page);
  const scheda = page.locator('.card.evento', { hasText: titolo });
  await scheda.getByRole('button', { name: /Iscritti \(1\)/ }).click();
  const riga = page.locator('tr', { hasText: 'Ospite Prudente' });

  // il focus parte da "Annulla": Invio chiude senza togliere l'iscrizione
  await riga.getByRole('button', { name: 'Togli iscrizione' }).click();
  const f = finestraConferma(page);
  await expect(f).toContainText("L'iscrizione di Ospite Prudente viene cancellata");
  await expect(f.getByRole('button', { name: 'Annulla', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(f).toBeHidden();
  await expect(riga).toBeVisible();

  // Esc chiude la conferma e lascia aperta la finestra degli iscritti
  await riga.getByRole('button', { name: 'Togli iscrizione' }).click();
  await expect(f).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(f).toBeHidden();
  await expect(page.getByRole('dialog')).toContainText(titolo);
  await expect(riga).toBeVisible();

  // con "Togli l'iscrizione" l'iscrizione sparisce
  await riga.getByRole('button', { name: 'Togli iscrizione' }).click();
  await f.getByRole('button', { name: "Togli l'iscrizione" }).click();
  await expect(riga).toBeHidden();
  expect(delBrowser).toEqual([]);
  expect(errori).toEqual([]);
});

test("eliminare un'uscita con iscritti chiede la spunta", async ({ page }) => {
  const titolo = await uscitaConIscritto(page);
  const scheda = page.locator('.card.evento', { hasText: titolo });
  await scheda.locator('details.altro summary').click();
  await scheda.getByRole('button', { name: 'Elimina' }).click();
  const f = finestraConferma(page);
  await expect(f).toContainText("Si cancellano anche l'iscrizione");
  const elimina = f.getByRole('button', { name: "Elimina l'uscita" });
  await expect(elimina).toBeDisabled();
  await f.getByLabel('Ho controllato e so che non si può annullare').check();
  await expect(elimina).toBeEnabled();
  await elimina.click();
  await expect(scheda).toBeHidden();
});

test('modificare ora di un’uscita con iscritti avvisa prima di salvare', async ({ page }) => {
  const titolo = await uscitaConIscritto(page);
  const scheda = page.locator('.card.evento', { hasText: titolo });
  await scheda.locator('details.altro summary').click();
  await scheda.getByRole('link', { name: 'Modifica dati' }).click();
  await page.getByLabel('Ora del ritrovo').fill('07:45');
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByRole('button', { name: 'Salva le modifiche' }).click();
  expect(await conferma(page)).toContain("riceverà subito un'email");
  await expect(page.getByText(/Modifiche salvate/)).toBeVisible();
});

test('finestra nativa: Tab resta dentro e gli avvisi si vedono sopra (change finestre-native)', async ({ page }) => {
  const titolo = await uscitaConIscritto(page);
  const apri = page.locator('.card.evento', { hasText: titolo }).getByRole('button', { name: /Iscritti \(1\)/ });
  await apri.click();
  const finestra = page.getByRole('dialog');
  await expect(finestra).toContainText(titolo);
  // la pagina sotto è inerte: con Tab si gira tra i comandi della finestra (e la barra del browser), mai sulla pagina
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    const dove = await page.evaluate(() =>
      document.activeElement === document.body
        ? 'browser'
        : document.activeElement?.closest('dialog[open]')
          ? 'finestra'
          : 'pagina',
    );
    expect(dove).not.toBe('pagina');
  }
  // un avviso arrivato con la finestra aperta si vede sopra di lei e si chiude con la sua X
  await page.evaluate(async () => {
    // vite dev serve i moduli del sito per indirizzo: è lo stesso modulo che usa la pagina
    const modulo = '/src/app/componenti/Avvisi.tsx';
    const m = (await import(/* @vite-ignore */ modulo)) as { avvisa: (t: string) => void };
    m.avvisa('Avviso di prova sopra la finestra');
  });
  const avviso = page.getByRole('alert').filter({ hasText: 'Avviso di prova sopra la finestra' });
  await expect(avviso).toBeVisible();
  await avviso.getByRole('button', { name: "Chiudi l'avviso" }).click();
  await expect(avviso).toHaveCount(0);
  await expect(finestra).toBeVisible();
  // Esc chiude la finestra e il focus torna sul pulsante che l'aveva aperta
  await page.keyboard.press('Escape');
  await expect(finestra).toBeHidden();
  await expect(apri).toBeFocused();
});
