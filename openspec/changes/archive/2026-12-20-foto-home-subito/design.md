## Context

Guide web moderne lette per intero: `performance/optimize-image-priority.md`,
`performance/deliver-optimized-decorative-images.md`, la guida generale `performance` e `html`. La testata (`Hero`)
oggi crea un `new Image()` in un effetto e, a caricamento finito, mette la foto come `background-image` e la classe
`foto` (velo sfumato e testo chiaro).

## Decisions

1. **`<img>` assoluto dietro al testo** (`object-fit: cover`, `object-position` dall'inquadratura), dentro la testata
   con `isolation: isolate` e `z-index: -1`: resta sotto velo, filigrana, testo e montagne senza toccare le altre regole.
2. **`fetchpriority="high"` su ogni testata**: è sempre l'elemento più grande della sua pagina (una per pagina, come
   chiede la guida). Niente `loading="lazy"` né `decoding="async"`.
3. **`srcset` con `sizes="100vw"`**: la testata è sempre larga quanto lo schermo. Le copie da 1200 px servono ai telefoni
   moderni (412 px a densità 2,6 = 1081 pixel veri), che con solo 800 e 1600 sceglierebbero 1600.
4. **Foto invisibile finché non è caricata** (`visibility: hidden` senza la classe `foto`): come oggi, il testo chiaro
   non resta mai sopra una foto a metà senza il velo. La classe arriva con `onLoad` (o subito se la foto è già in cache).
   Se il file manca (`onError`) resta la grafica bordeaux.
5. **Niente `<link rel="preload">`**: la foto della home viene dai blocchi modificabili dall'editor, non è fissa.

## Risks / Trade-offs

- La foto parte ancora dopo il JavaScript (la pagina è disegnata da React), ma prima di oggi: non aspetta più un effetto
  e il caricamento separato, e pesa la metà sul telefono.
