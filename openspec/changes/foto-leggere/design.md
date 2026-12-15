## Decisions

- **WebP accanto al JPEG, non al suo posto.** Le pagine salvate nel database e l'anteprima dei link nominano
  `/img/home.jpg` e simili: togliere i JPEG romperebbe i link e WhatsApp/Facebook leggono meglio il JPEG. Il frontend
  sostituisce il nome al momento di mostrarlo (`versioneLeggera` in `img.ts`, usata da `img()` e da `immagine()`),
  quindi non serve toccare né il database né il Worker. WebP è letto da tutti i browser in uso (Safari dal 2020).
- **Solo tre foto.** Le fasce (`fascia-*.jpg`) sono già compresse (qualità 54-66) e in WebP pesano uguale o di più.
  Qualità WebP 78, metodo 6 (Pillow): home 215 → 135 KB, associazione 365 → 272 KB, ultima 148 → 92 KB.
- **Caricamenti**: `canvas.toBlob('image/webp', 0.8)`; se il browser restituisce un altro tipo (Safari dà PNG) si
  ripiega sul JPEG 0,82 come prima. Il tipo inviato è quello del file, il Worker sceglie l'estensione.
- **Cache solo per l'archivio**: `public, max-age=300` più `x-offline`. Il Worker gratuito conta comunque
  l'invocazione; si risparmiano le letture D1 e il tempo di risposta per chi riapre l'archivio. Per gli eventi futuri
  posti e iscritti devono essere freschi, quindi restano `no-store`.

## Risks / Trade-offs

- Una foto WebP caricata diventa anche l'immagine dell'anteprima del link: WhatsApp, Telegram e Facebook leggono
  WebP; qualche servizio vecchio potrebbe non mostrarla → accettato.
- Il direttivo che segna le presenze di un'uscita passata vede il numero di partecipanti nell'archivio aggiornato
  entro 5 minuti → accettato, la scheda del direttivo legge dati suoi.
