# Funkciómátrix

| Terület | Ellenőrzött kiadási képesség | Nyitott specifikációs cél |
|---|---|---|
| Nyelv | Angol kezelőfelület, katalógus, súgószövegek, angol README és visszafelé kompatibilis nézetbeállítások | Futás közbeni nyelvváltás |
| Műhely | 71 verziózott alapkonfigurációval ellenőrzött generátor, 213 preset, 130 paletta, pontos bevitel Enterrel és elvetés Escape-pel, fókuszt megőrző alapérték-visszaállítás mezőnként, kereshető és szűrhető presetböngésző, lakatok megőrzése presetváltáskor, verziózott véletlenforrás 128 referenciamintával, célzott véletlenítés, nagyítás, eltolás, parancskeresés, visszavonás | 100 generátor, 1000 preset, bővebb paramétertípusok |
| Offline build | Két üres célkönyvtárba forrásból épített, bájtazonos egyfájlos kiadás | További operációs rendszerek |
| Renderelés | 46 raszteres és 25 vektoros világ, képből mért Moiré-periódus, 6 WebGL2-előnézet CPU-visszaeséssel, offline telepíthető Chromium/SwiftShader tesztkörnyezet | Fizikai GPU minősítése, több GPU-algoritmus |
| Képexport | PNG, JPEG, WebP, szerkeszthető vektoros SVG, 8K állókép és 16K sávos mező-PNG, reprodukálható ZIP-sorozat 192 MiB-os teljes fájlméretkorláttal | HDR és szélesebb csempézési támogatás |
| Rétegek és gráf | 7 csomóponttípus, típusos bekötés, maszk, tónus, elmosás, 17 keverési mód, rétegsorrend, láthatóság és fedettség, 4K PNG | 150 node-típus, összetettebb effektlánc és külső képforrás |
| Animáció | Numerikus sávok és kulcskockák, 5 átmenet, folytonos interpoláció, lágy hurokzárás, képkockaléptetés, 6–60 FPS, projektmentés, képkockapontos VP8/WebM és PNG-sorozat ZIP-ben | Hangreakció és összetettebb időfüggvények |
| Szín és evolúció | Öt külön zárolható színpont, 130 kereshető paletta, előnézeti hisztogram és fénysűrűségi statisztika, OKLab–sRGB leképezés telített kék rámpák folytonossági próbájával, öt OKLCH-harmónia rögzíthető alapárnyalattal és interaktív színkerékkel, helyi képből történő palettakinyerés, névvel ellátott színminták v2 palettafájlban és v1 import, több szülő, elágazó generációk, három választható képi cél | 250 beépített paletta, változtatható számú gradiensmegálló |
| Tárolás | Helyi automatikus mentés, 4 MiB-os UTF-8 méretkorlátú v2 projektfájl műhelyképpel, gráffal és animációval, szerkesztés megőrzése elhúzódó importnál, WebP-bélyegképes, kereshető és rendezhető galéria javítható sérült címkékkel és gyűjteménynevekkel, közös nagyítású A/B képösszevetéssel, független másolatokkal, átnevezéssel, tartós kedvencekkel, szerkeszthető címkékkel, többes címke- és jelölésszűréssel, másolat nélküli többes gyűjteménytagsággal, 30 percig visszavonható galériatörlés újranyitás után is, munkamenet és fájlmentés automentési hiba esetén, többfüles automentés külön letölthető változatokkal | Gyűjtemények hordozható exportja |
| Mérés | Ismételhető előnézeti mérések és külön 4K/8K PNG-mérés, CSV és JSON | Több platformon mért összehasonlító adatok |

A Színlabor OKLab átmenete, a színenkénti lakatok, a procedurális paletta és a helyi képes import Chromiumban is ellenőrzött.

A scripts/checkpoint.py --verify ZIP külön is ellenőrzi a manifestet, az önálló Git-visszaállítást és a forrásfájlok egyezését. A csomagoló commitból olvas, ellenőrzi a korábbi mentés leszármazását és zárolja a helyi cserét. A 2. és 3. verzión sikeres volt a visszaállítás. Három negatív próba lefedte az újrahashelt módosítást, a hiányzó fájlt és a téves commitot.

A műhely megtartja az előző érvényes automentést. Sérült legfrissebb mentésnél újranyitáskor visszaállítja a korábbi állapotot. A kész HTML moduljaival 48 Node-teszt sikeres, köztük a két írási pont megszakítása és a sérülés utáni újramentés. A Chromiumos újranyitási próba (tests/autosave_browser.py) futtatása még hátravan.

A háttérszálas Canvas 2D előnézet 32 MiB becsült RGBA-kerettel tárolja a kész képeket. Visszavonáskor azonos bemenetnél újrarajzolás nélkül használja a képet. A késve érkező eredményeket eldobja, a kiszorított képek memóriáját felszabadítja. Az 51 Node-teszt, a típusellenőrzés és a lint sikeres; két offline build bájtazonos. A valódi böngészős pixelpróba (tests/preview_cache_browser.py) függőben.
