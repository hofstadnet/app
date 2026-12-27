# Overgangen fra de gamle adressene

Kristoffer sa ja 27.12.2026 kl. 18:18 («Kjør på»), og bokmerket i Flylogg kan dras på nytt. Været flyttes først.

Kristoffer 27.12.2026: de gamle adressene er knapt brukt, så de kan endres fritt. Planen er derfor enkel. Det som må
virke som før, er bokmerket i Flylogg, API og MCP med token, mottaket fra værstasjonene og innloggingen.

## Hva skjer med adressene

| Adresse | Etter overgangen |
|---|---|
| wx.hofstad.net | Sidene sender videre til `app.hofstad.net/vaeret/` + samme sti. API med token, MCP, mottak og helsesjekk blir. |
| flights.hofstad.net | Sidene sender videre til `app.hofstad.net/flylogg/` + samme sti. API med token, MCP og bokmerket blir. |
| status.hofstad.net | Blir stående som egen åpen side, så den virker når app er nede. Samme tjeneste vises under `/status/`. |
| hofstad.net | Bloggen blir som den er. |

Tjenestene bak er de samme som i dag. Bare adressen man går til, endres.

## Slik flyttes én del

1. Delens Worker får en bryter i `wrangler.jsonc` (`"vars": { "APP_REDIRECT": "vaeret" }`, adressen fra `APP_ORIGINS`).
   Forespørsler fra skallet har overskriften `X-HN-App` og sendes aldri videre. Bare sider sendes videre, ikke filer,
   og sidene som bare brukes på egen adresse (i Været Stasjoner og kilder, Tokener og Drift), blir der.
   Når den er satt, svarer Workeren 302 med `Location` til app for alle sider. Disse stiene sendes aldri videre:
   - Været: `/api/token/`, `/api/mcp`, `/ingest/`, `/health`, `/api/admin/`, `/cdn-cgi/` og `/sw.js`
   - Flylogg: `/api/v1/`, `/api/mcp`, `/api/admin/`, `/js/bokmerke.js`, `/cdn-cgi/` og `/sw.js`
2. `/sw.js` på den gamle adressen blir en service worker som avregistrerer seg selv og tømmer sine egne mellomlagre. Ellers
   kan en gammel service worker vise siden fra mellomlageret, og man når aldri videresendingen.
3. Først 302. Når det har virket en stund, 301.
4. **Tilbake:** ta bort bryteren og publiser. Ingenting annet er endret.

Rekkefølge: Været først, så Flylogg sist, fordi bokmerket og appen på telefonen henger på den.

## Lagrede valg

Favoritter, filtre og visningsvalg ligger per adresse i nettleseren. Siden få bruker de gamle adressene, flyttes de ikke
av seg selv. Lys eller mørk visning følger med uansett (informasjonskapselen `hn_visning` på hele domenet).

Mottaket finnes likevel og kan brukes hvis noen trenger det: `https://app.hofstad.net/flytt.html#v1.<del>.<data>`, der
`<data>` er base64url av JSON `{nøkkel: tekst}` (`public/move.js`, `public/flytt.js`). Det tar bare delens egne nøkler
(`wx.*`, `flylogg.*`/`flights.*`), høyst 100 nøkler og 64 KB, og overskriver aldri noe som finnes. Teksten etter `#`
sendes aldri til serveren. Prøvd i drift 27.12.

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

## Flylogg på telefonen

Flylogg installert som app (fra flights.hofstad.net) må installeres på nytt fra `app.hofstad.net/flylogg/`. Deling fra
telefonen til Flylogg følger den nye installasjonen.
