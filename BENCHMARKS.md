# Mérések

Linux, headless Chromium 158.0.8127.0. Egy-egy minta 2026. december 1-jén, tiszta böngészőprofilban. Az export ideje a felületi indítástól a letöltés átvételéig tart. A CPU-terhelés és az egyéb futó folyamatok eltérést okozhatnak.

| Minta | Eredmény |
|---|---|
| Selyemáram alapbeállítás, 7680 × 4320 PNG | 1,52 s |
| Rezonáns lemez alapbeállítás, 15360 × 8640 sávos PNG | 26,95 s, 44,2 MiB |
| 1000 darab 48 × 32-es PNG és manifest egy ZIP-ben | 1,42 s, fájlnevek és CRC ellenőrizve |
| Radiális szövőszék, Worker Canvas 2D, 3840 × 2160 | 29,0 ms render + 54,7 ms PNG-kódolás |
| Radiális szövőszék, Worker Canvas 2D, 7680 × 4320 | 205,1 ms render + 164,7 ms PNG-kódolás |

Mindegyik az alapértelmezett seedet és palettát használja. A két utolsó sor a beépített teljesítménymérőből származik. Hat GPU-előnézet 18 mintájában a legnagyobb átlagos csatornaeltérés 0,083/255 volt a CPU-referenciához képest. Ez a mérés ANGLE SwiftShader szoftveres WebGL2-t használt.

Reprodukció: CHROMIUM_PATH=/út/a/chromiumhoz python3 scripts/browser-tests.py --large

## Moiré Grid · a széles sávok távolsága

2026. december 3. CPU, a kiadási mezőrenderelő, Node 24.22.3. Képméret 4096 × 128 px, seed 310, sűrűség 12, fekete–fehér lineáris paletta. A teszt oszlopátlagolás után Hann-ablakot használ, és a legerősebb alacsony frekvenciát a kész képpontokból méri. A rövid oldal 2 koordinátaegységet fed le.

| Tengelyek közötti szög | Mért vízszintes sávköz | Elméleti normálirányú hullámhossz |
|---|---:|---:|
| 6° | 51,20 px | 50,95 px |
| 12° | 25,92 px | 25,51 px |
| 20° | 15,88 px | 15,36 px |

Az elméleti érték 64 / (2 × sűrűség × sin(szög/2)) pixel. A rács seedfüggő elfordulása miatt a vízszintes metszet hosszabb lehet ennél. A három próba 5% eltérést enged meg. Futtatás: `node --test --test-name-pattern="Moiré Grid beat" tests/fields.test.cjs`.

## OKLab–sRGB · telítettségi rámpák

2026. december 4. A kiadási konvertert Node alatt 8 bites sRGB kimenettel mértük. Az általános próba 24 árnyalatot vesz 15°-onként, három világossággal (0,25; 0,5; 0,75), mindegyiken 101 kromalépéssel. A telített kék részletes próbája 260° és 268° között 0,1°-onként mér, négy világossággal (0,25; 0,45; 0,5; 0,75), mindegyiken 200 mintával, 0,0025-ös kromalépéssel. A kijelzett színeket OKLab értékre visszaalakítva mérjük.

| Minta | Mintaszám | Legnagyobb szomszédos OKLab-távolság | Legnagyobb világossághiba |
|---|---:|---:|---:|
| Általános rámpa | 7272 | < 0,012 (tesztkorlát) | < 0,0025 (tesztkorlát) |
| Kék tartomány, v40 | 64 800 | 0,006043 | 0,001965 |

A kék tartomány korábbi legnagyobb lépése 0,042821 volt a v39-ben. A Színlabor Chromium-próbája a közeli `#0004fa` és `#0000ff` végpontok közötti öt színpontot is ellenőrzi. Futtatás: `node --test tests/color.test.cjs`.
