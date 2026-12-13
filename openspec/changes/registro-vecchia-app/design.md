# Design

## Da dove si legge

Stesso foglio e stessa autenticazione dell'importazione di oggi (`FOGLIO_DIRETTIVO_ID`, account di servizio). La
`batchGet` chiede anche `Log!A1:E`. Il Log non si riduce all'ultima riga per chiave come le altre schede: ogni riga è
un evento.

Colonne della vecchia app: `quando`, `chi`, `tipo`, `chiave`, `valore` (le stesse che il sito già scrive in
`Sito_Log`). Il valore esatto di `tipo` non è noto in anticipo: si conserva com'è, senza tabella di traduzione.

## Data

- `AAAA-MM-GGTHH:MM(:SS)(.mmm)Z` o con fuso esplicito: letta come istante.
- `gg/mm/aaaa`, con o senza ora `H:MM(:SS)` o `H.MM(.SS)` (formato dei Fogli in italiano): ora di Roma, convertita in
  UTC con la regola europea dell'ora legale (dall'ultima domenica di marzo all'ultima di ottobre, cambio alle 01:00
  UTC). Senza ora: 12:00.
- Altro: riga `non_valida`. Più vecchia di 24 mesi (`MESI_REGISTRO`): riga `troppo_vecchia`.

Niente `Intl.DateTimeFormat` per riga: sul piano gratuito un Worker ha 10 ms di CPU e il Log può avere migliaia di
righe.

## Voce nel registro

| campo | valore |
| --- | --- |
| `azione` | `vecchia_app` ("dalla vecchia app") |
| `oggetto` | `chiave`, altrimenti `tipo` (200 caratteri) |
| `dettaglio` | `tipo`, più `: valore` se il valore si può copiare, più ` (chi)` se chi non è abbinato |
| `autore_id` | account abbinato a `chi`, altrimenti NULL |
| `creato` | data del Log in UTC |

**Note**: il valore non si copia se `tipo` o `chiave` contengono "not" (nota, note, nota_iscritto...) o se è più lungo
di 60 caratteri. Così il testo di una nota non entra nel registro anche se il tipo avesse un nome inatteso.

**Chi**: abbinato agli utenti del sito per email (senza maiuscole) o per nome e cognome in entrambi gli ordini, con la
stessa normalizzazione usata per i soci. Se più account corrispondono, nessun abbinamento.

**Doppioni**: una riga è `gia_presente` se esiste già una voce `vecchia_app` con stessi `creato`, `oggetto` e
`dettaglio`. L'`INSERT` ripete il controllo con `WHERE NOT EXISTS`, così due importazioni ravvicinate non duplicano.

Nella scheda Registro una voce `vecchia_app` senza autore mostra "vecchia app" invece di "account cancellato".

## Ordine

`GET /api/admin/registro` ordina per `creato DESC, id DESC` (indice `registro_creato` già presente) e la copia
`Sito_Log` per `creato, id`. Le voci nate dal sito hanno `creato = datetime('now')`, quindi per loro non cambia nulla.

## Anteprima

Le righe del Log arrivano nella stessa lista dell'anteprima con `tipo: 'registro'`: `socio` è il `chi` della vecchia
app, `nome_sito` l'account abbinato, `valore` quello che finirà nel registro. L'interfaccia mostra le prime 100 righe
del registro e il conteggio delle altre, per non disegnare tabelle da migliaia di righe.
