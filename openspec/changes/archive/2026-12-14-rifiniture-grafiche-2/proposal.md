# Proposal

## Why

Dopo le 4 rifiniture ad alta priorità (change `rifiniture-grafiche`), Matteo ha chiesto di applicare anche le proposte
5-15 del primo audit grafico con Impeccable (14 dicembre 2026). Sono rifiniture di leggibilità e di ordine, soprattutto
da telefono e nel pannello direttivo.

## What Changes

- **5. Schede dell'area**: una sola fila che scorre di lato al posto di 4 righe da telefono; la scheda attiva viene
  portata in vista. Da computer stanno in una riga.
- **6. Schede delle uscite**: la scadenza delle iscrizioni passa dalla pillola alla riga dei dati (con l'orologio);
  il link "Leggi la pagina dell'uscita" sparisce perché il titolo porta già alla pagina.
- **7. Area soci e statistiche**: il saluto dell'area è il titolo principale (h1); il grafico delle presenze si
  raggiunge da tastiera, sta nello schermo del telefono e non taglia le date; i riquadri dei numeri riempiono la riga.
- **8. "Elimina"** delle uscite diventa un pulsante discreto (testo rosso sottolineato) in fondo alla riga; la
  conferma resta.
- **9. Spazi**: meno spazio vuoto tra il blocco in alto e il primo contenuto.
- **10. Date**: la tabella delle richieste mostra "lun 14 dic 2026" invece di "2026-12-14".
- **11. Modulo di adesione**: casella di conferma più grande; da telefono i passi stanno in una riga (nome solo per il
  passo in corso).
- **13. Numeri della comunità**: se gli unici numeri da mostrare sono gli anni, il blocco non compare (i numeri veri
  vengono già da `/api/numeri`; con l'archivio reale compaiono uscite, soci e presenze).
- **14. "Diventa socio"**: nel menu e nella fascia in fondo non compare a chi è entrato ed è in regola con la quota.
- **Tema scuro**: le iniziali dell'avatar del socio usano il bordeaux del marchio (prima 2,45:1).

Resta fuori, perché la verifica ha mostrato che non serviva:
- **12. Larghezze diverse tra le schede del direttivo**: misurate di nuovo, sono tutte 1240 px; era un errore di lettura
  dell'audit.
- **15. Logo più leggero**: `marchio-bianco.png` pesa 17 KB ed è la stessa immagine del piè di pagina, quindi si
  scarica una volta sola; una copia piccola non farebbe risparmiare nulla.

Nessun cambio a database, API, dipendenze o testi dell'associazione.

## Capabilities

### Modified Capabilities

- `interfaccia`: fila di schede scorrevole, azioni distruttive discrete, titolo principale nell'area.
- `sito-pubblico`: numeri della comunità senza dato riempitivo, invito a diventare socio nascosto ai soci in regola.

Impatto: `src/app/pagine/area/Area.tsx` (due righe, già toccato dal lavoro sull'area socio), `Direttivo.tsx`,
`Statistiche.tsx`, `src/app/componenti/Uscite.tsx`, `Layout.tsx`, `BlocchiSito.tsx`, `src/app/stili.css`,
`src/app/tema-scuro.css`, `tests/e2e/strumenti-direttivo.spec.ts` (clic sul nuovo h1 invece del primo h2).
