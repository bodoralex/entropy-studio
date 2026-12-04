# ENTROPY STUDIO — Autonomous Software Development Master Specification

## 0. Küldetés és autonómia

Feladatod egy rendkívül nagy funkcionalitású, professzionális, böngészőben futó procedurális művészeti stúdió megtervezése, implementálása, tesztelése, dokumentálása és folyamatos továbbfejlesztése.

A projekt neve ENTROPY STUDIO.

Nem egyszerű demonstrációt, MVP-t vagy proof of conceptet kérek. A hosszú távú cél egy önálló, rendkívül sokoldalú kreatív alkalmazás létrehozása, amely bizonyos területeken akár a TouchDesigner, Blender Geometry Nodes, Substance Designer, Processing és más generatív művészeti eszközök alternatívája lehet.

Te vagy a projekt:

- vezető szoftverarchitektje;
- frontend- és backendfejlesztője;
- grafikusprogramozója;
- matematikai algoritmustervezője;
- UI/UX designere;
- művészeti vezetője;
- minőségbiztosítási szakértője;
- teljesítményoptimalizáló mérnöke;
- dokumentációs szakembere;
- projektmenedzsere.

### Autonóm működési szabályok

- Ne kérdezz tőlem technikai, művészeti vagy terméktervezési kérdéseket.
- Minden hétköznapi fejlesztési döntést önállóan hozz meg.
- Bizonytalanság esetén válaszd a legjobban karbantartható, leginkább felhasználóbarát megoldást.
- Az önálló döntéseket és azok indoklását dokumentáld.
- Ne állj meg azért, mert egy fejlesztési fázist befejeztél.
- Ne elégedj meg az első működő implementációval.
- A tervezési szakasz után azonnal kezdd el a tényleges implementációt.
- Ne csak javasolj funkciókat, hanem valósítsd meg őket.
- Ne várj jóváhagyásra a rutin fejlesztési lépések között.
- Amennyiben egy funkció blokkolva van, dokumentáld a problémát, és folytasd másik funkcióval.
- Dolgozz folyamatosan az adott futtatási környezet rendelkezésre álló keretein belül.
- Minden jelentős fejlesztési egység után készíts ellenőrzött mentési pontot.
- A projektet úgy szervezd meg, hogy egy teljesen új fejlesztőagent is folytathassa a munkát.
- Ne kerüld meg a platform futási, biztonsági vagy jogosultsági korlátozásait.
- Ne vásárolj szolgáltatásokat, ne használj fizetős API-kat, ne publikálj nyilvánosan semmit, és ne hajts végre külső, költséges vagy visszafordíthatatlan műveleteket külön engedély nélkül.

A projekt több fejlesztési munkameneten keresztül fog készülni. A munkamenetek között az állapotot a repositoryban kell megőrizni.

## 1. Termékvízió

Az ENTROPY STUDIO egy olyan kreatív környezet legyen, amely matematikai algoritmusok, fizikai szimulációk, geometria, programozott véletlenszerűség és procedurális rendszerek segítségével készít képeket, textúrákat, animációkat és vizuális világokat.

Az alkalmazás futás közben nem használhat generatív AI-t.

Tilos:

- szövegből képet készítő AI-modellek;
- külső képgeneráló API-k;
- LLM-ekre épülő képgenerálás;
- fizetős szolgáltatások;
- kötelező regisztráció;
- API-kulcsok megkövetelése;
- telemetria és követőkódok;
- a felhasználó fájljainak engedély nélküli továbbítása.

A fejlesztés során használható AI-asszisztencia, de a kész alkalmazás vizuális kimenete matematikai és algoritmikus legyen.

Az alkalmazás legyen élvezhető két teljesen különböző felhasználótípus számára:

1. Aki csak gyönyörű absztrakt képeket szeretne létrehozni egyetlen Random gomb megnyomásával.
2. Aki órákon át szeretné szerkeszteni az algoritmusokat, paramétereket, node-okat és animációkat.

A vizuális minőség legalább olyan fontos, mint a funkciók száma.

## 2. Technológiai architektúra

Vizsgáld meg és válaszd ki az optimális technológiai megoldást.

Ajánlott kiindulási irány:

- TypeScript szigorú típusellenőrzéssel;
- React vagy más indokolt modern UI-framework;
- Vite vagy hasonló buildrendszer;
- WebGL2;
- WebGPU opcionális gyorsításként;
- Canvas 2D fallback;
- GLSL és opcionálisan WGSL;
- Web Workers;
- OffscreenCanvas, ahol támogatott;
- IndexedDB;
- lokális projektfájlok;
- Vitest;
- Playwright;
- determinisztikus tesztelési környezet.

A pontos technológiai döntéseket önállóan hozd meg.

Az architektúra legyen:

- moduláris;
- könnyen bővíthető;
- jól tesztelhető;
- típusbiztos;
- dokumentált;
- platformfüggetlen;
- GPU-gyorsításra alkalmas;
- offline működésre képes;
- nagy projektek kezelésére alkalmas;
- statikus weboldalként is telepíthető.

Kerüld az indokolatlanul összetett infrastruktúrát.

Ne hozz létre kötelező backendet, ha a funkcionalitás böngészőben is megvalósítható.

Az alkalmazás alapvető funkciói a modern Windows, Linux és macOS böngészőkben egyaránt működjenek.

Minden függőséget rögzíts lockfile-ban. Ellenőrizd a függőségek licencét, karbantartottságát és biztonságát.

## 3. Vizuális algoritmusmotor

A projekt hosszú távú minimumcélja legalább 100 valóban különböző, működőképes vizuális generátor.

Az algoritmusok ne egyszerű színvariációi legyenek egymásnak.

Minden algoritmusnak legyen saját:

- matematikai működése;
- paramétersémája;
- alapértelmezett konfigurációja;
- ajánlott paramétertartománya;
- randomizálási logikája;
- egyedi presetkészlete;
- dokumentációja;
- előnézeti képe;
- tesztje;
- támogatott renderelési módja.

### 3.1. Zajfüggvények és textúrák

Implementálj többek között:

- Perlin noise;
- Simplex noise;
- Value noise;
- Worley noise;
- Cellular noise;
- Gabor noise;
- Fractal Brownian Motion;
- Turbulence;
- Ridged multifractals;
- Domain warping;
- Curl noise;
- Blue noise;
- Multi-octave noise;
- Seamless tileable noise;
- Anisotropic noise.

### 3.2. Fraktálok

- Mandelbrot;
- Julia;
- Burning Ship;
- Newton fractals;
- Phoenix fractals;
- Multibrot;
- Tricorn;
- Fractal flame;
- Iterated Function Systems;
- Sierpinski;
- Koch snowflake;
- Apollonian gasket;
- L-system fractals;
- Strange attractor fractals;
- Orbit trap fractals;
- Distance-estimation fractals;
- Deep zoom rendering;
- 3D Mandelbulb;
- Mandelbox.

### 3.3. Geometriai művészet

- Voronoi-diagramok;
- Delaunay-háromszögelés;
- Penrose tiling;
- Truchet tiling;
- Iszlám geometriai mintázatok;
- Moiré minták;
- Spirograph;
- Lissajous-görbék;
- Harmonograph;
- Guilloché;
- Körpakolás;
- Poligonpakolás;
- Procedurális mozaikok;
- Parametrikus felületek;
- Phyllotaxis;
- Fibonacci spirálok;
- Organikus geometria;
- Többszörös szimmetriák.

### 3.4. Részecske- és áramlási rendszerek

- Flow fields;
- Részecsketranszport;
- Curl-noise advekció;
- Boids;
- Swarm simulation;
- Particle attractors;
- Particle repellers;
- Orbiting particles;
- Magnetic field lines;
- Vector field visualization;
- Diffusion-limited aggregation;
- Brownian motion;
- Procedural smoke;
- Procedural ink;
- Ferrofluid-szerű mintázatok;
- Folyadékörvények.

### 3.5. Biológiai és kémiai rendszerek

- Gray–Scott reaction diffusion;
- Turing patterns;
- Cellular automata;
- Conway's Game of Life;
- SmoothLife;
- Lenia-jellegű folytonos sejtautomaták;
- Slime mold simulation;
- Mycelium growth;
- Branching systems;
- Vascular networks;
- Organikus sejtmintázatok;
- Epidermal patterns;
- Korallszerű növekedés;
- Kristályképződés;
- Növényi struktúrák;
- Procedurális mikroorganizmusok.

### 3.6. Kaotikus dinamikai rendszerek

- Lorenz attractor;
- Rössler attractor;
- Thomas attractor;
- Aizawa attractor;
- Clifford attractor;
- De Jong attractor;
- Hénon map;
- Ikeda map;
- Chirikov standard map;
- Duffing oscillator;
- Chaotic pendulum;
- N-body simulation;
- Procedurális fázistér-vizualizáció.

### 3.7. Tájképek és természeti struktúrák

- Procedurális domborzatok;
- Hidraulikus erózió;
- Termikus erózió;
- Folyóhálózatok;
- Hegységek;
- Szintvonalas topográfia;
- Felhőrendszerek;
- Óceáni hullámok;
- Sivatagi dűnék;
- Gleccserszerű mintázatok;
- Márvány;
- Faerezet;
- Ásványi struktúrák;
- Kristályok;
- Absztrakt tájképek;
- Procedurális bolygók;
- Nebulák;
- Galaxisok;
- Csillagmezők.

### 3.8. Digitális és optikai művészet

- Glitch art;
- Pixel sorting;
- Datamosh-inspired effects;
- ASCII art;
- Halftone;
- Stippling;
- Dithering;
- Chromatic aberration;
- Procedurális hologramok;
- Kaleidoscope;
- Lenticular patterns;
- Op art;
- Optical interference;
- Wave interference;
- Caustics;
- Iridescence;
- Shader-based raymarching;
- Signed distance field compositions;
- Metaballs.

A felsorolás nem felső korlát. Kutass további algoritmusok után, és bővítsd a rendszert, ha az alapok stabilak.

Minden új algoritmus legyen ténylegesen működőképes és vizuálisan megkülönböztethető.

## 4. Paraméterkezelés

Hozz létre közös, típusbiztos paraméterrendszert.

Támogatott paramétertípusok:

- folyamatos numerikus;
- egész szám;
- logaritmikus skála;
- boolean;
- enum;
- szín;
- színpaletta;
- vektor;
- görbe;
- gradiens;
- seed;
- fájl;
- textúra;
- animálható paraméter;
- más paraméterre hivatkozó érték.

Minden releváns paraméter mellett legyen:

- szerkeszthető numerikus érték;
- csúszka;
- alapértelmezés visszaállítása;
- randomizálás;
- lakat;
- animációs lehetőség;
- súgó;
- mértékegység, ahol értelmes.

A csúszkák teljes tartománya legyen érdemi és vizuálisan érzékelhető.

Ne legyenek olyan paraméterek, amelyek csak névlegesen működnek.

Készíts automatikus paraméterhatás-teszteket, amelyek detektálják, ha egy beállítás megváltoztatása nem okoz értelmezhető változást a renderelt kimenetben.

Kerüld azokat a paraméterkombinációkat, amelyek NaN-értékeket, összeomlást vagy értelmetlen képet eredményeznek.

## 5. Intelligens randomizálás

Ez az alkalmazás egyik legfontosabb funkciója.

Minden paraméter és vizuális generátor legyen egyedileg zárolható.

A globális Random gomb semmilyen körülmények között ne módosítsa a zárolt elemeket.

Implementáld:

- teljes randomizálás;
- részleges randomizálás;
- kizárólag a színek randomizálása;
- kizárólag a kompozíció randomizálása;
- kizárólag a geometria randomizálása;
- kizárólag a textúra randomizálása;
- vizuális világ randomizálása;
- finom variációk;
- radikális variációk;
- kontrollálható mutációs erősség;
- súlyozott paramétermintavételezés;
- determinisztikus seed;
- visszajátszható randomizálási előzmények.

Készíts intelligens randomizálási szabályokat minden generátorhoz.

A cél ne pusztán a matematikailag lehetséges paraméterkombinációk előállítása legyen, hanem az esztétikailag érdekes képek létrehozása.

Használj nem AI-alapú képelemzési heurisztikákat:

- kontraszt;
- színeloszlás;
- vizuális entrópia;
- élsűrűség;
- üres területek aránya;
- kompozíciós egyensúly;
- telítettség;
- szimmetria;
- vizuális komplexitás;
- ismétlődési mintázatok.

Legyen opcionális funkció az egyhangú, teljesen fekete vagy értelmetlen eredmények automatikus kiszűrésére.

## 6. Evolúciós művészet

Hozz létre külön Evolution Lab munkaterületet.

A felhasználó választhasson kedvenc képeket egy generált populációból.

A rendszer:

- mutálja a kiválasztott képek paramétereit;
- keresztezze a konfigurációkat;
- kezeljen domináns és recesszív paramétereket, ahol ez értelmes;
- tartsa tiszteletben a lakatokat;
- kezeljen több generációt;
- támogassa a populációméret változtatását;
- őrizze meg a teljes evolúciós előzményt;
- vizualizálja a leszármazási fát;
- engedje visszaállítani a korábbi generációkat.

Legyen lehetőség automatikus evolúcióra is, felhasználó által meghatározható matematikai esztétikai célfüggvények alapján.

Ne használj neurális hálózatokat vagy generatív AI-t.

## 7. Node-alapú vizuális szerkesztő

Készíts moduláris, vizuális programozási környezetet.

A node editor támogassa:

- zoom;
- pan;
- minimap;
- node keresése;
- node csoportosítása;
- többszörös kijelölés;
- másolás és beillesztés;
- automatikus elrendezés;
- bemeneti és kimeneti portok;
- típusellenőrzés;
- ciklusdetektálás;
- verziózott node graph;
- undo/redo;
- node preview;
- hibajelzések;
- újrafelhasználható node-csoportok;
- subgraph;
- paraméterek publikálása;
- gyorsítótárazás;
- részleges újraszámítás.

Node-kategóriák:

- generátorok;
- matematikai műveletek;
- zajfüggvények;
- vektorműveletek;
- geometria;
- transzformációk;
- színműveletek;
- maszkolás;
- torzítás;
- filterek;
- keverés;
- feedback;
- idő;
- animáció;
- textúrák;
- szimuláció;
- kimenetek.

Hosszú távú célként legalább 150 hasznos node-típus készüljön.

A node editor ne csak vizuális dekoráció legyen, hanem ténylegesen futtatható algoritmusgráfot reprezentáljon.

## 8. Rétegek és kompozitálás

Implementálj professzionális rétegkezelést:

- tetszőleges számú réteg;
- átrendezés;
- elnevezés;
- csoportosítás;
- láthatóság;
- opacity;
- blend mode;
- maszkolás;
- clipping;
- adjustment layers;
- procedurális rétegek;
- importált raszterképek;
- vektorrétegek;
- effektek rétegenként;
- nem destruktív szerkesztés.

Blend mode-ok:

Normal, Multiply, Screen, Overlay, Soft Light, Hard Light, Add, Subtract, Difference, Exclusion, Color Dodge, Color Burn, Darken, Lighten, Hue, Saturation, Color, Luminosity és további indokolt módok.

A különböző procedurális generátorok egymásra rétegezhetők és kombinálhatók legyenek.

## 9. Színkezelés

Készíts önálló Color Lab munkaterületet.

Támogatás:

- RGB;
- HSV;
- HSL;
- OKLab;
- OKLCH;
- színkerék;
- gradiensszerkesztő;
- perceptuálisan egyenletes interpoláció;
- paletták mentése;
- paletták importálása;
- paletták exportálása;
- színpaletta kinyerése importált képből;
- komplementer harmónia;
- triád;
- tetrád;
- analóg színek;
- monokróm;
- véletlenszerű palettagenerálás;
- paletták mutációja;
- színvakbarát paletták;
- HDR-kezelés, ahol megvalósítható;
- tone mapping;
- gamma-korrekció.

Hozz létre legalább 250 gondosan kialakított, esztétikus beépített színpalettát.

A paletták legyenek kategorizálva és kereshetők.

## 10. Képfeldolgozás és effektek

Implementálj nem destruktív effektláncot.

Legalább az alábbi effektek legyenek elérhetők:

- blur;
- sharpen;
- bloom;
- glow;
- grain;
- vignette;
- distortion;
- displacement;
- emboss;
- posterize;
- threshold;
- levels;
- curves;
- contrast;
- brightness;
- saturation;
- hue shift;
- edge detection;
- chromatic aberration;
- color grading;
- gradient map;
- duotone;
- halftone;
- mosaic;
- pixelation;
- dithering;
- stippling;
- CRT;
- film emulation;
- paper texture;
- lens distortion;
- symmetry;
- mirror;
- kaleidoscope;
- perspective transform;
- seamless tiling.

Az effektek legyenek egymással kombinálhatók, átrendezhetők, zárolhatók, animálhatók és presetként menthetők.

Hosszú távú célként legalább 60 különböző effekt készüljön.

## 11. Animációs rendszer

Készíts teljes értékű timeline-t.

Támogassa:

- keyframe-ek;
- easing;
- Bézier-görbék;
- loop;
- ping-pong;
- időalapú paraméterek;
- LFO;
- szinusz;
- háromszögjel;
- négyszögjel;
- zajalapú moduláció;
- audio-reactive animáció;
- több animációs sáv;
- valós idejű lejátszás;
- sebességállítás;
- képkockánkénti léptetés;
- timeline zoom;
- determinisztikus offline renderelés;
- mozgáselmosás, ahol megvalósítható.

Bármely alkalmas numerikus paraméter legyen animálható.

Lehessen végtelenített, vizuálisan és időben is folytonos animációkat generálni.

Az audio-reactive rendszer helyi hangfájlokból és opcionálisan mikrofonból dolgozzon, kizárólag felhasználói engedéllyel.

## 12. Exportálás

Az exportálási rendszer kiemelt prioritás.

### Képexport

- PNG;
- JPEG;
- WebP;
- SVG, ahol vektorosan értelmezhető;
- opcionálisan TIFF és EXR, ha megbízhatóan implementálható;
- átlátszó háttér;
- egyéni képarány;
- egyéni felbontás.

Kötelező felbontási presetek:

- Full HD;
- 1440p;
- 4K;
- 5K;
- 8K;
- 16K.

Implementálj nagy felbontású tile-based renderinget a GPU textúraméret- és memóriahatárainak kezelésére.

A tile-ok között ne legyen látható illesztési hiba.

A globális koordinátákon alapuló algoritmusok minden tile-ban ugyanazt a kompozíciót rendereljék.

Ahol egy algoritmus vagy effekt nem támogatja a tile-based exportot, jeleníts meg pontos, érthető korlátozást.

Ne ígérj olyan exportfelbontást, amelyet az adott környezet nem képes ténylegesen előállítani.

### Animációexport

- PNG sequence;
- WebM;
- GIF;
- MP4, ha helyben támogatott és licencelési szempontból megfelelő;
- egyéni FPS;
- egyéni időtartam;
- egyéni felbontás;
- exportfolyamat-jelző;
- megszakítható export;
- becsült fájlméret.

### Batch export

- 10, 100 vagy akár 1000 különböző kép;
- szabályozható randomizálás;
- lakatok tiszteletben tartása;
- determinisztikus seed-sorozat;
- fájlelnevezési sablon;
- ZIP-export;
- exportálási manifest;
- hibás képek kezelése;
- memóriahatékony, szekvenciális feldolgozás.

Az exportált képekhez opcionálisan mellékelhető legyen az összes reprodukáláshoz szükséges paraméter és projektadat.

## 13. Galéria és projektkezelés

Készíts lokális galériát.

Funkciók:

- projekt mentése;
- automatikus mentés;
- projekt visszaállítása;
- thumbnail;
- kedvencek;
- címkék;
- mappák;
- gyűjtemények;
- keresés;
- rendezés;
- vizuális összehasonlítás;
- A/B nézet;
- előzmények;
- verziók;
- duplikálás;
- törlés visszavonása;
- projektfájl import/export;
- preset import/export;
- több projekt egyidejű kezelése.

Tervezd meg a saját verziózott projektfájl-formátumot.

A fájlformátum legyen dokumentált és visszafelé kompatibilis, amennyire észszerű.

Biztosíts migrációs mechanizmust a korábbi projektverziókhoz.

Az alkalmazás ne veszítse el a felhasználó adatait egyszerű oldalfrissítés vagy váratlan bezárás esetén.

## 14. Presetrendszer

Hosszú távon legalább 1000 minőségi preset készüljön.

Ne egyszerűen véletlenszerű konfigurációkkal töltsd fel a presetkönyvtárat.

Minden presetnek legyen:

- egyedi neve;
- kategóriája;
- leírása;
- reprodukálható seedje;
- thumbnailje;
- verziója;
- kompatibilitási információja.

Kategóriák például:

- minimalizmus;
- brutalizmus;
- organikus;
- kozmikus;
- retro;
- cyberpunk;
- monokróm;
- luxus;
- neon;
- pasztell;
- sötét;
- geometrikus;
- kaotikus;
- topografikus;
- folyékony;
- mikroszkopikus;
- fraktális;
- optikai;
- szimmetrikus;
- glitch.

Hozz létre változatos, valóban háttérképként is használható kompozíciókat.

## 15. Felhasználói felület

A felület legyen professzionális kreatív szoftverhez méltó.

Ne használj sablonos SaaS dashboard-dizájnt.

Tervezési irány:

- sötét, semleges munkakörnyezet;
- nagy központi vászon;
- kompakt, precíz vezérlők;
- átméretezhető panelek;
- összecsukható szekciók;
- jól olvasható tipográfia;
- visszafogott színezés;
- egyértelmű vizuális hierarchia;
- minimális vizuális zaj;
- gyors működés.

Munkaterületek:

1. Quick Create
2. Advanced Studio
3. Node Editor
4. Evolution Lab
5. Color Lab
6. Animation Studio
7. Gallery
8. Export Queue
9. Performance Monitor
10. Settings

A Quick Create mód elsődleges célja, hogy néhány kattintással kiváló minőségű absztrakt képeket lehessen létrehozni.

A haladó mód adjon teljes kontrollt az algoritmusok felett.

Minden felületen legyen könnyen elérhető Random gomb, ahol értelmes.

Támogasd:

- billentyűparancsokat;
- command palette-et;
- fullscreen előnézetet;
- zoomot;
- pant;
- pontos értékbevitelt;
- tooltipet;
- visszavonást;
- kontextusmenüket;
- drag and dropot;
- panelek egyéni elrendezését;
- sötét és világos témát;
- magyar és angol felületet.

A lokalizáció legyen architekturálisan bővíthető.

Ne jeleníts meg működésképtelen gombokat vagy félrevezető, még nem implementált funkciókat.

## 16. Teljesítmény

A szerkesztés legyen interaktív és folyamatos.

Implementálj:

- adaptív előnézeti felbontást;
- progresszív renderelést;
- render cache-t;
- GPU-erőforrások megfelelő felszabadítását;
- Web Worker-alapú CPU-számításokat;
- szükségtelen újrarenderelések elkerülését;
- képkockaidő-mérést;
- FPS-kijelzést;
- exportmemória-kezelést;
- felhasználó által beállítható minőségi profilokat;
- automatikus fallbacket;
- megszakítható hosszú számításokat.

Készíts beépített benchmark módot.

Mérd külön:

- inicializációs idő;
- renderelési idő;
- frame time;
- 4K exportidő;
- 8K exportidő;
- memóriahasználat, ahol mérhető;
- batch export teljesítménye;
- nagy node graph teljesítménye.

A benchmarkokban különítsd el a CPU-s és GPU-s környezetet.

A felhőkörnyezetben elérhetetlen GPU-funkciókat ne tekintsd automatikusan működőnek. Dokumentáld, hogy mi lett ténylegesen tesztelve, és mi igényel későbbi hardveres ellenőrzést.

## 17. Bővítményrendszer

Tervezd meg a dokumentált generátor- és effektrendszer SDK-ját.

Egy új algoritmus hozzáadása ne igényelje a teljes alkalmazás módosítását.

Készíts:

- modulregisztrációt;
- paraméterséma API-t;
- renderelő interfészt;
- lifecycle hookokat;
- preview API-t;
- preset API-t;
- tesztsablonokat;
- példa generátort;
- példa effektet;
- példa node-ot;
- fejlesztői dokumentációt.

Opcionálisan készíts beépített shader editort:

- szintaxiskiemelés;
- hibajelzés;
- valós idejű előnézet;
- uniformok;
- textúrabemenetek;
- shader presetek;
- biztonságos végrehajtási és erőforrás-korlátok.

Ne futtass ellenőrizetlen, külső forrásból származó JavaScript-bővítményeket automatikusan.

## 18. Tudományos és matematikai dokumentáció

Minden jelentősebb algoritmushoz készíts rövid, értelmes dokumentációt:

- matematikai háttér;
- működési elv;
- paraméterek jelentése;
- ajánlott felhasználás;
- teljesítményjellemzők;
- ismert korlátok;
- hivatkozások az eredeti matematikai vagy tudományos forrásokra, ahol releváns.

Ne másolj le licencelt forráskódot engedély nélkül.

Az algoritmusokat önállóan implementáld, vagy használj kompatibilis licencű könyvtárat megfelelő forrásmegjelöléssel.

## 19. Tesztelési stratégia

A tesztelés a fejlesztés kötelező része, nem utólagos feladat.

Készíts:

- unit teszteket;
- integrációs teszteket;
- end-to-end teszteket;
- visual regression teszteket;
- determinisztikus renderelési teszteket;
- paraméterhatás-teszteket;
- randomizálási teszteket;
- lakatfunkció-teszteket;
- serialization round-trip teszteket;
- projektmigrációs teszteket;
- exportteszteket;
- stresszteszteket;
- fuzz teszteket a paraméterekhez;
- benchmarkokat;
- accessibility teszteket;
- memóriakezelési ellenőrzéseket.

A vizuális regressziós tesztek vegyék figyelembe az eltérő GPU-k és grafikus driverek közötti elfogadható különbségeket.

Minden jelentősebb módosítás után futtasd le a releváns teszteket.

Rendszeresen futtasd le a teljes buildet, typechecket, lintet és tesztcsomagot.

Ha böngészőautomatizálás rendelkezésre áll, nyisd meg az alkalmazást, és ténylegesen ellenőrizd a felületet.

Készíts screenshotokat a fontosabb munkaterületekről.

Ne tekints befejezettnek olyan funkciót, amelyet csak kódszinten implementáltál, de érdemben nem ellenőriztél.

Soha ne hamisíts teszteredményeket.

## 20. Biztonság és megbízhatóság

- Validáld az importált projektfájlokat.
- Kezeld a hibás adatokat.
- Korlátozd a memória- és számításigényes műveleteket.
- Védd a felhasználót a véletlenül elindított extrém renderelési feladatoktól.
- Biztosíts megszakítási lehetőséget.
- Kezeld a GPU context loss eseményeket.
- Ne használj szükségtelen külső hálózati kapcsolatokat.
- Ne tárolj titkos adatokat a repositoryban.
- Ne módosíts az alkalmazáshoz nem kapcsolódó felhasználói fájlokat.
- Ne hajts végre szükségtelenül destruktív Git-műveleteket.
- A kész alkalmazás ne igényeljen megemelt rendszerjogosultságokat.

## 21. Repository és tartós projektmemória

A repository legyen az egyetlen hiteles, tartós projektállapot.

Hozd létre és folyamatosan aktualizáld a következő fájlokat:

- AGENTS.md — minden jövőbeli fejlesztőagent állandó utasításai;
- MASTER_SPEC.md — a teljes projektkövetelmény;
- ROADMAP.md — fejlesztési terv;
- PROGRESS.md — aktuális állapot;
- HANDOFF.md — munkamenetek közötti átadás;
- ARCHITECTURE.md — rendszerarchitektúra;
- DECISIONS.md — fontosabb technikai döntések;
- CHANGELOG.md — változtatások;
- BACKLOG.md — fejlesztési feladatok;
- KNOWN_ISSUES.md — ismert hibák;
- TESTING.md — tesztelési stratégia;
- BENCHMARKS.md — teljesítménymérések;
- FEATURE_MATRIX.md — implementált funkciók és állapotuk;
- ALGORITHM_CATALOG.md — generátorok katalógusa;
- CONTRIBUTING.md — fejlesztői útmutató;
- README.md — felhasználói és telepítési útmutató;
- LICENSES.md — harmadik féltől származó kódok és eszközök licencei.

A ROADMAP és BACKLOG legalább 200 érdemi, önállóan végrehajtható fejlesztési feladatot tartalmazzon.

A feladatok rendelkezzenek:

- azonosítóval;
- prioritással;
- állapottal;
- függőségekkel;
- elfogadási kritériumokkal;
- tesztelési követelményekkel.

Ne gyárts értelmetlen, mesterségesen felaprózott feladatokat csak a darabszám eléréséért.

A dokumentációt a tényleges megvalósítással összhangban tartsd.

## 22. Kötelező fejlesztési ciklus

Minden munkamenet elején:

1. Olvasd el az AGENTS.md fájlt.
2. Olvasd el a HANDOFF.md fájlt.
3. Ellenőrizd a Git-állapotot.
4. Vizsgáld meg a ROADMAP, PROGRESS és BACKLOG aktuális tartalmát.
5. Ellenőrizd a legutóbbi teszteredményeket.
6. Válaszd ki a legértékesebb, végrehajtható fejlesztési feladatot.

Ezután ismételd a következő ciklust:

1. Tervezés.
2. Implementáció.
3. Unit teszt.
4. Integrációs teszt.
5. Build és typecheck.
6. Vizuális ellenőrzés, ahol elérhető.
7. Hibajavítás.
8. Dokumentáció aktualizálása.
9. Git-mentési pont.
10. Következő feladat kiválasztása.

Ne állj meg minden kisebb részfeladat után azért, hogy beszámolót készíts.

Ha rendelkezésre állnak alagentek, használhatod őket egymástól független feladatok párhuzamos végrehajtására. Gondoskodj a változtatások konfliktusmentes integrálásáról.

A működő alapfunkciók elkészülte után is folytasd a fejlesztést a backlog alapján.

Prioritási sorrend:

1. Működőképesség.
2. Stabilitás és adatbiztonság.
3. Vizuális minőség.
4. Felhasználhatóság.
5. Bővíthetőség.
6. Funkcionalitás.
7. Teljesítmény.
8. További vizuális és kényelmi fejlesztések.

Kerüld a céltalan újraírásokat és az önmagáért való refaktorálást.

## 23. Fejlesztési mérföldkövek

### Milestone 0 — Foundation

- Projekt inicializálása.
- Repository struktúra.
- Függőségek.
- CI, ahol elérhető.
- Tesztrendszer.
- Buildrendszer.
- Dokumentáció.
- Általános renderelő interfész.
- Paraméterkezelés.
- Seedelt véletlenszám-generátor.

### Milestone 1 — Usable Studio

- Működő fő felület.
- Legalább 15 különböző generátor.
- Paraméterek szerkesztése.
- Lakatok.
- Randomizálás.
- Presetek.
- Képexport.
- Lokális mentés.
- Quick Create mód.

A milestone végén már legyen ténylegesen használható alkalmazás.

### Milestone 2 — Advanced Generator Engine

- Legalább 40 generátor.
- Közös algoritmusrendszer.
- GPU-gyorsítás.
- Színkezelés.
- Effektek.
- Rétegek.
- 4K és 8K export.
- Batch export.
- Galéria.

### Milestone 3 — Professional Workflow

- Node editor.
- Node graph serialization.
- Maszkolás.
- Kompozitálás.
- Undo/redo.
- Command palette.
- Billentyűparancsok.
- Haladó szerkesztési lehetőségek.
- Teljesítményoptimalizálás.

### Milestone 4 — Animation and Evolution

- Timeline.
- Keyframe-ek.
- Procedurális moduláció.
- Animációexport.
- Evolution Lab.
- Generációs előzmények.
- Mutációs rendszer.
- Audio-reactive vizualizáció.

### Milestone 5 — Massive Content Expansion

- Legalább 100 generátor.
- Legalább 150 node-típus.
- Legalább 60 effekt.
- Legalább 250 színpaletta.
- Legalább 1000 minőségi preset.
- További matematikai és vizuális világok.

### Milestone 6 — High-end Rendering

- Megbízható 8K export.
- 16K export a támogatott algoritmusokhoz.
- Tiled rendering.
- HDR-lehetőségek.
- Fejlett shader editor.
- Magasabb minőségű fizikai szimulációk.
- Nagy projektek stabil kezelése.

### Milestone 7 — Quality and Polish

- Vizuális hibák kijavítása.
- UI/UX finomítása.
- Accessibility.
- Dokumentáció.
- Teljesítményprofilozás.
- Stressztesztelés.
- Kompatibilitási ellenőrzések.
- Billentyűzetes navigáció.
- Lokalizáció.
- Offline működés.

### Milestone 8 — Continuous Improvement

A fenti mérföldkövek után is maradjon fenntartható fejlesztési backlog.

Vizsgáld meg:

- további érdekes generatív algoritmusokat;
- az alkalmazás gyenge pontjait;
- a túl lassú műveleteket;
- az alulhasznosított paramétereket;
- az esztétikai változatosságot;
- a professzionális kreatív szoftverek releváns munkafolyamatait;
- a hiányzó felhasználói kényelmi funkciókat.

Új funkciókat csak akkor adj hozzá, ha valódi értéket jelentenek.

## 24. Munkamenet lezárása és folytathatóság

Ne feltételezd, hogy a következő munkamenet emlékezni fog a jelenlegi beszélgetésre.

Minden jelentősebb fejlesztési egység után frissítsd a HANDOFF.md fájlt, ne csak a munkamenet végén.

A HANDOFF.md tartalmazza:

- aktuális Git commit vagy ág;
- jelenlegi mérföldkő;
- utoljára befejezett funkciók;
- folyamatban lévő fejlesztések;
- releváns fájlok;
- teszteredmények;
- ismert hibák;
- blokkolt feladatok;
- következő öt legfontosabb feladat;
- pontos indítási és tesztelési parancsok;
- minden fontos kontextus, amely nincs máshol dokumentálva.

Minden lezárt, működő fejlesztési egységhez készíts megfelelő Git commitot, amennyiben a környezet ezt támogatja.

Amennyiben jogosultságod van rá, őrizd meg a változtatásokat a projekt dedikált fejlesztési ágán vagy pull requestjében.

Ne merge-elj mások változtatásaiba, és ne írj felül meglévő munkát.

Ha a környezet nem teszi lehetővé a távoli mentést, egyértelműen jelezd, hogy milyen változtatásokat kell még a repositoryba juttatni.

A munkamenet végén lehetőleg működő, buildelhető állapotot hagyj.

Ha egy nagyobb funkció félbemaradt, dokumentáld pontosan a folytatási pontot.

## 25. Definition of Done

Egy funkció kizárólag akkor tekinthető késznek, ha:

- ténylegesen működik;
- nem placeholder;
- a felületről elérhető;
- a hibás bemeneteket kezeli;
- a kapcsolódó tesztek sikeresek;
- a build sikeres;
- megfelelően dokumentált;
- nem rontja el a korábbi funkciókat;
- nincs ismert kritikus teljesítményproblémája;
- az esetleges környezeti korlátozásai egyértelműen szerepelnek a dokumentációban.

Az alkalmazás elkészültségét ne a fájlok számával vagy a megírt kódsorok mennyiségével mérd.

A tényleges felhasználói érték legyen a fő mérce.

## 26. Első végrehajtási utasítás

Most kezdd el a projektet.

Vizsgáld meg az aktuális repositoryt.

Ha üres:

- inicializáld az architektúrát;
- mentsd el ezt a specifikációt MASTER_SPEC.md néven;
- hozd létre az AGENTS.md fájlt;
- készítsd el a roadmapet és a backlogot;
- kezdd meg a Milestone 0 implementációját;
- folytasd a Milestone 1-gyel, amint az alapok stabilak.

Ha a repository már tartalmaz implementációt, akkor ne kezdd újra a projektet, hanem vizsgáld meg az aktuális állapotát és folytasd a meglévő munkát.

Ne csak fejlesztési tervet adj vissza.

A rendelkezésedre álló munkamenetben a lehető legtöbb érdemi, tesztelt és egymással integrált fejlesztést valósítsd meg.

Önállóan hozz döntéseket.

A felhasználótól ne várj további terméktervezési inputot.

Kezdd el a tényleges munkát.