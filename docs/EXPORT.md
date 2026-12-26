# Képexport

A fejléc **Exportálás** gombja a megnyitáskor látható projektből készít új, választott felbontású renderelést. A **Vászon** képarány az előnézet arányát veszi át. A pixelméretek külön átírhatók. Adott képarány esetén a kiválasztott méret a hosszabbik oldalra vonatkozik. A geometriai generátoroknál a Háttér beállításban átlátszó alap választható PNG, WebP és SVG exporthoz. A képpontmezők az egész képet kitöltik.

- PNG veszteségmentes. A JPEG és WebP alapminősége 100%. A **Smaller files (90% quality)** jelölőnégyzet 90%-ra vált egy képnél és sorozatnál is. A maximális minőség sem garantál veszteségmentességet. Az alkalmazás ellenőrzi a kódoló által ténylegesen visszaadott MIME-típust.
- A normál képkódolás határa 8192 pixel oldalanként és 33 177 600 pixel összesen, ami elég a 7680 × 4320-as 8K UHD-hoz.
- A mezőgenerátorok PNG-exportja 15 360 pixel oldalhosszig és 132 710 400 képpontig használható háttérszálas, sávos rendereléssel. A képpontok végső kompozíciós koordinátából készülnek. A PNG minden sávját a böngésző DEFLATE adatfolyama tömöríti. A teljes nyers képpuffer allokálása elkerülhető. A tömörített fájl memóriában marad a letöltésig, legfeljebb 192 MiB méretig.
- A geometriai generátorok SVG-ként is menthetők. Raszterexportkor ezek teljes vászonra renderelnek. Vektoros művekhez 16K vászonméret SVG formátumban választható. JPEG/WebP esetén a 16K felbontási opció inaktív. A négyzetes és egyéni képek ugyanazt a területi korlátot követik.
- A háttérszálhoz Worker és OffscreenCanvas, a 16K PNG-hez CompressionStream is kell. Ezek hiányában az alkalmazás kisebb képekhez főszálas vásznat használ (legfeljebb 3 686 400 pixel). A szinkron főszálas számítás alatt az interakció várakozhat.
- Kikapcsolt helyreállításnál a Cancel leállítja a háttérszálat. A Ready to retry csak a félkész ZIP elvetése után jelenik meg. A nyitott ablakban változatlan beállításokkal a Full random az első képtől ismétli ugyanazt a sorozatot. Az ablak bezárása eldobja a tervet. A kész ZIP véglegesítése alatt a bezárás és a megszakítás átmenetileg letiltott. Ha az elvetést a böngésző nem tudja igazolni, a Check the destination file figyelmeztetés jelenik meg.

## Méretbecslés

Az Export panel megmutatja a várható fájlméretet, a mentési módot és a hozzá tartozó korlátot. A nyers vászonméret egy RGBA-puffer mérete. A teljes memóriaigény ennél nagyobb lehet. A beállítás módosítása megszakítja az előző becslést. Az export azonnal indítható.

Egyetlen 4K UHD képnél a worker a végleges méretben kódol. Nagyobb képeknél és kötegeknél a felület jelzi, ha két kisebb méretben végzett mérésből becsül. A ZIP becslése legfeljebb hat, egyenletesen elosztott mintát, a fájlneveket, a könyvtárat és a projektadatokat veszi figyelembe. A Full random terve a mentésig megmarad. A tartomány tájékoztató jellegű, a tényleges méret kívül is eshet rajta. Az elkészült képek mérete alapján az összeg folyamatosan pontosodik. Sikeres véletlen köteg után a Last ZIP az elkészült fájl mérete, a Next ZIP estimate már a következő sorsolásra vonatkozik.

## Sorozatok

A Batch seed 0 és 4294967295 közötti egész. Üresen a Full random friss értéket kap, a New seed új rögzített értéket ad. A manifest tárolja a forrást, az erősséget és a kiinduló seedet is. A visszajátszáshoz egyező alkalmazásverzió, projekt, lakatok és beállítások szükségesek.

A Keep progress after reload helyi IndexedDB-t és Web Locks támogatást igényel. A kész kép és a hozzá tartozó sorszám egy tranzakcióban kerül a tárolóba. A Pause után az Export ablak Resume gombja új ZIP-et indít, új célválasztással. Ellenőrzi a mentett fájlnevet, típust és CRC32-t. Csak a hiányzó részt rendereli. Az ideiglenes másolat helyet igényel. Ha képtárolás közben betelik a tárhely, az export tovább fut az utolsó mentési pont megtartásával. A Discard, a helyi adatok törlése, a ZIP sikeres lezárása vagy a letöltés indítása eltávolítja a mentést.

A Variations of current artwork módban 1-nél nagyobb képszám esetén az első fájl a jelenlegi projekt. A további fájlok annak variációi, a Batch seedből (üres mezőnél az eredeti seedből) és a sorszámból származtatva. Az erősség a sorozat képszámának átállítása után szerkeszthető. A lezárt értékek megmaradnak. Minden érték lezárása azonos képeket eredményezhet.

A ZIP képsorozatonként egyetlen letöltésből áll. Az összes projekt a manifest.json fájlban szerepel, a képfájlnévvel összepárosítva. A fájlnévsablonban a `{generator}`, `{index}` és `{seed}` helyettesíthető. Sorozatban a háromjegyű sorszám a név elején garantálja az egyediséget. A rendszer egymás után rendereli a képeket. A memóriában készülő kötegek határa 1000 kép, 300 megapixel és 192 MiB. A lemezre írt ZIP32 kötegben a határ 1000 kép, 1000 megapixel és 4 GiB alatti fájlméret. A korlátba beleszámít minden kép, a manifest, az UTF-8 fájlnevek, a bejegyzésfejlécek és a ZIP-könyvtár.

A Full random mód az első képtől kezdve a feloldott világot, palettát, seedet és paramétereket is sorsolja. A 100 random 4K PNGs gomb 3840 × 2160-as PNG-ket állít be. Nagy kötegnél a Chrome vagy Edge mentési ablakában választható ki a cél ZIP.

## Ellenőrzés

`node --test tests/export.test.cjs` ellenőrzi a képméreteket, a ZIP-bájtokat, fájlneveket, megszakítást és a sávos PNG kitömörített pixeleit. `CHROMIUM=/útvonal/chromium python tests/export_browser.py --large` tényleges Chromiumban ellenőrzi a PNG/JPEG/WebP letöltéseket, a ZIP megismételhetőségét, a megszakítást, a pixelazonosságot, a főszálas tartalékágat, az 8K vásznat és a 16K mezőexportot. A Python teszthez Playwright és Pillow szükséges.

A vektoros generátoroknál az exportablak háttérválasztója PNG-, WebP- és SVG-kimenethez átlátszó vásznat kínál. A generátor által ténylegesen kirajzolt alakzatok saját fedettsége megmarad.

## Export recipes

Az Export ablakban a Save new a jelenlegi kimeneti beállításokat menti. A képméret a mentett pixelszámmal áll vissza, Canvas választásnál is. A recept nem tárol művet, lakatot, seedet vagy mentési helyet. A Favorite választás a fejléc Quick export gombjára kerül. Legfeljebb 8 294 400 pixeles egyedi kép azonnal indul, nagyobb kép vagy köteg esetén megmarad a becslés és a jóváhagyó Export gomb. A tárolási kulcs `entropy.studio.exportRecipes.v1`. Érvénytelen recepttár esetén az alkalmazás érintetlenül hagyja az adatot. Nem támogatott formátumnál vagy átlátszóságnál hibát jelez.

## Random pool

A szűrés a világ és a paletta sorsolását érinti, a kézi kiválasztást nem korlátozza. A Random, a palette RND és a Full random közös böngészőbeállítást használ. Az egyedi színlakat a kiválasztott palettából egyedi színösszeállítást eredményezhet. Ha a paraméterlakatok miatt nincs kompatibilis választható világ, az export hibát jelez. A korábbi alapértelmezett sorsolás változatlan. Szűkített listán a kötegbe a kiinduló világ és paletta is bekerülhet.

A megnyitott Export ablak a saját listájával tervez és becsül. A szűkített készlet a manifest és a helyreállítási terv pool mezőjébe kerül. Korábbi tervben a hiányzó mező a korábbi teljes katalógusú sorsolást jelenti. Új receptindításkor a jelenlegi lista érvényes. Hibás vagy hiányzó katalógusazonosító esetén új kijelölés vagy Reset both szükséges.

## Alapbeállítások és méretjelzés

Új vászon és új export esetén az alaparány 16∶9. A mentett vászonbeállítás és az alkalmazott recept továbbra is elsőbbséget kap a saját nézetében. A képszám növelése Full random módot indít. Meglévő SVG, átlátszó háttér vagy 16K előbeállítás megőrzéséhez a program Variations módot választ. A korábban elmentett variációs kötegek módja megmarad.

A tervezett világok száma az összes képre vonatkozik. A méretbecslés legfeljebb hat kódolt mintából készül. A folyamatjelzésben a Last a legutóbbi kép mérete, az Avg a kész képek átlagmérete. A hátralévő képadat becslése az átlag és a hátralévő darabszám szorzata. A kész ZIP tényleges mérete tartalmazza a manifestet is.

## Átlátszóság előnézete

Vektoros műnél a PNG és Background → Transparent beállítás mellett a becsléshez kódolt első PNG kicsinyített másolata jelenik meg sakktáblán. Nagy képnél a becslés mintavételes lehet. A sakktábla csak a felület háttere. A beállítások módosításával a régi minta eltűnik. A bélyegkép dekódolási hibája nem akadályozza az exportot.

## Képkivágás

A Framing alapértéke Recompose. A Crop középről vág, a Fit megtartja a teljes kompozíciót. A Fit sávjai az első palettaszínt vagy az átlátszó hátteret használják. A 21∶9 is elérhető. A vászon képarányát az export megnyitásakor rögzítjük, a recept az új vászonhoz igazodik. A félbehagyott sor a saját forrásarányával folytatódik. Raszteres vágásnál a köztes kép sem lehet nagyobb a 8192 pixeles oldal- és 33,18 MP területhatárnál. Háttérszál nélkül 3,69 MP a határ. Sávos 16K-hoz eltérő aránynál Recompose szükséges.
