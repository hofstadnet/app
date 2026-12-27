# 0001: Den samlede siden er et tynt skall over binding

- Dato: 27.12.2026
- Status: valgt (prøve)

## Bakgrunn

Eieren ville kunne prøve én side med alt samlet, uten å få to sider å forvalte. Flylogg, Været og Status har hver sin
Worker, database og adresse.

## Valg

En egen Worker sender `/<del>/…` videre til tjenesten over service binding, uten stien og med tjenestens egen vert.
Tjenestene bruker relative adresser, så de virker både på egen adresse og under en sti. Skallet har ingen database og
ingen kopi av koden. Access står foran `/<del>/api`, og tjenestene godtar aud-en herfra i tillegg til sin egen.

## Hvorfor

- Én kode og én publisering per tjeneste: en endring i Været vises begge steder med en gang.
- En feil i skallet tar ikke ned de egne adressene.
- Nye deler, også uten fly, er én linje og én binding.

## Følger

- Lagrede valg i nettleseren følger ikke med mellom adressene (ulikt opphav).
- Token-API, MCP og mottak brukes bare på de egne adressene.
- Toppfeltet er fortsatt hver tjenestes eget. Et felles toppfelt fra Konto kan erstatte forsiden senere.
