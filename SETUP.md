# Installationsguide för TGOK Quiz

Guiden utgår från `Code.gs`, `app.js`, `config.json` och `intergrity.html` i detta repository. Lösningen använder GitHub Pages, Google Apps Script och Google Sheets samt Cloudflare Turnstile direkt, utan Workers.

**Aktivera inte insamling för riktiga deltagare förrän integritet, gallring, åtkomst och testerna nedan är klara.** `insamlingAktiv: false` stoppar bara webbplatsens inskick, inte direkta anrop till en redan publicerad Apps Script-adress. Se [Stoppa insamlingen](#8-stoppa-insamlingen).

## 1. Konton, kostnad och publicering

Du behöver ett GitHub-konto, ett Google-konto och ett Cloudflare-konto. Välj inte betalfunktioner eller en egen betald domän. GitHub Pages kan publicera ett offentligt repository på GitHub Free, Turnstile har en gratisnivå och ett vanligt Google-konto kan använda Sheets och Apps Script. Gratisdrift förutsätter att tjänsternas villkor och begränsningar uppfylls; tillgänglighet, framtida priser och kvoter kan inte garanteras.

Google begränsar bland annat körtid och URL Fetch-anrop. Cloudflare anger för närvarande obegränsat antal verifieringar på gratisnivån, men begränsar bland annat antalet widgetar. Om en gräns nås kan inskick misslyckas utan att något sparas. Kontrollera aktuella [Google-kvoter](https://developers.google.com/apps-script/guides/services/quotas), [Turnstile-planer](https://developers.cloudflare.com/turnstile/plans/) och [GitHub Pages-gränser](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

1. Publicera de aktuella filerna i detta repository på den branch som Pages ska använda, normalt `main`. Ändringar som bara finns i en lokal arbetsyta syns inte på Pages.
2. På GitHub: öppna repositoryts **Settings > Pages**, välj **Deploy from a branch**, välj publiceringsbranchen och `/ (root)`, och spara.
3. Vänta på publiceringen och öppna adressen som visas under Pages. För detta repository är standardadressen normalt `https://tobiastrofast.github.io/tgok-quiz/`; kontrollera den faktiska adressen i inställningarna. Värdnamnet är då `tobiastrofast.github.io`, utan `https://`, snedstreck eller `/tgok-quiz/`.
4. Använd HTTPS och kontrollera att startsidan och integritetssidan fungerar. Låt insamlingen vara avstängd medan du konfigurerar.

Allt i ett offentligt repository och på GitHub Pages är offentligt. Spara aldrig personuppgifter, hemliga nycklar eller exportfiler från kalkylarket där.

## 2. Skapa Google-kalkylarket

1. Logga in med det Google-konto som ska äga och driva lösningen. Skapa ett nytt kalkylark i [Google Sheets](https://sheets.google.com/).
2. Döp en flik exakt till `Svar`. Skriv följande rubriker i rad 1, i denna ordning:

   | A | B | C | D | E | F | G | H |
   |---|---|---|---|---|---|---|---|
   | Tidpunkt | Försöks-ID | Quiz-ID | E-post | Fråge-ID | Fråga | Svar | Rätt |

3. Kopiera kalkylarkets ID från adressen `https://docs.google.com/spreadsheets/d/ID_HÄR/edit`. Kopiera bara delen mellan `/d/` och nästa `/`; den används i Script Properties, inte som en hemlig nyckel i webbplatsen.
4. I **Dela**, begränsa åtkomst till behöriga. Låt inte arket vara öppet för alla med länken. Kontrollera även att kontot kan behålla ägarskapet och att minst en ansvarig kan hantera drift och gallring.

Varje fråga i ett genomfört försök ger en rad med samma försöks-ID och serverns tidpunkt. Antalet rätt visas i appen och kan räknas ut från kolumn H, men sparas inte separat. Namn, födelsedatum och IP-adress har inga kolumner. E-post sparas; den verifieras inte.

## 3. Skapa Apps Script och Script Properties

1. Öppna kalkylarket och välj **Tillägg > Apps Script**. Du kan också skapa ett fristående projekt på [script.google.com](https://script.google.com/).
2. Öppna [`Code.gs`](Code.gs) i detta repository och kopiera **hela innehållet** till skriptfilen i Apps Script. Ersätt eventuell exempelkod och spara. Behåll koden oförändrad: den öppnar arket med ID, validerar indata, verifierar Turnstile, låser skrivningen och kontrollerar försöks-ID mot tidigare rader.
3. Öppna **Project Settings / Projektinställningar** (kugghjulet) och leta upp **Script Properties / Skriptegenskaper**. Lägg till följande exakta namn och spara värdena:

   | Namn | Värde |
   |---|---|
   | `SPREADSHEET_ID` | Kalkylarkets ID från steg 2. |
   | `TURNSTILE_SECRET` | Widgetens **secret key**, från steg 4. Ange den först när widgeten skapats. |
   | `TURNSTILE_HOSTNAME` | Exakt värdnamn där webbsidan öppnas, exempelvis `tobiastrofast.github.io`. Ingen URL, port eller sökväg. |

   Egenskaperna läses av servern vid varje inskick. De är inte en hemlighetshanterare för användare med redigeringsåtkomst till skriptet: begränsa vem som kan redigera Apps Script-projektet. Lägg aldrig `TURNSTILE_SECRET` i `config.json`, koden, Git, chatt, skärmbilder eller webbläsarkonsolen.
4. Script Properties delas av alla distributioner i samma Apps Script-projekt. Använd **ett separat skriptprojekt och ett separat testkalkylark** för tester som byter nycklar eller värdnamn, så att produktionen inte påverkas.

## 4. Skapa Turnstile-widget

1. Logga in på [Cloudflare Dashboard](https://dash.cloudflare.com/), välj **Turnstile** och skapa en widget på **Free**-nivån.
2. Lägg till webbplatsens exakta värdnamn, exempelvis `tobiastrofast.github.io`, som tillåtet värdnamn. Välj standardregionen som använder `challenges.cloudflare.com` och en **Managed** widget. Den befintliga koden använder detta endpoint och action `quiz_submit`.
3. Kopiera widgetens **site key**. Den är offentlig och ska anges i `config.json` som `turnstileSiteKey`. Kopiera också **secret key** till Script Property `TURNSTILE_SECRET` i steg 3; dela eller publicera inte den. Ange samma värdnamn som i widgeten i `TURNSTILE_HOSTNAME`.
4. För lokal testning: skapa en **separat** testwidget, tillåt `localhost` i dess värdnamnsinställningar och använd `localhost` som `TURNSTILE_HOSTNAME` i det separata testprojektet. Använd `http://localhost:8000/`, inte `127.0.0.1`, för att värdnamnen ska matcha.

Appen hämtar widgeten först på resultatsidan när insamlingen är aktiv. Apps Script skickar därefter token till Cloudflares Siteverify och godtar bara lyckad verifiering med rätt värdnamn och action.

## 5. Publicera Apps Script som webbapp

1. Kontrollera att alla tre Script Properties är angivna och att Google-kontot har tillgång till kalkylarket.
2. I Apps Script: välj **Deploy / Distribuera > New deployment / Ny distribution**. Välj typen **Web app / Webbapp**.
3. Välj att köra som **dig / ägaren**, och att **alla / Anyone**, inklusive användare utan Google-inloggning, får åtkomst. Den exakta benämningen kan skilja sig mellan konton. Om organisationens policy inte tillåter detta måste administratören ändra policyn eller ett annat lämpligt konto användas.
4. Distribuera och godkänn de behörigheter som krävs för åtkomst till kalkylark och externa anrop. Kontrollera projektet innan du godkänner. Kopiera webbappens HTTPS-adress som slutar på `/exec`. Adressen är offentlig, inte en hemlig nyckel; den ger inte i sig läsrättighet till arket.
5. Ändringar i skriptkoden når inte automatiskt befintlig `/exec`: välj **Deploy > Manage deployments**, redigera distributionen, skapa/välj en ny version och distribuera. Då kan samma URL behållas. `/dev` är endast för skriptredigerare och fungerar inte som publik `saveUrl`.

## 6. Konfigurera webbplatsen

`config.json` innehåller enbart offentliga värden. Behåll befintliga värden som du redan har lagt in; exemplet nedan visar fälten, inte verkliga nycklar:

```json
{
  "insamlingAktiv": false,
  "saveUrl": "https://script.google.com/macros/s/DIN_DISTRIBUTION/exec",
  "turnstileSiteKey": "DIN_OFFENTLIGA_SITE_KEY",
  "integritetsUrl": "intergrity.html"
}
```

1. Ange `/exec`-adressen från steg 5 i `saveUrl` och **site key**, inte secret key, i `turnstileSiteKey`.
2. `integritetsUrl` ska peka på den publicerade integritetssidan. `intergrity.html` är filnamnet i detta repository och länkas även i sidfoten.
3. Lämna `insamlingAktiv` som `false` tills förutsättningarna är uppfyllda. Om insamlingen aktiveras kräver appen en giltig Apps Script-URL, site key och integritetslänk. Appen kräver e-post vid start även när insamlingen är avstängd, men skickar eller sparar inte den i prototypläget.
4. För publicering: sätt `insamlingAktiv` till `true` först när steg 7 och testningen är klara, publicera ändringen till Pages och kontrollera att den nya versionen visas. Under test används i stället en **lokal kopia** av `config.json` som pekar på testprojektet och inte committas.

## 7. Integritet och driftrutiner före riktiga deltagare

Föreningen har angett Tjällmo-Godegårds OK som ansvarig, utbildningssyfte, berättigat intresse, ett års lagring och att barn kan delta. Innan insamling börjar ska ansvarig:

- Dokumentera den konkreta intresseavvägningen och bedöma om berättigat intresse och insamling av e-post är lämpliga och nödvändiga, särskilt för barn. Bestäm eventuella ålders- och vårdnadshavarrutiner. Att e-postadress samlas in är ett aktivt val, inte något testet kräver för sin rättning.
- Granska och komplettera `intergrity.html` med korrekt behandling, kontakt, lagring, rättigheter, leverantörernas roller, eventuella överföringar och tillämpliga avtal. GitHub uppger att besökares IP-adresser loggas för säkerhet; Google och Cloudflare kan också behandla tekniska uppgifter. Att IP inte sparas i kalkylarket innebär inte att ingen leverantör behandlar IP.
- Införa en fungerande rutin som raderar rader senast ett år efter inskick, även för kopior och säkerhetskopior enligt beslutade rutiner. **Ingen automatisk gallring finns i koden.** Bestäm ansvarig, återkommande kontroll och hur begäran om tillgång, rättelse, invändning och radering hanteras.
- Begränsa åtkomst till Google-konto, ark och skript, aktivera lämpligt kontoskydd och bestäm vem som hanterar incidenter, övervakning och avstängning. Bestäm vilka testdata som ska användas och raderas.
- Kontrollera att integritetstexten finns på den publicerade URL:en och är länkad innan någon anger sin e-post. Ge ansvarig möjlighet att godkänna både texten och de kvarstående riskerna.

## 8. Stoppa insamlingen

**Använd båda nivåerna:**

1. **Servern:** I Apps Script, öppna **Projektinställningar > Script Properties** och ta bort `TURNSTILE_SECRET`. `Code.gs` nekar då nya inskick innan verifiering och skrivning. Alternativt arkivera **alla aktiva webbappsdistributioner** under **Deploy > Manage deployments**. Har du separata projekt ska du stoppa vart och ett. Vänta på pågående exekveringar och kontrollera att ett nytt inskick inte ger nya rader. Redan påbörjade anrop kan ha läst nyckeln och slutföras; avstängning raderar inte redan sparade uppgifter.
2. **Webbplatsen:** Sätt `insamlingAktiv` till `false` i `config.json` och publicera ändringen. Detta informerar besökare och stoppar appens egna inskick, men är inte ett serverskydd.

För återstart: återställ den korrekta secret key i Script Properties eller återpublicera distributionen, kontrollera att `/exec` fortfarande är rätt, testa och publicera först därefter `insamlingAktiv: true`. Om nyckeln misstänks ha läckt, rotera den hos Cloudflare och uppdatera Script Properties; att ta bort en nyckel från Git-historik ensam räcker inte.

## 9. Testa före skarp drift

Använd bara egna testuppgifter och ett separat privat testark och Apps Script-projekt. Testa inte med riktiga deltagare. För lokal testning: kopiera repositoryt till en egen testkatalog, ställ in `config.json` där med testprojektets `/exec`, testwidgetens site key, `integritetsUrl` och `insamlingAktiv: true`, kör `python3 -m http.server 8000` och öppna `http://localhost:8000/`. Publicera inte testkonfigurationen eller testdata. Testprojektets `TURNSTILE_HOSTNAME` ska vara `localhost`. För separat test på Pages behövs en testwidget och ett testprojekt med Pages-värdnamnet; Pages är offentligt även under test.

Cloudflares officiella testnycklar ger vid lyckad verifiering värdnamnet `example.com` och saknar `action`. Den aktuella `Code.gs` kräver både rätt värdnamn och `quiz_submit`, så testnycklarna kan inte användas för ett lyckat end-to-end-test utan att ändra säkerhetskoden. Använd därför en riktig separat testwidget och dess riktiga nycklar; använd inte testnycklar i produktion. Se [Cloudflares testdokumentation](https://developers.cloudflare.com/turnstile/troubleshooting/testing/).

1. **Grundflöde:** Besvara quizet med en testadress. Verifiera att fel svar visar `Tyvärr valde du fel svar.` utan att markera rätt alternativ, att övriga alternativ dimmas och att resultatet visas. Lös Turnstile om det behövs. Bekräfta att appen visar att försöket sparats och att arket har en rad per fråga, med samma försöks-ID, korrekt quiz-ID, e-post, svar och rätt/fel.
2. **Flera försök:** Gör ett nytt försök. Det ska få ett nytt försöks-ID och en ny uppsättning rader. Kontrollera på mobil och med tangentbord.
3. **Återförsök efter osäkert nätverk:** På den lokala testsidan, öppna webbläsarens utvecklarverktyg och kör följande i konsolen innan du besvarar sista frågan. Den tillfälliga testkoden skickar anropet på riktigt, men simulerar ett förlorat svar efter att servern bekräftat sparningen. Den sparas inte i appen.

   ```js
   const originalFetch = window.fetch;
   window.fetch = async (...args) => {
     const response = await originalFetch(...args);
     if (args[0] === config.saveUrl && (await response.clone().json()).status === "ok") {
       window.fetch = originalFetch;
       throw new Error("Simulerat förlorat svar");
     }
     return response;
   };
   ```

   Genomför försöket och kontrollera att appen erbjuder återförsök trots att rader skapats. Välj **Försök spara igen**. En ny verifiering ska ske och samma försöks-ID återanvändas; det ska inte skapas dubblettrader. Om verifiering eller sparning misslyckas före simuleringen, återställ genom att ladda om sidan och åtgärda felet. Utför detta bara med testdata och bara på din egen testdistribution.
4. **Ogiltig verifiering:** Skicka ett manuellt testanrop utan token eller med en påhittad token till testdistributionen; det ska ge `status: error` och inga nya rader. Testa även fel `TURNSTILE_HOSTNAME` i testprojektets Script Properties, återställ det därefter. Ett utgånget eller redan använt token ska normalt nekas; kontrollera efter flera sekunder eftersom Cloudflare beskriver en kort fördröjning i skyddet mot parallell återanvändning. Ett generiskt felmeddelande kan också bero på annan konfiguration, så verifiera även giltigt flöde.
5. **Validering:** Skicka separat ogiltig JSON, en ogiltig e-postadress, upprepade fråge-ID:n, fler än 50 svar och en förfrågan större än 30 000 byte till testdistributionen. Varje test ska ge fel och inga nya rader. Kör också `node --test tests/*.test.js` lokalt; dessa tester simulerar Apps Script-tjänster och ersätter inte riktiga integrationstester.
6. **Serverstopp:** Ta bort testprojektets `TURNSTILE_SECRET` enligt steg 8. Ett nytt korrekt inskick ska misslyckas och inte skapa rader, även om testwebbplatsen fortfarande har `insamlingAktiv: true`. Återställ testnyckeln och verifiera fungerande inskick igen. Testa avstängningen även för produktion före skarp drift med en kontrollerad testadress.
7. **Åtkomst och städning:** Kontrollera från ett annat, icke-behörigt Google-konto att kalkylarket och skriptprojektet inte går att läsa eller redigera. Radera testdata från testark och eventuella kopior. Granska Apps Scripts **Executions** och Turnstile Analytics efter fel och oväntad trafik utan att publicera loggar med personuppgifter.
8. **Sluttest på Pages:** När beslut, rutiner och publicering är klara, kontrollera med en testadress på den verkliga HTTPS-adressen och de verkliga nycklarna. Bekräfta inskick, integritetslänk, serverstopp och återstart. Radera testdata. Börja inte samla in riktiga svar om något av detta misslyckas.

För ett konkret negativt test av testdistributionen kan du köra detta i konsolen på den lokala testsidan efter att `config.json` laddats. Det använder endast fiktiva uppgifter och en ogiltig token:

```js
fetch(config.saveUrl, {
  method: "POST",
  headers: { "Content-Type": "text/plain;charset=utf-8" },
  body: JSON.stringify({
    forsokId: "12345678-1234-4234-8234-123456789abc",
    quizId: "test",
    epost: "test@example.com",
    token: "ogiltig-token",
    svar: [{ fragId: "test", fraga: "Test?", svar: "Test", ratt: false }]
  })
}).then(response => response.json()).then(console.log);
```

Resultatet ska ha `status: "error"` och testarket ska vara oförändrat. Ändra exempelvis `epost` till `felaktig`, duplicera objektet i `svar`, eller ersätt `svar` med en lista på 51 olika fråge-ID:n för separata valideringstester. För storleksgränsen kan du lägga till ett fält med `"x".repeat(30001)`. För ogiltig JSON, ersätt hela `body` med strängen `"{"`. Eftersom servern ger samma generiska fel för flera orsaker visar ett felresultat ensamt inte exakt vilken kontroll som slog till; jämför med ett lyckat grundflöde och de automatiska testerna.

### Om något inte fungerar

- **Verifiering misslyckas:** Kontrollera exakt värdnamn i widgeten och `TURNSTILE_HOSTNAME`, att site key och secret key hör till samma widget, att Cloudflare inte blockeras och att det är rätt projekt/distribution. Dummy-nycklar klarar inte kodens actionkontroll.
- **Sparning kan inte bekräftas:** Kontrollera `/exec`, publik åtkomst, ägarens godkända behörigheter, ark-ID, fliken `Svar` och Apps Scripts **Executions**. Sidan visar generella fel och ett nätverksfel kan inträffa efter att arket redan skrivits; använd återförsök i stället för att skapa ett nytt försök.
- **Inga anrop från appen:** Kontrollera `insamlingAktiv`, att uppdaterad `config.json` faktiskt är publicerad och att sidan öppnas via HTTP(S), inte som lokal fil.
- **Kvot eller ovanlig trafik:** Stoppa server och klient enligt steg 8, kontrollera konton och loggar och återuppta först när orsaken är åtgärdad.

Turnstile minskar automatiserade inskick men garanterar inte skydd mot människor eller avancerade bottar. Den publika Apps Script-adressen kan belastas direkt och lösningen har ingen tillförlitlig IP-baserad hastighetsbegränsning. Resultat och e-post kan förfalskas och facit är offentligt. Vid återkommande missbruk kan en separat tjänst framför skriptet, exempelvis en Worker med hastighetsbegränsning och en serverhemlighet, behövas; det innebär mer drift och hindrar inte alla direkta anrop från att belasta Googles kvoter.
