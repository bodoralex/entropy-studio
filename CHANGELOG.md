# Változások

## 60 FPS-es animáció

Az előnézet, a PNG-sorozat és a WebM-kódoló 6–60 FPS-t támogat. A folyamatos paraméterek a csúszka osztásai közötti értékeket is felveszik. A hurok utolsó 15%-ára lágy visszatérés választható. A korábbi animációfájlok eredeti időzítése és lépései megőrizhetők. A WebCodecs-kimenet minden képkockát külön kódol, a valós idejű tartalékút „Élő WebM” felirattal érhető el.

## Synthwave / Outrun

A Neon Sunset, Miami Grid és Midnight Highway preset három saját palettát és eltérő tájkompozíciót kapott. A hat paraméter, a seed és az egyes palettaszínek zárolhatók. A 68 világ, 204 preset és 115 paletta a kész offline HTML-ben érhető el. Az új tájkép 7680 × 4320-as PNG-exportját Chromiumban, több rendersávot átfogó pixel-összehasonlítással ellenőriztük.

## Katalógus, Színlabor és böngészős tesztelés

Húsz új procedurális világ és hatvan új preset érhető el. A bővítés négy attraktort, három reakció-diffúziós rendszert, három kristálynövekedési mezőt, öt optikai világot és öt organikus struktúrát ad a műhelyhez. A raszteres előnézet, a csempés render és a sávos PNG megosztja a mezőket.

A Színlabor 112 névvel ellátott, kereshető palettát kínál. A procedurális előállítás négy OKLCH-harmóniát használ. A képimport helyi mintavétellel és OKLab csoportosítással emel át öt színt. Az egyedi lakatok a kevert palettákat, importot és Random műveletet is védik, és hordozható projektfájlba kerülnek.

A Chromium-futtató ellenőrzi a binárist, a kész offline fájlt teszteli, és elkülöníti a tesztfolyamatokat. Linux x86-64 alatt rögzített csomagverzióból telepíthető a tartalék motor. Javítva a parancskereső Enterének átszivárgása és a presetkereső Escape-je, így az ablakok billentyűzettel az első lenyomásra zárhatók.


## Első offline stúdiókiadás

44 világ, célzott randomizálás, egyedi lakatok, színlabor, galéria és evolúciós szerkesztés. Verziózott, validált projektimport és -export. A műhelyhez csatlakozik a maszkokat és rétegeket feldolgozó gráfszerkesztő, az animációs idővonal, a képsorozatok kötegelt állókép-exportja, az SVG-export és a teljesítménymérő. A kiadás része az offline HTML, a teljes Git-történet, az eredeti specifikáció, az integritási jegyzék és a folytatási terv.

## Átlátszó vektorkimenet és kiadásminősítés

A vektoros renderelők exportáláskor kihagyhatják a háttér festését. Az alapértelmezett műhely-előnézet megőrzi a generátor háttérszínét. A fő felület, a 4K gráfkimenet és a 8K/16K képexport böngészős próbát kapott.

## Animációs PNG-sorozat

Képkockapontos ZIP-export négy felbontással, a kimenethez tartozó időmintákkal, korlátellenőrzéssel és megszakítással.

A Színlabor két palettavégpontból öt színt készít OKLab-interpolációval. A build, lint, típusellenőrzés és mind a 45 Node-teszt sikeres. A kész HTML billentyűzetes és képi próbája a tests/color_browser.py fájlban van. A helyi Chromium indító mögül hiányzott a böngészőbináris, így ez a próba még futtatandó.

A scripts/checkpoint.py --verify ZIP külön is ellenőrzi a manifestet, az önálló Git-visszaállítást és a forrásfájlok egyezését. A csomagoló commitból olvas, ellenőrzi a korábbi mentés leszármazását és zárolja a helyi cserét. A 2. és 3. verzión sikeres volt a visszaállítás. Három negatív próba lefedte az újrahashelt módosítást, a hiányzó fájlt és a téves commitot.

A műhely megtartja az előző érvényes automentést. Sérült legfrissebb mentésnél újranyitáskor visszaállítja a korábbi állapotot. A kész HTML moduljaival 48 Node-teszt sikeres, köztük a két írási pont megszakítása és a sérülés utáni újramentés. A Chromiumos újranyitási próba (tests/autosave_browser.py) futtatása még hátravan.

A háttérszálas Canvas 2D előnézet 32 MiB becsült RGBA-kerettel tárolja a kész képeket. Visszavonáskor azonos bemenetnél újrarajzolás nélkül használja a képet. A késve érkező eredményeket eldobja, a kiszorított képek memóriáját felszabadítja. Az 51 Node-teszt, a típusellenőrzés és a lint sikeres; két offline build bájtazonos. A valódi böngészős pixelpróba (tests/preview_cache_browser.py) függőben.

A galériából törölt művek 30 percig visszaállíthatók újranyitás után is. Több törlést fordított sorrendben lehet visszavonni. A lejárt tételek a következő módosításkor törlődnek a tárolóból. A tárolási próbák sikeresek, a Chromiumos felületpróba a tests/gallery_recovery_browser.py fájlban vár futtatásra.

A Reakciókert 64 × 64-es periodikus Gray–Scott-szimuláció. A reakcióarány, fejlődési idő és lépték állítható. Három presetje visszatölthető; a referencia- és csempepixeleket automata próbák ellenőrzik.

A hordozható .entropy v2 fájl együtt menti a műhelyképet, a gráfot és az animációs idővonalat. A v0/v1 kompozíciók továbbra is beolvashatók. A kész HTML moduljain 59 Node-próba futott le, köztük a migráció, az idővonalminták és a megszakított mentés ellenőrzése. A két külön böngészőmunkamenetes próba Chromium-binárisra vár.

A projektimport a 4 MiB-nál nagyobb fájlt olvasás előtt elutasítja. A megnyitó és az automentés olvasója UTF-8 bájtokban érvényesíti a v2 és a régi formátum korlátját. A kész HTML moduljaival a pontos határ, a több bájtos karakterek és a beolvasás kihagyása is ellenőrzött.

## Projektmegnyitás tárhelyhiba esetén

Érvényes .entropy projekt akkor is megnyitható, szerkeszthető és letölthető, ha a böngésző tárhelye megtelt vagy nem írható. Az automentés hibáját tartós állapotjelzés mutatja. A gráf és az animáció a közös mentést használja. Átfedő fájlolvasásnál a legutóbb kiválasztott fájl eredménye érvényes.

## Presetek és lakatok

A preset csak a feloldott seedet, palettát és paramétereket módosítja. Az egyéni paletta, a generátorokhoz mentett beállítások és a véletlenítés sorszáma megmarad. A változtatás visszavonható és újra alkalmazható.

## Projektbeolvasás közbeni szerkesztés

Ha a fájl beolvasása közben folytatódik a szerkesztés, a műhely megtartja az új állapotot, és jelzi a megnyitás megszakítását.

Párhuzamos böngészőfülek eltérő szerkesztései külön automentésbe kerülnek. A fül újratöltéskor folytathatja a saját változatát, és a műhely Külön automentések gombjáról a mentés letölthető és újra megnyitható. Web Locks nélkül minden dokumentum saját kulcsra ment. A meglévő közös mentés és annak korábbi példánya továbbra is olvasható.

Az Összes preset gomb megnyitja a vizuális presetböngészőt. A 135 összeállítás névre, világra és leírásra kereshető ékezet nélkül is, és kategóriánként szűrhető. A bélyegképek a preset saját seedjéből készülnek. A választás egy műveletként vonható vissza, és megőrzi a lakatokat.

## Pontos paraméterbevitel billentyűzettel

A számmezőben az Enter alkalmazza a beírt paramétert, az Escape elveti a még mentetlen beírást.

## Kereshető és rendezhető galéria

A galériában ékezet nélkül is lehet keresni. A művek mentési idő vagy cím szerint rendezhetők, a kedvencek kiemelhetők és előre sorolhatók.

## Moiré-rács

Új optikai generátor két elforgatott négyzetráccsal, állítható sűrűséggel és szöggel, három presettel és raszteres PNG-exporttal.

## ZIP-méretkorlát és megszakítás

A ZIP-méretkorlát az archívum teljes bájtfolyamára kiterjed. A megszakított bejegyzés nem kerül az archívumba.

## Paramétergombok fókusza

A paraméter visszaállításakor vagy véletlenítésekor a fókusz az aktivált gombon marad. A segítő technológia a gomb nevéből a paramétert is azonosíthatja.

## Pályacsapda

Új pályacsapdás fraktál állítható kör- és egyenescsapdával, három presettel, referencia-előnézettel és sávos PNG-exporttal.
