# Flytting fra de gamle adressene

Nettleseren skiller lagringen per adresse. Valgene som er lagret på wx.hofstad.net og flights.hofstad.net, for eksempel
favoritter, filtre og visning, finnes derfor ikke på app.hofstad.net. Uten flytting ville de forsvinne for brukerne den
dagen de gamle adressene sender videre. Lys eller mørk visning er unntaket. Den ligger i informasjonskapselen `hn_visning`
på hele domenet og følger med av seg selv.

## Slik virker det

1. Den gamle siden leser sine egne nøkler fra `localStorage` (Været `wx.*`, Flylogg `flylogg.*` og `flights.*`).
2. Den går til `https://app.hofstad.net/flytt.html#v1.<del>.<data>`, der `<data>` er base64url av JSON `{nøkkel: tekst}`.
   Teksten etter `#` sendes aldri til serveren og havner ikke i noen logg.
3. `public/flytt.js` tar imot (`public/move.js`):
   - bare nøkler med delens egne prefiks (`PREFIXES`, holdes lik `store` i `src/parts.js`)
   - høyst 100 nøkler og 64 KB
   - bare tekstverdier, og aldri over noe som alt finnes på den nye adressen
4. Adressefeltet tømmes, og siden går videre til `/<del>/`.

En lenke laget av noen andre kan bare legge inn valg som brukeren ikke har fra før, i delens egne nøkler. Det er det
samme brukeren kunne gjort selv i siden, og ingenting sendes til serveren.

## Rekkefølgen for hver del

1. Skallet tar imot (denne siden). Ufarlig alene, fordi ingen sender ennå.
2. Delen får en liten fil på den gamle adressen, som:
   - sender valgene til `/flytt.html` som over
   - avregistrerer sin gamle service worker (`navigator.serviceWorker.getRegistrations()` og så `unregister()`), og
     tømmer sine egne mellomlagre
   - Service workeren på den gamle adressen får samme oppførsel i neste versjon. Ellers kan den fortsette å vise den
     gamle siden fra mellomlageret, og brukeren når aldri videresendingen.
3. Først når det er i drift, sender den gamle adressen videre til `app.hofstad.net/<del>/`, med 302 i starten og 301
   når det har virket en stund. API-et med token, MCP og mottak blir på de gamle adressene (beslutning 0002).

Status flytter ingenting. status.hofstad.net blir stående som egen side, slik at den virker når appen er nede.
