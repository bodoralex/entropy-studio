# Animációs stúdió

A műhely aktuális kompozíciójából nyílik. Induláskor az első numerikus paraméter egy visszatérő hullámpályát kap. A többi sáv üres. A háttérszámítás ugyanazokat a determinisztikus renderelőket használja, mint az állókép.

1. Válassz paramétersávot, húzd az idővonalat egy időpontra, írd be az értéket, majd rögzíts kulcsot. Ugyanazon időpont újbóli mentése módosítja a kulcsot.
2. A kiválasztott átmenet a kulcstól a következőig tart. A lágy átmenet simított harmadfokú görbe, a gyorsuló és lassuló változat másodfokú. A lépcsős az előző kulcs értékét tartja. Az első és utolsó kulcson kívül a szélső érték marad.
3. A sáv alatti időpontgombokkal kulcsra ugorhatsz. A nyílgombok egy kimeneti képkockával léptetnek. A Hullámpálya a kijelölt sáv összes kulcsát öt kulccsal váltja fel. Kézzel szerkesztett ismétléshez adj azonos kezdő- és végértéket vagy válaszd az oda-vissza módot.
4. A Képkocka a műhelybe gomb az aktuális időpont értékeit átadja az állókép-szerkesztőnek. Az eredeti állapot a műhely visszavonásával helyreállítható.
5. A böngésző ugyanahhoz a kompozícióhoz helyi piszkozatot tárol. Az Animáció mentése hordozható JSON-fájlt ad az alapművel és a sávokkal együtt. A fájlból másik generátor animációja is megnyitható.

A WebM-export egy teljes lejátszást rögzít valós időben, hang nélkül, 640 × 360 méretben. Az oda-vissza felvétel a megadott időtartam kétszerese. A böngésző képességvizsgálata alapján VP9, VP8 vagy általános WebM kódolás érhető el. Export közben tartsd az oldalt előtérben. CPU-igényes generátoroknál a valós képkockasebesség alacsonyabb lehet. Megszakításkor a részleges klipet eldobja és leállítja a videósávot.

## Fájlformátum

A kind mező entropy-animation, a version 1. A base a teljes ellenőrzött műhelyprojekt. A duration 0,5–30 másodperc, az fps 6–30 közötti egész, a mode loop, pingpong vagy once. A tracks objektum numerikus paraméternevekkel indexelt tömböket tartalmaz. Egy kulcs időpontja a time mezőben 0–1 közötti normalizált szám. A value a paraméter értéke, az ease a következő átmenet neve. Egy sávon legfeljebb 128, időrendben rendezett, külön időpontot elfoglaló kulcs lehet. Az import 1 MiB-ig támogatott. Az időtartam módosítása megőrzi a kulcsok relatív elhelyezését.

A fotókockák között az értékek a generátor paraméterének lépésközére kerekítődnek. Emiatt egész típusú paraméterrel lépcsőzetes alakváltozás látható.

## Determinisztikus PNG-képkockasorozat

Állítsd be az animáció hosszát, képkockasebességét és lejátszási módját, majd válassz méretet a PNG-képkockák mérete mezőben. A PNG-sorozat ZIP gomb számozott állóképeket és manifest.json fájlt készít. A sorozat képkockánként halad, ezért egy lassabb generátor hosszabb exportidő mellett is azonos mintavételi időpontokat használ. A helyi kimenetek 320 × 180, 640 × 360, 1280 × 720 és 1920 × 1080 méretben választhatók.

A megadott hossz és FPS szorzatát a rendszer egész képkockaszámra kerekíti. Egyszeri lejátszásnál az első és az utolsó kép a két végpont. Ismétlésnél a visszatérő utolsó pont kimarad. Oda-vissza módban két teljes szakasz készül, a fordulópont egyszer szerepel. A manifest minden fájlhoz rögzíti a másodpercben mért megjelenítési időt és a sávok normalizált mintavételi helyét. Tartalmazza a teljes animáció beállításait, az effektív időtartamot, a kimeneti méretet és az FPS-t is.

A közös exportkorlát sorozatonként 1000 kép, összesen 300 megapixel és megközelítőleg 192 MiB tömörített képadat. A Megszakítás gomb vagy a párbeszédablak bezárása leállítja a futó munkát. A ZIP csak az utolsó kép és a manifest sikeres csomagolása után indul letöltésre.
