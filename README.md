# TGOK Quiz

En svensk, mobilanpassad statisk quizapp för GitHub Pages. Frågor och startsidetexter ligger i JSON. Rätt eller fel visas direkt; ett felaktigt svar avslöjar inte vilket alternativ som var rätt. Det går att göra flera försök.

Se [installationsguiden](SETUP.md) för stegvis konfiguration, testning och avstängning.

**Inte färdig att ta emot personuppgifter:** Insamlingen är avstängd i `config.json`. Föreningen har angett utbildningssyfte, berättigat intresse och ett års lagringstid. Granska och komplettera `intergrity.html`, bedöm den rättsliga grunden och barns deltagande, ordna gallring, konfigurera tjänsterna och verifiera hela flödet innan insamlingen aktiveras. Klubben behöver även bedöma kvarstående risker och acceptera dem.

## Prova lokalt

Kör `python3 -m http.server 8000` och öppna `http://localhost:8000/`. I avstängt läge skickas eller sparas varken e-post eller svar, och Cloudflare laddas inte. Testa inte genom att öppna HTML-filen direkt. Kör de automatiska testerna med `node --test tests/*.test.js`.

## Ändra quiz och texter

Redigera `quiz/aktuellt.json`. Använd ett nytt, stabilt quiz-ID för varje nytt quiz och unika fråge-ID:n inom quizet. ID:n får innehålla bokstäverna A–Z, siffror, bindestreck och understreck, högst 100 tecken. `rattSvar` är indexet för rätt alternativ med början på 0. Det får finnas 1–50 frågor, 2–26 alternativ per fråga och högst 500 tecken i varje fråga eller alternativ. Kontrollera innehållet och rättigheterna innan publicering; de medföljande frågorna är exempel.

En valfri bild anges exempelvis som `"bild": { "src": "bilder/karttecken.png", "alt": "Beskrivning av bilden" }`. Lägg filen i `bilder`; sökvägen använder bokstäver, siffror, punkt, understreck, bindestreck och snedstreck. Alternativtexten ska beskriva bilden utan att avslöja svaret. Publicera endast bilder ni har rätt att använda.

Ändra startsidans texter i `startside-text.json` och behåll fältnamnen. `{antal}` i `quizInfo` ersätts med antalet frågor. Quizets titel och beskrivning finns i quizfilen. Texterna under frågorna och på resultatsidan finns i `app.js`. Ett nytt quiz publiceras genom att ändra filerna och publicera om webbplatsen; det finns ingen automatisk veckoschemaläggning.

## Förbered innan insamling aktiveras

1. Granska och komplettera integritetstexten i `intergrity.html`, särskilt mottagare/biträden och eventuella överföringar. Bedöm rättslig grund och intresseavvägning, barns deltagande samt användningen av GitHub Pages, Google och Cloudflare. Säkerställ tillämpliga avtal och informera om databehandlingen. Låt ansvarig granska texten innan insamlingen aktiveras.
2. Skapa ett privat Google-kalkylark och ett blad som heter `Svar`. Skriv rubrikerna `Tidpunkt`, `Försöks-ID`, `Quiz-ID`, `E-post`, `Fråge-ID`, `Fråga`, `Svar`, `Rätt` i rad 1. Begränsa åtkomst och bestäm rutiner för gallring, incidenter och hantering av registrerades önskemål. Gallring sker **inte** automatiskt.
3. Skapa ett Cloudflare-konto och en Turnstile-widget. Registrera den faktiska värddomänen för GitHub Pages, exempelvis `anvandare.github.io` utan sökväg. Välj en widget som kan visa en utmaning. Spara den offentliga site key för webbplatsen och den hemliga secret key separat. Gratisnivåer och kvoter kan ändras.
4. Skapa ett Apps Script-projekt med innehållet i `Code.gs`. Under projektinställningar, lägg till Script Properties `SPREADSHEET_ID` (kalkylarkets ID), `TURNSTILE_SECRET` (hemliga nyckeln) och `TURNSTILE_HOSTNAME` (exakt värdnamn som verifieringen ska rapportera). Lägg aldrig den hemliga nyckeln i repot, i `config.json`, eller i webbläsarkod. Begränsa vem som kan redigera skriptet.
5. Distribuera skriptet som webbapp som körs som ägaren och är tillgänglig för deltagarna. Godkänn åtkomst till kalkylarket och externa förfrågningar. Kopiera `/exec`-adressen. Vid ändring av skriptet måste webbappsdistributionen uppdateras till den nya versionen.
6. Konfigurera GitHub Pages för repot. Uppdatera `config.json` med `saveUrl`, `turnstileSiteKey` och `integritetsUrl` (publicerad HTTPS-adress eller relativ sökväg till integritetstexten). Sätt `insamlingAktiv` till `true` **först när förutsättningarna är uppfyllda**. Filen är publik och får bara innehålla offentliga värden.
7. Testa på den publicerade adressen med en testadress och testdata. Verifiera widget, sparande, dubbelförsök efter nätverksfel, flera försök, nekad/utgången verifiering, privat åtkomst till arket och mobil/tangentbord. Radera testdata enligt rutinerna. Kontrollera att meddelandet om sparande visas först när servern bekräftar det. Om webbläsaren blockerar Turnstile eller nätverket kan försök inte sparas.

Varje svar sparas som en rad med samma slumpmässiga försöks-ID och serverns tidpunkt. Vid försök att spara igen används samma ID men en ny Turnstile-verifiering. Servern låser skrivningen och ignorerar ett ID som redan finns. Utan serverbekräftelse kan användaren försöka igen; om sidan stängs går det osparade försöket förlorat.

## Säkerhetsbegränsningar och drift

Apps Script verifierar varje Turnstile-token med Cloudflares Siteverify och kontrollerar värdnamn och action innan något sparas. Servern validerar format och storlek och skyddar celler mot formeltolkning. Detta bromsar enkla automatiserade inskick, men är inte ett fullständigt missbruksskydd:

- Apps Script-adressen är publik. Anrop når och belastar fortfarande Google innan verifieringen misslyckas; kvoter eller tjänst kan överbelastas. Arkitekturen har ingen tillförlitlig IP-baserad hastighetsbegränsning.
- Turnstile kan kringgås av människor eller avancerade angripare. Token är avsedda för engångsbruk men Cloudflare beskriver en kort fördröjning i skyddet mot parallell återanvändning. Adresser verifieras inte, data kan vara falska och klientens rättning kan manipuleras. Använd inte resultat som bevis för prestation.
- Varje inskick är upp till 30 000 byte och max 50 svar, men det finns ingen total gräns för antal försök eller lagring. Följ upp kvoter och misstänkta inskick, och stäng insamlingen vid missbruk.
- En frontend-konfiguration kan inte skydda servern: även när `insamlingAktiv` är `false` kan en tidigare distribuerad Apps Script-adress anropas direkt. Inaktivera webbappsdistributionen eller rotera/ta bort `TURNSTILE_SECRET` om insamlingen ska stoppas.
- Appar, webbläsare, nätverk och externa tjänster kan fallera; inga lagrings- eller tillgänglighetsgarantier ges. Klientens quizfil och facit är offentliga. GitHub Pages är publikt: publicera aldrig hemligheter eller deltagardata där.

En Cloudflare Worker framför Apps Script skulle kunna ge central hastighetsbegränsning och tidigt avvisa trafik innan den når Google, men kräver mer konfiguration och underhåll. För att faktiskt skydda ursprunget måste Apps Script också kräva en hemlighet som bara Workern känner till, och den publika Apps Script-adressen får inte kunna användas förbi detta skydd. Även då kan direkta anrop belasta Apps Script-kvoten; skydd och kostnadsfria kvoter måste utvärderas mot faktisk trafik. Överväg detta om spam, kvotutnyttjande eller tillgänglighet blir ett problem.
