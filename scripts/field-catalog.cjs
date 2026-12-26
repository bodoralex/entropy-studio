/* Regenerate the contact sheet and parameter reference from the actual renderer. */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
require('../src/boot.js');
require('../src/fields.js');
require('../src/model.js');
function crc32(data) {
  let n=-1;
  for(const byte of data){n^=byte;for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;}
  return (n^-1)>>>0;
}
function chunk(type,bytes){
  const payload=Buffer.concat([Buffer.from(type),bytes]),out=Buffer.alloc(payload.length+8);
  out.writeUInt32BE(bytes.length,0);payload.copy(out,4);out.writeUInt32BE(crc32(payload),out.length-4);return out;
}
function png(width,height,rgba){
  const head=Buffer.alloc(13);head.writeUInt32BE(width);head.writeUInt32BE(height,4);head[8]=8;head[9]=6;
  const rows=Buffer.alloc((width*4+1)*height);
  for(let i=0;i<height;i++)rows.set(rgba.subarray(i*width*4,(i+1)*width*4),i*(width*4+1)+1);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
const docs=path.resolve(__dirname,'../docs'),thumbs=path.join(docs,'field-previews');
fs.mkdirSync(thumbs,{recursive:true});
const palette=['#13162c','#353650','#8a4562','#e67f65','#ffe0ab'];
const costs={'gray-scott':'16 koncentrációérték bikubikus interpolációja','glass-cells':'9 szomszéd','gabor-weave':'9 hullámmag','mandelbrot-coast':'legfeljebb 58 iteráció','julia-filaments':'legfeljebb 46 iteráció','inversion-garden':'2–9 hajtás','quasicrystal':'3–11 hullám','moire-grid':'hat koszinusz','orbit-trap':'legfeljebb 36 komplex iteráció'};
Object.assign(costs,{
  'synthwave-outrun':'két gerincprofil, napmaszk vagy talajvetület és soronként metszett pálmapoligonok',
  'rossler-coil':'felbontásfüggő pályasűrűség, legfeljebb 16 millió cella',
  'henon-fold':'felbontásfüggő pályasűrűség, legfeljebb 16 millió cella',
  'ikeda-knot':'felbontásfüggő pályasűrűség, legfeljebb 16 millió cella',
  'dejong-smoke':'felbontásfüggő pályasűrűség, legfeljebb 16 millió cella',
  'turing-activator':'mintavétel 128²-es szimulációrácsból',
  'brusselator-cells':'mintavétel 128²-es szimulációrácsból',
  'excitable-waves':'mintavétel 128²-es szimulációrácsból',
  'snowflake-front':'mintavétel 128²-es hexagonális növekedési rácsból',
  'dendritic-front':'mintavétel 128²-es négyirányú növekedési rácsból',
  'faceted-nucleation':'kilenc szomszédos mag anizotrop távolsága',
  'airy-aperture':'interpoláció 2048 tagú intenzitástáblából',
  'talbot-grating':'hat térfrekvencia',
  'mycelial-flow':'folytonos részecskeívek, legfeljebb 16 millió sűrűségcella',
  'cell-membranes':'kilenc sejtközéppont mezője',
});
Object.assign(costs,{'newton-basins':'legfeljebb 40 Newton-lépés','burning-ship':'legfeljebb 72 iteráció'});
const limits={
  'newton-basins':'A három köbgyök befogási tartománya. A pólus és a lépéshatáron belül nem konvergáló pont sötét.',
  'burning-ship':'A komplex komponensek abszolútértéke utáni négyzetes iteráció. A lépéshatáron belül nem kilépő pontok sötétek.',
  'synthwave-outrun':'A nap és a horizont a képhez igazodik. Két zajprofil adja a hegygerinceket. A talajsík perspektivikus távolságából számolt vonalak a horizontnál elhalványulnak. A pálmák fogazott levélpoligonok, a teljes kompozíció globális koordinátákon, PNG-sávonként is kirajzolható.',
  'rossler-coil':'Euler-integrálás 0,035-ös időlépéssel, ferde síkvetület. Az első 800 állapot kimarad. Az egymást követő pályapontokat folytonos ívként mintavételezzük.',
  'henon-fold':'48 eltolt vetület és 76 000 alapminta. A hajtási együttható a vetületet és a pályacsaládot is befolyásolja.',
  'ikeda-knot':'A nyaláb fázisa kismértékben változik. A távoli medencébe kilépő pálya új kezdőpontról folytatódik.',
  'dejong-smoke':'A folyamat a teljes render előtt nyolc paraméterkombinációig ellenőrzi a pálya lefedését, majd szükség esetén rögzített tartalék leképezést használ.',
  'turing-activator':'Periodikus rács, lokális köbös aktiváció, öt szomszédpontos diffúzió. A képnagyítás interpolációt használ.',
  'brusselator-cells':'Periodikus rács, két eltérő diffúziós együttható és U²V autokatalízis. A koncentráció korlátozott tartományon belül marad.',
  'excitable-waves':'Periodikus rács. A magokból kiinduló gyors gerjesztés mellett lassú regeneráció fut. A kiválasztott időpont statikus állapot.',
  'snowflake-front':'Rácsmodell hat szomszéddal, egy rögzített központi maggal. A maghoz kapcsolódó növekedést a 128²-es tábla széle és a maximális lépésszám határolja.',
  'dendritic-front':'Négy szomszédos cella és irányfüggő tapadási valószínűség. A front kifuthat a megengedett tartományból vagy kifogyhat a növekedési helyekből.',
  'faceted-nucleation':'Súlyozott növekedési modell helyi magokkal. A használt távolság geometriai idealizáció.',
  'airy-aperture':'A távoli diffrakció amplitúdóját 32 szögminta közelíti. A maszk gyűrűs, a táblán kívüli intenzitást nullának vesszük.',
  'newton-film':'A görbület és a lineáris dőlés a rétegvastagságot, két eltérő hullámfrekvencia az intenzitást adja. A sűrű gyűrűk kis bélyegképen aliasolhatnak.',
  'talbot-grating':'A négyszögszerű rács amplitúdójának hat felharmonikusa szerepel. A terjedési távolság a kép egyik tengelye mentén változik.',
  'moire-zone':'Az összegzett képen a különbségi fázis és az egyes zónalemezek finomabb struktúrája együtt látszik.',
  'polarized-stress':'A két szabályozott mérőpont körüli mező optikai közelítés. A tónus a helyi szögből és a fáziskésleltetésből adódik.',
  'mycelial-flow':'Az örvénylő sebesség zajmező véges differenciáiból készül. Minden részecske legfeljebb 52 lépést tesz. A pályapontokat Catmull–Rom ívek kötik össze. A régi fájlok Thread detail 0 beállítása megtartja a 256²-es pontrácsot. A v4 a teljes látómezőből és pereméről indítja a részecskéket.',
  'leaf-venation':'A főér és oldalerek növényi geometriát közelítő analitikus mezők. A levél kontúrja lezárja a mezőt.',
  'cell-membranes':'A sejtközéppontok Gauss-mezői csak a környező kilenc cellából járulnak hozzá. A két összehasonlítható súlyú mag határán erősödik a hártya.',
  'lichen-colonies':'Zajküszöbbel és peremvastagsággal leírt geometria. A legfinomabb szemcse kis előnézeten összemosódhat.',
  'siphonophore':'A kamrák közös, ívelt tengelyen sorakoznak. A fény a kamrahatárt és a sávozott belsőt rajzolja ki.',
};
Object.assign(costs,{
  'ringed-giant':'egy gömbmetszet vagy vetített gyűrű és sávos zaj',
  'aurora-fjord':'két függöny és rétegezett hegyprofil',
  'kicked-rotor':'4–24 standard leképezés az érintővektorral',
  'vortex-hologram':'egy komplex nyalábpár intenzitása',
  'scallop-brocade':'legfeljebb két kagylósor és egy helyi polármező',
  'prism-steps':'három sorból a legközelebbi középpont és három lehetséges lap',
  'cathedral-glass':'négy ívtávolság és három koncentrikus kör',
  'tidal-press':'legfeljebb négy egymást takaró hullámfront',
});
Object.assign(limits,{
  'ringed-giant':'A gyűrűk és a bolygó láthatósága analitikus. Az árnyék közelítő, álló képen a gyűrű széle kilóghat.',
  'aurora-fjord':'A víztükör zajjal eltolt függőleges mintavétel, a part helye rögzített a seed forgatásakor is.',
  'kicked-rotor':'A standard leképezés véges idejű nyúlását ábrázolja. Nem aszimptotikus Ljapunov-kitevő. Erős nyúlásnál a finom rajzolat kontrasztja csökken.',
  'vortex-hologram':'A hullámok intenzitása skaláris. A magasabb töltés az origó közelében nagy felbontást igényel.',
  'scallop-brocade':'Az átfedés soronként történik. Sűrű bordázatnál a kis előnézetben interferencia jelenhet meg.',
  'prism-steps':'A három rombuszlap a térhatás illúzióját adja, a nézőpont izometrikus és rögzített.',
  'cathedral-glass':'A tükrözött körívek síkbeli mintázatot alkotnak. Vastag ólomkeretnél az apró rekeszek bezáródhatnak.',
  'tidal-press':'A rétegeket analitikus hullámprofilok határolják. A sűrű karcolás kisméretű előnézeten összemosódhat.',
});
const lines=['# Raszteres mezők','',
'Az előnézetek a tényleges alapbeállításokkal és a 310-es seeddel készültek. A skalármezők a rövidebb képszélen normalizált globális koordinátákat használnak. Eltérő képaránynál több látszik a kompozícióból a hosszabb tengely mentén. A képpontok függetlenek, ezért a mezők sávokban is számolhatók. A skalármezők 1024 elemű sRGB színtáblát használnak, az Outrun tájkép pedig öt külön szerepet rendel a színekhez. Nagy frekvencián a kisméretű előnézetben aliasing jelentkezhet.',''];
for(const g of EntropyGenerators){
  const width=180,height=108;
  const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(image){fs.writeFileSync(path.join(thumbs,g.id+'.png'),png(width,height,image.data));}};
  g.render(ctx,width,height,Object.fromEntries(g.params.map(p=>[p.key,p.value])),310,palette);
  lines.push('## '+g.name+(g.retired?' (archív)':''),'','!['+g.name+'](field-previews/'+g.id+'.png)','',g.description,'','Család: '+g.category+'. Pixelenkénti költség: '+(costs[g.id]||'rögzített számú aritmetikai és mezőművelet')+'.','',
    ...g.params.map(p=>'- **'+p.label+'** ('+p.min+'…'+p.max+', alapérték '+p.value+'). '+p.help),'');
  if(limits[g.id]) lines.push(limits[g.id],'');
  if(g.id==='moire-grid') lines.push('A két négyzetrács hullámvektorainak különbsége adja a nagyobb léptékű verést. Ha a rácsfrekvencia f és a szögkülönbség θ, a verés periódusa 1 / (2f sin(θ/2)) a mező koordinátaegységében. A seed a közös tájolást és a relatív fázist változtatja. A sűrű beállítások finom vonalai kis bélyegképen aliasolhatnak. A generátor raszteres PNG-sávokban exportálható.','');
  if(g.id==='orbit-trap') lines.push('A z ← z² + c pálya kezdőpontja a képpont komplex koordinátája. A seed a c állandót és a kompozíció tájolását is módosítja. Az egyes lépésekben mért két távolság a körhöz ||z| − r|, az egyeneshez |Im(z) − r|. A választott keverék legkisebb értéke világosítja a pixelt, a késői találat visszafogottabb tónust kap. A számítás legfeljebb 36 lépésig vagy a 8 egységnyi szökési sugárig tart. Nagyításkor több látszik a véges iteráció apró részleteiből. A generátor raszteres PNG-sávokban exportálható.','');
}
lines.push('A Reakciókert 128 × 128-as periodikus rácson integrálja a Gray–Scott-egyenleteket. Az A és B koncentráció diffúziós együtthatója 0,16 és 0,08. Az AB² reakció az első anyagot fogyasztja, a másodikat termeli. Egy Euler-lépés időegysége 1. A reakcióarány a betáplálást 0,025–0,046 és a lebomlást 0,054–0,064 között összekapcsolva vezérli. A seed a kezdeti foltok helyét, méretét és koncentrációját választja ki. A rácsot egy rendereléshez egyszer számoljuk ki, majd az export minden sávja ugyanazt mintavételezi. A nagyítás megőrzi a mintát, a szimuláció részletességét a fix rács korlátozza.','');
lines.push('## Szakirodalom','','A hullámmag és Gauss-burkoló kombinálásának szakirodalmi háttere: [Lagae és mtsai., Procedural Noise using Sparse Gabor Convolution, SIGGRAPH 2009](https://doi.org/10.1145/1531326.1531360). A stúdió saját egyszerűsített, rácsra helyezett magokat használ.','');
fs.writeFileSync(path.join(docs,'FIELD_CATALOG.md'),lines.join('\n'));

// Three adjacent, uncropped 16:9 compositions in the order shown in the README.
const world=EntropyGenerators.find(g=>g.id==='synthwave-outrun');
const paneWidth=400,paneHeight=225,sheetWidth=paneWidth*3;
const sheet=new Uint8ClampedArray(sheetWidth*paneHeight*4);
StudioModel.presets(world.id).forEach(({state},index)=>{
  const ctx={
    createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
    putImageData(image){
      for(let y=0;y<paneHeight;y++){
        const start=y*paneWidth*4;
        sheet.set(image.data.subarray(start,start+paneWidth*4),(y*sheetWidth+index*paneWidth)*4);
      }
    },
  };
  world.render(ctx,paneWidth,paneHeight,state.params,state.seed,StudioModel.colors(state));
});
fs.writeFileSync(path.join(docs,'outrun-presets.png'),png(sheetWidth,paneHeight,sheet));
