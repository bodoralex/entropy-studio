# Raszteres mezők

Az előnézetek a tényleges alapbeállításokkal és a 310-es seeddel készültek. A skalármezők a rövidebb képszélen normalizált globális koordinátákat használnak. Eltérő képaránynál több látszik a kompozícióból a hosszabb tengely mentén. A képpontok függetlenek, ezért a mezők sávokban is számolhatók. A skalármezők 1024 elemű sRGB színtáblát használnak, az Outrun tájkép pedig öt külön szerepet rendel a színekhez. Nagy frekvencián a kisméretű előnézetben aliasing jelentkezhet.

## Márványerek

![Márványerek](field-previews/veined-marble.png)

Többléptékű zaj hajlítja el a kőzet vékony üledékrétegeit.

Család: Ásvány. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (0.5…9, alapérték 2.4). A rövidebb képszélen elférő mintázat mérete.
- **Torzítás** (0…1.8, alapérték 1.15). A belső eltérítés amplitúdója.

## Szintvonalszigetek

![Szintvonalszigetek](field-previews/contour-islands.png)

Oktávokból épített magasságmező, sűrűn követett szintvonalakkal.

Család: Tájak. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (0.5…9, alapérték 2.15). A rövidebb képszélen elférő mintázat mérete.
- **Sűrűség** (2…18, alapérték 12). A visszatérő részletek száma.

## Évgyűrűk

![Évgyűrűk](field-previews/timber-rings.png)

Excentrikus körhéjak mentén keskeny, sötét késői pászták alakulnak ki.

Család: Ásvány. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (2…18, alapérték 10). A visszatérő részletek száma.
- **Torzítás** (0…1.8, alapérték 0.38). A belső eltérítés amplitúdója.

## Dűnefény

![Dűnefény](field-previews/dune-light.png)

Hullámzó dűnesorok tetejét a felület meredeksége világítja meg.

Család: Tájak. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (0.5…9, alapérték 3). A rövidebb képszélen elférő mintázat mérete.
- **Torzítás** (0…1.8, alapérték 0.7). A belső eltérítés amplitúdója.

## Hajtogatott selyem

![Hajtogatott selyem](field-previews/folded-silk.png)

Egymásra hajló szinuszmezők árnyalt redőket rajzolnak.

Család: Optika. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (0.5…9, alapérték 2.7). A rövidebb képszélen elférő mintázat mérete.
- **Torzítás** (0…1.8, alapérték 1.05). A belső eltérítés amplitúdója.

## Diffrakciós medence

![Diffrakciós medence](field-previews/fresnel-basin.png)

Koherens pontforrások komplex hullámamplitúdóit összegezve sötét és világos interferenciacellák alakulnak ki.

Család: Optika. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (3…21, alapérték 10). A visszatérő részletek száma.
- **Forrástávolság** (0.18…1.3, alapérték 0.65). A kibocsátó pontok távolsága a középponttól.

## Rezonáns lemez

![Rezonáns lemez](field-previews/chladni-plate.png)

Négyszögletes lemez két sajátmódusának csomóvonalai.

Család: Optika. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (2…12, alapérték 5). A visszatérő részletek száma.
- **Sávszélesség** (0.04…0.5, alapérték 0.12). A világos tartomány szélessége.

## Poláris csipke

![Poláris csipke](field-previews/polar-lace.png)

A sugaras harmonikusok logaritmikus spirálrácsot metszenek.

Család: Geometria. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (3…18, alapérték 9). A visszatérő részletek száma.
- **Csavarodás** (-4…4, alapérték 1.7). A szög logaritmikus eltolása.

## Összeolvadó lagúnák

![Összeolvadó lagúnák](field-previews/metaball-lagoon.png)

Inverz négyzetes pontforrások összegének szintfelületein lágy szigetek születnek.

Család: Mezők. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (3…14, alapérték 7). A visszatérő részletek száma.
- **Forrássugár** (0.08…0.38, alapérték 0.2). A pontforrások relatív vonzástartománya.

## Ólomüveg

![Ólomüveg](field-previews/glass-cells.png)

A Voronoi-cellák középpontja színt, két szomszéd távolságkülönbsége élt ad.

Család: Geometria. Pixelenkénti költség: 9 szomszéd.

- **Lépték** (0.5…9, alapérték 3.9). A rövidebb képszélen elférő mintázat mérete.
- **Sávszélesség** (0.04…0.5, alapérték 0.12). A világos tartomány szélessége.

## Pontszita

![Pontszita](field-previews/halftone-screen.png)

Forgatott pontszitán a helyi zaj amplitúdója változtatja a pontméretet.

Család: Nyomat. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (4…32, alapérték 14). A visszatérő részletek száma.
- **Lépték** (0.5…9, alapérték 2). A rövidebb képszélen elférő mintázat mérete.

## Fényháló

![Fényháló](field-previews/caustic-network.png)

Két interferáló hullámfelület közös szintvonalai fényhálót alkotnak.

Család: Optika. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (0.5…9, alapérték 3.8). A rövidebb képszélen elférő mintázat mérete.
- **Sávszélesség** (0.04…0.5, alapérték 0.1). A világos tartomány szélessége.

## Gábor-szövet

![Gábor-szövet](field-previews/gabor-weave.png)

Lokális, Gauss-burkolójú síkhullámok átlapolt iránymezője.

Család: Mezők. Pixelenkénti költség: 9 hullámmag.

- **Lépték** (0.5…9, alapérték 2.9). A rövidebb képszélen elférő mintázat mérete.
- **Sűrűség** (1…10, alapérték 4). A visszatérő részletek száma.

## Nyeregfelület

![Nyeregfelület](field-previews/saddle-grid.png)

Hiperbolikus szorzatmező és nyeregvonalak optikai rácsa.

Család: Geometria. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (0.5…9, alapérték 4). A rövidebb képszélen elférő mintázat mérete.
- **Sávszélesség** (0.04…0.5, alapérték 0.16). A világos tartomány szélessége.

## Spirálgalaxis

![Spirálgalaxis](field-previews/spiral-galaxy.png)

Logaritmikus spirálkarokban koncentrálódó csillagközi por, sűrű galaktikus maggal.

Család: Kozmosz. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (2…7, alapérték 3). A visszatérő részletek száma.
- **Kartorzió** (1…7, alapérték 3.8). A spirálkarok szöge a galaktikus középpont körül.

## Dombormetszet

![Dombormetszet](field-previews/egg-carton.png)

Periodikus domborzat normálvektorának megvilágítása, kontúrbeütéssel.

Család: Geometria. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (0.5…9, alapérték 2.1). A rövidebb képszélen elférő mintázat mérete.
- **Domborítás** (0.2…5, alapérték 2.2). A normál meredekségének erősítése.

## Kvázikristály

![Kvázikristály](field-previews/quasicrystal.png)

Egyenletesen forgatott síkhullámok összege aperiodikus rozettákat épít.

Család: Optika. Pixelenkénti költség: 3–11 hullám.

- **Sűrűség** (3…11, alapérték 5). A visszatérő részletek száma.
- **Lépték** (0.5…9, alapérték 4.2). A rövidebb képszélen elférő mintázat mérete.

## Mandelbrot-partvidék

![Mandelbrot-partvidék](field-previews/mandelbrot-coast.png)

A z²+c leképezés szökésideje a fő kardioid peremén.

Család: Fraktál. Pixelenkénti költség: legfeljebb 58 iteráció.

- **Nagyítás** (0.65…7, alapérték 1.1). A komplex sík kivágásának nagyítása.
- **Sávritmus** (0.05…0.48, alapérték 0.23). A szökésidő színskálájának periódusa.

## Julia-szálak

![Julia-szálak](field-previews/julia-filaments.png)

Rögzített komplex állandóhoz tartozó pályák szökésidejéből színezett filamentumok.

Család: Fraktál. Pixelenkénti költség: legfeljebb 46 iteráció.

- **Valós komponens** (-0.92…-0.28, alapérték -0.73). A komplex állandó valós része.
- **Képzetes komponens** (0.06…0.55, alapérték 0.19). A komplex állandó képzetes része.

## Inverziókert

![Inverziókert](field-previews/inversion-garden.png)

Hajtások és körinverzió ismétlése többszintű, virágszerű korongokat eredményez.

Család: Fraktál. Pixelenkénti költség: 2–9 hajtás.

- **Sűrűség** (2…9, alapérték 5). A visszatérő részletek száma.
- **Eltolás** (0.48…1.35, alapérték 0.86). A tükröző hajtás tengelye.

## Reakciókert

![Reakciókert](field-previews/gray-scott.png)

Két diffundáló anyag reakciója foltokat, osztódó szigeteket és labirintusokat növeszt.

Család: Szimuláció. Pixelenkénti költség: négy koncentrációérték bilineáris interpolációja.

- **Reakcióarány** (0…1, alapérték 0.6). A betáplálás és a lebomlás együttes változtatása.
- **Fejlődési idő** (80…960, alapérték 480). Az induló foltoktól számított szimulációs lépések száma.
- **Lépték** (0.55…2, alapérték 1). A rövidebb képszélen elférő mintázat mérete.

## Moiré-rács

![Moiré-rács](field-previews/moire-grid.png)

Két egymáson elforgatott négyzetrács finom vonalai széles interferenciasávokat rajzolnak.

Család: Optika. Pixelenkénti költség: hat koszinusz.

- **Sűrűség** (6…24, alapérték 12). A visszatérő részletek száma.
- **Szögkülönbség** (2…22, alapérték 8). A két négyzetrács tengelye közötti szög fokban.

A két négyzetrács hullámvektorainak különbsége adja a nagyobb léptékű verést. Ha a rácsfrekvencia f és a szögkülönbség θ, a verés periódusa 1 / (2f sin(θ/2)) a mező koordinátaegységében. A seed a közös tájolást és a relatív fázist változtatja. A sűrű beállítások finom vonalai kis bélyegképen aliasolhatnak. A generátor raszteres PNG-sávokban exportálható.

## Pályacsapda

![Pályacsapda](field-previews/orbit-trap.png)

A komplex pályák körhöz vagy egyeneshez legközelebbi pontjai kirajzolják a fraktál szálait.

Család: Fraktál. Pixelenkénti költség: legfeljebb 36 komplex iteráció.

- **Csapda helye** (0.12…0.9, alapérték 0.42). A kör sugara, illetve az egyenes függőleges távolsága a középponttól.
- **Csapda alakja** (0…1, alapérték 0.28). Nullánál kör, egynél vízszintes egyenes, közben a két távolság keveréke.
- **Nagyítás** (0.75…2.1, alapérték 1.15). A komplex sík kivágásának nagyítása.

A z ← z² + c pálya kezdőpontja a képpont komplex koordinátája. A seed a c állandót és a kompozíció tájolását is módosítja. Az egyes lépésekben mért két távolság a körhöz ||z| − r|, az egyeneshez |Im(z) − r|. A választott keverék legkisebb értéke világosítja a pixelt, a késői találat visszafogottabb tónust kap. A számítás legfeljebb 36 lépésig vagy a 8 egységnyi szökési sugárig tart. Nagyításkor több látszik a véges iteráció apró részleteiből. A generátor raszteres PNG-sávokban exportálható.

## Rössler-tekercs

![Rössler-tekercs](field-previews/rossler-coil.png)

A Rössler-rendszer spirális pályájának ferde vetülete.

Család: Szimuláció. Pixelenkénti költség: mintavétel 256²-es pályasűrűségből.

- **Nagyítás** (0.55…1.8, alapérték 0.81). A kiszámított pálya vagy rács nagyítása.
- **Visszacsatolás** (4.8…6.2, alapérték 5.7). A harmadik állapot csillapítása.
- **Pályapontok** (12000…100000, alapérték 48000). A tranziens elhagyása után kirajzolt pályapontok száma.

Euler-integrálás 0,035-ös időlépéssel, ferde síkvetület. Az első 800 állapot kimarad. A sűrűségi rács felbontása a részletesség felső határa.

## Hénon-hajtás

![Hénon-hajtás](field-previews/henon-fold.png)

Egy másodfokú diszkrét leképezés egymásba ágyazott pályaágai.

Család: Szimuláció. Pixelenkénti költség: mintavétel 256²-es simított pályasűrűségből.

- **Nagyítás** (0.55…1.8, alapérték 0.77). A kiszámított pálya vagy rács nagyítása.
- **Hajtás** (1.25…1.4, alapérték 1.4). A négyzetes tag együtthatója.
- **Vonalvastagság** (1…12, alapérték 4). A sűrűségi rács simítási sugara.

42 000 diszkrét pályapont. A keresztirányú nagyítás kiemeli a hajtásokat. Az 1–12 cellás simítás a keskeny pálya rajzolata körül szétteríti az intenzitást.

## Ikeda-csomó

![Ikeda-csomó](field-previews/ikeda-knot.png)

Intenzitásfüggő fázissal elfordított üregrezonátor-leképezés.

Család: Szimuláció. Pixelenkénti költség: mintavétel 256²-es pályasűrűségből.

- **Nagyítás** (0.55…1.8, alapérték 0.82). A kiszámított pálya vagy rács nagyítása.
- **Visszacsatolás** (0.83…0.92, alapérték 0.89). A visszatérő mező amplitúdója.
- **Pályapontok** (12000…100000, alapérték 48000). A tranziens elhagyása után kirajzolt pályapontok száma.

A távoli medencébe kilépő pálya a korlátos ághoz választott kezdőpontról folytatódik, így a távoli fixpont nem tölti ki a képet.

## De Jong-füst

![De Jong-füst](field-previews/dejong-smoke.png)

Szinusz- és koszinuszleképezés sűrű pályafelhője.

Család: Szimuláció. Pixelenkénti költség: mintavétel 256²-es pályasűrűségből.

- **Nagyítás** (0.55…1.8, alapérték 0.92). A kiszámított pálya vagy rács nagyítása.
- **Csavarás** (1.6…2.1, alapérték 1.83). Az egyik szinusz visszacsatolása.
- **Pályapontok** (12000…100000, alapérték 48000). A tranziens elhagyása után kirajzolt pályapontok száma.

A sűrű felhő kizárólag a periodikus leképezés látogatott pontjainak gyakoriságát mutatja.

## Turing-bőr

![Turing-bőr](field-previews/turing-activator.png)

Köbös aktivátor és gyorsabban diffundáló inhibitor alakít ki csíkokat és foltokat.

Család: Szimuláció. Pixelenkénti költség: mintavétel 64²-es szimulációrácsból.

- **Nagyítás** (0.55…1.8, alapérték 1). A kiszámított pálya vagy rács nagyítása.
- **Fejlődési idő** (10…600, alapérték 230). A diszkrét szimuláció lépéseinek száma.
- **Aktiváció** (0.67…0.85, alapérték 0.77). Az aktivátor lineáris önvisszacsatolása.

Periodikus rács, lokális köbös aktiváció, öt szomszédpontos diffúzió. A képnagyítás interpolációt használ.

## Brüsszelátor

![Brüsszelátor](field-previews/brusselator-cells.png)

Autokatalitikus A + U²V reakció által létrehozott diffúziós sejtminta.

Család: Szimuláció. Pixelenkénti költség: mintavétel 64²-es szimulációrácsból.

- **Nagyítás** (0.55…1.8, alapérték 1.04). A kiszámított pálya vagy rács nagyítása.
- **Fejlődési idő** (40…650, alapérték 420). A diszkrét szimuláció lépéseinek száma.
- **Betáplálás** (1.74…2.04, alapérték 1.92). A Brüsszelátor B paramétere.

Periodikus rács, két eltérő diffúziós együttható és U²V autokatalízis. A koncentráció korlátozott tartományon belül marad.

## Ingerülethullám

![Ingerülethullám](field-previews/excitable-waves.png)

FitzHugh–Nagumo típusú ingerlékeny közeg rövid impulzusokból terjedő frontokkal.

Család: Szimuláció. Pixelenkénti költség: mintavétel 64²-es szimulációrácsból.

- **Nagyítás** (0.55…1.8, alapérték 1). A kiszámított pálya vagy rács nagyítása.
- **Fejlődési idő** (40…240, alapérték 80). A diszkrét szimuláció lépéseinek száma.
- **Regeneráció** (0.18…0.47, alapérték 0.3). A lassú változó visszatérési üteme.

Periodikus rács. A magokból kiinduló gyors gerjesztés mellett lassú regeneráció fut. A kiválasztott időpont statikus állapot.

## Hókristályfront

![Hókristályfront](field-previews/snowflake-front.png)

Hatirányú jégfront növekszik egy szomszédsági küszöbökkel szabályozott rácson.

Család: Ásvány. Pixelenkénti költség: mintavétel 128²-es hexagonális növekedési rácsból.

- **Nagyítás** (0.55…1.8, alapérték 0.96). A kiszámított pálya vagy rács nagyítása.
- **Fejlődési idő** (40…80, alapérték 60). A diszkrét szimuláció lépéseinek száma.
- **Elágazás** (0.25…0.84, alapérték 0.65). A magányos peremsejtek növekedési hajlama.

Rácsmodell hat szomszéddal, egy rögzített központi maggal. A maghoz kapcsolódó növekedést a 128²-es tábla széle és a maximális lépésszám határolja.

## Kristályszemcsék

![Kristályszemcsék](field-previews/faceted-nucleation.png)

Anizotrop növekedési frontok találkoznak súlyozott magok között.

Család: Ásvány. Pixelenkénti költség: kilenc szomszédos mag anizotrop távolsága.

- **Lépték** (1.3…4.2, alapérték 2.4). A rövidebb képszélen elférő mintázat mérete.
- **Kristályirányok** (4…12, alapérték 6). A sokszög irányainak száma.

Súlyozott növekedési modell helyi magokkal. A használt távolság geometriai idealizáció.

## Dendritlemez

![Dendritlemez](field-previews/dendritic-front.png)

Szögletes frontból kinövő elágazó dendritek iterált sejtnövekedéssel.

Család: Ásvány. Pixelenkénti költség: mintavétel 128²-es négyirányú növekedési rácsból.

- **Nagyítás** (0.55…1.8, alapérték 1.12). A kiszámított pálya vagy rács nagyítása.
- **Fejlődési idő** (40…90, alapérték 70). A diszkrét szimuláció lépéseinek száma.
- **Irányultság** (0.22…0.85, alapérték 0.62). A tengelyirányú növekedés előnye.

Négy szomszédos cella és irányfüggő tapadási valószínűség. A front kifuthat a megengedett tartományból vagy kifogyhat a növekedési helyekből.

## Airy-korong

![Airy-korong](field-previews/airy-aperture.png)

Kör alakú nyílás és gyűrűs maszkolás távoli diffrakciós képe.

Család: Optika. Pixelenkénti költség: interpoláció 2048 tagú intenzitástáblából.

- **Sűrűség** (3…16, alapérték 9). A visszatérő részletek száma.
- **Központi takarás** (0…0.78, alapérték 0.42). A belső korong sugara a teljes nyílás arányában.

A távoli diffrakció amplitúdóját 32 szögminta közelíti. A maszk gyűrűs, a táblán kívüli intenzitást nullának vesszük.

## Newton-gyűrűk

![Newton-gyűrűk](field-previews/newton-film.png)

A görbült vékonyréteg változó vastagsága két visszavert hullámot interferáltat.

Család: Optika. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (4…22, alapérték 11). A visszatérő részletek száma.
- **Ékesség** (0…0.85, alapérték 0.35). A lineáris vastagságváltozás a görbület mellett.

A görbület és a lineáris dőlés a rétegvastagságot, két eltérő hullámfrekvencia az intenzitást adja. A sűrű gyűrűk kis bélyegképen aliasolhatnak.

## Talbot-szőttes

![Talbot-szőttes](field-previews/talbot-grating.png)

Térfrekvenciák összegzése periodikus rács önleképezési távolságán.

Család: Optika. Pixelenkénti költség: hat térfrekvencia.

- **Sűrűség** (4…16, alapérték 9). A visszatérő részletek száma.
- **Talbot-távolság** (0.12…1.25, alapérték 0.63). A terjedési távolság a rács önleképezési hosszában.

A négyszögszerű rács amplitúdójának hat felharmonikusa szerepel. A terjedési távolság a kép egyik tengelye mentén változik.

## Zónalemez-verés

![Zónalemez-verés](field-previews/moire-zone.png)

Két négyzetes fázisú zónalemez szorzata hajlított verési sávokat rajzol.

Család: Optika. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (5…20, alapérték 12). A visszatérő részletek száma.
- **Lemezeltolás** (0.06…0.7, alapérték 0.28). A két zónalemez középpontjának távolsága.

Az összegzett képen a különbségi fázis és az egyes zónalemezek finomabb struktúrája együtt látszik.

## Feszültségoptika

![Feszültségoptika](field-previews/polarized-stress.png)

Egy terhelt minta feszültségtengelyei és retardációja keresztezett polarizátorok között.

Család: Optika. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (3…17, alapérték 9). A visszatérő részletek száma.
- **Terhelési távolság** (0.22…0.9, alapérték 0.57). A pozitív és negatív feszültségforrás közötti távolság fele.

A két szabályozott mérőpont körüli mező optikai közelítés. A tónus a helyi szögből és a fáziskésleltetésből adódik.

## Micéliumáram

![Micéliumáram](field-previews/mycelial-flow.png)

Keltetett részecskék divergenciamentes, zajból számolt mezőben hagynak szálakat.

Család: Organikus. Pixelenkénti költség: mintavétel 256²-es nyomvonalrácsból.

- **Nagyítás** (0.55…1.8, alapérték 0.91). A kiszámított pálya vagy rács nagyítása.
- **Áramlási lépték** (1.2…5.4, alapérték 2.8). A zajból származtatott sebességmező celláinak száma.
- **Szálak** (400…2400, alapérték 1300). Egymástól független részecskenyomok száma.

Az örvénylő sebesség zajmező véges differenciáiból készül. Minden részecske legfeljebb 52 lépést tesz.

## Levélerezet

![Levélerezet](field-previews/leaf-venation.png)

Hajlított főérből leágazó rekurzívan ritkuló oldalerek és levélszél.

Család: Organikus. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (4…14, alapérték 8). A visszatérő részletek száma.
- **Torzítás** (0…1.8, alapérték 0.55). A belső eltérítés amplitúdója.

A főér és oldalerek növényi geometriát közelítő analitikus mezők. A levél kontúrja lezárja a mezőt.

## Sejthártyák

![Sejthártyák](field-previews/cell-membranes.png)

Lágy minimumot közelítő sejtfalakba ágyazott magok és sejtközötti hártyák.

Család: Organikus. Pixelenkénti költség: kilenc sejtközéppont mezője.

- **Lépték** (1.7…5.5, alapérték 3). A rövidebb képszélen elférő mintázat mérete.
- **Torzítás** (0…1.8, alapérték 0.38). A belső eltérítés amplitúdója.

A sejtközéppontok Gauss-mezői csak a környező kilenc cellából járulnak hozzá. A két összehasonlítható súlyú mag határán erősödik a hártya.

## Zuzmótelepek

![Zuzmótelepek](field-previews/lichen-colonies.png)

Többléptékű zaj küszöbmezője szemcsés, körben növekvő telepszélekkel.

Család: Organikus. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Lépték** (1.5…7.5, alapérték 4.1). A rövidebb képszélen elférő mintázat mérete.
- **Borítottság** (0.33…0.68, alapérték 0.5). Az alacsonyabb érték több telepet enged meg.

Zajküszöbbel és peremvastagsággal leírt geometria. A legfinomabb szemcse kis előnézeten összemosódhat.

## Szifonofóra

![Szifonofóra](field-previews/siphonophore.png)

Ívelt testtengelyre illesztett áttetsző, bordázott kamrák.

Család: Organikus. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Sűrűség** (4…16, alapérték 10). A visszatérő részletek száma.
- **Torzítás** (0…1.8, alapérték 0.75). A belső eltérítés amplitúdója.

A kamrák közös, ívelt tengelyen sorakoznak. A fény a kamrahatárt és a sávozott belsőt rajzolja ki.

## Synthwave / Outrun

![Synthwave / Outrun](field-previews/synthwave-outrun.png)

Csíkos napkorong a hegygerincek fölött, izzó perspektívarács és pálmasziluettek.

Család: Tájak. Pixelenkénti költség: két gerincprofil, napmaszk vagy talajvetület és soronként metszett pálmapoligonok.

- **Horizont** (0.36…0.77, alapérték 0.62). A látóhatár helye a kép felső szélétől mérve.
- **Napkorong** (0.085…0.33, alapérték 0.23). A nap sugara a rövidebb képszélhez arányítva.
- **Fénylés** (0…1, alapérték 0.75). A légköri fényudvar és a neonvonalak ragyogása.
- **Rácsosztás** (0.18…0.64, alapérték 0.36). A perspektívarács hosszirányú és keresztirányú osztása.
- **Országút** (0…1, alapérték 0). A sötét útpálya szélessége. Nullánál a rács megszakítás nélkül fut.
- **Pálmák** (0…1, alapérték 0). A sziluettek mérete. Nullánál a kép előtere nyitott.

A nap és a horizont a képhez igazodik. Két zajprofil adja a hegygerinceket. A talajsík perspektivikus távolságából számolt vonalak a horizontnál elhalványulnak. A pálmák fogazott levélpoligonok, a teljes kompozíció globális koordinátákon, PNG-sávonként is kirajzolható.

A Reakciókert 64 × 64-es periodikus rácson integrálja a Gray–Scott-egyenleteket. Az A és B koncentráció diffúziós együtthatója 0,16 és 0,08. Az AB² reakció az első anyagot fogyasztja, a másodikat termeli. Egy Euler-lépés időegysége 1. A reakcióarány a betáplálást 0,025–0,046 és a lebomlást 0,054–0,064 között összekapcsolva vezérli. A seed a kezdeti foltok helyét, méretét és koncentrációját választja ki. A rácsot egy rendereléshez egyszer számoljuk ki, majd az export minden sávja ugyanazt mintavételezi. A nagyítás megőrzi a mintát, a szimuláció részletességét a fix rács korlátozza.

## Szakirodalom

A hullámmag és Gauss-burkoló kombinálásának szakirodalmi háttere: [Lagae és mtsai., Procedural Noise using Sparse Gabor Convolution, SIGGRAPH 2009](https://doi.org/10.1145/1531326.1531360). A stúdió saját egyszerűsített, rácsra helyezett magokat használ.
