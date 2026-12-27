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

## Bokmerket i Flylogg

Bokmerket som henter turer fra kilden ([beslutning 0009 i flights](https://github.com/hofstadnet/flights/blob/main/docs/decisions/0009-bokmerket-laster-koden.md)),
har den gamle adressen bakt inn. Det gjør tre ting:

1. Det åpner `https://flights.hofstad.net/?fl=…#/kilde` med en gang det trykkes på.
2. Det laster `https://flights.hofstad.net/js/bokmerke.js` inn i siden hos kilden.
3. Det sender og tar imot `postMessage` bare med opprinnelsen til den gamle adressen.

En vanlig videresending ville stoppe det. Vinduet havner på app.hofstad.net, mens koden fortsatt venter på svar fra
flights.hofstad.net. Slik holdes det i gang uten at bokmerket må dras på nytt:

- `/js/bokmerke.js` på flights.hofstad.net sendes aldri videre. Skriptet lastes inn hos kilden, og der kan en
  videresending til en annen vert stoppes av kildens regler.
- Den nye `bokmerke.js` gjør om den gamle adressen til `https://app.hofstad.net/flylogg` før den regner ut
  opprinnelsen. Da går meldingene til vinduet der det faktisk havner. Bokmerket laster koden på nytt hver gang, så det
  gamle bokmerket får dette av seg selv.
- `/?fl=…#/kilde` sendes videre som resten. Nettleseren tar med teksten etter `#`.
- Siden i Flylogg tar alt imot meldinger fra kilden, uansett hvilken adresse den selv har.
- Siden lager bokmerket med `location.origin` (flights `public/js/app.js`). På app.hofstad.net må det være adressen
  til delen (`…/flylogg`), ellers åpner nye bokmerker forsiden. Rettes i flights før flyttingen.
- Bokmerket med all koden (uten lasting) har adressen fast i seg. Det må dras på nytt, og siden sier fra om det.
- Dette prøves med en oppdiktet kilde i nettlesertestene i flights før Flylogg sendes videre.

Status flytter ingenting. status.hofstad.net blir stående som egen side, slik at den virker når appen er nede.
