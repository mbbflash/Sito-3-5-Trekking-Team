import { expect, test } from '@playwright/test';
import { apriImpostazione } from './menu-direttivo';

// Guida "La tua prima uscita" (change guida-prima-uscita): versione scelta dal direttivo e interruttore sì/no.
// Le impostazioni sono di tutto il sito: un solo test le cambia e alla fine rimette quelle di partenza.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

const PARTENZA = {
  modo: 'stagioni',
  fissa: 'generale',
  stagioni: {
    primavera: { attiva: false, dal: '03-21', al: '06-20' },
    estate: { attiva: false, dal: '06-21', al: '09-22' },
    autunno: { attiva: false, dal: '09-23', al: '12-20' },
    inverno: { attiva: false, dal: '12-21', al: '03-20' },
  },
};

test('il direttivo sceglie la versione della guida e la spegne', async ({ page }) => {
  test.setTimeout(60_000);
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.request.post('/api/setup', { data: PROVA });
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  await page.request.put('/api/admin/guida', { data: PARTENZA });
  await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'guida_prima_uscita', acceso: true } });
  try {
    await apriImpostazione(page, 'Guida per la prima uscita');
    const guida = page.getByRole('region', { name: 'Guida per la prima uscita' });
    await expect(guida.getByRole('link', { name: 'Modifica la versione estate' })).toBeVisible();
    // le versioni non stanno nell'elenco generale delle pagine
    await page.goto('/area/direttivo/pagine');
    await expect(page.locator('.pagine-righe')).not.toContainText('La tua prima uscita');
    await apriImpostazione(page, 'Guida per la prima uscita');

    await guida.getByRole('radio', { name: 'Sempre la stessa' }).check();
    await guida.getByRole('combobox', { name: 'Versione' }).selectOption('estate');
    await expect(guida.getByText('Online oggi, dopo il salvataggio')).toBeVisible();
    await guida.getByRole('button', { name: 'Salva' }).click();
    await expect(guida.getByText('Salvato.')).toBeVisible();

    await page.goto('/prima-uscita');
    await expect(page.getByRole('heading', { name: 'La tua prima uscita' })).toBeVisible();
    await expect(page.getByText('si parte presto per evitare le ore più calde')).toBeVisible();

    await apriImpostazione(page, 'Guida per la prima uscita');
    const interruttore = page.getByRole('switch', { name: 'Mostra la guida nel sito' });
    await expect(interruttore).toBeChecked();
    await interruttore.click();
    await expect(interruttore).not.toBeChecked();
    await page.reload();
    await page.locator('details.impostazione summary', { hasText: 'Guida per la prima uscita' }).click();
    await expect(interruttore).not.toBeChecked();
    await page.goto('/prima-uscita', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { name: 'Pagina non trovata' })).toBeVisible();
    expect(errori).toEqual([]);
  } finally {
    await page.request.put('/api/admin/guida', { data: PARTENZA });
    await page.request.put('/api/admin/impostazioni/funzioni', {
      data: { chiave: 'guida_prima_uscita', acceso: true },
    });
  }
});
