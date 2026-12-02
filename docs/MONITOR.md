# Teljesítménymérő

A stúdió aktuális projektjének rögzített példányán ugyanazt a generátort, seedet, palettát és paramétereket futtatja minden mintához. Az alapbeállítás 480 × 320 képponton egy bemelegítő kör, majd három mért kör. Nagyobb előnézethez 960 × 640 és egy, három vagy öt minta választható. A két nagyfelbontású profil egyetlen teljes képet renderel és PNG-re kódol, bemelegítés nélkül.

| Profil | Képméret | Mit tartalmaz egy minta |
|---|---|---|
| Gyors előnézet | 480 × 320 | Vászonfoglalás, kontextus, generátor, szinkronizáló pixelolvasás |
| Nagy előnézet | 960 × 640 | Ugyanaz a munkafolyamat nagyobb vásznon |
| 4K PNG | 3840 × 2160 | Teljes render és PNG-kódolás |
| 8K PNG | 7680 × 4320 | Teljes render és PNG-kódolás |

A 4K és 8K profilt külön kell kiválasztani. A párbeszédablak mutatja egy RGBA képfelület elméleti alsó memóriaigényét. A rajzoló átmeneti felületei, az enkóder és a tömörített PNG további memóriát igényelhetnek. A nagy profilok a mérőszál és az OffscreenCanvas elérhetőségét igénylik.

## Az eredmények olvasása

- A mérőszál indulási ideje tartalmazza a generátorkód betöltését és az első kész jelzésig eltelt időt.
- A vászon inicializálási ideje a vászon és a 2D kontextus létrehozásáig tart. A böngésző késleltethet egyes foglalásokat.
- A rajzolás ideje az algoritmus és az egy képpontos visszaolvasás együtt. Az utóbbi szinkronizálja a késleltetett Canvas-műveleteket. A visszaolvasást előnyben részesítő 2D kontextus mérési beállítás.
- A PNG-kódolás a convertToBlob hívás és az elkészült helyi Blob közötti idő. A teljes minta magában foglalja a vászon létrehozását, a renderelést és az esetleges kódolást. A letöltési felület, a ZIP, a lemezírás és a felület képernyőre kompozitálása ezen kívül esik.
- A CSV a nyers mintákat, a JSON a projektet, a színértékeket, a környezetet, az egyedi időket, a PNG méretét és az összesítést tartalmazza. A p95 a rendezett mintasor nearest-rank percentilise. Kis mintaszámnál ez jellemzően a maximum.
- A WebGL2 jelzés külön, felszabadított kontextus létrehozásából származik. Ez képességpróba. A mérés maga a Canvas 2D API-n fut, a tényleges grafikus driver gyorsítását a böngésző választja.
- A mérőszál megszakításkor azonnal leáll. Sikeres részeredmények esetén letölthetők az addig mért minták. Háttérszál nélküli előnézetnél az aktuális szinkron 2D hívás után, a minták között érvényesül a megszakítás.

Az eredményeket azonos projekt-, profil-, platform- és böngészőbeállításokon érdemes összevetni. A táblázat nem ad állítást fizikai GPU-ról, képernyő-frissítési sebességről vagy memóriafoglalási csúcsról.

## Ellenőrzés

A statisztikai összesítés és CSV-escaping egységtesztje `node --test tests/monitor.test.cjs`. A `python tests/monitor_browser.py` valódi Chromium futtatással ellenőrzi az előnézetet és a 4K/8K PNG-kódolást, a JSON/CSV letöltést, a megszakítást, a főszálas tartalékutat és a nagy render tiltását háttérszál nélkül.
