# Bigårdsmesteren

## Publisering fra GitHub

Velg **Actions → Publiser Bigårdsmesteren → Run workflow → main**.
Jobben kjører spilltestene før den publiserer `dist/` til https://bigardsmesteren.web.app.
Endringer i GitHub publiseres først når du starter jobben manuelt.

Før første kjøring legger du inn JSON-nøkkelen til en egen tjenestekonto med Firebase Hosting Admin i prosjektet `bigardsmesteren` under **Settings → Secrets and variables → Actions → New repository secret**.
Bruk navnet `FIREBASE_SERVICE_ACCOUNT_BIGARDSMESTEREN`. Hold nøkkelen utenfor kildekoden og chatten.

Du kan også laste ned ZIP fra GitHub, pakke den ut og kjøre `PUBLISER.cmd` på Windows med Google-innlogging. Dette fungerer uten GitHub-hemmeligheten. Begge metodene lar Firestore-reglene stå uendret.

Privat, frittstående arbeidsversjon for BiControl. Åpne den publiserte adressen for å spille. Bruk samme nettleser og enhet for å fortsette. Spillet lagres lokalt i to vekslende kopier. Sletting av nettsteddata sletter fremdriften.

## Grunnlag

Spillet kommer fra reimis-rgb/Birkt ved 4108f4a6130cefd802f9042c776bcb6e7f4833ae, under app/src/main/assets/games. Spillet kan brukes lokalt uten innlogging. Den valgfrie funksjonen for sikkerhetskopi bruker en egen Bigårdsmesteren-konto.

## Videre arbeid

- Sidens oppsett og utseende ligger i dist/index.html og dist/standalone.css.
- Spillbrettet og dialogene ligger i dist/spill/mester/spill.js og spill.css.
- Reglene ligger i dist/spill/mester/engine.js og config.js.
- Norske tekster ligger i dist/spill/messages.js og kobles til spillet gjennom labels.js.
- Lagringen ligger i dist/spill/mester/storage.js. Behold nøklene når en oppdatering skal støtte eksisterende spill.

Kjør node check.mjs med Node 24 for å teste spillet. Publiser dist som statiske filer. Endringer i denne kopien påvirker ikke Android-prosjektet eller Birkt-web.

## Kuber og lager

- Tegningen i hive-art.js bruker delene i kube.svg. Hver skattekasse plasseres under taket. Antallet er det samme som i den aktuelle kubens månedsplan.
- inventory.js regner ut lagerbeholdningen fra enten spilltilstanden eller den planlagte tilstanden. warehouse.js viser utstyr, plassering av skattekasser og honning. Ingen egen kopi av beholdningen lagres.

## Fysisk kontroll

Velg en kube og trykk på «Åpne kuben · Fysisk kontroll». Skattekassene kan løftes av midlertidig. «Snu ramme» bytter side. Forstørr og dra i bildet for å studere cellene. Under «Arbeid med rammen» kan du bytte rammer, lage avlegger, skjære ut droneyngel eller høste en honningramme. Tiltakene ligger i månedsplanen og kan angres. Fra april til juli har fysisk kontroll og hurtigkontroll samme effekt og kan ikke dobles.

Styrken er antall rammer dekket med bier, begrenset av tilgjengelige kasser. Den gamle tallverdien bevares for å kunne ta vare på delvis vekst og eldre spill. Sju interne enheter tilsvarer én ramme i spillet. En levende kube vises med minst én ramme. Yngel, pollen og honning kan dele en ramme. Spillet beregner yngel månedlig og illustrerer utviklingsstadiene på hver side. Honning til salg føres separat fra bifolkets egne reserver.

Under ti rammer med bier har kuben alltid en enkel eller isolert pakkevegg. I nye spill starter begge kuber med isolert vegg. Ved ti rammer frigjøres isolasjonen på lageret. En enkel vegg er alltid tilgjengelig når bifolket blir mindre. Isolerte vegger kan kjøpes i begge butikkene. Reserverammer til yngelrommet følger hver kube. Skattekasser har egne rammer.

- comb.js håndterer rammene og pakkeveggene. comb-art.js tegner kassen og begge tavlesidene. inspection.js og inspection.css styrer visningen.
- comb-check.mjs kjøres sammen med de øvrige testene og dekker lagring, rammer, lager og månedsplan.

## Kart og kjøring

Melliferadalen er 50 × 50 km. I veikryssene finnes 100 plasser for spillere. Ved start velger du et grønt plusstegn, sammenligner veien til en butikk eller markedet og trykker på Start her. Søk finner også plasser etter nummer, stedsnavn og spiller. Plasser med andre spillere kan besøkes. De kan ikke leies eller velges som startplass.

Dra kartet med én finger og zoom med to fingre, musehjulet eller zoomknappene. Vis alt gir oversikt. Trykk i oversikten eller minikartet for å gå til området. Siktekorset følger valgt plass før du starter og viser hvor du er under spillet. Piltastene, +, − og Home fungerer når kartet har fokus.

Velg Kart i bigården. Trykk på et kryss eller et reisemål og velg Vis rute. Den blå linjen viser korteste kjørevei. Ved fri kjøring tar hver kilometer fem sekunder. Turen har ingen øvre tidsgrense. Minikartet i bilen viser fremdrift, retning for neste kryss og avstand til krysset eller målet.

Trykk på Gass én gang. Bilen følger veien når du slipper rattet. Du kan styre selv med Venstre og Høyre, stoppe med Brems og tute ved å trykke på bilen. Tastaturet støtter piltastene og W, A, S og D. Du kan avbryte første etappe fra bigården.

Fjordvik og Fjellby har hver sin utstyrsbutikk. I tre bruktbuer finner du brukt utstyr til 20–40 prosent under nypris. Utvalget av brukte kuber, skattekasser og slynger varierer fra måned til måned. Du kan kjøpe ett eksemplar av hver bruktvare hos hver selger. Brukt utstyr har samme funksjon som nytt.

Velg varer med + og trykk Kjøp for å få kvittering. Kjøpte varer blir liggende i bilen. Du kan handle mer, kjøre videre eller kjøre hjem. En ny kvittering gjelder bare nye varer. Utstyret i bilen kan brukes til kjøp underveis. Når du kommer hjem, legges varene i månedsplanen én gang og vises under Tilgjengelig i Varer på lager. Turen koster 3 kr og ett arbeidsminutt per kilometer.

- places.js har stoppene, veinettet, kjøretidene og bruktprisene. map-art.js, map-view.js, dist/navigation.css og drive-guide.js tegner kartet og viser valgene. map-pan.js håndterer utsnitt og berøring.
- De første 19 stoppnumrene er reservert for tidligere spill. Nummer 19–118 knytter spillerplasser til veiene. Behold gamle indeksnumre for å kunne fortsette lagrede turer. Veier og kjøreruter tegnes fra samme data. Kjør rutetestene etter nye forbindelser og unngå å forkorte lagrede reiser uten å tilpasse underveisposisjonen.
- trip.js styrer turen og kontrollerer handlekurven mot reglene i engine.js. driving.js håndterer berøring, tastatur og lagring av posisjon. road.js tegner veien. van.js viser kassebilen med bielogo, «Birøkter» på bakdørene og varer i bakrutene.
- Feltet trip er valgfritt i lagrede spill. I en pågående tur bevares retning, posisjon og handlekurv. Fortsett starter med bilen i ro.

## Lager og slyngerom

Lager og Slyngerom er egne rom fra bigården. Trykk på døren for å bytte rom. Utstyret viser hva som er ledig. Trykk på utstyret for å få et nærbilde, bla gjennom flere hyller og se hvilken kube som bruker resten. En ledig kube har ti rammer. Se beholdning åpner den samlede oversikten.

Slyngerommet starter med en ledig plass til slynga. Velg Kjøp slynge for å finne en butikk på kartet. Slynga kommer på plass når du har kjøpt den og kjørt hjem. Fjerner du kjøpet fra planen, blir plassen ledig igjen. Frem til kjøpet kan du velge Lei og slyng for å leie utenfor bigården for 12 kr/kg.

Slyngerommet viser også honning i kubene og ferdig slynget honning. Trykk på benken for vekt per sort. Glassene illustrerer honningen, og tallet viser total vekt. Høst og slyng bruker samme regler og månedsplan som direkte høsting fra kubene. Velg én eller flere kuber og se kostnad og tid før bekreftelse.

- rooms.js leser beholdningen gjennom inventoryOf og bruker spillmotorens vanlige forhåndsvisning og bekreftelse for tiltak.
- room-art.js tegner rommene med SVG. rooms.css styrer knappene i rommet og bevegelsen når slynga går.
- Før planen viser situasjonen før tiltakene. Tilgjengelig viser utstyret og honningen som er tilgjengelig når du fortsetter å planlegge. Rommene lagrer ingen egne kopier av spilldata.

## Birøktermarkedet

Velg Marked i bigården eller på kartet. Kjør til markedsplassen og gå mellom de tolv bodene. Spillets tolv selgere står her. Veikryssene er satt av til spillerne. Salget starter på nytt hvert år. Bifolk med dronning selges fra 1. mars, uparede dronninger fra 1. mai og både parede dronninger og avleggere fra 1. juni. Du kan fortsatt lage egne avleggere fra mai.

- Besøk de tolv birøkterne for å se månedens varer. Utvalget i bodene fornyes ved månedsskiftet. Hver vare selges én gang per bod og måned.
- Velg en ledig kube for bifolk eller avlegger. Nytt utstyr kan tas i bruk på samme tur. Enkeltstående dronninger erstatter dronningen i et levende bifolk. I spillet pares en uparet dronning i løpet av første måned, uten honningavling den måneden.
- Hver selger har et eget kvalitetsnivå gjennom spillet. Den enkelte dronningen kan avvike ett nivå. Pris og vareutvalg beregnes uavhengig av kvaliteten.
- Dronningboka viser selger, kjøpsmåned, opprinnelig kube og vurderingsdato. Et kjøp i juni blir vurdert 1. desember. Senere dronningbytte og vintertap fjerner ikke oppføringen. Spillet røper aldri vurderinger som forfaller etter spillets slutt.
- Fra vurderingsdatoen påvirker dronningen positiv vekst og honningavling med 17 prosent per nivå over eller under middels. Tidligere er effekten nøytral.

Spillreglene og tilbudene ligger i market.js og engine.js. market-ui.js, stalls.js og market.css viser bodene, kjøp og dronningbok. Markedet bruker samme kjøretur, månedsplan og regnskap som resten av spillet. storage.js leser også eldre lagringer med uferdige kjøp og kjøreturer.

## Butikker og verksted

Fjordvik har 39 valg og Fjellby har 70, inkludert arbeidshjelp. Vareutvalget og spillprisene ligger i catalog.js. Hver butikk får egne månedstilbud og egen beholdning. Kjøp fra tidligere stopp følger med i bilen. Ved hjemkomst legges kjøpene inn i månedsplanen.

Åpne Lager og velg Se beholdning for montering og service. equipment.js håndterer forbruk, innbytte, slitasje og tidsbesparelser. Fôr er samlet i kilo og emballasje måles i kilo honning den dekker. Eldre slynger beholder de opprinnelige reglene. shop-check.mjs kjøres fra check.mjs.

## Bigårder og dronningavl

Bigårder viser hjemstedet og et kart med 100 plasser. Leie gjelder fra og med kjøpsmåneden i tolv måneder. Forny i siste måned. Ellers blir alle kubene på plassen fraktet hjem uten ny kostnad. Flytting skjer som en tur i månedsplanen. Bilen tar fire kuber, med tilhenger tolv. Tid og utgifter beregnes fra avstanden. Produksjon registreres på stedet der honningen ble samlet. Eldre spill får tidligere avling ført på hjemmebigården.

Under Dronningavl velges morkube fra mai til juli. Kjøp Apidea, cellekopper og omlarvingsnål i Fjordvik eller Fjellby. Flytt cellen til en kassett i samme måned. Selg uparet eller sjekk paring måneden etter. En paret dronning må brukes eller selges innen utgangen av neste måned etter kontroll. Se Egen avl i Dronningboka. Min salgsbod er tilgjengelig fra avl, salg og markedsplassen.

- apiaries.js håndterer leie, transport, spillverdier for trekk og avl, frister og salg.
- farm-ui.js viser bigårdene, avlsarbeidet og salgsboden. map-view.js viser leieplassene ved veikryssene.
- farm-check.mjs tester disse reglene sammen med den eksisterende månedsplanen og lagringen.

## Melliferadalen

Nytt spill krever bare et spillernavn. Du velger startplass på kartet og spiller uten tidsgrense. Pågående spill får automatisk fri drift når de åpnes. Tidligere avsluttede spill beholder resultatet. Tidligere spill finnes under Bytt spiller. Profilene deler en lokal oversikt over opptatte startplasser og leieavtaler. De har hver sin kalender, økonomi og spilltilstand. Spillerprofilen og registreringen støtter norsk, engelsk og polsk. Selve spillet har norsk tekst. Fri drift utvider kalenderen i perioder på fem år.

world.js holder steds-ID-er, kartversjon og spillverden adskilt fra profilene. Behold eksisterende ID-er og legg til nye områder med nye ID-er. Profilene deler bare plasser i samme nettleser. En eventuell felles spillserver trenger egne transaksjoner for plasser, handel og en felles tidskilde.

Veiavstanden beregnes på veinettet fra krysset ved hjemmebigården. En kjørt tur føres som en egen kostnad i månedsplanen ved hjemkomst, også om bilen er tom. Det reserveres tid og penger til returen før avreise og ved nye stopp. Varebil bruker 3 kr per km og tilhenger 4 kr per km når flere enn fire kuber flyttes. Arbeidstid er ett minutt per km.

## Valgfri sikkerhetskopi

cloud.js laster Firebase på forespørsel og bruker prosjektet bigardsmesteren (Spark, Firestore Stockholm). Spiller registrerer en separat spillkonto eller logger inn. Brukeren velger selv å lagre eller hente én kopi under players/{uid}/saves/current. Transaksjonen kontrollerer revisjonen før lagring og hopper over identiske kopier. Ingen automatisk synkronisering, ingen deling mellom spillerne, ingen passord lagres av spillet. Utlogging fjerner ikke lokale profiler på en delt enhet. firestore.rules beskriver de eierbegrensede reglene; alle andre dokumenter, liste- og sletteoperasjoner er sperret for klienter.

Eksisterende lokale profiler beholdes på samme nettadresse. Ved behov kan spilleren velge «Hent gammel spillkopi fra BiControl», logge inn midlertidig med den gamle kontoen og gjenopprette den valgte kopien lokalt. legacy-backup.js gjør kun lesing av den gamle spillfilen; ingen skriv, sletting eller endring av BiControl. Deretter velges «Lagre i skyen» på den nye spillkontoen.

Kjør node check.mjs. world-check.mjs dekker steds-ID-er, flere lokale profiler, ruter, økonomi, overgang fra eldre spill og fri drift. Verifiser i tillegg innlogging, skriving og gjenoppretting med en godkjent testkonto før ekstern testing.

## Veikryss og skilt

GPS-en viser anbefalt vei i blått. Gult viser hvilken vei bilen faktisk tar. Trykk på en pil i kjørebildet, Venstre eller Høyre, bruk piltastene eller velg et retningsskilt før krysset. Blinklyset viser retningen, og kameraet følger bilen rundt hjørnet. Trykk «Stopp ved» hvis stedet pilen peker mot skal bli ditt nye reisemål. Ved redusert bevegelse på enheten vises valget uten kameraanimasjon. Tastene 1, 2 og 3 velger venstre, rett fram og høyre. I kryss med flere veier kjører bilen rett fram uten valg, eller venter hvis det ikke er mulig. Når det bare finnes én vei videre, følger bilen den. Ved reisemålet stopper bilen hvis du ikke aktivt kjører videre.

Ved feilkjøring beregner GPS-en en ny rute til det opprinnelige målet. Hvis du vil besøke stedet du nærmer deg, trykk på det grønne stedsnavnet eller bruk 0. Hvis det ikke er nok tid eller penger til en omvei helt til målet, kan turen i stedet gå til neste stopp med dekning for retur.

Veiskiltet viser en pil og et stedsnavn for hver vei videre. På hjemturen viser en blå rad med hus og pil veien hjem. Denne pilen følger GPS-ruten selv om du velger en annen retning. Ved neste kryss vises den nye ruten.

Kryss ved en opptatt bigård viser navnet fra spillerprofilen på denne enheten. Ledige plasser viser stedsnavn. Navnene oppdateres når profiler og leieforhold endres i samme nettleser. Kartet deles ikke mellom enheter.

Ved avkjøring oppdateres kjørelengden med de tilbakelagte veistykkene og den nye strekningen. Penger og arbeidstid til hjemveien må være tilgjengelig. Kjør `node junction-check.mjs` for å teste skilt, avkjøringer og turbudsjett.

### PC-styring og rygging

Bruk ← og → for å velge sving. Trykk ↑ for å rette opp et svingvalg og hold den inne for gass. Du kan også trykke 2 eller velge «Rett fram». W gir gass uten å endre valgt sving. Et planlagt stopp beholdes når du gir gass med ↑.

Hold ↓ eller Brems for å bremse. Etter ett sekund i ro begynner bilen å rygge. Du kan rygge gjennom flere kryss, også etter omveier, helt tilbake til starten av kjøreetappen. Slipp for å stoppe. Ved besøk i en butikk eller på et annet sted begynner neste kjøreetappe derfra. Eldre lagringer har bare historikk for den siste omleggingen av GPS-ruten.

Etter et passert kryss kan du bruke R eller «Rygg til …» før du kommer fram. Bilen rygger automatisk og stopper før krysset. Velg vei og gi gass igjen. Ekstra kjørelengde fram og tilbake regnes samlet og avrundes til nærmeste hele kilometer. Spillet kontrollerer tid og penger til hjemreisen før ryggingen starter.
