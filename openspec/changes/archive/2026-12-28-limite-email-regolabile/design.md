# Design

## Quanto permette Google

La [pagina dei limiti](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace) indica
2.000 messaggi in 24 ore per utente, 500 in prova, e lega il passaggio da 500 a 2.000 a 100 dollari di spesa del dominio.
Non nomina il piano no profit, che è gratuito. Una fonte non di Google dice che per il no profit quella spesa non serve. Se
non fosse così, oltre 500 email in un giorno Gmail rifiuterebbe gli invii fino a 24 ore: le email restano in coda e ripartono
da sole (`riprova` in `lib/coda-email.ts`), e il limite si abbassa dal pannello senza pubblicare.

## Dove sta il numero

- **Scelta: riga `email_limite_24h` in `impostazioni`**, letta a ogni invio. Senza riga, o con un valore fuori misura, 1.000.
- **Variabile in `wrangler.jsonc`**: scartata, richiede una pubblicazione.
- **Minimo 200**: sta sopra i 150 di chi non ha un account, così resta sempre posto per soci e avvisi. **Massimo 1.800**:
  200 email di margine sotto il limite di Google.

I nove punti che calcolano "limite meno partite" passano da una sola funzione, `margine24h(env)`.

## Impatti controllati

| Punto | Esito |
| --- | --- |
| Avvisi, conferme, inviti, avvisi di apertura, presenze, avvisi tecnici, comunicazioni, connettore | usano il limite letto dal database |
| Tetto di 150 per chi non ha un account | resta 150, non più una parte di 400 |
| Giro orario | 30 per volta, 720 al giorno: oltre si arriva solo con gli invii dal pannello, 15 ogni 5 secondi |
| "Ne partono N oggi" negli inviti a tutti | va limitato a 720, altrimenti promette troppo |
| Ritmo verso l'API Gmail | invariato, una email ogni 0,6 secondi |
| Piano gratuito di Cloudflare | nessun superamento: poche scritture per email su 100.000 al giorno, una lettura in più per invio |
| Contatore delle 24 ore | una riga per ora, non cresce con le email |

## Skill e guide

Guide web moderne: `forms`, `html`, `accessibility`. Skill Cloudflare: `workers-best-practices`; `durable-objects` non serve.
Impeccable sulla pagina Impostazioni.
