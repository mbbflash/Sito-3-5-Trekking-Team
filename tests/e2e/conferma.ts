// Finestra di conferma del sito (change conferme-azioni-irreversibili): al posto di page.on('dialog') dei vecchi
// confirm() del browser. `conferma` preme il pulsante dell'azione (mettendo la spunta se c'è), `accettaConferme` lo
// fa da sola ogni volta che la finestra compare prima di un'azione o di un controllo del test.

import { expect, type Page } from '@playwright/test';

export const finestraConferma = (page: Page) => page.getByTestId('conferma');

/** Conferma la finestra aperta; restituisce il suo testo per i controlli. */
export async function conferma(page: Page): Promise<string> {
  const f = finestraConferma(page);
  await expect(f).toBeVisible();
  const testo = (await f.innerText()).replace(/\s+/g, ' ');
  const spunta = f.getByRole('checkbox');
  if (await spunta.count()) await spunta.check();
  await f.locator('.conferma-pulsanti button').last().click();
  await expect(f).toBeHidden();
  return testo;
}

/** Annulla la finestra aperta; restituisce il suo testo. */
export async function annullaConferma(page: Page): Promise<string> {
  const f = finestraConferma(page);
  await expect(f).toBeVisible();
  const testo = (await f.innerText()).replace(/\s+/g, ' ');
  await f.locator('[data-annulla]').click();
  await expect(f).toBeHidden();
  return testo;
}

/** Da qui in avanti ogni finestra di conferma viene accettata da sola; `testi` raccoglie quello che dicevano. */
export async function accettaConferme(page: Page, testi: string[] = []): Promise<string[]> {
  await page.addLocatorHandler(finestraConferma(page), async (f) => {
    testi.push((await f.innerText()).replace(/\s+/g, ' '));
    const spunta = f.getByRole('checkbox');
    if (await spunta.count()) await spunta.check();
    await f.locator('.conferma-pulsanti button').last().click();
  });
  return testi;
}
