# Proposal

## Why

Il sito attuale su Google Sites (trequintitrekking.it) contiene la storia del gruppo: 69 escursioni dal 2023 a oggi con una foto ciascuna, le foto di home e associazione, i testi di presentazione. Il nuovo sito parte invece vuoto: l'archivio uscite mostra solo quello che si inserisce da qui in poi e i numeri della comunità partono da zero. Prima di spostare il dominio serve portare questi contenuti, altrimenti il nuovo sito sembra più povero del vecchio. Allo stesso modo l'elenco dei soci oggi vive in fogli e moduli Google e va caricato una volta nel database.

## What Changes

- **Archivio storico**: le 69 escursioni del vecchio archivio entrano nella tabella `eventi` come uscite passate, con titolo e data, e ognuna riceve una pagina pubblicata con la sua foto. Compaiono nell'archivio del sito e nel conteggio "uscite" dei numeri della comunità.
- **Foto su R2**: le foto scaricate dal vecchio sito (101 file, circa 36 MB, già sul branch `claude/foto-vecchio-sito`) si caricano nel bucket R2 `FOTO` con nomi leggibili e stabili, per esempio `/foto/vs-2024-12-14-cena-di-natale.jpg`.
- **Foto del sito**: tra le foto scaricate si scelgono `home.jpg`, `associazione.jpg` e `ultima.jpg` per `public/img/`, sostituendo la grafica di riserva.
- **Import dei soci dal foglio Google**: uno script legge il foglio soci scaricato in formato `.xlsx` (File, Scarica, Microsoft Excel), crea gli utenti con una password temporanea casuale e obbligo di cambio al primo accesso, e produce un file riservato con le credenziali da consegnare. Nessuna email parte in automatico.
- Tutto avviene con **script da riga di comando eseguiti una volta** da un membro del direttivo con accesso a Cloudflare; il sito non ottiene nuove rotte né nuove schermate.
- Gli import sono **ripetibili senza duplicati**: rilanciare uno script non crea doppioni.

Resta fuori da questo cambiamento:
- testi delle singole escursioni (il vecchio archivio ha solo titolo, data e foto);
- iscritti alle uscite passate, che il vecchio sito non registrava;
- migrazione del dominio, trattata nella fase di deploy della change `migrazione-stack`;
- invio automatico delle credenziali ai soci.

Impatto su dati personali e costi:
- Le foto del vecchio archivio sono già pubbliche; restano pubbliche anche sul nuovo sito.
- Il file `.xlsx` dei soci e il file delle credenziali contengono dati personali: non entrano mai in git, si cancellano dopo l'uso.
- 36 MB su R2 sono molto sotto i 10 GB gratuiti; le scritture su D1 (meno di 1000 righe) sono trascurabili.

## Capabilities

### New Capabilities
- `import-dati`: import una tantum di uscite storiche, foto e soci da fonti esterne, ripetibile e senza duplicati.

### Modified Capabilities

Nessuna. L'archivio del sito mostra già le uscite passate con il link alla pagina e nasconde il numero di partecipanti quando è zero, quindi le uscite importate si vedono senza modifiche al codice del sito.

## Impact

- Nuovi script in `scripts/` (`importa-archivio.mjs`, `importa-soci.mjs`), in TypeScript o JavaScript da Node, con una sola nuova dipendenza di sviluppo, `read-excel-file`, per leggere il foglio `.xlsx` senza conversioni a mano. Non finisce nel Worker.
- Nessuna modifica a `schema.sql`: le uscite importate usano le colonne esistenti.
- Nuovo workflow manuale `.github/workflows/importa-vecchio-sito.yml` (conferma `IMPORTA`) per lanciare l'import in produzione senza terminale.
- Nuove foto in `public/img/` (3 file) e nel bucket R2.
- `LEGGIMI.md` e `docs/` con la procedura di import.
- Il branch `claude/foto-vecchio-sito` resta la fonte delle foto fino all'import, poi si può cancellare; le foto non entrano in `main` per non appesantire la repo.
