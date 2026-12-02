# Képexport

A fejléc **Exportálás** gombja a megnyitáskor látható projektből készít új, választott felbontású renderelést. A **Vászon** képarány az előnézet arányát veszi át. A pixelméretek külön átírhatók. Adott képarány esetén a kiválasztott méret a hosszabbik oldalra vonatkozik. A geometriai generátoroknál a Háttér beállításban átlátszó alap választható PNG, WebP és SVG exporthoz. A képpontmezők az egész képet kitöltik.

- PNG veszteségmentes. A JPEG és WebP minőségi paramétere 0,94. Az alkalmazás ellenőrzi a kódoló által ténylegesen visszaadott MIME-típust.
- A normál képkódolás határa 8192 pixel oldalanként és 33 177 600 pixel összesen, ami elég a 7680 × 4320-as 8K UHD-hoz.
- A mezőgenerátorok PNG-exportja 15 360 pixel oldalhosszig és 132 710 400 képpontig használható háttérszálas, sávos rendereléssel. A képpontok végső kompozíciós koordinátából készülnek. A PNG minden sávját a böngésző DEFLATE adatfolyama tömöríti. A teljes nyers képpuffer allokálása elkerülhető. A tömörített fájl memóriában marad a letöltésig, legfeljebb 192 MiB méretig.
- A geometriai generátorok SVG-ként is menthetők. Raszterexportkor ezek teljes vászonra renderelnek. Vektoros művekhez 16K vászonméret SVG formátumban választható. JPEG/WebP esetén a 16K felbontási opció inaktív. A négyzetes és egyéni képek ugyanazt a területi korlátot követik.
- A háttérszálhoz Worker és OffscreenCanvas, a 16K PNG-hez CompressionStream is kell. Ezek hiányában az alkalmazás kisebb képekhez főszálas vásznat használ (legfeljebb 3 686 400 pixel). A szinkron főszálas számítás alatt az interakció várakozhat.
- A Megszakítás az aktív háttérszálat leállítja. A dialógus bezárása is megszakítja az aktív műveletet. Félkész ZIP nem kerül letöltésre.

## Sorozatok

1-nél nagyobb képszám esetén az első fájl a jelenlegi projekt. A további fájlok annak variációi, az eredeti seedből és a sorszámból származtatva. Az erősség a sorozat képszámának átállítása után szerkeszthető. A lezárt értékek megmaradnak. Minden érték lezárása azonos képeket eredményezhet.

A ZIP képsorozatonként egyetlen letöltésből áll. Az összes projekt a manifest.json fájlban szerepel, a képfájlnévvel összepárosítva. A fájlnévsablonban a `{generator}`, `{index}` és `{seed}` helyettesíthető. Sorozatban a háromjegyű sorszám a név elején garantálja az egyediséget. A rendszer egymás után rendereli a képeket. Egy feladat legfeljebb 1000 képből és összesen 300 megapixelből állhat. A kész ZIP felső határa 192 MiB. A korlátba beleszámít minden kép, a manifest, az UTF-8 fájlnevek, a bejegyzésfejlécek és a ZIP-könyvtár.

## Ellenőrzés

`node --test tests/export.test.cjs` ellenőrzi a képméreteket, a ZIP-bájtokat, fájlneveket, megszakítást és a sávos PNG kitömörített pixeleit. `CHROMIUM=/útvonal/chromium python tests/export_browser.py --large` tényleges Chromiumban ellenőrzi a PNG/JPEG/WebP letöltéseket, a ZIP megismételhetőségét, a megszakítást, a pixelazonosságot, a főszálas tartalékágat, az 8K vásznat és a 16K mezőexportot. A Python teszthez Playwright és Pillow szükséges.

A vektoros generátoroknál az exportablak háttérválasztója PNG-, WebP- és SVG-kimenethez átlátszó vásznat kínál. A generátor által ténylegesen kirajzolt alakzatok saját fedettsége megmarad.
