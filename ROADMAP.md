# Fejlesztési ütemterv

2026. december 27. v71. A felhasználói képminőségi visszajelzések alapján 14 átdolgozott világ és két archiválás. A következő lépés a saját presetek elnevezése, exportja és visszaállítása. A 42 külön megnyitható mintafájl jó próbakészlet a későbbi csoportos importhoz.

2026. december 26. v70. P10 elérte a 250 palettát. A D06 első háttérkép-válogatása elkészült. Következő lépés a saját, névvel menthető presetek kezelése és a kedvencek hordozható mentése. A meglévő összeállítások minősége elsőbbséget élvez.

2026. december 26. v69. Az X04 pontosítása elkészült. A következő feladat a P10 és D06 minőségi gondozása. A kis mintás becslés továbbra is közelítő érték.

2026. december 26. v68. A képernyőhöz igazított műhely és a vizuális audit elsőbbséget kapott a katalógusbővítéssel szemben. Az aktív kínálat 75 világ, 225 preset és 160 paletta. A következő P10 és D06 munka a meglévő világokhoz illő színeket és kompozíciókat célozza. Új világhoz külön képi bírálat szükséges.

2026. december 26. Az X08 körönkénti keverése és a köteg nagyítható mintái elkészültek. Az X10 helyreállítás a mentett készlettel folytatódik. Következő cél a P10, majd D06 további minőségi bővítése.

2026. december 26. F09 és D06 bővült 8 világgal, 24 részletesen ellenőrzött presettel. Következő az X08 opcionális, kiegyensúlyozott világválasztása, majd a P10 és a katalógus folytatása.

2026. december 23. A P10 részleges bővítése 160/250. A következő tartalombővítés fokozatos, a régi random katalógusok külön verzióival.

2026. december 23. P08 ellenőrzött. Következő a P10 kézzel válogatott palettakatalógus bővítése.

2026. december 23. P03 és P09 ellenőrzött, következő a P08 egyhangú jelöltek szűrése.

2026. december 20. F03 és F10 lezárva, a következő szerkesztési feladat P03.

2026. december 20. A négy szerkesztési P0 lezárva, a F03 és F10 alapozó feladat következik.

2026. december 20. A képarány és 8K mérés lezárva, a szerkesztési próbák következnek.

2026. december 18. X01 és X07 teljesült. A következő exportfeladat az X03, utána X06 memória- és időmérés.

2026. december 18. QoL-02 elkészült. Az export minősítését az X01 PNG-próbákkal folytatjuk.

2026. december 16. A köteg alapértékei és az élő méretjelzés elkészültek. A QoL-02 következik.

2026. december 16. QoL-01 kész. A következő válogatási feladat a QoL-02, a legutóbbi húsz véletlen mű visszanyitható előnézetével. Az F03 továbbra is nyitott.

2026. december 16. QoL-03 kész, a következő kötegfejlesztés a QoL-01 kereshető világ- és palettakészlet. Az F03 továbbra is nyitott.

2026. december 16. X08 és X10 teljesült. Következő a QoL-03 mentett exportbeállításokkal és kedvenc recepttel. Az F03 a következő alapozó feladat.

2026. december 16. F01 és F06 ellenőrizve. A következő alapozó feladat az F03 sémavezérelt paraméternormalizálás, majd az F10 függőségjegyzék.

2026. december 16. B15 elkészült. Mind a 11 érintett világ ellenőrizve előnézetben, 4K és 8K méreten. Következő az F01 regisztrációs ellenőrzés.

2026. december 14. X05 teljesült memóriás és lemezes ZIP-pel. Következő a B15 audit, elsőként a Mycelium Flow pontszerű lerakása.

2026. december 14. Az X02 és X04 közös exporttervet használ. A F04 verziókezelése ellenőrzött. Az exportnál az X05 megszakítás és újraindítás következik, a vizuális auditban a B15.

2026. december 13. B12/B14 teljesült. A Rössler és Ikeda képi hibájának javítása a Hénon és De Jong közös pályaszámítására is kiterjed. A B15 audit további hét rácsos generátora nyitott.

2026. december 6. A Dune Light textúrájának finomítása elkészült. A következő vizuális minőségi feladat a két pályasűrűség-alapú világ felbontásának vizsgálata.

2026. december 6. A fő szerkesztőből egy lépésben választható új paletta a meglévő kompozícióhoz.

2026. december 6. A Full random köteg az első képtől kezdve sorsolja a világot, palettát, seedet és paramétereket a lakatok szerint. A 100 random 4K PNGs előbeállítás 100 darab 3840 × 2160-as PNG-t készít egy közvetlenül lemezre írt ZIP-be. A manifest képenként megőrzi a projektet.

B10 javítva: sérült címke vagy gyűjtemény mellett a galéria tovább használható.

A B09 tesztkörnyezeti hiba javítva. Az offline telepítés és a hiányos SwiftShader-gyorsítótár helyreállítása ellenőrzött (TESTING.md).

A mérföldkövek átadási feltételei és a hozzájuk tartozó feladatok. A fejlesztő a működő készletet a [funkciómátrixban](FEATURE_MATRIX.md), a következő konkrét munkamenetet a [HANDOFF.md](HANDOFF.md) fájlban találja. A sorszám végleges azonosító. A feladat részletes elfogadása és tesztje az azonosítóra kattintva olvasható.

## M0 · Alapok

Egy seedelt fixture két tiszta buildből újrarajzolható, és egy sérült dokumentum nem veszélyezteti a meglévő alkotást.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [F01](BACKLOG.md#f01) | Generátorszerződés ellenőrző | P0 | Ellenőrzött | — |
| [F02](BACKLOG.md#f02) | Véletlenforrás verziózása | P0 | Node, Chromium főszál és worker ellenőrzött | — |
| [F03](BACKLOG.md#f03) | Sémavezérelt normalizálás | P0 | Ellenőrzött | — |
| [F04](BACKLOG.md#f04) | Projektformátum verziózása | P0 | Node-ban ellenőrzött | — |
| [F05](BACKLOG.md#f05) | Dokumentumméret-korlát | P0 | Ellenőrzött | — |
| [F06](BACKLOG.md#f06) | Adatbiztos migráció | P0 | Ellenőrzött | — |
| [F07](BACKLOG.md#f07) | Tiszta offline build | P0 | Két izolált forrásmásolatból ellenőrzött | — |
| [F08](BACKLOG.md#f08) | Projektállapot-invariánsok | P0 | 1000 seedelt paranccsal ellenőrzött | — |
| [F09](BACKLOG.md#f09) | Generátor-fixture készlet | P0 | 72 aktív és 7 archivált konfigurációval ellenőrzött | — |
| [F10](BACKLOG.md#f10) | Függőségjegyzék | P0 | Ellenőrzött | — |

## M1 · Használható stúdió

Üres böngészőből elérhető legalább 15 világ, szerkesztés, lakat, preset, helyi mentés és valódi képexport.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [Q01](BACKLOG.md#q01) | Folyamatos paraméterszerkesztés | P0 | Ellenőrzött | F01 |
| [Q02](BACKLOG.md#q02) | Pontos értékbevitel | P0 | Chromiumban ellenőrzött | F01 |
| [Q03](BACKLOG.md#q03) | Visszaállítás mezőnként | P0 | Chromiumban ellenőrzött | F01 |
| [Q04](BACKLOG.md#q04) | Randomizálás zárolásokkal | P0 | Ellenőrzött | F01 |
| [Q05](BACKLOG.md#q05) | Világváltás védett paraméterrel | P0 | Ellenőrzött | F01 |
| [Q06](BACKLOG.md#q06) | Finom mutáció | P0 | Ellenőrzött | F01 |
| [Q07](BACKLOG.md#q07) | Célzott véletlenítés | P0 | Ellenőrzött | F01 |
| [Q08](BACKLOG.md#q08) | Presetvizuális böngésző | P0 | Chromiumban ellenőrzött | F01 |
| [Q09](BACKLOG.md#q09) | Projekt biztonsági másolata, szerkesztés megőrzése import közben | P0 | Chromiumban ellenőrzött | F01 |
| [Q10](BACKLOG.md#q10) | Angol kezelőfelület szűk kijelzőn | P0 | Ellenőrzött | F01 |

## M2 · Haladó renderelés és alkotás

Legalább 40 világ réteggel és effekttel kompozitálható. GPU-, galéria-, 4K/8K- és batch-útvonal mind külön bizonyítékot kap.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [P01](BACKLOG.md#p01) | OKLab színkeverés | P1 | Chromiumban ellenőrzött | F03 |
| [P02](BACKLOG.md#p02) | OKLCH gamutkezelés | P1 | Rámpán és Chromiumban ellenőrzött, a telített kék B11 regressziójával | F03 |
| [P03](BACKLOG.md#p03) | Gradiensszerkesztő | P1 | Modellben és Chromiumban ellenőrzött | F03 |
| [P04](BACKLOG.md#p04) | Harmóniakerék | P1 | Modellben és Chromiumban ellenőrzött | F03 |
| [P05](BACKLOG.md#p05) | Palettakinyerés képből | P1 | Chromiumban ellenőrzött | F03 |
| [P06](BACKLOG.md#p06) | Paletta-csereformátum | P1 | Unicode fájlpróbával ellenőrzött | F03 |
| [P07](BACKLOG.md#p07) | Kontrasztjelentés | P1 | Modellben és Chromiumban ellenőrzött | F03 |
| [P08](BACKLOG.md#p08) | Egyhangú jelöltek szűrése | P1 | Modellben és Chromiumban ellenőrzött | F03 |
| [P09](BACKLOG.md#p09) | Képi egyensúly metrikája | P1 | Modellben és Chromiumban ellenőrzött | F03 |
| [P10](BACKLOG.md#p10) | Palettakatalógus gondozása | P1 | Kész, 250 / 250. Keresés, családszűrés, egyedi nevek és színsorok, 180 új ellenőrzött előnézet | F03 |
| [L01](BACKLOG.md#l01) | Procedurális rétegverem | P1 | Nyitott | F04 |
| [L02](BACKLOG.md#l02) | Kompozitálási módok | P1 | Nyitott | F04 |
| [L03](BACKLOG.md#l03) | Rétegcsoport | P1 | Nyitott | F04 |
| [L04](BACKLOG.md#l04) | Név, zárolás és átlátszóság | P1 | Nyitott | F04 |
| [L05](BACKLOG.md#l05) | Alfamaszk | P1 | Nyitott | F04 |
| [L06](BACKLOG.md#l06) | Clipping | P1 | Nyitott | F04 |
| [L07](BACKLOG.md#l07) | Korrekciós réteg | P1 | Nyitott | F04 |
| [L08](BACKLOG.md#l08) | Raszterimport | P1 | Nyitott | F04 |
| [L09](BACKLOG.md#l09) | Vektorút-réteg | P1 | Nyitott | F04 |
| [L10](BACKLOG.md#l10) | Rétegmásolás | P1 | Nyitott | F04 |
| [E01](BACKLOG.md#e01) | Effektek rendezése | P1 | Nyitott | L01 |
| [E02](BACKLOG.md#e02) | Gaussian blur | P1 | Nyitott | L01 |
| [E03](BACKLOG.md#e03) | Élesítés | P1 | Nyitott | L01 |
| [E04](BACKLOG.md#e04) | Bloom | P1 | Nyitott | L01 |
| [E05](BACKLOG.md#e05) | Görbék | P1 | Nyitott | L01 |
| [E06](BACKLOG.md#e06) | Éldetektálás | P1 | Nyitott | L01 |
| [E07](BACKLOG.md#e07) | Színregisztráció eltolása | P1 | Nyitott | L01 |
| [E08](BACKLOG.md#e08) | Floyd–Steinberg dithering | P1 | Nyitott | L01 |
| [E09](BACKLOG.md#e09) | Lencsetorzítás | P1 | Nyitott | L01 |
| [E10](BACKLOG.md#e10) | Effektlánc-preset | P1 | Nyitott | L01 |
| [X01](BACKLOG.md#x01) | PNG-export hitelesítése | P0 | Chromiumban ellenőrzött | F04 |
| [X02](BACKLOG.md#x02) | JPEG és WebP minőség | P0 | Chromiumban ellenőrzött | F04 |
| [X03](BACKLOG.md#x03) | Álló és panoráma képarány | P0 | Ellenőrzött | F04 |
| [X04](BACKLOG.md#x04) | Nagy export erőforrásbecslése | P0 | Chromiumban ellenőrzött | F04 |
| [X05](BACKLOG.md#x05) | Exportmegszakítás | P0 | Chromiumban ellenőrzött | F04 |
| [X06](BACKLOG.md#x06) | 8K mérethitelesítés | P0 | Ellenőrzött | F04 |
| [X07](BACKLOG.md#x07) | SVG-kimenet rajzolt világokhoz | P0 | Chromiumban ellenőrzött | F04 |
| [X08](BACKLOG.md#x08) | Sorozat vetőmagokkal | P0 | Keverés 72 aktív világon, visszajátszás a régi 79-en | F04 |
| [X09](BACKLOG.md#x09) | ZIP-csomagolás | P0 | Chromiumban ellenőrzött | F04 |
| [X10](BACKLOG.md#x10) | Exportsor helyreállítása | P0 | Chromiumban ellenőrzött | F04 |
| [G01](BACKLOG.md#g01) | Atomi automentés | P1 | Ellenőrzött (tárolási hibapróba) | F04 |
| [G02](BACKLOG.md#g02) | Kvótaelfogyás kezelése | P1 | Chromiumban ellenőrzött | F04 |
| [G03](BACKLOG.md#g03) | Galéria-előnézet | P1 | Chromiumban ellenőrzött | F04 |
| [G04](BACKLOG.md#g04) | Kedvencek és címkék | P1 | Chromiumban ellenőrzött | F04 |
| [G05](BACKLOG.md#g05) | Gyűjtemények | P1 | Chromiumban ellenőrzött | F04 |
| [G06](BACKLOG.md#g06) | Keresés és rendezés | P1 | Chromiumban ellenőrzött | F04 |
| [G07](BACKLOG.md#g07) | Változatok összehasonlítása | P1 | Chromiumban ellenőrzött | F04 |
| [G08](BACKLOG.md#g08) | Visszavonható törlés | P1 | Chromiumban ellenőrzött | F04 |
| [G09](BACKLOG.md#g09) | Projektduplikálás | P1 | Chromiumban ellenőrzött | F04 |
| [G10](BACKLOG.md#g10) | Többlapos ütközés | P1 | Chromiumban ellenőrzött | F04 |

## M3 · Professzionális munkafolyamat

A felhasználó működő, visszatölthető gráfot épít, hiba után visszavon és folytat.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [N01](BACKLOG.md#n01) | Típusos portok | P1 | Nyitott | F04 |
| [N02](BACKLOG.md#n02) | Ütemező és ciklusvizsgálat | P1 | Nyitott | F04 |
| [N03](BACKLOG.md#n03) | Gráfformátum | P1 | Nyitott | F04 |
| [N04](BACKLOG.md#n04) | Köztes előnézet | P1 | Nyitott | F04 |
| [N05](BACKLOG.md#n05) | Érvénytelenítés | P1 | Nyitott | F04 |
| [N06](BACKLOG.md#n06) | Gráfnavigáció | P1 | Nyitott | F04 |
| [N07](BACKLOG.md#n07) | Kereshető node menü | P1 | Nyitott | F04 |
| [N08](BACKLOG.md#n08) | Többszörös másolás | P1 | Nyitott | F04 |
| [N09](BACKLOG.md#n09) | Csoport és részgráf | P1 | Nyitott | F04 |
| [N10](BACKLOG.md#n10) | Publikus paraméterek | P1 | Nyitott | F04 |
| [N11](BACKLOG.md#n11) | Automatikus elrendezés | P1 | Nyitott | F04 |
| [N12](BACKLOG.md#n12) | Feedback késleltetéssel | P1 | Nyitott | F04 |
| [N13](BACKLOG.md#n13) | Node-típusok lefedettsége | P1 | Nyitott | F04 |

A Synthwave / Outrun világ három kész kompozíciója és a 60 FPS-es animáció ellenőrzött. Az előnézetet és az exportot a kész HTML-ből indító Outrun- és animációs regresszió fedi le.

## M4 · Animáció és evolúció

A kiválasztott paraméter animálható és exportálható. Az evolúciós ág megőrizhető és folytatható.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [A01](BACKLOG.md#a01) | Idővonal és képkockalépés | P1 | Ellenőrzött | F04 |
| [A02](BACKLOG.md#a02) | Kulcskockák | P1 | Nyitott | F04 |
| [A03](BACKLOG.md#a03) | Bézier easing | P1 | Nyitott | F04 |
| [A04](BACKLOG.md#a04) | Hurok és pingpong | P1 | Ellenőrzött | F04 |
| [A05](BACKLOG.md#a05) | LFO-modulátorok | P1 | Nyitott | F04 |
| [A06](BACKLOG.md#a06) | Többsávos szerkesztés | P1 | Nyitott | F04 |
| [A07](BACKLOG.md#a07) | Mozgáselmosás | P1 | Nyitott | F04 |
| [A08](BACKLOG.md#a08) | Helyi audiospektrum | P1 | Nyitott | F04 |
| [A09](BACKLOG.md#a09) | Mikrofonengedély életciklusa | P1 | Nyitott | F04 |
| [A10](BACKLOG.md#a10) | PNG-képkockasor | P1 | Ellenőrzött | F04 |
| [A11](BACKLOG.md#a11) | WebM felvétel | P1 | Ellenőrzött | F04 |
| [A12](BACKLOG.md#a12) | GIF kimenet | P1 | Nyitott | F04 |
| [V01](BACKLOG.md#v01) | Mutációs populáció | P1 | Nyitott | Q04 |
| [V02](BACKLOG.md#v02) | Keresztezés | P1 | Nyitott | Q04 |
| [V03](BACKLOG.md#v03) | Dominancia | P1 | Nyitott | Q04 |
| [V04](BACKLOG.md#v04) | Leszármazási fa | P1 | Nyitott | Q04 |
| [V05](BACKLOG.md#v05) | Generáció visszaállítása | P1 | Nyitott | Q04 |
| [V06](BACKLOG.md#v06) | Automatikus válogatás | P1 | Nyitott | Q04 |
| [V07](BACKLOG.md#v07) | Átméretezhető populáció | P1 | Nyitott | Q04 |
| [V08](BACKLOG.md#v08) | Összehasonlító tenyésztés | P1 | Nyitott | Q04 |

## M5 · Tartalmi bővítés

Az elfogadott katalógus eléri a 100 generátort, 150 node-t, 60 effektet, 250 palettát és 1000 áttekintett presetet.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [Z01](BACKLOG.md#z01) | Gradienszaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z02](BACKLOG.md#z02) | Simplex-zaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z03](BACKLOG.md#z03) | Értékzaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z04](BACKLOG.md#z04) | Worley-távolság minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z05](BACKLOG.md#z05) | Gabor-zaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z06](BACKLOG.md#z06) | Fraktál Brown-mozgás minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z07](BACKLOG.md#z07) | Bordázott multifraktál minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z08](BACKLOG.md#z08) | Domain warp minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z09](BACKLOG.md#z09) | Curl-zaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z10](BACKLOG.md#z10) | Kék zaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z11](BACKLOG.md#z11) | Periodikus zaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [Z12](BACKLOG.md#z12) | Anizotropikus zaj minősített kiadása | P2 | Nyitott | F01, F09 |
| [R01](BACKLOG.md#r01) | Mandelbrot-halmaz minősített kiadása | P2 | Nyitott | F01, F09 |
| [R02](BACKLOG.md#r02) | Julia-halmaz minősített kiadása | P2 | Nyitott | F01, F09 |
| [R03](BACKLOG.md#r03) | Burning Ship minősített kiadása | P2 | Render és iteráció ellenőrizve | F01, F09 |
| [R04](BACKLOG.md#r04) | Newton-medencék minősített kiadása | P2 | Render és iteráció ellenőrizve | F01, F09 |
| [R05](BACKLOG.md#r05) | Phoenix-fraktál minősített kiadása | P2 | Nyitott | F01, F09 |
| [R06](BACKLOG.md#r06) | Multibrot minősített kiadása | P2 | Nyitott | F01, F09 |
| [R07](BACKLOG.md#r07) | Tricorn minősített kiadása | P2 | Nyitott | F01, F09 |
| [R08](BACKLOG.md#r08) | Barnsley-páfrány minősített kiadása | P2 | Nyitott | F01, F09 |
| [R09](BACKLOG.md#r09) | Sierpiński-háromszög minősített kiadása | P2 | Nyitott | F01, F09 |
| [R10](BACKLOG.md#r10) | Koch-hópehely minősített kiadása | P2 | Nyitott | F01, F09 |
| [R11](BACKLOG.md#r11) | Apollóniosz-körkitöltés minősített kiadása | P2 | Geometria és SVG ellenőrizve | F01, F09 |
| [R12](BACKLOG.md#r12) | L-rendszer minősített kiadása | P2 | Nyitott | F01, F09 |
| [R13](BACKLOG.md#r13) | Orbit trap minősített kiadása | P2 | Chromiumban ellenőrzött | F01, F09 |
| [R14](BACKLOG.md#r14) | Mandelbulb minősített kiadása | P2 | Nyitott | F01, F09 |
| [J01](BACKLOG.md#j01) | Voronoi-mozaik minősített kiadása | P2 | Nyitott | F01, F09 |
| [J02](BACKLOG.md#j02) | Delaunay-háló minősített kiadása | P2 | Nyitott | F01, F09 |
| [J03](BACKLOG.md#j03) | Penrose-burkolat minősített kiadása | P2 | Nyitott | F01, F09 |
| [J04](BACKLOG.md#j04) | Truchet-csempe minősített kiadása | P2 | Nyitott | F01, F09 |
| [J05](BACKLOG.md#j05) | Guilloché minősített kiadása | P2 | Nyitott | F01, F09 |
| [J06](BACKLOG.md#j06) | Spirográf minősített kiadása | P2 | Nyitott | F01, F09 |
| [J07](BACKLOG.md#j07) | Lissajous minősített kiadása | P2 | Nyitott | F01, F09 |
| [J08](BACKLOG.md#j08) | Harmonográf minősített kiadása | P2 | Nyitott | F01, F09 |
| [J09](BACKLOG.md#j09) | Phyllotaxis minősített kiadása | P2 | Nyitott | F01, F09 |
| [J10](BACKLOG.md#j10) | Körpakolás minősített kiadása | P2 | Nyitott | F01, F09 |
| [J11](BACKLOG.md#j11) | Moiré-rács minősített kiadása | P2 | Verési periódus és render ellenőrizve | F01, F09 |
| [J12](BACKLOG.md#j12) | Hulláminterferencia minősített kiadása | P2 | Nyitott | F01, F09 |
| [J13](BACKLOG.md#j13) | Kaleidoszkóp minősített kiadása | P2 | Nyitott | F01, F09 |
| [J14](BACKLOG.md#j14) | Féltónus minősített kiadása | P2 | Nyitott | F01, F09 |
| [S01](BACKLOG.md#s01) | Boids minősített kiadása | P2 | Nyitott | F01, F09 |
| [S02](BACKLOG.md#s02) | Brown-mozgás minősített kiadása | P2 | Nyitott | F01, F09 |
| [S03](BACKLOG.md#s03) | DLA minősített kiadása | P2 | Nyitott | F01, F09 |
| [S04](BACKLOG.md#s04) | Mágneses erővonal minősített kiadása | P2 | Nyitott | F01, F09 |
| [S05](BACKLOG.md#s05) | Részecsketranszport minősített kiadása | P2 | Nyitott | F01, F09 |
| [S06](BACKLOG.md#s06) | N-test rendszer minősített kiadása | P2 | Nyitott | F01, F09 |
| [S07](BACKLOG.md#s07) | Gray–Scott minősített kiadása | P2 | Chromiumban ellenőrzött | F01, F09 |
| [S08](BACKLOG.md#s08) | Conway-életjáték minősített kiadása | P2 | Nyitott | F01, F09 |
| [S09](BACKLOG.md#s09) | SmoothLife minősített kiadása | P2 | Nyitott | F01, F09 |
| [S10](BACKLOG.md#s10) | Physarum-nyomvonal minősített kiadása | P2 | Nyitott | F01, F09 |
| [S11](BACKLOG.md#s11) | Lorenz-attraktor minősített kiadása | P2 | Nyitott | F01, F09 |
| [S12](BACKLOG.md#s12) | Rössler-attraktor minősített kiadása | P2 | Nyitott | F01, F09 |
| [S13](BACKLOG.md#s13) | Hénon-leképezés minősített kiadása | P2 | Nyitott | F01, F09 |
| [S14](BACKLOG.md#s14) | Clifford-attraktor minősített kiadása | P2 | Nyitott | F01, F09 |
| [S15](BACKLOG.md#s15) | Ikeda-leképezés minősített kiadása | P2 | Nyitott | F01, F09 |
| [T01](BACKLOG.md#t01) | Hidraulikus erózió minősített kiadása | P2 | Nyitott | F01, F09 |
| [T02](BACKLOG.md#t02) | Termikus erózió minősített kiadása | P2 | Nyitott | F01, F09 |
| [T03](BACKLOG.md#t03) | Folyóhálózat minősített kiadása | P2 | Nyitott | F01, F09 |
| [T04](BACKLOG.md#t04) | Topografikus szintvonal minősített kiadása | P2 | Nyitott | F01, F09 |
| [T05](BACKLOG.md#t05) | Dűnemező minősített kiadása | P2 | Nyitott | F01, F09 |
| [T06](BACKLOG.md#t06) | Faerezet minősített kiadása | P2 | Nyitott | F01, F09 |
| [T07](BACKLOG.md#t07) | Márvány minősített kiadása | P2 | Nyitott | F01, F09 |
| [T08](BACKLOG.md#t08) | Spirálgalaxis minősített kiadása | P2 | Nyitott | F01, F09 |
| [T09](BACKLOG.md#t09) | Csillagmező minősített kiadása | P2 | Nyitott | F01, F09 |
| [T10](BACKLOG.md#t10) | Metaball minősített kiadása | P2 | Nyitott | F01, F09 |
| [T11](BACKLOG.md#t11) | Pixel sorting minősített kiadása | P2 | Nyitott | F01, F09 |
| [T12](BACKLOG.md#t12) | ASCII-tónusmező minősített kiadása | P2 | Nyitott | F01, F09 |

## M6 · Nagy felbontás

A platformon ténylegesen ellenőrzött kimeneti méreteket, időket és korlátokat tartalmazó támogatási mátrix elkészült.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [H01](BACKLOG.md#h01) | Globális csempekoordináták | P1 | Nyitott | X04 |
| [H02](BACKLOG.md#h02) | Szűrők túlfedése | P1 | Nyitott | X04 |
| [H03](BACKLOG.md#h03) | 16K soros kódolás | P1 | Nyitott | X04 |
| [H04](BACKLOG.md#h04) | Worker feldolgozás | P1 | Nyitott | X04 |
| [H05](BACKLOG.md#h05) | OffscreenCanvas útvonal | P1 | Nyitott | X04 |
| [H06](BACKLOG.md#h06) | Adaptív előnézet | P1 | Nyitott | X04 |
| [H07](BACKLOG.md#h07) | LRU képtár | P1 | Nyitott | X04 |
| [H08](BACKLOG.md#h08) | WebGL2 mezőrenderer | P1 | Nyitott | X04 |
| [H09](BACKLOG.md#h09) | GPU kontextus helyreállítása | P1 | Nyitott | X04 |
| [H10](BACKLOG.md#h10) | Opcionális WebGPU útvonal | P1 | Nyitott | X04 |
| [H11](BACKLOG.md#h11) | HDR tónusleképezés | P1 | Nyitott | X04 |
| [H12](BACKLOG.md#h12) | Benchmark-jelentés | P1 | Nyitott | X04 |

## M7 · Minőség és hozzáférhetőség

A fő alkotási útvonal magyarul és angolul, billentyűzetről és offline végigjárható a kijelölt böngészőkben.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [U01](BACKLOG.md#u01) | Fókuszkezelés dialógusokban | P1 | Nyitott | Q01 |
| [U02](BACKLOG.md#u02) | Képernyőolvasó visszajelzések | P1 | Nyitott | Q01 |
| [U03](BACKLOG.md#u03) | Csökkentett mozgás | P1 | Nyitott | Q01 |
| [U04](BACKLOG.md#u04) | Színkontraszt | P1 | Nyitott | Q01 |
| [U05](BACKLOG.md#u05) | Parancspaletta | P1 | Nyitott | Q01 |
| [U06](BACKLOG.md#u06) | Nagyítás és pásztázás | P1 | Nyitott | Q01 |
| [U07](BACKLOG.md#u07) | Átméretezhető panel | P1 | Nyitott | Q01 |
| [U08](BACKLOG.md#u08) | Nyelvváltás | P1 | Angol alapfelület kész, nyelvváltó nyitott | Q01 |
| [U09](BACKLOG.md#u09) | Offline visszatérés | P1 | Nyitott | Q01 |
| [U10](BACKLOG.md#u10) | Többmotoros validálás | P1 | Nyitott | Q01 |

## M8 · Folyamatos fejlesztés

Mérési adat vagy felhasználói munkafolyamat indokolja a következő bővítést, és reprodukálható regressziós minta védi.

| Feladat | Eredmény | Prioritás | Állapot | Függőség |
|---|---|---|---|---|
| [D01](BACKLOG.md#d01) | SDK példa generátor | P2 | Nyitott | F01 |
| [D02](BACKLOG.md#d02) | SDK példa effekt | P2 | Nyitott | F01 |
| [D03](BACKLOG.md#d03) | SDK példa node | P2 | Nyitott | F01 |
| [D04](BACKLOG.md#d04) | Shader hibanapló | P2 | Nyitott | F01 |
| [D05](BACKLOG.md#d05) | Shader erőforráskeret | P2 | Nyitott | F01 |
| [D06](BACKLOG.md#d06) | Presetgondozás | P2 | Részleges, 228 aktív preset, 22 kivezetve | F01 |
| [D07](BACKLOG.md#d07) | Effektkatalógus lefedettsége | P2 | Nyitott | F01 |
| [D08](BACKLOG.md#d08) | Hosszú munkamenet mérése | P2 | Nyitott | F01 |
| [D09](BACKLOG.md#d09) | Regressziós képek frissítése | P2 | Nyitott | F01 |
| [D10](BACKLOG.md#d10) | Importformátum fuzzolása | P2 | Nyitott | F01 |

Elkészült az önálló checkpoint-visszaállítási ellenőrzés és a helyi mentés ütközésvédelme.

A háttérszálas Canvas 2D előnézet 32 MiB becsült RGBA-kerettel tárolja a kész képeket. Visszavonáskor azonos bemenetnél újrarajzolás nélkül használja a képet. A késve érkező eredményeket eldobja, a kiszorított képek memóriáját felszabadítja. Az 51 Node-teszt, a típusellenőrzés és a lint sikeres; két offline build bájtazonos. A valódi böngészős pixelpróba (tests/preview_cache_browser.py) függőben.
