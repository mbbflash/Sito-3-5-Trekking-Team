// Persona del direttivo di prova usata da quasi tutti i test, con i passi comuni. Dati inventati.

import { expect, type Page } from '@playwright/test';

export const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

/** Accesso dalla pagina /area con email e password, fino al menu del direttivo. */
export async function entra(page: Page) {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: 'Direttivo' }),
  ).toBeVisible();
}

/** Apre tutte le sezioni del Profilo, che partono chiuse. */
export async function apriProfilo(page: Page) {
  await page.locator('details.profilo-sezione').first().waitFor();
  await page.$$eval('details.profilo-sezione', (ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
}

/** Uscita nuova creata dalle API, così il test non dipende dalla finestra "Nuova uscita". */
export async function nuovaUscita(page: Page): Promise<{ id: number; titolo: string }> {
  const titolo = `Pagina di prova ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const r = await page.request.post('/api/admin/eventi', { data: { titolo, tipo: 'escursione', data: '2030-07-20' } });
  expect(r.ok()).toBe(true);
  const eventi = (await (await page.request.get('/api/admin/eventi?passate=1')).json()) as {
    id: number;
    titolo: string;
  }[];
  const e = eventi.find((x) => x.titolo === titolo);
  if (!e) throw new Error('uscita di prova non trovata');
  return { id: e.id, titolo };
}
