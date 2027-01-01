// Teksten på personvernsiden til app.hofstad.net (/personvern/ og /privacy/), lagd av src/personvern.js. Den gjelder
// hele appen: Flylogg, Været, Status og Kunnskap, også på de egne adressene. Norsk og engelsk skal si det samme og ha de
// samme avsnittene (tests/unit/personvern.test.mjs). Ankrene (#felles, #flylogg, #vaeret, #luftrom, #status,
// #kunnskap) er lenket til fra delene og endres ikke. Endres det som lagres, eller tjenestene en del bruker, endres
// teksten her i samme omgang (beslutning 0005). Ingen navn på kilder uten åpent API.
export const NB = {
  "title": "Personvern",
  "description": "Hva app.hofstad.net med Flylogg, Været, Status og Kunnskap lagrer om deg, og hva den ikke lagrer.",
  "summary": "Personvernet for app.hofstad.net: Flylogg, Været, Status og Kunnskap, og de egne adressene til Flylogg, Været og Status. Siden har innlogging og lagrer bare det den trenger, som beskrevet her. Du kan lese alt dette uten å logge inn.",
  "contents": "Innhold",
  "updated": "Sist endret 1. januar 2027.",
  "sites": [
    {
      "id": "felles",
      "heading": "Felles for hele appen",
      "sections": [
        {
          "heading": "Hvem som står bak",
          "text": "app.hofstad.net, med Flylogg, Været, Status og Kunnskap, drives privat av meg. Flylogg, Været og Status har også egne adresser (flights.hofstad.net, wx.hofstad.net og status.hofstad.net), med det samme personvernet som her. Bloggen på hofstad.net har sin egen personvernside. Ingen av sidene har annonser eller sporing, og ingenting selges eller deles med andre for deres bruk. Ta kontakt med meg for spørsmål, innsyn, retting eller sletting."
        },
        {
          "heading": "Innlogging",
          "text": "Flylogg, Været og den avanserte delen av Status har innlogging med Google gjennom Cloudflare Access. Bare adresser jeg har gitt tilgang, slipper inn. Cloudflare Access setter en informasjonskapsel på hver side som holder deg innlogget i 24 timer, og logger innlogginger med tidspunkt, e-postadresse og IP-adresse. Google får vite at du logger inn."
        },
        {
          "heading": "Felles innlogging på tvers",
          "text": "Når du er innlogget på én av sidene, setter den informasjonskapselen hn_innlogget=1 på hele domenet, så de andre sidene vet at de kan logge deg inn uten et trykk. Den har ingenting om deg, varer i ett døgn og fjernes når du logger ut. Den gir aldri tilgang i seg selv: sidene sjekker alltid innloggingen fra Cloudflare Access. I tillegg husker fanen at den har prøvd én gang, så det aldri blir en løkke, og nettleseren husker det hvis kontoen din ikke har tilgang til en side, til du er innlogget der igjen. Mens innloggingen står, husker fanen også navnet ditt, nivået og hvilke deler du har fra Konto, så menyen er ferdig med en gang når du bytter side. På app.hofstad.net husker fanen også hvilken del du sist var i, og menyen til den (ingenting om deg), så «I dag» viser den samme menyen. Det glemmes når fanen lukkes eller du logger ut. Forsiden på app.hofstad.net lagrer også sine egne filer i nettleseren, så den kan si fra og vise veien videre når du er uten nett. Den lagrer ingenting om deg. Bloggen på hofstad.net leser ikke noe av dette, og får bare informasjonskapselen sendt med fordi den ligger på samme domene."
        },
        {
          "heading": "Konto og nivåer",
          "text": "Flylogg, Været og Status deler én felles konto, som vises under /konto/ på hver side. Kontoen lagrer ikke e-postadressen din, bare en sjekksum (SHA-256) og en forkortet adresse (første bokstav og domenet), og i tillegg navnet ditt, nivået (Basic, Premium, VIP eller Admin), hvilke sider du har tilgang til, eventuelle unntak for deg, når du ble lagt til og når du sist var innom (høyst én gang i timen). Tokenene til API og MCP for alle sidene ligger også der: bare en sjekksum av tokenet, navnet, hvilke sider det gjelder, når det ble laget og utløper, og når det sist ble brukt. Kontoen lagrer også favorittstasjonene dine og området du har valgt på Flyvær i Været, så de følger deg mellom enheter, hvilke steg i «Kom i gang» på app.hofstad.net du har hoppet over (bare navnet på steget), og hvordan du har satt opp forsiden der (hvilke kort som vises, og i hvilken rekkefølge). Posisjonen din lagres aldri der, og dette slettes når du fjernes fra kontoen. Endringer i tilganger og tokener logges med tid, handling og hvem som gjorde det, og loggen ses bare av meg. Sidene spør kontoen over en intern kobling hos Cloudflare, og svaret huskes i høyst ett minutt. Under Konto › Innstillinger kan du laste ned alt sidene har om deg i én ZIP-fil: kontoen og valgene dine, og turene, sporene, utstyret og profilen fra Flylogg. Fila lages i nettleseren din, har bare dine egne data og ingen tokener, og lagres ikke hos oss. Kontoen har ingen egen adresse og sender ingenting til andre. En sikkerhetskopi av kontoen tas hver natt og ligger hos Cloudflare. Det som slettes, forsvinner fra den etter høyst fem uker, og fra den krypterte kopien hos Backblaze etter høyst ti uker."
        },
        {
          "heading": "Meld fra",
          "text": "Nederst i menyen på alle sidene kan du melde fra om feil eller forslag. Meldingen lagres i den felles kontoen med teksten du skriver, om det er en feil, et forslag eller annet, adressen til siden du sto på (uten det som står etter «?»), hvilken del det var, skjermstørrelsen, lys eller mørk visning, en kort beskrivelse av nettleseren (for eksempel «Safari på iOS», ikke hele nettleserinfoen), tidspunktet og hvem du er i kontoen. Hvis du vil, følger et skjermbilde av det du ser med. Det lages i nettleseren din, du ser det før du sender, og du kan ta det bort. Det kan vise navn og turer til andre, som på skjermen. Skjermbildet lagres uten skjult informasjon fra filen (metadata). Bare administratorene leser meldingene. Skjermbildet slettes etter 90 dager og meldingen etter ett år, og alt slettes når du fjernes fra kontoen. Meldingene er ikke med i sikkerhetskopien. Dine egne meldinger (uten skjermbildet) er med under «Last ned alt ditt» i Konto."
        },
        {
          "heading": "Lys eller mørk visning",
          "text": "Mørk visning er standard. Trykker du på bryteren for lys eller mørk visning (eller velger «som systemet» i Flylogg), lagres valget i nettleseren din og i informasjonskapselen hn_visning på hele domenet, så alle sidene viser det samme, også bloggen på hofstad.net. Den har bare valget (light, dark eller auto), varer i ett år, settes først når du velger, og leses bare av nettleseren. Den sendes ikke til noen andre."
        },
        {
          "heading": "Logger",
          "text": "Loggene fra sidene har aldri IP-adresse, nettleserinfo, søkeord eller annet etter «?» i adressen, eller innhold fra det du sender inn. Hvert kall fra nettleseren til Flylogg, Været og Status får en ny, tilfeldig sporings-ID, så jeg kan finne igjen ett kall som feilet. Den lagres ikke i nettleseren, gjenbrukes ikke og kobles aldri til deg. Den står i loggen for kallet, som Cloudflare tar vare på i 7 dager, og ved en feil vises de første tegnene som feilkode."
        },
        {
          "heading": "Drift og underleverandører",
          "text": "Alle sidene leveres gjennom Cloudflare, som behandler tekniske opplysninger som IP-adresse for å levere sidene og stoppe angrep. Databasene og sikkerhetskopiene ligger hos Cloudflare i Vest-Europa. En kryptert kopi av sikkerhetskopiene ligger hos Backblaze i Nederland, på en egen konto. Den krypteres før den sendes, med en nøkkel bare jeg har, så Backblaze kan ikke lese den. Innloggingen går gjennom Cloudflare Access og Google. Kildekoden ligger hos GitHub, og reservesiden for Status leveres av GitHub Pages."
        }
      ]
    },
    {
      "id": "flylogg",
      "heading": "Flylogg",
      "sections": [
        {
          "heading": "Innlogging",
          "text": "Flylogg får bare e-postadressen din fra innloggingen, og lagrer den ikke i databasen: der står bare en sjekksum (SHA-256) som kobler adressen til brukeren din. Tilgangen gis bare i den felles kontoen (se Konto og nivåer over), og Flylogg spør den når du logger inn. Navnet ditt kommer derfra første gang, og klubben fra en forespørsel om medlemskap som jeg godkjenner. Tokener til API og MCP lages også i kontoen. Forsiden av Flylogg setter ingen informasjonskapsler utover innloggingen og valget av visning."
        },
        {
          "heading": "Hva som lagres",
          "text": "Turene du logger: dato, tider, startsted og landing, vinge, vind, notater, hva du lærte, vurderinger, statistikk og sporfilen (IGC eller KML). Serveren lagrer et lite sammendrag av sporet (antall punkter, tid og lengde) for å sjekke tallene på turen. I tillegg utstyret ditt (med sjekkene, ompakkingene og vedlikeholdet du fører i loggen og hvem som gjorde dem, og serienummer og lenker du legger inn), egne startsteder, oppgavene du lager (punkter med posisjon, og resultatet for turene du har flydd dem med), innstillinger (også samlingene du lager, med navn, datoer og notat, som bare du ser) og profilen: sertifikater, en kort tekst om deg og et profilbilde hvis du laster opp et. Profilbildet og klubblogoen lagres uten den skjulte informasjonen som ofte følger med bilder (posisjon, kamera, serienummer, tidspunkt, navn og kommentarer), og uten miniatyrbilder. Nøkler til API-et lagres bare som sjekksum, og en kobling til en annen flylogg lagres kryptert. Når du sist brukte Flylogg, lagres som ett tidspunkt som skrives over (høyst én gang i timen), ikke som en logg. Bare jeg ser det."
        },
        {
          "heading": "Hvem som ser hva",
          "text": "Hver tur er privat, for klubben eller for alle brukerne av Flylogg. Nye turer er synlige for alle brukerne av Flylogg, med mindre du har valgt noe annet. Bare de jeg har gitt tilgang, kan logge inn, og siden er ikke åpen for andre. Andre ser aldri notatene, vurderingene eller hendelsene dine. De som kan se en tur, ser vingenavnet og kan hente sporet med tid, posisjon og høyde, også posisjoner før avgang og etter landing. Resten av sporfilen, som navn, instrument og filnavn, får bare du. Statistikken din er bare synlig for deg, med mindre du velger klubben eller alle. Piloter i samme klubb ser navnene til hverandre, og profilen din hvis du velger å vise den. Jeg ser navn, klubb og når brukerne ble opprettet, og kan endre klubbene."
        },
        {
          "heading": "Turer fra andre piloter",
          "text": "Du kan hente inn turer fra andre flylogger der de er offentlige: fra piloter i klubbene du velger, og fra andre som fløy fra samme startsted samme dag som deg. Navn, klubb, dato, tider, distanse, vinge, startsted og spor lagres, og tall som regnes ut fra sporet (høyder, termikk, avgang og landing). Har piloten lagt et bilde på turen, lagres det også, gjort mindre og uten metadata (som kamera, tidspunkt og posisjon), med navnet på piloten og lenke til turen der den ble hentet. Radene fra sidene de hentes fra, tas vare på som de var (uten kommentarer og uten navnet på den som var logget inn), så de kan leses på nytt hvis tolkingen rettes. Disse turene vises bare for den som hentet dem inn, og aldri gjennom API-et. Turene jeg har hentet inn, kan jeg også la dem med nivået VIP eller Admin i kontoen se. De kan bare se dem, ikke endre eller slette dem, og de ser ikke piloter som er skjult eller har egen bruker i Flylogg. Unntaket er piloten selv: får piloten en bruker i Flylogg, kan jeg gi piloten en kopi av turene sine. De importeres i loggen til piloten første gang piloten logger inn, og piloten kan endre eller slette dem som andre turer. Den som hentet dem, kan skjule eller slette en pilot. Da slettes også radene og bildene til piloten. Jeg kan også velge hvilket av produsentens fargevalg vingen til en pilot har, så den vises med riktig farge i 3D. Det lagres som piloten, modellen og fargevalget, og ses bare av meg. På samme måte kan jeg velge om piloten vises som en nøytral, kvinnelig eller mannlig figur under vingen i 3D. Det lagres bare som valget av figur, brukes bare i 3D og ses bare av meg. Vil du ikke være med, ta kontakt med meg, så blir du fjernet. Ett unntak: for noen startsteder sendes tall per dag til Været (antall piloter, lengste tur og høyeste termikktopp), uten navn, så Været kan lære hvordan været var på gode flydager. Der ser bare jeg dem."
        },
        {
          "heading": "Startstedsregisteret",
          "text": "Startstedene fra flyloggen der klubbturene hentes, er felles for alle brukerne, og bare jeg legger dem inn. Henter du startsteder eller detaljer om dem med bokmerket som mangler i registeret, lagres de som forslag med hvem som sendte dem. Bare jeg ser forslagene, og godtar eller avviser dem. Et godtatt startsted husker hvem det kom fra. Har noen lagt et bilde på startstedet der, henter jeg det også. Det lagres gjort mindre og uten metadata (som kamera, tidspunkt og posisjon), vises for alle innloggede på stedssiden og sier at det er fra brukerne der. Startsteder uten koordinater kan få en posisjon regnet ut fra første punkt i sporene du har hentet derfra. Den lagres som forslag på samme måte, uten selve sporene."
        },
        {
          "heading": "Kart, terreng og stedsnavn",
          "text": "Kart, flyfoto, terreng, stedsnavn, høyder og vær hentes av nettleseren din fra Kartverket, Geonorge, OpenStreetMap, Esri, Amazon Web Services og Open-Meteo. De får vite hvilket område du ser på, og noen ganger koordinatene til et startsted og en dato. Når du lager et bilde av et kart med «Del bilde», henter serveren kartflisene i utsnittet på nytt, uten noe om deg. Ved import slås ukjente startsteder opp i OpenStreetMap hos FOSSGIS i Tyskland. Startsteder i nærheten hentes av serveren fra klubbens flystedsregister og pgpilot.app. Luftrommet hentes fra den felles luftromstjenesten (se under). Kommende konkurranser hentes av serveren fra to sider for konkurranser (vist i Flylogg) hver 6. time, uten noe om deg. Én gang i uka leser serveren også lista over godkjente vinger, seler og nødskjermer hos et testorgan og modellsidene til noen produsenter, for å se hva som er nytt på markedet. Det gjøres uten noe om deg, og bare navn, produsent, testnummer og dato tas vare på. Modellvær, værvarsel og målinger fra værstasjonene rundt et startsted hentes fra Været (se under). Bare området eller posisjonen og datoen sendes dit, aldri hvem som fløy eller spør. Siden husker når du sist så konkurranselisten, så nye konkurranser kan merkes."
        },
        {
          "heading": "Spør om turene",
          "text": "På «Spør om turene» i Flylogg kan du stille spørsmål om turene i vanlig tekst, også om ruter, som «fra ett startsted mot et fjell via et annet». Det er for meg og dem med nivået VIP eller Admin i Konto, og svarene gjelder bare turene du ellers kan se i Flylogg. Spørsmålet og treffene sendes til en tjeneste med en språkmodell, som tolker spørsmålet og skriver svaret. Treffene er dato, startsted, landing, vinge, gren og tall fra turene, aldri notater, e-postadresser eller navn på piloter. Tallene, lista over turene og kartet kommer fra databasen vår, ikke fra språkmodellen. Når du spør om et fjell eller et annet sted, slås bare navnet opp i Kartverkets stedsnavnregister. Et oppfølgingsspørsmål får med de tre forrige spørsmålene og svarene fra siden din. Spørsmålene lagres og logges ikke hos oss: bare hvor mange spørsmål og hvor mye tekst som ble sendt per måned, og hvor mange spørsmål hver person har stilt denne måneden, for taket per person. Tjenesten ligger utenfor EU/EØS, og etter leverandørens regler slettes forespørslene der vanligvis innen 30 dager."
        },
        {
          "heading": "API-et",
          "text": "Du kan lage nøkler som gir lesetilgang til turene dine, for eksempel for en AI-assistent. En nøkkel kan også lese turer andre har delt med klubben eller alle, med navn og spor, slik du ser dem i Flylogg, og startstedsregisteret (navn, posisjon og beskrivelse av startstedene, slik brukerne av den flyloggen har skrevet dem). Turene som er hentet inn fra andre flylogger, er aldri med. Nøklene vises bare én gang og kan slettes når som helst. For hver nøkkel lagres når den sist ble brukt, og hvor mange kall den har gjort i dag, som ett tall som skrives over hver dag. Det brukes til grensen for hvor mye en nøkkel kan brukes."
        },
        {
          "heading": "I nettleseren",
          "text": "Flylogg lagrer valget av lys eller mørk visning og av design, siden du var på da du logget inn, når andre piloter var i lufta, og en kopi av turlisten din med turene andre har delt med deg, i nettleseren din, så turene åpnes raskere. Sammen med kopien lagres navnet ditt, klubben, nivået og innstillingene dine i Flylogg (ikke e-postadressen), så du kan lese egne turer uten nett i opptil 30 dager etter at de sist ble hentet. Uten nett står det når de ble hentet, og ingenting kan endres. Sidens egne filer lagres også i nettleseren, så Flylogg åpner uten nett, men aldri noe fra serveren om deg. Deler du sporfiler til Flylogg fra en annen app på telefonen, ligger de i nettleseren til Logg tur har lest dem inn, og høyst ett døgn. De sendes til Flylogg først når du lagrer turene. Kopien, det som lagres sammen med den, og tidene for de andre pilotene slettes når du logger ut, når innloggingen er utløpt og når en annen bruker logger inn i samme nettleser. Ingenting av dette sendes videre."
        },
        {
          "heading": "Logger",
          "text": "En revisjonslogg som bare jeg ser, viser hvem som ga eller fjernet tilgang, slettet noe, laget en API-nøkkel eller endret klubben, med navn og tidspunkt. Radene slettes etter ett år, også når kontoen er slettet før det. Tall om størrelse, svartider og feil lagres uten kobling til brukere."
        },
        {
          "heading": "Sletting og kopi",
          "text": "Sletter du en tur, slettes sporet med den. Har jeg hentet den samme turen fra en annen flylogg, blir den kopien liggende blant turene som er hentet inn. Profilbildet, nøklene og koblingene kan du slette selv, og turene kan lastes ned som ZIP eller CSV, her eller sammen med resten under «Last ned alt ditt» i Konto. Det som er lagret, blir liggende til du eller jeg sletter det. En sikkerhetskopi av brukere, innstillinger, turer, sporfiler, forslag til startstedsregisteret og turene som er hentet inn fra andre flylogger, ligger også hos Cloudflare. Det du sletter, forsvinner fra den etter høyst fem uker. En kryptert kopi av den ligger hos Backblaze i Nederland, så den tåler at noe skjer med Cloudflare. Der forsvinner det du sletter, etter høyst ti uker. Vil du slette kontoen og alt om deg, ta kontakt med meg."
        }
      ]
    },
    {
      "id": "vaeret",
      "heading": "Været",
      "sections": [
        {
          "heading": "Innlogging og tilgang",
          "text": "Været har samme innlogging som Flylogg. Tilgangen og nivået ditt kommer fra den felles kontoen (se Konto og nivåer over): Været spør kontoen om e-postadressen din har tilgang, og husker et ja i høyst ett minutt. Været lagrer ikke hvem som logger inn, og har ingen egen brukerprofil."
        },
        {
          "heading": "Hva som lagres",
          "text": "Været lagrer målinger fra værstasjoner og varsler fra værmodeller, ikke opplysninger om deg. Målingene, varslene, kartflisene og luftrommet hentes av serveren, så nettleseren din kontakter bare Været selv, aldri kildene eller kartleverandørene. Luftrommet kommer fra den felles luftromstjenesten (se under). Kildene er kreditert på siden."
        },
        {
          "heading": "Webkameraer",
          "text": "Noen stasjoner har webkamera. Bildene hentes av serveren når du åpner dem, så nettleseren din kontakter bare Været selv, aldri kameraene. Skjult informasjon fra kameraet (som modell, serienummer og tidspunkt i filen) tas bort før bildene lagres eller vises. For noen kameraer henter serveren også et bilde om lag hver halve time og tar vare på det i høyst 30 dager, så du kan spole tilbake, før det slettes automatisk. De vises bare for dem som er logget inn. Bildene er tatt utendørs mot fjell og himmel, men folk kan være med langt unna. Ta kontakt med meg hvis du er med på et bilde og vil ha det slettet. Som en prøve sendes noen av bildene til en tjeneste med en bildemodell, som beskriver skyer, sikt og vind på vannet. Det gjøres når det er dagslys og kan være flyvær, og én gang midt på dagen. I tillegg kan jeg selv sende et utvalg av de lagrede bildene fra de siste 30 dagene som en prøve, også fra andre tider. Høyst 600 bilder i måneden. I januar 2027 vurderes, som en prøve, også et bilde hver halve time i dagslys, høyst 1 500 den måneden. Bildene fra kameraene som hører til et startsted, vises også på stedssiden i Flylogg, hentet fra Været på samme måte. Vi lagrer bare beskrivelsen, ikke bildet på nytt, og modellen er bedt om ikke å beskrive personer, kjøretøy eller bygninger. Tjenesten ligger utenfor EU/EØS, og etter leverandørens regler slettes bildene der vanligvis innen 30 dager."
        },
        {
          "heading": "Dagen forklart",
          "text": "På Flyvær kan det stå en kort tekst om hvorfor dagen ser bra eller dårlig ut. Teksten skrives av en tjeneste med en språkmodell ut fra tallene i varselet og navnene på startstedene. Ingenting om deg, posisjonen din eller turene sendes dit. Den samme teksten deles av alle som ser de samme startstedene, og lagres hos oss i høyst 14 dager. Tjenesten ligger utenfor EU/EØS, og etter leverandørens regler slettes forespørslene der vanligvis innen 30 dager."
        },
        {
          "heading": "Posisjon",
          "text": "Trykker du på Nærmest, spør siden nettleseren om posisjonen din. Den brukes bare i nettleseren til å sortere stasjonene etter avstand, og sendes aldri til serveren. Siden husker bare at du har slått det på, ikke hvor du var."
        },
        {
          "heading": "Tokener til API og MCP",
          "text": "Tokenene lages i den felles kontoen (se Konto og nivåer over). Været lagrer bare hvor mange kall hvert token har gjort i dag, som ett tall som skrives over hver dag, sammen med kontoens id for tokenet. Været lagrer ingen e-postadresser for tokenene, og de tidligere tokenene herfra er slettet."
        },
        {
          "heading": "I nettleseren",
          "text": "Været lagrer favorittene dine, filter, sortering og visning, valget mellom kart og liste og mellom vind og temperatur, om luftrommet vises, om Nærmest er slått på, og området du har valgt på Flyvær (et startsted, et fylke, en region, en kommune eller avstanden), i nettleseren din. Favorittene og området på Flyvær lagres i tillegg i den felles kontoen, så du slipper å legge dem inn på hver enhet (se Konto og nivåer over). Første gang du logger inn på en ny enhet, slås favorittene der sammen med dem i kontoen. Den lagrer også den siste listen over stasjoner med målinger, så siden kan åpnes uten dekning, og viser hvor gamle målingene er. Den slettes når du ikke er innlogget lenger. Når du logger ut, slettes favorittene, området, valget om varsel kvelden før og listen fra nettleseren (de i kontoen blir stående). Sidens egne filer lagres i nettleseren for å virke uten nett, men aldri målingene. Utover favorittene og området sendes ingenting av dette videre. Du kan slå på et varsel kvelden før når en av favorittene kan passe for flying. Da lagres det valget i kontoen, sammen med egne grenser for vind og kast hvis du setter dem, og om kvelden leser Været favorittene dine derfra. Varselet kommer i nettleseren på enhetene der du har slått det på: Været lagrer da adressen nettleseren gir til varsler, sammen med id-en din i kontoen, når enheten ble lagt til, når et varsel sist kom fram og antall feil på rad. For hvert varsel lagres datoen det gjelder, stedene som kunne passe, når det ble laget og hvor mange enheter som tok imot det. Varslene slettes dagen etter, og ingen av delene er med i sikkerhetskopien. Alt dette kommer med under «Last ned alt ditt» i Konto, unntatt selve adressen, som er nøkkelen til enheten. Varselet sendes gjennom varseltjenesten til nettleseren (for eksempel Google, Apple, Mozilla eller Microsoft) uten innhold, og teksten hentes fra Været når varselet vises, så varseltjenesten ikke får vite noe om stedene. Slår du varselet av, slettes adressen for den enheten. Varselet kan også slås av og på under Varsler i Konto, sammen med varslene fra de andre sidene. Slår du det av der, slettes adressene for alle enhetene dine senest neste kveld. Svarer varseltjenesten at enheten er borte, eller feiler den fem ganger på rad, slettes den også. Eieren av siden får i tillegg en e-post. For å vise flyværet rundt klubben din spør Været Flylogg over en intern kobling hos Cloudflare hvilket startsted klubben oftest flyr fra. Bare startstedet brukes, og det lagres ikke. Trykker du «Nær meg» på Flyvær, sender nettleseren posisjonen din avrundet til omtrent én kilometer til Været for å velge startstedene. Den lagres ikke, verken i nettleseren eller hos Været."
        },
        {
          "heading": "Kopi",
          "text": "Databasen kan settes tilbake til et tidspunkt de siste 30 dagene, så det som slettes, kan finnes der i høyst 30 dager. Den ukentlige sikkerhetskopien har målingene og værvarslene, ikke tokenene. Den ligger hos Cloudflare i 35 dager, og en kryptert kopi av den ligger hos Backblaze i Nederland i 40 dager."
        }
      ]
    },
    {
      "id": "luftrom",
      "heading": "Luftrom",
      "sections": [
        {
          "heading": "Hva som hentes og lagres",
          "text": "Den felles luftromstjenesten henter luftrommet fra openAIP (CC BY-NC 4.0) og sammenligner det med luftrom.info hos GitHub, én gang i døgnet for Norge, Sverige og Finland og én gang i uka for resten av verden. Den henter også NOTAM for Norge, Sverige og Finland fra NOTAM-tjenesten til den amerikanske luftfartsmyndigheten (FAA) hvert 5. minutt. Den lagrer bare luftrommet og NOTAM, ingenting om deg. Flylogg og Været sender bare området eller punktet de skal vise, aldri hvem som spør, og tjenesten logger ikke området. En sikkerhetskopi av oppsettet og NOTAM tas hver natt, og av luftrommet én gang i uka. Den ligger hos Cloudflare i 35 dager, og en kryptert kopi av den ligger hos Backblaze i Nederland i 40 dager."
        }
      ]
    },
    {
      "id": "status",
      "heading": "Status",
      "sections": [
        {
          "heading": "Den åpne delen",
          "text": "Status viser om sidene er oppe, oppetiden, svartiden og hendelser. Den lagrer ingenting om deg. Tallene hentes av serveren fra sjekkene på GitHub, så nettleseren din spør ikke GitHub eller de andre sidene."
        },
        {
          "heading": "Avansert",
          "text": "Den avanserte delen er bare for meg. Sidene sender driftstall dit, som jobber, grafer over kall og svartider, feil og kopier, uten noe om brukerne. Der står også en samlet logg over revisjon og feil fra sidene de siste 30 dagene, med tid, handling og om det var meg, en bruker eller systemet, men aldri hvem brukeren var. Statussiden lagrer bare den siste rapporten fra hver side, og tilstanden ved hver rapport i 30 dager. En sikkerhetskopi av statussiden tas hver natt. Den ligger hos Cloudflare i 35 dager, og en kryptert kopi av den ligger hos Backblaze i Nederland i 40 dager."
        },
        {
          "heading": "Tokener til API og MCP",
          "text": "Tokenene lages i den felles kontoen (se Konto og nivåer over), og bare jeg kan bruke dem mot statussiden. Statussiden lagrer bare hvor mange kall hvert token har gjort i dag, som ett tall som skrives over hver dag, sammen med kontoens id for tokenet."
        },
        {
          "heading": "Reservesiden",
          "text": "Reservesiden på hofstadnet.github.io/status leveres av GitHub Pages. Da gjelder personvernreglene til GitHub."
        }
      ]
    },
    {
      "id": "kunnskap",
      "heading": "Kunnskap",
      "sections": [
        {
          "heading": "Innlogging og tilgang",
          "text": "Kunnskap på app.hofstad.net/kunnskap/ har samme innlogging som de andre sidene. Tilgangen kommer fra den felles kontoen (se Konto og nivåer over), og jeg kan gi tilgang bare til Kunnskap. Kunnskap lagrer ingenting om deg: ikke hvilke leksjoner du har lest, og ikke svarene dine."
        },
        {
          "heading": "Eksempeldagene",
          "text": "Øvelsene har eksempeldager med spor fra ekte turer som jeg har valgt ut: mine egne, og turer andre piloter fløy fra samme startsted samme dag. De andre pilotene vises bare som «Pilot 2», «Pilot 3» og så videre, uten navn, klubb eller vinge, og sporene er forenklet til noen hundre punkter. Bare de jeg har gitt tilgang til Kunnskap, ser dem. Vil du ikke at turen din skal være med, sier du fra, så fjerner jeg den."
        },
        {
          "heading": "Været i øvelsene",
          "text": "Varsel og målinger i øvelsene hentes av nettleseren din fra Været på samme side, med din egen innlogging. Kunnskap lagrer dem ikke."
        },
        {
          "heading": "Kopi",
          "text": "Innholdet har alle tidligere versjoner. En sikkerhetskopi tas hver natt og ligger hos Cloudflare i 35 dager."
        }
      ]
    }
  ],
  "blog": "Personvernet for bloggen på hofstad.net står på",
  "blogLink": "hofstad.net/personvern",
  "other": "English",
  "lang": "nb"
};

export const EN = {
  "title": "Privacy",
  "description": "What app.hofstad.net with the flight log, the weather page, the status page and Knowledge stores about you, and what it does not store.",
  "summary": "Privacy for app.hofstad.net: the flight log (Flylogg), the weather page (Været), the status page (Status) and Knowledge (Kunnskap), and the own addresses of Flylogg, Været and Status. The site has sign-in and only stores what it needs, as described here. You can read all of this without signing in.",
  "contents": "Contents",
  "updated": "Last changed 1 January 2027.",
  "sites": [
    {
      "id": "felles",
      "heading": "Common to the whole app",
      "sections": [
        {
          "heading": "Who runs the sites",
          "text": "app.hofstad.net, with the flight log (Flylogg), the weather page (Været), the status page (Status) and Knowledge (Kunnskap), is run privately by me. Flylogg, Været and Status also have their own addresses (flights.hofstad.net, wx.hofstad.net and status.hofstad.net), with the same privacy as here. The blog at hofstad.net has its own privacy page. None of the sites have ads or tracking, and nothing is sold or shared with others for their own use. Contact me for questions, access, correction or deletion."
        },
        {
          "heading": "Sign-in",
          "text": "The flight log, the weather page and the advanced part of the status page use sign-in with Google through Cloudflare Access. Only addresses I have given access can get in. Cloudflare Access sets a cookie on each site that keeps you signed in for 24 hours, and logs sign-ins with time, email address and IP address. Google learns that you sign in."
        },
        {
          "heading": "Shared sign-in across the sites",
          "text": "When you are signed in to one of the sites, it sets the cookie hn_innlogget=1 on the whole domain, so the other sites know they can sign you in without a click. It holds nothing about you, lasts one day and is removed when you sign out. It never gives access by itself: the sites always check the sign-in from Cloudflare Access. In addition, the tab remembers that it has tried once, so it never loops, and the browser remembers if your account has no access to a site, until you are signed in there again. While you are signed in, the tab also remembers your name, level and which parts you have from the account, so the menu is ready at once when you switch page. On app.hofstad.net the tab also remembers which part you were in last, and its menu (nothing about you), so «I dag» shows the same menu. It is forgotten when the tab is closed or you sign out. The front page on app.hofstad.net also stores its own files in the browser, so it can say so and show the way on when you are offline. It stores nothing about you. The blog at hofstad.net reads none of this, and only receives the cookie because it is on the same domain."
        },
        {
          "heading": "Account and levels",
          "text": "Flylogg, Været and Status share one account, shown under /konto/ on each site. The account does not store your email address, only a checksum (SHA-256) and a shortened address (first letter and domain), plus your name, your level (Basic, Premium, VIP or Admin), which sites you can use, any exceptions for you, when you were added and when you were last seen (at most once an hour). The tokens for the API and MCP of all the sites are kept there too: only a checksum of the token, its name, which sites it applies to, when it was created and expires, and when it was last used. The account also stores your favourite stations and the area you have chosen on the flying forecast in Været, so they follow you between devices, and which steps in “Get started” on app.hofstad.net you have skipped (only the name of the step), and how you have arranged the front page there (which cards are shown, and in what order). Your position is never stored there, and this is deleted when you are removed from the account. Changes to access and tokens are logged with the time, the action and who made it, and only I see that log. The sites ask the account over an internal connection at Cloudflare, and the answer is remembered for at most one minute. Under Account › Settings you can download everything the sites hold about you in one ZIP file: the account and your choices, and the flights, tracks, equipment and profile from the flight log. The file is made in your browser, holds only your own data and no tokens, and is not stored by us. The account has no address of its own and sends nothing to anyone else. A backup of the account is taken every night and kept at Cloudflare. Anything deleted disappears from it after at most five weeks, and from the encrypted copy at Backblaze after at most ten weeks."
        },
        {
          "heading": "Report a problem",
          "text": "At the bottom of the menu on all the sites you can report a problem or make a suggestion («Meld fra»). The report is stored in the shared account with the text you write, whether it is a problem, a suggestion or something else, the address of the page you were on (without anything after “?”), which part it was, the screen size, light or dark mode, a short description of the browser (for example «Safari på iOS», not the full browser details), the time and who you are in the account. If you want, a screenshot of what you see is included. It is made in your browser, you see it before sending, and you can leave it out. It can show names and flights of others, as on the screen. The screenshot is stored without hidden information from the file (metadata). Only the administrators read the reports. The screenshot is deleted after 90 days and the report after one year, and everything is deleted when you are removed from the account. Reports are not in the backup. Your own reports (without the screenshot) are included under «Last ned alt ditt» in the account."
        },
        {
          "heading": "Light or dark mode",
          "text": "Dark mode is the default. If you press the light or dark switch (or choose «as the system» in the flight log), the choice is stored in your browser and in the cookie hn_visning on the whole domain, so all the sites show the same, including the blog at hofstad.net. It holds only the choice (light, dark or auto), lasts one year, is set only when you choose, and is read only by the browser. It is not sent to anyone else."
        },
        {
          "heading": "Logs",
          "text": "The logs from the sites never contain IP addresses, browser details, search terms or anything else after “?” in the address, or content from what you send. Every request from the browser to the flight log, the weather page and the status page gets a new, random trace ID, so I can find a single request that failed. It is not stored in the browser, never reused and never linked to you. It is in the log for the request, which Cloudflare keeps for 7 days, and if something fails, its first characters are shown as an error code."
        },
        {
          "heading": "Hosting and processors",
          "text": "All the sites are delivered through Cloudflare, which processes technical information such as IP addresses to deliver the sites and stop attacks. The databases and backups are stored at Cloudflare in Western Europe. An encrypted copy of the backups is stored at Backblaze in the Netherlands, in a separate account. It is encrypted before it is sent, with a key only I have, so Backblaze cannot read it. Sign-in goes through Cloudflare Access and Google. The source code is hosted at GitHub, and the backup status page is served by GitHub Pages."
        }
      ]
    },
    {
      "id": "flylogg",
      "heading": "Flight log (Flylogg)",
      "sections": [
        {
          "heading": "Sign-in",
          "text": "The flight log only gets your email address from the sign-in, and does not store it in the database: only a checksum (SHA-256) that links the address to your user is stored. Access is only given in the shared account (see Account and levels above), and the flight log asks it when you sign in. Your name comes from there the first time, and your club from a membership request that I approve. Tokens for the API and MCP are also created in the account. The front page of the flight log sets no cookies beyond the sign-in and the choice of mode."
        },
        {
          "heading": "What is stored",
          "text": "The flights you log: date, times, takeoff and landing, wing, wind, notes, what you learned, ratings, statistics and the track file (IGC or KML). The server stores a small summary of the track (number of points, time and length) to check the numbers on the flight. Also your equipment (with the checks, repacks and maintenance you record in its log and who did them, and any serial numbers and links you add), your own takeoffs, the tasks you create (points with positions, and the result for the flights you have flown them with), settings (including the gatherings you create, with name, dates and a note, which only you see) and your profile: certificates, a short text about you and a profile picture if you upload one. The profile picture and the club logo are stored without the hidden information that often comes with images (location, camera, serial number, time, names and comments), and without thumbnails. API keys are only stored as checksums, and a link to another flight log is stored encrypted. When you last used the flight log is stored as one timestamp that is overwritten (at most once an hour), not as a log. Only I see it."
        },
        {
          "heading": "Who sees what",
          "text": "Each flight is private, for the club or for all users of the flight log. New flights are visible to all users of the flight log unless you have chosen otherwise. Only people I have given access can sign in, and the site is not open to others. Others never see your notes, ratings or incidents. Those who can see a flight see the wing name and can fetch the track with time, position and altitude, including positions before takeoff and after landing. The rest of the track file, such as name, instrument and file name, is only available to you. Your statistics are only visible to you unless you choose the club or everyone. Pilots in the same club see each other’s names, and your profile if you choose to show it. I see names, clubs and when users were created, and can change the clubs."
        },
        {
          "heading": "Flights from other pilots",
          "text": "You can import flights from other flight logs where they are public: from pilots in the clubs you choose, and from others who flew from the same takeoff on the same day as you. Name, club, date, times, distance, wing, takeoff and track are stored, along with numbers calculated from the track (altitudes, thermals, takeoff and landing). If the pilot has added a photo to the flight, it is stored too, made smaller and without metadata (such as camera, time and position), with the pilot’s name and a link to the flight where it came from. The rows from the sites they come from are kept as they were (without comments and without the name of the person who was signed in), so they can be read again if the interpretation is corrected. These flights are only shown to the person who imported them, and never through the API. I can also let people with the level VIP or Admin in the account see the flights I have imported. They can only view them, not edit or delete them, and they do not see pilots who are hidden or have their own user in the flight log. The exception is the pilot: if the pilot gets a user in the flight log, I can give the pilot a copy of their flights. They are imported into the pilot’s log the first time the pilot signs in, and the pilot can edit or delete them like other flights. The person who imported them can hide or delete a pilot. The rows and photos of the pilot are then deleted too. I can also choose which of the manufacturer’s colourways a pilot’s wing has, so it is shown in the right colours in 3D. This is stored as the pilot, the model and the colourway, and only I can see it. In the same way, I can choose whether the pilot is shown as a neutral, female or male figure under the wing in 3D. Only the choice of figure is stored, it is only used in 3D, and only I can see it. If you do not want to be included, contact me and you will be removed. One exception: for some takeoffs, numbers per day are sent to Været (the number of pilots, the longest flight and the highest thermal top), without names, so Været can learn what the weather was like on good flying days. Only I can see them there."
        },
        {
          "heading": "The takeoff register",
          "text": "The takeoffs from the flight log the club flights come from are shared by all users, and only I add them. If you fetch takeoffs or details about them with the bookmarklet and they are missing from the register, they are stored as suggestions with who sent them. Only I see the suggestions, and accept or reject them. An accepted takeoff remembers who it came from. If someone has added a photo of the takeoff there, I fetch it too. It is stored made smaller and without metadata (such as camera, time and position), is shown to everyone signed in on the takeoff page, and says that it comes from the users there. Takeoffs without coordinates can get a position calculated from the first point of the tracks you have fetched from there. It is stored as a suggestion in the same way, without the tracks themselves."
        },
        {
          "heading": "Maps, terrain and place names",
          "text": "Maps, aerial photos, terrain, place names, elevations and weather are fetched by your browser from Kartverket, Geonorge, OpenStreetMap, Esri, Amazon Web Services and Open-Meteo. When you make an image of a map with «Share image», the server fetches the map tiles for that view again, without anything about you. They learn which area you are looking at, and sometimes the coordinates of a takeoff and a date. On import, unknown takeoffs are looked up in OpenStreetMap at FOSSGIS in Germany. Nearby takeoffs are fetched by the server from the club's takeoff register and pgpilot.app. Airspace comes from the shared airspace service (see below). Upcoming competitions are fetched by the server from two competition sites (shown in Flylogg) every 6 hours, without anything about you. Once a week the server also reads the list of approved gliders, harnesses and reserves at a test body and the model pages of some manufacturers, to see what is new on the market. This is done without anything about you, and only the name, manufacturer, test number and date are kept. Model weather, forecasts and readings from the weather stations around a takeoff come from the weather page (see below). Only the area or position and the date are sent there, never who flew or who is asking. The site remembers when you last saw the competition list, so new competitions can be marked."
        },
        {
          "heading": "Ask about your flights",
          "text": "On «Ask about your flights» in Flylogg you can ask questions about flights in plain language, also about routes, such as «from one takeoff towards a mountain via another». It is for me and for those with the VIP or Admin level in Konto, and the answers only cover the flights you can otherwise see in Flylogg. The question and the matches are sent to a service with a language model, which interprets the question and writes the answer. The matches are the date, takeoff, landing, wing, discipline and figures from the flights, never notes, email addresses or names of pilots. The figures, the list of flights and the map come from our database, not from the language model. When you ask about a mountain or another place, only the name is looked up in the Norwegian Mapping Authority’s place name register. A follow-up question includes the three previous questions and answers from your page. Questions are not stored or logged by us: only how many questions and how much text were sent per month, and how many questions each person has asked this month, for the limit per person. The service is outside the EU/EEA, and under the provider’s rules requests are usually deleted there within 30 days."
        },
        {
          "heading": "The API",
          "text": "You can create keys that give read access to your flights, for example for an AI assistant. A key can also read flights others have shared with the club or everyone, with names and tracks, as you see them in the flight log, and the takeoff register (name, position and description of the takeoffs, as the users of that flight log wrote them). Flights imported from other flight logs are never included. The keys are only shown once and can be deleted at any time. For each key, when it was last used and how many calls it has made today are stored, as one number that is overwritten every day. It is used for the limit on how much a key can be used."
        },
        {
          "heading": "In the browser",
          "text": "The flight log stores the choice of light or dark mode and of design, the page you were on when you signed in, when other pilots were in the air, and a copy of your flight list with the flights others have shared with you, in your browser, so flights open faster. Together with the copy it stores your name, club, level and your settings in the flight log (not your email address), so you can read your own flights offline for up to 30 days after they were last fetched. Offline, it says when they were fetched, and nothing can be changed. The site’s own files are also stored in the browser so the flight log opens offline, but never anything from the server about you. If you share track files to the flight log from another app on your phone, they stay in the browser until Log flight has read them, and at most one day. They are only sent to the flight log when you save the flights. The copy, what is stored with it, and the times for the other pilots are deleted when you sign out, when the sign-in has expired and when another user signs in in the same browser. None of this is passed on."
        },
        {
          "heading": "Logs",
          "text": "An audit log that only I see shows who gave or removed access, deleted something, created an API key or changed the club, with name and time. The rows are deleted after one year, also when the account was deleted before that. Numbers about size, response times and errors are stored without any link to users."
        },
        {
          "heading": "Deletion and backup",
          "text": "If you delete a flight, its track is deleted with it. If I have imported the same flight from another flight log, that copy stays among the imported flights. You can delete the profile picture, the keys and the links yourself, and the flights can be downloaded as ZIP or CSV, here or together with the rest under «Download all your data» in the account. What is stored stays until you or I delete it. A backup of users, settings, flights, track files, suggestions for the takeoff register and the flights imported from other flight logs is also stored at Cloudflare. What you delete disappears from it after at most five weeks. An encrypted copy of it is stored at Backblaze in the Netherlands, so it survives if something happens to Cloudflare. There, what you delete disappears after at most ten weeks. If you want to delete your account and everything about you, contact me."
        }
      ]
    },
    {
      "id": "vaeret",
      "heading": "Weather page (Været)",
      "sections": [
        {
          "heading": "Sign-in and access",
          "text": "The weather page has the same sign-in as the flight log. Your access and level come from the shared account (see Account and levels above): the weather page asks the account whether your email address has access, and remembers a yes for at most one minute. The weather page does not store who signs in and has no user profile of its own."
        },
        {
          "heading": "What is stored",
          "text": "The weather page stores readings from weather stations and forecasts from weather models, not information about you. The readings, forecasts, map tiles and airspace are fetched by the server, so your browser only contacts the weather page itself, never the sources or the map providers. The airspace comes from the shared airspace service (see below). The sources are credited on the page."
        },
        {
          "heading": "Webcams",
          "text": "Some stations have a webcam. The images are fetched by the server when you open them, so your browser only contacts the weather page itself, never the cameras. Hidden information from the camera (such as model, serial number and the time in the file) is removed before the images are stored or shown. For some cameras the server also fetches an image about every half hour and keeps it for at most 30 days, so you can scroll back, before it is deleted automatically. They are only shown to signed-in users. The images are taken outdoors towards mountains and sky, but people may appear in the distance. Contact me if you appear in an image and want it deleted. As a trial, some of the images are sent to a service with an image model, which describes clouds, visibility and wind on the water. This is done in daylight when it may be flying weather, and once around midday. In addition, I can send a selection of the stored images from the last 30 days as a trial, also from other times. At most 600 images a month. In January 2027, as a trial, an image every half hour in daylight is also assessed, at most 1,500 that month. Images from the cameras that belong to a takeoff are also shown on the takeoff page in Flylogg, fetched from Været in the same way. We only store the description, not the image again, and the model is asked not to describe people, vehicles or buildings. The service is outside the EU/EEA, and under the provider’s rules the images are normally deleted there within 30 days."
        },
        {
          "heading": "Day explained",
          "text": "On Flight weather there may be a short text on why the day looks good or poor. It is written by a service with a language model from the forecast numbers and the names of the take-off sites. Nothing about you, your position or your flights is sent there. The same text is shared by everyone who sees the same take-off sites, and is stored by us for at most 14 days. The service is outside the EU/EEA, and under the provider’s rules the requests are usually deleted there within 30 days."
        },
        {
          "heading": "Position",
          "text": "If you tap Nearest, the site asks the browser for your position. It is only used in the browser to sort the stations by distance, and is never sent to the server. The site only remembers that you turned it on, not where you were."
        },
        {
          "heading": "Tokens for the API and MCP",
          "text": "Tokens are created in the shared account (see Account and levels above). The weather service only stores how many calls each token has made today, as one number that is overwritten every day, together with the account's id for the token. It stores no email addresses for tokens, and the earlier tokens from here have been deleted."
        },
        {
          "heading": "In the browser",
          "text": "The weather page stores your favourites, filters, sorting and view, the choice between map and list and between wind and temperature, whether the airspace is shown, whether Nearest is turned on, and the area you have chosen on the flying forecast (a take-off, a county, a region, a municipality or the distance), in your browser. The favourites and the flying forecast area are also stored in the shared account, so you do not have to add them on every device (see Account and levels above). The first time you sign in on a new device, the favourites there are merged with those in the account. It also stores the latest list of stations with readings, so the site can open without coverage, and shows how old the readings are. It is deleted when you are no longer signed in. When you sign out, the favourites, the area, the evening notice choice and the list are deleted from the browser (those in the account remain). The site’s own files are stored in the browser so it works offline, but never the readings. Apart from the favourites and the area, none of this is passed on. You can turn on a notice the evening before when one of the favourites may suit flying. That choice is stored in the account, together with your own limits for wind and gusts if you set them, and in the evening the weather page reads your favourites from there. The notice arrives in the browser on the devices where you turned it on: the weather page then stores the address the browser gives for notifications, together with your account id, when the device was added, when a notice last got through and the number of failures in a row. For each notice it stores the date it is for, the places that might work, when it was made and how many devices received it. The notices are deleted the day after, and none of this is in the backup. All of it is included in «Download all your data» in the account, except the address itself, which is the key to the device. The notice is sent through the browser’s push service (for example Google, Apple, Mozilla or Microsoft) without any content, and the text is fetched from the weather page when it is shown, so the push service learns nothing about the places. If you turn the notice off, the address for that device is deleted. The notice can also be turned on and off under Notifications in the account, together with the notices from the other sites. If you turn it off there, the addresses for all your devices are deleted by the next evening at the latest. It is also deleted if the push service says the device is gone, or after five failures in a row. The owner of the site also gets an email. To show the flying forecast around your club, the weather page asks the flight log over an internal Cloudflare link which take-off the club flies from most often. Only the take-off is used, and it is not stored. If you tap “Near me” on the flying forecast, the browser sends your position, rounded to about one kilometre, to the weather page to pick the take-offs. It is not stored, neither in the browser nor by the weather page."
        },
        {
          "heading": "Backup",
          "text": "The database can be restored to a point in time within the last 30 days, so what is deleted can remain there for at most 30 days. The weekly backup contains the readings and forecasts, not the tokens. It is kept at Cloudflare for 35 days, and an encrypted copy of it is kept at Backblaze in the Netherlands for 40 days."
        }
      ]
    },
    {
      "id": "luftrom",
      "heading": "Airspace",
      "sections": [
        {
          "heading": "What is fetched and stored",
          "text": "The shared airspace service fetches the airspace from openAIP (CC BY-NC 4.0) and compares it with luftrom.info at GitHub, once a day for Norway, Sweden and Finland and once a week for the rest of the world. It also fetches NOTAMs for Norway, Sweden and Finland from the NOTAM service of the US Federal Aviation Administration (FAA) every 5 minutes. It stores only the airspace and NOTAMs, nothing about you. The flight log and the weather page send only the area or point they are going to show, never who is asking, and the service does not log the area. A backup of the configuration and NOTAMs is taken every night, and of the airspace once a week. It is kept at Cloudflare for 35 days, and an encrypted copy of it is kept at Backblaze in the Netherlands for 40 days."
        }
      ]
    },
    {
      "id": "status",
      "heading": "Status page (Status)",
      "sections": [
        {
          "heading": "The open part",
          "text": "The status page shows whether the sites are up, uptime, response times and incidents. It stores nothing about you. The numbers are fetched by the server from the checks at GitHub, so your browser does not contact GitHub or the other sites."
        },
        {
          "heading": "Advanced",
          "text": "The advanced part is only for me. The sites send operational numbers there, such as jobs, charts of requests and response times, errors and backups, without anything about users. It also has a combined log of audit events and errors from the sites for the last 30 days, with time, action and whether it was me, a user or the system, but never which user. The status page only stores the latest report from each site, and the state at each report for 30 days. A backup of the status page is taken every night. It is kept at Cloudflare for 35 days, and an encrypted copy of it is kept at Backblaze in the Netherlands for 40 days."
        },
        {
          "heading": "Tokens for the API and MCP",
          "text": "Tokens are created in the shared account (see Account and levels above), and only I can use them for the status page. The status page only stores how many calls each token has made today, as one number that is overwritten every day, together with the account's id for the token."
        },
        {
          "heading": "The backup page",
          "text": "The backup page at hofstadnet.github.io/status is served by GitHub Pages. The privacy rules of GitHub then apply."
        }
      ]
    },
    {
      "id": "kunnskap",
      "heading": "Knowledge (Kunnskap)",
      "sections": [
        {
          "heading": "Sign-in and access",
          "text": "Kunnskap at app.hofstad.net/kunnskap/ has the same sign-in as the other sites. Access comes from the shared account (see Account and levels above), and I can give access to Kunnskap alone. Kunnskap stores nothing about you: not which lessons you have read, and not your answers."
        },
        {
          "heading": "The example days",
          "text": "The exercises have example days with tracks from real flights that I have chosen: my own, and flights other pilots flew from the same takeoff on the same day. The other pilots are shown only as “Pilot 2”, “Pilot 3” and so on, without name, club or glider, and the tracks are simplified to a few hundred points. Only people I have given access to Kunnskap can see them. If you do not want your flight to be included, tell me and I will remove it."
        },
        {
          "heading": "Weather in the exercises",
          "text": "The forecast and measurements in the exercises are fetched by your browser from Været on the same site, with your own sign-in. Kunnskap does not store them."
        },
        {
          "heading": "Copies",
          "text": "The content keeps all earlier versions. A backup is taken every night and kept at Cloudflare for 35 days."
        }
      ]
    }
  ],
  "blog": "Privacy for the blog at hofstad.net is at",
  "blogLink": "hofstad.net/en/privacy",
  "other": "Norsk",
  "lang": "en"
};

