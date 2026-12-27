# 0003: Flylogg, Været og Status blir ett produkt på app.hofstad.net

- Dato: 27.12.2026
- Status: valgt (prøve)

## Bakgrunn

Eieren vil at Flylogg, Været og Status skal bli én side og ett produkt som kan utvikles videre, mens tjenestene bak
fortsatt er egne Workere med egne databaser. Delene skal beholde ikonene sine, forsiden skal bli en ordentlig
landingsside, bakgrunnen fra forsidene brukes overalt, og det skal være lett å gå mellom delene. Én adresse for
alt er valgt i beslutning 0002.

## Valg

- Én adresse, app.hofstad.net, med ett skall: landingsside før innlogging, «I dag» etter innlogging, felles toppfelt
  med søk, og én meny der alle delene står med egne ikoner.
- Hver tjeneste beholder sitt eget prefiks (`/flylogg/`, `/vaeret/`, `/status/`, `/konto/`) og sine egne sider.
- Skallet og delene snakker sammen gjennom en liten kontrakt: meny, kort til «I dag» og treff i søket, som data i JSON
  ([produkt.md](../produkt.md)). Skallet viser dataene selv. Delene sender aldri HTML til skallet.
- Toppfeltet, menyen, fargene og bakgrunnen kommer fra fellespakken i Konto og brukes likt i skallet og i delene.
- Det følsomste blir på egne adresser: administrasjon i Konto, utstedelse av tokener, token-API og MCP.

## Hvorfor

- Det føles som én side uten at tjenestene slås sammen.
- En ny del, også uten fly, er én linje i lista og tre små endepunkter.
- Skallet har fortsatt ingen database og ingen kopi av tjenestenes kode.

## Følger

- Alle delene deler én tillitsgrense i nettleseren, som beskrevet i beslutning 0002.
- Flytting av lagrede valg og overgangen fra de egne adressene følger beslutning 0002.
- status.hofstad.net blir stående som egen åpen side, fordi den må virke når appen er nede.
