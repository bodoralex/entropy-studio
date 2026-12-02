# Animációs stúdió

A műhely aktuális kompozíciójából nyílik. Induláskor az első numerikus paraméter egy visszatérő hullámpályát kap. A többi sáv üres. A háttérszámítás ugyanazokat a determinisztikus renderelőket használja, mint az állókép.

1. Válassz paramétersávot, húzd az idővonalat egy időpontra, írd be az értéket, majd rögzíts kulcsot. Ugyanazon időpont újbóli mentése módosítja a kulcsot.
2. A kiválasztott átmenet a kulcstól a következőig tart. A lágy átmenet simított harmadfokú görbe, a gyorsuló és lassuló változat másodfokú. A lépcsős az előző kulcs értékét tartja. Az első és utolsó kulcson kívül a szélső érték marad.
3. A sáv alatti időpontgombokkal kulcsra ugorhatsz. A nyílgombok egy kimeneti képkockával léptetnek. A Hullámpálya a kijelölt sáv összes kulcsát öt kulccsal váltja fel. A Hurok vége mezőben a Lágy visszatérés az utolsó 15%-ban a kezdőértékhez simítja az átmenetet. A kulcsok szerint beállítás a kézzel megadott végpontokat használja.
4. A Képkocka a műhelybe gomb az aktuális időpont értékeit átadja az állókép-szerkesztőnek. Az eredeti állapot a műhely visszavonásával helyreállítható.
5. A böngésző ugyanahhoz a kompozícióhoz helyi piszkozatot tárol. Az Animáció mentése hordozható JSON-fájlt ad az alapművel és a sávokkal együtt. A fájlból másik generátor animációja is megnyitható.

## Lejátszás és WebM

A **Képkocka / másodperc** mezőben 6 és 60 között választhatsz. A lejátszó az eltelt időből számolja ki az aktuális képkockát. Ha egy költséges generátor rajzolása több képernyőfrissítést vesz igénybe, a lejátszó kisebb felbontásra válthat és átugorhat képkockákat. Szüneteltetéskor visszaáll a 640 × 360-as előnézet.

A **WebM · 640 × 360** hang nélküli VP8-videót készít WebCodecs-képes böngészőben. A kódoló minden ütemezett képkockát megkap. Az időbélyegeket az egész képkockaindexből számítjuk, mikroszekundumos felbontással. Lassabb számítógépen az export tovább tart. A PNG-sorozat ugyanezekről az időpontokról készül. Oda-vissza módban két teljes szakasz kerül a fájlba.

Ha csak a valós idejű rögzítő érhető el, a gomb felirata **Élő WebM · 640 × 360**. Ennél a kimenetnél az elérhető FPS függ a géptől és a lap láthatóságától. A Megszakítás gomb vagy az ablak bezárása leállítja az exportot.

## Fájlformátum

A kind mező entropy-animation, a version 1. A base a teljes ellenőrzött műhelyprojekt. A duration 0,5–30 másodperc, az fps 6–60 közötti egész, a mode loop, pingpong vagy once. A tracks objektum numerikus paraméternevekkel indexelt tömböket tartalmaz. Egy kulcs időpontja a time mezőben 0–1 közötti normalizált szám. A value a paraméter értéke, az ease a következő átmenet neve. Egy sávon legfeljebb 128, időrendben rendezett, külön időpontot elfoglaló kulcs lehet. Az import 1 MiB-ig támogatott. Az időtartam módosítása megőrzi a kulcsok relatív elhelyezését.

Új animáción a **Köztes értékek** mező alapértéke Folytonos. A tört lépésű paraméterek és a folytonosként megadott méretek képkockánként a két kulcs közötti pontos értéket kapják. A darabszámok és az iterációszámok egész lépésekben változnak. A műhelybe átvett állókép a saját csúszkáinak lépésközét használja.

A v1-es fájl két opcionális mezőt fogad. A `sampling` értéke `continuous` vagy `stepped`, a `seam` értéke `keys` vagy `smooth`. A korábbi fájlok a mentett FPS-sel, a csúszka lépéseivel és a saját kulcsvégpontjaikkal nyílnak meg. A szerkesztőben ezek utólag is beállíthatók.

## Determinisztikus PNG-képkockasorozat

Állítsd be az animáció hosszát, képkockasebességét és lejátszási módját, majd válassz méretet a PNG-képkockák mérete mezőben. A PNG-sorozat ZIP gomb számozott állóképeket és manifest.json fájlt készít. A sorozat képkockánként halad, ezért egy lassabb generátor hosszabb exportidő mellett is azonos mintavételi időpontokat használ. A helyi kimenetek 320 × 180, 640 × 360, 1280 × 720 és 1920 × 1080 méretben választhatók.

A megadott hossz és FPS szorzatát a rendszer egész képkockaszámra kerekíti. Egyszeri lejátszásnál az első és az utolsó kép a két végpont. Ismétlésnél a visszatérő utolsó pont kimarad. Oda-vissza módban két teljes szakasz készül, a fordulópont egyszer szerepel. A manifest minden fájlhoz rögzíti a másodpercben mért megjelenítési időt és a sávok normalizált mintavételi helyét. Tartalmazza a teljes animáció beállításait, az effektív időtartamot, a kimeneti méretet és az FPS-t is.

A PNG-képkockasorozat legfeljebb 3600 képet, összesen 300 megapixelt és 192 MiB teljes ZIP-méretet támogat. A 320 × 180-as méretben a 30 másodperces, 60 FPS-es oda-vissza pálya belefér a képpontkorlátba. A Megszakítás gomb vagy a párbeszédablak bezárása leállítja a futó munkát. A ZIP csak az utolsó kép és a manifest sikeres csomagolása után indul letöltésre.
