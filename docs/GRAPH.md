# Node-szerkesztő

A gráfszerkesztő a műhelyben első alkalommal megnyitott képből hoz létre egy forrást, egy semleges tónuscsomópontot és egy kimenetet. A következő megnyitás a mentett gráfot állítja vissza. Az „Új gráf az aktuális képből” az aktív műből kezd, a visszavonás helyreállítja az előző gráfot. A gráf külön JSON-fájlba menthető. A műhely projektfájlja egy önálló generátorkompozíciót tárol.

## Két generátor összekeverése

1. A típusválasztóban válaszd a Generátort és adj hozzá egy csomópontot. Állítsd be az algoritmust, a palettát, a seedet és az algoritmus paramétereit.
2. Adj hozzá egy Keverés csomópontot. Az Alap és a Felső bemenethez válassz képforrásokat. A fedettség a felső kép hozzájárulását szabályozza.
3. Kattints a „Kapcsolás a kimenetre” gombra, ha a kimenet másik ágra mutat. A program egy közvetlenül a kimenetre kötött kép után beszúrt effektet automatikusan beköt.
4. A Kimenet exportálása gomb PNG-fájlt készít az átlátszóság megőrzésével. A Forrás a műhelybe gomb egy generátor saját beállításait nyitja meg a műhelyben.

## Maszkolás

Adj hozzá egy Fénysűrűség node-ot, és válaszd ki annak képforrását. A küszöb, a lágyítás és az invertálás szabályozza a fedettséget. A Maszkolás node kép és maszk típusú bemenetet fogad. A Kimenet csak képet fogad. A rézszínű vezeték képet, a zöld vezetékszín maszkot jelöl. A beállítások között a típus szövegesen is szerepel.

## Saját gráfok

A hét típus a Generátor, Keverés, Fénysűrűség, Maszkolás, Tónus, Elmosás és Kimenet. A vezeték végpontját a fogadó csomópont bemeneti választójában cserélheted. A node-ok húzással átrendezhetők. A csatlakoztatott node törléséhez előbb válassz másik forrást a rá hivatkozó bemeneteknél. Az utolsó 40 szerkesztési művelet visszavonható.

A JSON `version: 1` fejlécet és `nodes` tömböt tartalmaz. Egy node saját pozitív egész azonosítót, típust, pozíciót és sorrendben a bemenetek azonosítóit tárolja. A generátor saját verziózott műhelyprojektet tartalmaz. A validátor egyedi azonosítót, egyetlen kimenetet, érvényes paramétertartományt, minden bemenethez megfelelő típust és ciklusmentességet ellenőriz, a kimenettől független ágakra is. A sérült fájl importja érintetlenül hagyja az aktív gráfot.

## Renderelés és korlátok

A CPU Canvas2D-motor a kimenet függőségeit topologikus sorrendben számítja ki. Elágazás esetén az adott képet egyszer rendereli, majd az utolsó felhasználás után elengedi. A maszk az sRGB-komponensek súlyozott összegéből és egy lágy küszöbből készül. A 480 × 270-es előnézet ugyanazt a gráfot használja, mint az export. A 960 × 540, Full HD és 4K PNG hátterében megszakítható worker dolgozik. Worker vagy OffscreenCanvas nélküli böngészőben a kis méret használható. A tónus és az elmosás Canvas2D-szűrőt igényel.

A gráf legfeljebb 24 csomópontot és egyetlen kimenetet fogad. A képpufferek becsült együttes kerete 224 MiB. A PNG-kódoló, a böngésző és a konkrét generátor további memóriát igényelhet. Nagy felbontásnál sok egyidejű képpel a program a becsült keret túllépése előtt hibát jelez. A csomópontok jelenleg a bemeneti választókból köthetők össze. A kijelölés egyetlen csomópontra terjed ki.

A Rétegek szekcióban a műhely képe egy gombbal új felső rétegre kerül. Módosíthatod a fedettséget, láthatóságot, keverési módot és sorrendet. A lista a gráfban tárolt keverési láncot szerkeszti. A legalsó elem az alapréteg.
