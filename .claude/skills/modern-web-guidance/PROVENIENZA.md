# Provenienza della skill Modern Web Guidance

- **Progetto originale**: [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance), curato dai team
  di Google Chrome, Microsoft Edge, Mozilla Firefox e MDN con la comunità degli sviluppatori web. Documentazione:
  <https://developer.chrome.com/docs/modern-web-guidance>
- **Licenze**:
  - codice del progetto: Apache License 2.0, testo completo in [LICENSE](LICENSE);
  - guide (`guides/`): [Creative Commons Attribuzione 4.0 Internazionale (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.it),
    come dichiarato nel README del progetto originale.
- **Versione copiata**: pacchetto npm `modern-web-guidance` 1.0.5, guide `2026_12_03-43a3eefc` (pubblicato il
  14 dicembre 2026). Le guide coincidono con il commit `f86bda736bdb4cf7391e097b74adb0c2c8b700d0` della repo GitHub.
- **Change OpenSpec**: `guide-web-moderne`.

## Cosa abbiamo preso

- `guides/`: le 217 guide in markdown, **senza nessuna modifica** (così un aggiornamento si confronta con un diff).
- `LICENSE`: identico all'originale.

## Cosa abbiamo fatto noi

- `INDICE.md`: generato dal file `gen/guides.json` del pacchetto (id, categoria e descrizione di ogni guida), con i
  titoli delle categorie in italiano. La guida `prompt-api` non è nell'indice originale: è identica a `language-model`
  e l'abbiamo segnalata come doppione.
- `SKILL.md`: stessi `name` e `description` dell'originale (con la precisazione che le guide sono file locali), la
  sezione "Regole di questo progetto" in testa, il flusso riscritto per cercare in `INDICE.md` e leggere i file al
  posto dei comandi `npx ... search` e `npx ... retrieve`, la sezione "Modernizzare il codice esistente" riscritta
  senza `legacy-scan`. Le sezioni "Guidelines" e "Interpreting Browser Support & Fallbacks" sono quelle originali.

## Cosa abbiamo lasciato fuori, e perché

- Il comando `modern-web-guidance` (`modern-web.mjs`, `search.mjs`, `legacy-scan.mjs`, `watchdog/`). La skill originale
  lo lancia con `npx -y modern-web-guidance@latest`, che a ogni uso scarica da npm l'ultima versione e la esegue:
  codice che può cambiare senza che nessuno lo rilegga. In più, se non si spegne con `DISABLE_TELEMETRY=1`, avvia un
  processo che manda a Google (`play.googleapis.com`) dati d'uso: comandi lanciati, guide lette, agente usato. Stampa
  anche messaggi rivolti all'assistente per spingere l'aggiornamento. In una repo pubblica, con contributori non
  tecnici, non vogliamo né codice esterno che parte da solo né telemetria verso terzi.
- `gen/`: dati per la ricerca semantica, servono solo al comando.
- `skills/chrome-extensions/`: guide per le estensioni di Chrome, non c'entrano con il sito.
- I file per i marketplace degli assistenti (`.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `policies/`...).

Senza comando non c'è la scansione automatica `legacy-scan`: il codice vecchio da ammodernare si cerca leggendo le
guide e il codice (sezione "Modernizzare il codice esistente" di `SKILL.md`).

## Terze parti incluse nell'originale

Il file `THIRD_PARTY_NOTICES` del pacchetto riguarda solo le librerie compresse dentro il comando (ts-morph e altre),
che non abbiamo copiato.

## Come aggiornarla

1. Scaricare il pacchetto in una cartella vuota fuori dalla repo, senza eseguirlo:
   `npm pack modern-web-guidance@latest` e `tar xzf modern-web-guidance-*.tgz`.
2. Sostituire `guides/` con `package/skills/modern-web-guidance/guides/` e rileggere il diff.
3. Rigenerare `INDICE.md` da `package/skills/modern-web-guidance/gen/guides.json` (una riga per guida: id, file,
   descrizione) e controllare che ogni guida e ogni rimando `retrieve "<id>"` tra le guide abbia il suo file.
4. Confrontare il nuovo `SKILL.md` originale con il nostro e riportare le novità utili, tenendo "Regole di questo
   progetto" e la ricerca in locale.
5. Aggiornare versione, data e commit qui sopra. Repo pubblica: niente script, dati di ricerca o telemetria senza una
   change.
