# Vektoros és pontmintavételes generátorok

Mindegyik generátor öt színt kap. Az első a háttérszín. Azonos renderelőben azonos seed és beállítás reprodukálja a geometriát. Az antialiasolás böngészőnként eltérhet. A rövid oldal 720 kompozíciós egység, így az oldalarány megtartásával a vonalvastagság és a geometria együtt skálázódik.

A szálak, pályák, elágazások és pontok száma határozza meg a geometria költségét. Az antialiasolás és a képfájl kódolása a felbontással drágul. A nagyon finom vonalak kis előnézeten összeolvadhatnak.

## Selyemáram · silk

![Selyemáram](vector-previews/silk.webp)

Egymásra hajló térbeli szalagok, külön kirajzolt selyemszálakkal. A szálak t paramétere végigfut a szalagon, s keresztirányban tolja és egy szinuszos csavarral vetíti a pontot. Nagy formátumú háttérképhez a nagyobb szálérték finomítja a hajtásokat.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Szálak | 35 – 220 | 138 | A szalag keresztmetszetén végigfutó szálak száma. |
| Csavarodás | 0.4 – 2.4 | 1.18 | A szalagok fordulatszáma. |
| Legyező | 45 – 190 | 126 | A szalag szétterülése a hajlatokban. |

## Guilloché · guilloche-lines

![Guilloché](vector-previews/guilloche-lines.webp)

Egymásba fonódó, periodikusan hullámzó biztonsági metszet. A görbék poláris sugara a karéjszám egész számú szögfrekvenciájával oszcillál. Nyomatokhoz válassz kevés, finom kontrasztú réteget.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Karéjok | 3 – 28 | 13 | Hullámok száma egy fordulat alatt. |
| Metszetek | 8 – 115 | 73 | Koncentrikus vonalak száma. |

## Napraforgótányér · sunflower-disc

![Napraforgótányér](vector-previews/sunflower-disc.webp)

Aranyszög szerinti magelhelyezés, sugárral változó pikkelyekkel. Az i-edik mag sugara √i szerint nő. A közel aranyszögű léptetés sűrű spirálkarokat, a kerek értékek küllőket mutatnak.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Magok | 100 – 3200 | 1270 | A látható pikkelyek száma. |
| Forgásszög | 134 – 141 | 137.51 | A következő mag szögeltérése fokban. |

## Truchet-csempék · truchet-arcs

![Truchet-csempék](vector-previews/truchet-arcs.webp)

Két véletlenül forgatott negyedkör összefüggő útvonalakat alkot. Minden négyzetben két negyedkör találkozik a szomszédos csempék féloldali íveivel. Kis csempeszámmal nagy léptékű textilminta készülhet.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Csempesorok | 3 – 35 | 11 | A rövidebb oldal menti csempék közelítő száma. |
| Párhuzamos ívek | 1 – 12 | 5 | A negyedkörökben futó csíkok száma. |

## Interferencialemezek · moire-plates

![Interferencialemezek](vector-previews/moire-plates.webp)

Két eltolódó koncentrikus vonalrács optikai interferenciája. A két középpont körüli azonos sugarú sorozatok átfedése hozza létre a csomósodásokat. Túl sűrű csíkozást nagyobb kimeneten érdemes megítélni.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Gyűrűszám | 14 – 170 | 84 | Egy lemez gyűrűinek száma. |
| Tengelytáv | 16 – 300 | 142 | A gyűrűközéppontok távolsága. |

## Harmonográf · harmonograph-damped

![Harmonográf](vector-previews/harmonograph-damped.webp)

Csillapodó, egymásra vetített rezgésekből rajzolt pályagörbe. Mindkét tengely két közeli frekvenciájú szinusz összege, exponenciálisan lecsengő amplitúdóval. A 2-höz közeli frekvenciaarány többrétegű hurkokat rajzol.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Frekvenciaarány | 1.2 – 4 | 2.013 | A két tengely rezgési sebességének aránya. |
| Csillapítás | 0.002 – 0.034 | 0.009 | Az amplitúdó exponenciális csökkenése. |

## Körkolónia · packing-discs

![Körkolónia](vector-previews/packing-discs.webp)

Véletlen mintavétellel illesztett, egymást érintő korongok. A jelölt kör sugarát a szomszédos körök pereme határolja. Térbeli hash gyorsítja a keresést. Magas mintaszámmal a kis hézagok is betelnek.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Mintavételek | 150 – 4500 | 2000 | A vizsgált korongközéppontok száma. |
| Legnagyobb sugár | 14 – 100 | 62 | Az üres területen kialakuló legnagyobb korong mérete. |

## Osztható tér · division-print

![Osztható tér](vector-previews/division-print.webp)

Súlyozott síkfelosztás geometrikus, bemetszett színtömbökre. Az osztás a befoglaló téglalapot vízszintesen vagy függőlegesen két gyerekre bontja. Poszterhez a széles fuga jól szétválasztja a színmezőket.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Osztási mélység | 2 – 9 | 7 | Az egymásba ágyazott vágások maximális száma. |
| Fugaszélesség | 1 – 18 | 6 | A blokkok közötti rés. |

## Elágazó lomb · branch-crown (archív, v5 óta)

![Elágazó lomb](vector-previews/branch-crown.webp)

Rekurzívan kettéváló, vékonyodó ágakból felépülő fa. Bináris elágazás során az ág hossza véletlen arányban rövidül. A mélység növelése közel kétszerezi a szakaszok számát lépcsőnként.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Ágszintek | 4 – 12 | 10 | A törzsből kiinduló elágazások mélysége. |
| Ágnyílás | 0.2 – 1.1 | 0.56 | Az oldalágak közötti szög radiánban. |

## Sárkányhajtás · dragon-fold

![Sárkányhajtás](vector-previews/dragon-fold.webp)

Papírhajtogatási sorozat által vezérelt derékszögű töröttvonal. Az i-edik derékszögű kanyart az index legalacsonyabb beállított bitje adja. Az összes pont befoglaló téglalapja alapján méretezünk. Rend szerint exponenciálisan nő a pontszám.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Hajtások | 5 – 15 | 12 | A sárkánygörbe iterációinak száma. |
| Vonalszélesség | 0.15 – 1.1 | 0.67 | A vonal szélessége a lépéshosszhoz képest. |

## Rozettaablak · rose-window

![Rozettaablak](vector-previews/rose-window.webp)

Körön elhelyezett húrkötegek szorzótáblával szerkesztett burkológörbéi. A kör i-edik pontját az i·k modulo n ponttal köti össze egy húr. Jó választás geometrikus pecsétekhez és vékony vonalas nyomatokhoz.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Csapok | 50 – 1100 | 420 | A felosztott kör pontjainak száma. |
| Szorzótényező | 2 – 24 | 7 | A húrvégpont indexének szorzója. |

## Hilbert-labirintus · hilbert-track

![Hilbert-labirintus](vector-previews/hilbert-track.webp)

Rekurzív kvadránsforgatással rendezett, négyzetkitöltő pálya. A távolságindex bitpáronkénti felbontása forgatott és tükrözött kvadránsokon halad végig. Egy további rend négyszerezi a szakaszok számát.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Rend | 2 – 7 | 5 | A Hilbert-rács felezéseinek száma. |
| Sávszélesség | 0.1 – 0.92 | 0.52 | A pálya szélessége a rácstáv arányában. |

## Holdpályák · pendant-orbits

![Holdpályák](vector-previews/pendant-orbits.webp)

Kepleri ellipszisek közös fókusz körül, véletlen pályafázissal. Az excentrikus anomáliát Newton-iterációval számítjuk Kepler egyenletéből. Mindegyik ellipszis külön tengelyforgatást kap. Statikus, közös fókuszú tanulmány.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Pályák | 4 – 110 | 36 | A közös fókusz körüli pályák száma. |
| Excentricitás | 0.05 – 0.83 | 0.47 | Az ellipszisek lapultságát és fókuszát szabályozza. |

## Clifford-köd · clifford-cloud

![Clifford-köd](vector-previews/clifford-cloud.webp)

Kétdimenziós szinuszos leképezés iterált pontjainak sűrűsödése. A következő pont az előző koordináták szinuszának és koszinuszának összegéből keletkezik. A gyakori látogatások átlátszó pontokként egymásra rakódnak.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Pontok | 3000 – 120000 | 56000 | A tranziens után kirajzolt minták száma. |
| Kanyarulat | 1.25 – 1.73 | 1.54 | A vízszintes visszacsatolás frekvenciája. |

## Lorenz-szárnyak · lorenz-ribbon

![Lorenz-szárnyak](vector-previews/lorenz-ribbon.webp)

Háromváltozós differenciálegyenlet pályájának síkbeli vetülete. A három Lorenz-egyenlet Euler-lépései rögzített időközzel követik a trajektóriát. Művészeti vetülethez készült, numerikus pontossága korlátozott.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Rayleigh-paraméter | 21 – 36 | 28 | A függőleges hőmérséklet-különbséget képviselő együttható. |
| Pályahossz | 1500 – 17000 | 7300 | Az integrált időlépések száma. |

## Páfránynyomat · fern-ifs

![Páfránynyomat](vector-previews/fern-ifs.webp)

Négy súlyozott affin transzformáció pontfelhője. A véletlen iteráció négy affin leképezés közül választ eltérő súlyokkal. Sok mintával finom spóranyomat, nagyobb nyírással megdőlő páfrány készül.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Spórák | 3000 – 96000 | 42000 | A kirajzolt páfránypontok száma. |
| Levélhajlás | -0.085 – 0.12 | 0.04 | A fő szár menti transzformáció nyírása. |

## Hullámkotta · wavefront-score

![Hullámkotta](vector-previews/wavefront-score.webp)

Egymásra halmozott hullámfrontok, lokális Gauss-burkolóval. A metszetek összetett harmonikus magasságát térben lokális Gauss-burkoló fogja közre. Az előtér eltakarja a hátul fekvő szakaszokat.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Hullámfrontok | 14 – 100 | 55 | A magassági metszetek száma. |
| Csúcssűrűség | 1 – 12 | 5 | A rezgések térbeli frekvenciája. |

## Fonott folyó · braided-stream (archív, v4 óta)

![Fonott folyó](vector-previews/braided-stream.webp)

Kanyargó mederből szétváló sodorvonalak áramlási rajza. Párhuzamos paraméteres pályák szétnyílását és összeszűkülését szinusznégyzet szabályozza. A sodorvonalak analitikusak, nincs folyadék-integrátor.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Ágak | 4 – 28 | 12 | Hány párhuzamos ágra válik a meder. |
| Kanyargás | 0.4 – 3.8 | 1.75 | A meder oldalirányú kitérése. |

## Domborzati háló · contour-mesh

![Domborzati háló](vector-previews/contour-mesh.webp)

Harmonikus magasságmező axonometrikus vonalhálón. Egy harmonikus magasságmezőt axonometrikus bázisra vetít a rács. A rácsvonalak az átlátszó felület hátsó oldalát is megmutatják.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Rácsfelbontás | 9 – 89 | 48 | A két irányban mintavett térbeli rács felbontása. |
| Domborzat | 10 – 170 | 91 | A felszín függőleges nagyítása. |

## Szőttes · aperture-weave

![Szőttes](vector-previews/aperture-weave.webp)

Derékszögben találkozó, periodikusan egymást fedő lánc- és vetülékszálak. A rácsmetszésekben moduláris szabály választja ki a felső szálat. A kötésritmus változtatásával eltérő hosszúságú lebegő szálak jelennek meg.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Szálköz | 11 – 58 | 27 | A szálak tengelytávolsága. |
| Kötésritmus | 2 – 9 | 4 | Az átbújás lépésköze a szövésben. |

## Csillagösvény · stars-depth

![Csillagösvény](vector-previews/stars-depth.webp)

Perspektivikus csillagnyomok és erősen változó mélységeloszlás. A fókusztól távolodó szakaszok hossza a mélységmintától és az expozíciótól függ. Rövid expozícióval képpontszerű csillagmező képződik.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Csillagok | 100 – 4000 | 1550 | Az előtér és a háttér csillagmintáinak száma. |
| Expozíció | 0.015 – 0.5 | 0.16 | A mozgásnyom perspektivikus hossza. |

## Dipólustér · magnet-stream

![Dipólustér](vector-previews/magnet-stream.webp)

Két ellentétes töltés normalizált erőterének integrált vonalai. Két ponttöltés inverz négyzetes erőterének összegét normalizáljuk és rögzített térbeli lépéssel követjük. A pólusok körüli kis tartomány kivágott.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Erővonalak | 10 – 125 | 55 | A töltések közelében induló görbék száma. |
| Pólustáv | 85 – 400 | 225 | A két ellentétes töltés távolsága. |

## Dendritkristály · dla-crystal

![Dendritkristály](vector-previews/dla-crystal.webp)

Hatszektoros véletlen bolyongásból tapadással növesztett kristály. Hatszögrácsú bolyongók egy már rögzített szomszéd mellett tapadnak meg. A hatszoros ismétlés és az irányított sodrás stilizált növekedést ad.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Részecskék | 40 – 1000 | 460 | A lerakódást megkísérlő bolyongók száma. |
| Befelé sodrás | 0.12 – 0.84 | 0.44 | A centrum felé eső lépések valószínűsége. |

## Radiális szövőszék · radial-loom

![Radiális szövőszék](vector-previews/radial-loom.webp)

Változó szélességű, megszakított gyűrűszegmensekből összerakott korong. A sugarak növekedésével az egyes körök több szegmensre oszlanak. Minden ív kap egy kis fázis- és hézagváltozást. Jó koncentrikus, grafikus tanulmányokhoz.

| Paraméter | Tartomány | Alapérték | Hatás |
|---|---:|---:|---|
| Gyűrűk | 4 – 58 | 27 | A szövött korong rétegeinek száma. |
| Törésszám | 2 – 24 | 9 | A köröket felosztó szegmensek sűrűsége. |

## Források és tesztelés

Lorenz, E. N. (1963). *Deterministic Nonperiodic Flow*. Journal of the Atmospheric Sciences 20, 130–141. [Kiadói oldal](https://journals.ametsoc.org/view/journals/atsc/20/2/1520-0469_1963_020_0130_dnf_2_0_co_2.xml)

A tests/vector-browser.py minden generátort ismételten kirajzol, megvizsgálja a seedváltás és a paraméterek mindkét végértékének pixelhatását, és ellenőrzi a látható rajzolatot. Ehhez Python Playwright és Chromium szükséges. A CHROMIUM_PATH környezeti változóval kiválasztható a bináris.

## Apollonian Medallion

![Apollonian Medallion](vector-previews/apollonian-medallion.webp)

Two circles span the diameter of a unit disk. A third touches both and the enclosing rim. Descartes reflections fill the remaining gaps in breadth-first order. Increasing depth retains the earlier circles and their colors. The seed rotates the medallion and selects its inks.

| Control | Range | Default |
|---|---:|---:|
| Circle balance | 0.24–0.76 | 0.42 |
| Packing depth | 1–5 | 3 |
| Engraved rings | 1–7 | 3 |

At depth 5 the packing contains 487 inner circles. The smallest engravings can merge on a thumbnail. SVG export preserves the circle geometry.
