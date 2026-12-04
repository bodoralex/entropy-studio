# Alkotóműhelyek

## Színlabor

Nyiss meg egy palettát az előnézeten, majd az alkalmazás gombbal fogadd el. Az Escape bezárja a panelt és elveti a színválasztást. A „Paletta szerkesztése és fájlműveletek” részben az öt szín egyenként módosítható. A fájlexport és import egy verziózott JSON-fájlt kezel, pontosan öt darab sRGB hex színnel. Az első a sötét, az utolsó a világos végpont. A színlabor kézi színválasztása zárolt palettával is használható.

## Galéria

Adj címet, vesszővel elválasztott címkéket és gyűjteményeket a kompozíciódnak, majd mentsd el. Egy műhöz legfeljebb tizenkét, egyenként 32 karakteres címke és nyolc, egyenként 48 karakteres gyűjteménynév tartozhat. A kártyán később is átírhatod őket. Az ékezetben vagy kis- és nagybetűben eltérő azonos címkék és gyűjtemények közös szűrő alatt jelennek meg.

A keresés a címre, a generátornévre, a palettanévre, a címkékre és a gyűjteményekre is működik. A Jelölés mezővel csak a kedvenceket vagy csak a nem kedvenceket mutathatod. A Gyűjtemény mező egy tagságra szűkít; egy mű több gyűjteményben is szerepelhet a projekt vagy a bélyegkép másolása nélkül. A Címkeszűrőben több értéket is kijelölhetsz; ekkor csak azok a művek maradnak láthatók, amelyek mindegyik kiválasztott címkét viselik. A megnyitás a mentett seedet, paramétereket és lakatokat is visszaállítja. Az utoljára törölt kép ugyanazon a panelen visszahozható.

A böngésző a projektkonfiguráció mellett 160 × 90-es WebP-bélyegképet tárol, így a galéria újranyitásakor nem kell minden generátort ismét lefuttatnia. A korábbi, bélyegkép nélküli mű egyszer újrarajzolódik, majd megkapja a gyorsítótárazott előnézetet. Ha a tárhely nem engedi a pótlást, a mű és a projektadat megmarad, az előnézet a következő megnyitáskor ismét kiszámolható. Tartós, másik gépen is megnyitható másolathoz használd a főablak projektmentését. A böngésző tárhelyének törlésével a helyi gyűjtemény is törlődik.

## Evolúciós műhely

A G01 populáció az aktuális képből és öt mutációból áll. A „Szülő” gombbal egy vagy több változat jelölhető ki. Minden utódhoz a program két különböző kijelölt szülőt választ, ha legalább kettő elérhető. A paraméterek egyenként öröklődnek, ezt a beállított erősségű mutáció követi. A zárolt seed, paletta és paraméter változatlanul öröklődik. A generátor az adott leszármazási sorban rögzített. A populáció 4, 6, 9 vagy 12 képre állítható. A kiválasztott méret a következő generációban lép életbe.

Az automatikus szelekció a kirajzolt előnézeteken méri az sRGB-ben súlyozott luma szórásnégyzetét, az átlagos csatornaterjedelmet vagy a vízszintes szomszédok átlagos lumakülönbségét. A legjobb két minta szaporodik tovább. A színtelítettségi cél egyszerű RGB-közelítés. A célfüggvényt és mutációt bármelyik generációnál megváltoztathatod.

A leszármazási listában régi generációra kattintva onnan ágaztathatod el a családot. Az új képek felirata jelzi az egyedi szülőpárt. A visszatérés az eredeti állapot vagy egy korábban alkalmazott utód alapján is lehetséges, amíg az adott böngésző tárhelye elérhető. A projektfájl az alkalmazott képet viszi tovább, a galériát és a teljes családfát a böngésző tárolja.

## Ellenőrzés

A `tests/labs_browser.py` a tényleges generátorokkal és projektmodellel ellenőrzi a három párbeszédablak felhasználói műveleteit. A `tests/gallery_recovery_browser.py` külön ellenőrzi a több gyűjteménybe sorolást, az egyik tagság törlése utáni megmaradást, az ékezetes címkék összevonását, a többes címke- és kedvencszűrést, a címkeszerkesztést, az újratöltést, valamint a törlés visszavonását. Száz gyorsítótárazott mű megnyitásakor egyetlen generátor sem futhat újra; egy hiányzó előnézetet a próba pontosan egy rendereléssel pótol. A tesztek Python Playwrightot és helyi Chromiumot használnak. Egyedi futtatható fájl adható meg a `CHROMIUM_PATH` környezeti változóval.

Az OKLab-átmenet az első és az utolsó szín között egyenletes távolságban számítja ki a három köztes palettaszínt. A kijelző színtartományán kívül eső RGB-csatornákat a program a megjeleníthető tartományra korlátozza. Az eredmény szokásos ötszínű palettaként menthető.
