# Costi Cloudflare: limiti gratuiti, avvisi e scheda Consumi

Il sito deve restare nel piano gratuito di Cloudflare. Questa pagina spiega cosa succede ai limiti, come farsi
avvisare per email prima di pagare qualcosa e come accendere la scheda **Consumi** nel pannello del direttivo
(change `controllo-consumi`). Tutti i passi si fanno dalla dashboard, senza terminale.

Dati verificati sulla documentazione Cloudflare il 9 dicembre 2026. I limiti valgono per l'intero account, quindi
anteprima e produzione consumano la stessa quota.

## Cosa può costare

| Servizio | Quota gratuita | Se si supera |
|---|---|---|
| Workers (richieste) | 100.000 al giorno; i file di `/assets/`, `/img/` e `/fonts/` sono esclusi e illimitati, pagine e API contano | il sito risponde con un errore fino a mezzanotte UTC; **nessun addebito** |
| D1 (righe lette) | 5 milioni al giorno | errore fino alle 00:00 UTC; **nessun addebito** |
| D1 (righe scritte) | 100.000 al giorno | errore fino alle 00:00 UTC; **nessun addebito** |
| D1 (spazio) | 5 GB | nuove scritture rifiutate; **nessun addebito** |
| R2 (spazio) | 10 GB-mese | **addebito**: 0,0185 $ per GB-mese |
| R2 classe A (caricamenti, elenchi) | 1 milione al mese | **addebito**: 4,50 $ per milione |
| R2 classe B (letture delle foto) | 10 milioni al mese | **addebito**: 0,36 $ per milione |

Solo R2 può far pagare, perché ha richiesto una carta. Cloudflare non offre un tetto di spesa per R2 (lo
*Spending limit* in Billing copre solo Workers e Durable Objects). Per questo il sito ha due protezioni in più:
gli avvisi email qui sotto e il freno automatico, che smette di salvare ricevute e foto quando lo spazio o le
operazioni di classe A di R2 superano il 90% della quota gratuita.

Per dare un ordine di grandezza: con 2.000 foto da 2 MB si arriva a circa 4 GB. Anche superando la quota, 20 GB
costerebbero circa 0,19 $ al mese.

## 1. Avviso email di spesa (Budget alert)

È l'allarme principale: funziona anche se il sito è spento e arriva prima della fattura.

1. Accedi a <https://dash.cloudflare.com> e scegli l'account dell'associazione.
2. Menu a sinistra: **Manage Account > Billing > Billable Usage**. Qui vedi i costi giornalieri per prodotto (oggi
   deve essere tutto a 0).
3. Premi **Create budget alert** (oppure **Set Budget Alert**).
4. Compila:
   - **Name**: `Qualsiasi spesa`
   - **Threshold**: `1` (dollari). Cloudflare accetta qualsiasi importo maggiore di zero: se vuoi saperlo al primo
     centesimo metti `0.01`.
   - **Email**: la tua e quella di un altro membro del direttivo (**Add email** per aggiungerne).
5. **Save**.

L'avviso confronta ogni giorno la spesa prevista del mese con la soglia e scrive una volta sola per mese di
fatturazione. Non blocca nulla: serve a reagire (per esempio cancellando foto inutili). Se la voce Billable Usage non
c'è, puoi crearlo anche da **Notifications > Add > Budget Alert**.

Facoltativo: un secondo avviso a `5` per distinguere "qualche centesimo" da "c'è un problema".

## 2. Dove guardare i consumi in dashboard

- **R2**: Storage & Databases > R2 > Overview: spazio e operazioni di classe A e B del mese.
- **D1**: Storage & Databases > D1 > `tre-quinti-db` > Metrics: righe lette e scritte, dimensione.
- **Workers**: Workers & Pages > `tre-quinti-trekking` > Metrics: richieste ed errori.

## 3. Scheda Consumi nel pannello del direttivo

La scheda **Consumi** (`/area/direttivo/consumi`) mostra gli stessi numeri con una barra per voce, evidenziando
quelle oltre l'80%. Per accenderla servono un token in sola lettura e due secret sul Worker.

### 3.1 Token in sola lettura

1. Dashboard: **Manage Account > Account API Tokens > Create Token** (un token dell'account, non legato alla tua
   persona: resta valido anche se cambia chi gestisce il sito).
2. In fondo, **Custom token > Get started**.
3. **Token name**: `Consumi sito (sola lettura)`.
4. **Permissions**: una sola riga, `Account` · `Account Analytics` · `Read`. Nient'altro.
5. **Account Resources**: `Include` · l'account dell'associazione.
6. **Client IP Address Filtering**: lascia vuoto (il Worker non ha un IP fisso).
7. **TTL**: facoltativo; se metti una scadenza, segnati di rinnovarlo.
8. **Continue to summary > Create Token** e copia il token: viene mostrato una volta sola. Non incollarlo in chat,
   email o file.

Il token può solo leggere le statistiche dell'account: non può cambiare il sito, il database, i file o i DNS.

### 3.2 Secret sul Worker

1. Copia l'**Account ID**: Workers & Pages, colonna a destra (**Account details > Account ID**), oppure dal menu
   dell'account **Copy account ID**.
2. Vai su **Workers & Pages > `tre-quinti-trekking` > Settings > Variables and Secrets > Add**.
3. Primo: **Type** `Secret`, **Variable name** `CF_ACCOUNT_ID`, **Value** l'Account ID. **Deploy**.
4. Secondo: **Type** `Secret`, **Variable name** `CF_ANALYTICS_TOKEN`, **Value** il token. **Deploy**.

I secret restano anche dopo le pubblicazioni successive. Per provarla anche sull'anteprima ripeti il punto 3.2 sul
Worker `tre-quinti-trekking-anteprima` (stesso token: i numeri sono quelli dell'account).

Senza i due secret la scheda spiega cosa manca e il freno automatico resta spento (ricevute e foto vengono salvate
come sempre): gli avvisi email del punto 1 restano comunque attivi.

### 3.3 Se il token finisce nel posto sbagliato

Account API Tokens > il token > **Roll**, poi aggiorna il secret `CF_ANALYTICS_TOKEN` col nuovo valore. Vedi anche
[Segreti](contributi-e-segreti.md#segreti).
