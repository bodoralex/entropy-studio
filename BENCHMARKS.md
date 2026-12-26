# Mérések

Linux, headless Chromium 158.0.8127.0. Egy-egy minta 2026. december 1-jén, tiszta böngészőprofilban. Az export ideje a felületi indítástól a letöltés átvételéig tart. A CPU-terhelés és az egyéb futó folyamatok eltérést okozhatnak.

| Minta | Eredmény |
|---|---|
| Selyemáram alapbeállítás, 7680 × 4320 PNG | 1,52 s |
| Rezonáns lemez alapbeállítás, 15360 × 8640 sávos PNG | 26,95 s, 44,2 MiB |
| 1000 darab 48 × 32-es PNG és manifest egy ZIP-ben | 1,42 s, fájlnevek és CRC ellenőrizve |
| Radiális szövőszék, Worker Canvas 2D, 3840 × 2160 | 29,0 ms render + 54,7 ms PNG-kódolás |
| Radiális szövőszék, Worker Canvas 2D, 7680 × 4320 | 205,1 ms render + 164,7 ms PNG-kódolás |

Mindegyik az alapértelmezett seedet és palettát használja. A két utolsó sor a beépített teljesítménymérőből származik. Hat GPU-előnézet 18 mintájában a legnagyobb átlagos csatornaeltérés 0,083/255 volt a CPU-referenciához képest. Ez a mérés ANGLE SwiftShader szoftveres WebGL2-t használt.

Reprodukció: CHROMIUM_PATH=/út/a/chromiumhoz python3 scripts/browser-tests.py --large

## Moiré Grid · a széles sávok távolsága

2026. december 3. CPU, a kiadási mezőrenderelő, Node 24.22.3. Képméret 4096 × 128 px, seed 310, sűrűség 12, fekete–fehér lineáris paletta. A teszt oszlopátlagolás után Hann-ablakot használ, és a legerősebb alacsony frekvenciát a kész képpontokból méri. A rövid oldal 2 koordinátaegységet fed le.

| Tengelyek közötti szög | Mért vízszintes sávköz | Elméleti normálirányú hullámhossz |
|---|---:|---:|
| 6° | 51,20 px | 50,95 px |
| 12° | 25,92 px | 25,51 px |
| 20° | 15,88 px | 15,36 px |

Az elméleti érték 64 / (2 × sűrűség × sin(szög/2)) pixel. A rács seedfüggő elfordulása miatt a vízszintes metszet hosszabb lehet ennél. A három próba 5% eltérést enged meg. Futtatás: `node --test --test-name-pattern="Moiré Grid beat" tests/fields.test.cjs`.

## OKLab–sRGB · telítettségi rámpák

2026. december 4. A kiadási konvertert Node alatt 8 bites sRGB kimenettel mértük. Az általános próba 24 árnyalatot vesz 15°-onként, három világossággal (0,25; 0,5; 0,75), mindegyiken 101 kromalépéssel. A telített kék részletes próbája 260° és 268° között 0,1°-onként mér, négy világossággal (0,25; 0,45; 0,5; 0,75), mindegyiken 200 mintával, 0,0025-ös kromalépéssel. A kijelzett színeket OKLab értékre visszaalakítva mérjük.

| Minta | Mintaszám | Legnagyobb szomszédos OKLab-távolság | Legnagyobb világossághiba |
|---|---:|---:|---:|
| Általános rámpa | 7272 | < 0,012 (tesztkorlát) | < 0,0025 (tesztkorlát) |
| Kék tartomány, v40 | 64 800 | 0,006043 | 0,001965 |

A kék tartomány korábbi legnagyobb lépése 0,042821 volt a v39-ben. A Színlabor Chromium-próbája a közeli `#0004fa` és `#0000ff` végpontok közötti öt színpontot is ellenőrzi. Futtatás: `node --test tests/color.test.cjs`.

## Pályasűrűség · v47 és v49

2026. december 13. Linux x86-64, headless Chromium 158.0.8127.0, Canvas 2D worker. Futásonként egy PNG, az Export gombtól a letöltés indulásáig. Más tesztek is futottak, ezért az idők tájékoztató jellegűek. Minden sor az eredeti gyári preset 71519-es seedjét és Copper Ember palettáját használja. Az új képeken Orbit detail 100, a régieken a v47 HTML számítása futott.

| Generátor és beállítás | Méret | v47 | v49 |
|---|---|---:|---:|
| Rössler Coil · zoom 0,81, feedback 5,7, 48 000 pont | 3840 × 2160 | 1,12 s | 1,16 s |
| Rössler Coil · azonos beállítás | 7680 × 4320 | 2,29 s | 3,16 s |
| Ikeda Knot · zoom 0,82, feedback 0,89, 48 000 pont | 3840 × 2160 | 1,17 s | 4,01 s |
| Ikeda Knot · azonos beállítás | 7680 × 4320 | 5,06 s | 5,22 s |
| Hénon Fold · zoom 0,77, fold 1,4, ink 4 | 3840 × 2160 | 0,86 s | 1,55 s |
| De Jong Smoke · zoom 0,92, torsion 1,83, 48 000 pont | 3840 × 2160 | 1,48 s | 2,06 s |

A kiadási HTML-ben a Float32Array-foglalások összegét Node 24.24.0 alatt mértük a rács felépítésekor. A Rössler, Ikeda és De Jong rácsával és sormemóriájával 4K-ban 33 192 960 bájtot, 8K-ban 64 017 332 bájtot foglaltunk. A Hénon három szűrőmenetével együtt ezek 33 223 680 és 64 059 996 bájt. A vászon, a PNG-kódoló és a böngésző további memóriát igényel. A sávok minden képen közös rácsot használnak. A méretkorlát 16 millió cella, tengelyenként legfeljebb 6144 cella. A 8K-s fekvő képhez 5333 × 3000 cella tartozik.

A [kivágások](docs/orbit-comparison.png) méretezés nélkül mutatják a két változat azonos területeit. A négy referencia-előnézet szándékosan frissült. A Rössler szomszédos időlépései közti pályaszakaszok kitöltik az eredeti pontsor hézagait. A diszkrét leképezések egymást követő pontjai önállóak. Mindháromnál több mintából épül fel a finomabb eloszlás. A régi képek külön rögzített lenyomatait a mezőteszt ellenőrzi.

## 2026. december 14. · X02 és X04

Linux x86-64, Chromium 158.0.8127.0 headless, Playwright, 3840 × 2160, Worker + OffscreenCanvas. Az egyedi képek a Silk Stream alapértékeivel, 71519-es seeddel készültek. A Full random próba induló állapota ugyanaz, feloldott lakatokkal, 258705-ös sorozatmaggal. A fájlválasztó helyett a teszt a böngésző saját fájlrendszerét használta. A ZIP írása, visszaolvasása és a képfájlok fejlécének ellenőrzése ténylegesen lefutott.

| Kimenet | Előzetes becslés (bájt) | Tényleges méret (bájt) | Eltérés |
|---|---:|---:|---:|
| JPEG 100% | 7 155 765 | 7 155 765 | 0% |
| JPEG 90% | 1 768 156 | 1 768 156 | 0% |
| WebP 100% | 7 292 152 | 7 292 152 | 0% |
| WebP 90% | 1 714 546 | 1 714 546 | 0% |
| 40 JPEG 100%, 32 világ, ZIP | 133 733 310 | 113 196 670 | +18,1% |
| 100 WebP 90%, 57 világ, ZIP | 31 371 744 | 41 246 667 | −23,9% |

A kötegeknél hat kisebb minta szerepelt két-két méreten. Az induló tartomány 38,7–216,4 MiB és 3,0–56,8 MiB volt. Mindkét ZIP belefért. Két mérésből nem határozható meg általános hibahatár. Az egyképes próba valódi, teljes felbontású előkódolás volt. A nagy kötegek külön próbában futottak, a tesztcsomagban az ENTROPY_RANDOM_4K változó jpg vagy webp értékével ismételhetők.

## 2026. december 16. · B15, 11 világ

Linux x86-64, Chromium 158.0.8127.0 headless, offline HTML, exportworker, OffscreenCanvas, PNG. A [mérési napló](docs/grid-audit.csv) 165 sorban rögzíti a seedet, a paramétereket, a palettát, a képszélességet, a renderelés és kódolás együttes idejét, a PNG méretét és a mintavételezett memóriát. A 0–2. eset a három gyári preset, az eredeti alapértékekkel kezdve. A 3. eset 333-as seed és minimális zoom, a 4. eset 4294967295 és maximális zoom. A Reaction Garden esetén a megfelelő paraméter a Scale. Minden PNG-t visszadekódoltunk, a méretek és a képrészletek ellenőrzése megtörtént.

Az idők öt különböző konfiguráció mediánjai milliszekundumban. A memória a világ 15 próbája során 25 ms-onként mintavételezett legnagyobb egyedi Chromium renderelőfolyamat RSS-e, az alapfoglalással, a korábbi képek után megtartott memóriával és a dekódolással együtt. Ez nem a gép teljes memóriaigénye. Legfeljebb három világot mértünk egyszerre, ezért az idők terhelésfüggők. A Hénon Fold mintasora külön ismételve, hogy az 1:1 kivágás az ívet kövesse.

| Világ | 768 × 432 | 3840 × 2160 | 7680 × 4320 | RSS max. (MiB) |
|---|---:|---:|---:|---:|
| brusselator-cells | 61 | 503 | 1611 | 504 |
| dejong-smoke | 73 | 1312 | 3558 | 540 |
| dendritic-front | 35 | 283 | 1054 | 469 |
| excitable-waves | 46 | 339 | 1199 | 487 |
| gray-scott | 63 | 446 | 1362 | 479 |
| henon-fold | 62 | 879 | 2364 | 517 |
| ikeda-knot | 89 | 1104 | 2894 | 536 |
| mycelial-flow | 71 | 635 | 1800 | 558 |
| rossler-coil | 67 | 759 | 2341 | 523 |
| snowflake-front | 71 | 303 | 1180 | 469 |
| turing-activator | 61 | 478 | 1419 | 512 |

- Mycelium Flow esetén a régi foltok helyett folytonos szálak látszanak. A sűrűségrács legfeljebb 16 millió lebegőpontos cellát foglal. A szálak nagyításkor különválnak, így kicsinyített nézetben az átlagos fényesség felbontásonként változhat. [Azonos seedű kép és két natív részlet](docs/mycelium-comparison.png), balra a régi, jobbra az új rajzolat, Running Threads preset.
- Rössler és Hénon ívei folytonosnak látszanak. Az Ikeda és De Jong diszkrét mintasűrűségében 1:1 nézetben, különösen a ritka részeken láthatók az egyedi pontok. Egymást követő iterációik összekötése idegen vonalakat hozna létre.
- A Reaction Garden, Turing Skin, Brusselator és Excitable Waves periodikus 64²-es szimulációja azonos fizikai léptékű maradt. A Turing és Brusselator képeken nagyításkor a cellák szögletes átmenetei láthatók. A Snowflake Front és Dendritic Plate 128²-es modelljének növekedési irányai és elágazásai is azonosak maradtak. E hat modell számítását a vizsgálat nem módosította.

## 2026-12-20 · X06 · 7680 × 4320 PNG

Linux x86-64, Chromium 158, Playwright, önálló HTML, Canvas 2D OffscreenCanvas worker, alapértelmezett Recompose. Seed 71519, Copper Ember. Egy futás világonként. A mérés a becslés elkészülte után az Export kattintástól a letöltés lezárásáig tartott. A Pillow mindkét PNG-t teljesen dekódolta, ellenőrizte a méretet és a nem egyszínű tartalmat.

| Világ | Paraméterek | Idő | Bájt | Induló / csúcs RSS (MiB) | Minták |
|---|---|---:|---:|---:|---:|
| Silk Stream | threads 138, fold 1.18, spread 126 | 2,40 s | 29 229 483 | 471 / 632 | 41 |
| Resonant Plate | density 5, width 0.12 | 9,82 s | 16 525 152 | 488 / 766 | 189 |

A teszt 50 ms szünettel mintázza a Chromium folyamatfa összesített RSS értékét. Ebben a megosztott memória többször is szerepelhet, rövid csúcsok kimaradhatnak. Az eredmény erre a két világra és erre a környezetre érvényes.
