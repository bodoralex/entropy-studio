# Szerkeszthető SVG

A 24 vektoros és pontmintavételes generátor kimenete SVG-ként is felépíthető. A képen a vonalak útvonalak, a részecskék és színmezők geometriai elemek. A célalkalmazásban ezek újraszínezhetők és tetszőlegesen nagyíthatók. A raszteres mezők exportjához PNG, JPEG vagy WebP használható. A formátum a pillanatnyi kompozíciót őrzi. További paraméterezéshez mentsd el az Entropy Studio projektfájlt is.

A kép logikai méretét a width, height és viewBox együtt adja meg. A szálalapú generátorok sok, rövid szakaszból felépített görbét tartalmaznak. A pontmintavételes generátorok pontonként külön objektumot írnak ki, ezért jelentősen nagyobb fájlt készíthetnek. Kisebb objektumszámhoz csökkentsd a minták vagy a szálak számát. Az SVG-előállító tengelyenként 32768 egységig és legfeljebb 8:1 arányig fogad el méretet. A kezelőfelület saját képméret-korlátokat is alkalmazhat.

## Fejlesztői belépési pont

A src/svg.js a közös generátor rajzolási hívásait alakítja SVG-elemekké. A renderStudioSVG(project, width, height) függvény validálja a projektet, azonos palettával és seeddel futtatja a kiválasztott generátort, majd image/svg+xml típusú Blob objektumot ad. Workerben is működik. A supportsStudioSVG(project) az adott generátor supportsSVG jelzőjét ellenőrzi. Új generátornál csak akkor kapcsold be ezt a jelzőt, amikor az összes használt rajzművelet átmegy az összehasonlításon.

A rögzítő jelenleg kitöltött téglalapot, nyitott és zárt útvonalat, szakaszt, körívet, ellipszist, másod- és harmadfokú Bézier-görbét, egyszerű színt, lineáris és radiális gradienst, alfát és affin transzformációkat ír ki. Egy útvonalon belül állandó transzformációt feltételez. A gradiens létrehozásához és használatához ugyanaz a koordinátarendszer szükséges. A jelenlegi 24 generátor a rögzítő műveleteinek egy részhalmazát használja.

## Ellenőrzés

A tests/svg_browser.py minden vektorgenerátort azonos méretben, seeddel és palettával Canvas 2D-re és SVG-be is kirajzol. A Chromium dekódolja az SVG-fájlt, majd a teszt megméri a képpontonkénti RGB-eltérést. Az átlagos csatornahiba felső határa 7/255. A teszt ellenőrzi a MIME-típust, a beágyazott kép hiányát és a raszteres generátorok elutasítását is. A mérés 192 × 128 képponton történt. A jelenlegi készletben a legnagyobb átlagos hiba 1,63/255, a legnagyobb alapbeállítású fájl 5 133 823 bájt.
