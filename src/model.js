/* Shared by the editor and export workers. This module has no browser dependencies. */
(() => {
  'use strict';
  const VERSION = 1;
  const RNG_VERSION = 6;
  const LEGACY_PALETTE_COUNT = 130;
  const MAX_SEED = 0xffffffff;
  const COLOR_LOCKS = Array.from({length:5}, (_,i) => 'color-'+(i+1));
  const SYSTEM_KEYS = ['generator', 'palette', 'seed', ...COLOR_LOCKS];
  const classicPalettes = [
    ['ember', 'Copper Ember', '#100e10 #45242b #a35436 #e49b65 #ffead0'],
    ['abyss', 'Abyssal Light', '#071323 #123849 #147773 #66c9ac #dff3ca'],
    ['orchid', 'Night Orchid', '#171223 #422649 #864477 #d78da2 #fae4cd'],
    ['glacier', 'Glacier', '#0a1726 #193858 #477b9b #9ec7cf #eff7eb'],
    ['lapis', 'Lapis Lazuli', '#11162c #283968 #536cb0 #d9a64c #fff0b6'],
    ['willow', 'Willow Bark', '#131812 #303c29 #637452 #b1ae78 #f5ebc7'],
    ['sunset', 'Dusk', '#1d1630 #48315f #99526f #ea8e72 #ffdb9c'],
    ['lunar', 'Moon Dust', '#141517 #393b41 #737680 #afb0b4 #edede5'],
    ['citrus', 'Citrus Grove', '#172021 #2b4840 #678442 #c1bd58 #fff0ae'],
    ['reef', 'Coral Reef', '#121c2d #26495e #578788 #e99780 #ffe1b3'],
    ['indigo', 'Indigo Ink', '#121321 #242849 #48588b #8e9dc5 #e4dccf'],
    ['sienna', 'Fired Clay', '#1b1411 #4c322b #99604a #c39570 #f4dfb6'],
    ['cherry', 'Cherry Blossom', '#201322 #582d42 #985466 #e499a0 #ffe4d7'],
    ['neon', 'Laser Light', '#101022 #372350 #7754a1 #7fcbb1 #e7f2ab'],
    ['marine', 'Sea Glass', '#0b1821 #173947 #33736f #8bb9a5 #ece7bf'],
    ['gold', 'Gold Leaf', '#17130f #40301f #84613c #d1a459 #f6e5bb'],
  ].map(([id, name, sequence]) => ({id, name, category:'Classic', colors:sequence.split(' ')}));
  // Each family has its own saturation, lightness and hue progression.
  const paletteFamilies = [
    ['ink','Ink', [[-20,31,9],[-12,41,20],[0,59,39],[12,68,61],[31,57,87]]],
    ['paper','Pastel', [[-22,27,25],[-14,44,47],[-4,53,66],[8,60,81],[25,53,93]]],
    ['signal','Beacon', [[-36,41,8],[-22,64,24],[-3,86,49],[19,96,63],[49,87,83]]],
    ['clay','Mineral', [[22,29,11],[11,35,27],[0,44,42],[-12,42,61],[-21,46,81]]],
    ['split','Backlight', [[-22,50,12],[0,65,31],[162,54,46],[180,70,62],[202,76,85]]],
    ['night','Night', [[-20,50,5],[-9,48,13],[0,55,26],[14,66,47],[41,76,71]]],
    ['print','Print', [[-22,18,14],[146,39,30],[168,36,47],[-8,60,63],[11,48,90]]],
    ['dust','Powder Pigment', [[35,13,16],[22,20,29],[0,27,45],[-19,27,65],[-31,36,84]]],
  ];
  const paletteHues = ['Crimson','Copper','Gold','Citrine','Moss','Fern','Jade','Lagoon','Cobalt','Indigo','Iris','Mauve'];
  function hslHex(h,s,l) {
    const light=l/100, chroma=(1-Math.abs(2*light-1))*s/100;
    const channel = n => {
      const k=((n+h/30)%12+12)%12;
      return Math.round(255*(light-chroma/2*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');
    };
    return '#'+channel(0)+channel(8)+channel(4);
  }
  const outrunPalettes=[
    ['outrun-sunset','Neon Dusk','#100b29 #492464 #fc428a #38d8ed #ffd16b'],
    ['outrun-miami','Miami Turquoise','#130d2d #512963 #fa668e #6dfde0 #ffe898'],
    ['outrun-midnight','Midnight Road','#070a20 #252458 #9d54ed #39bcff #edcdff'],
  ].map(([id,name,stops])=>({id,name,category:'Synthwave',colors:stops.split(' ')}));
  const studioPalettes = [
    ['Darkroom','cyanotype','Cyanotype Wash','#081630 #123c70 #317bb2 #9fc2cd #f7edd4'],
    ['Darkroom','selenium','Selenium Print','#15151b #3c3742 #786c79 #bcaeb2 #f6f1e7'],
    ['Darkroom','sepia','Sepia Contact','#201819 #513629 #9f7047 #d7b783 #fff0cf'],
    ['Darkroom','silver','Silver Gelatin','#080d12 #273544 #657582 #a9b5b4 #f6f8ee'],
    ['Darkroom','safelight','Safelight','#13090f #480f1c #921f28 #e55031 #ffc183'],
    ['Ceramic','celadon','Celadon Crackle','#1e2827 #3c5550 #78998a #bbd0b1 #eeeeda'],
    ['Ceramic','raku','Raku Copper','#181920 #344048 #85634b #ce813f #c3ded0'],
    ['Ceramic','cobalt','Cobalt Porcelain','#111935 #203c81 #426bb2 #b2c9dc #fff9e9'],
    ['Ceramic','shino','Shino Glaze','#29201e #714334 #c77b4c #dfb69a #fff2dd'],
    ['Ceramic','tenmoku','Tenmoku Gold','#121315 #27201c #593b27 #a76e36 #efc665'],
    ['Bioluminescence','comb-jelly','Comb Jelly','#080d27 #253a77 #a357cb #5ce5d2 #fff6cf'],
    ['Bioluminescence','sea-spark','Sea Spark','#041820 #063e46 #008e94 #4df3c4 #d8fff1'],
    ['Bioluminescence','firefly','Firefly Meadow','#0d1720 #253b35 #627841 #c4e85c #fff4a8'],
    ['Bioluminescence','ghost-fungus','Ghost Fungus','#181126 #39314e #547575 #9cc9aa #e9f8c7'],
    ['Bioluminescence','lanternfish','Lanternfish','#050e24 #19395b #4d5488 #df6e88 #ffcf95'],
  ].map(([category,id,name,stops]) => ({category,id:'study-'+id,name,colors:stops.split(' ')}));
  // Hand-authored studies. Keep the v1 catalog's exact preceding order.
  const expandedPalettes = [
    ['After Hours','velvet-arcade','Velvet Arcade','#100918 #47204e #a34994 #fd756d #ffcc90'],
    ['After Hours','electric-rain','Electric Rain','#0b1325 #1c3e69 #3d91b9 #8deddf #fdbd6d'],
    ['After Hours','red-curtain','Red Curtain','#180a10 #4a101f #af293d #f47860 #ffe3bc'],
    ['After Hours','ultraviolet-haze','Ultraviolet Haze','#11082b #321568 #713db7 #c982f0 #f7d8f6'],
    ['After Hours','emerald-city','Emerald City','#091b1a #144c43 #168c62 #94d54f #fff4bb'],
    ['Geology','amethyst-vein','Amethyst Vein','#191221 #49344f #9979ae #c5acd6 #f4ede3'],
    ['Geology','obsidian-glass','Obsidian Glass','#101316 #26383c #4d6966 #a2967c #e6d9c4'],
    ['Geology','iron-oxide','Iron Oxide','#211412 #633120 #a45b33 #e59b52 #fff0c8'],
    ['Geology','salt-flats','Salt Flats','#524762 #887d9b #c0a9bc #e8cdbf #fff5ed'],
    ['Geology','malachite','Malachite','#071e1c #154636 #258b62 #91c79b #e6f4ce'],
    ['Botanical','foxglove','Foxglove','#22213a #603d75 #b76ab1 #eea8c7 #faf3ce'],
    ['Botanical','fig-leaf','Fig Leaf','#17231b #36543a #738a4c #d0ca7c #fbf0d7'],
    ['Botanical','poppy-field','Poppy Field','#1e2821 #52603b #b33536 #e85a4d #ffdda4'],
    ['Botanical','blue-hydrangea','Blue Hydrangea','#223244 #495c8c #7c9fce #bfc6ee #f0e2f1'],
    ['Botanical','persimmon','Persimmon','#26241d #705135 #c27836 #f0a94b #ffe4a3'],
    ['Space Weather','solar-flare','Solar Flare','#230920 #661934 #ca3b36 #ff9933 #fff4a8'],
    ['Space Weather','aurora-arc','Aurora Arc','#061725 #163944 #3169a4 #4ddbb5 #b4f7bd'],
    ['Space Weather','lunar-eclipse','Lunar Eclipse','#080b16 #28263b #746071 #c3806c #f3c7b1'],
    ['Space Weather','ion-tail','Ion Tail','#10132e #2b3f84 #4868c8 #82b8fa #ddfcf7'],
    ['Space Weather','red-nebula','Red Nebula','#170b1c #4f243f #a54b78 #ee8998 #ffd5b5'],
    ['Retro Print','peacock-ink','Peacock Ink','#16343b #266064 #45908a #d5ab58 #f9edc9'],
    ['Retro Print','tomato-soda','Tomato Soda','#2c2230 #76535e #cf4751 #ff936a #fce4c1'],
    ['Retro Print','blue-note','Blue Note','#182c45 #365585 #648cb1 #dfae3e #fff0c0'],
    ['Retro Print','mint-offset','Mint Offset','#25383b #527275 #91b9a2 #e3c47c #fcf4da'],
    ['Retro Print','raspberry-poster','Raspberry Poster','#331b35 #7b315c #be5971 #ecaa93 #ffe9cf'],
    ['High Key','porcelain-sky','Porcelain Sky','#5d7297 #8da7c2 #b3c9df #dfe7ed #fbfaf6'],
    ['High Key','apricot-mist','Apricot Mist','#8f5e54 #c39082 #e4b7a3 #f2d5b9 #fff6df'],
    ['High Key','lavender-milk','Lavender Milk','#77718e #a59bbc #c7b9d8 #e3d8e6 #fff4ef'],
    ['High Key','sage-silk','Sage Silk','#667e72 #94ab91 #bed0b5 #dde3cf #f9f7e9'],
    ['High Key','peach-ice','Peach Ice','#6c8492 #a3bcca #e3b8b2 #f6d6c6 #fff6ec'],
    ['Laser Club','laser-cathedral','Laser Cathedral','#060612 #29206e #287dff #3affdd #e3fff7'],
    ['Laser Club','hot-pursuit','Hot Pursuit','#100616 #550e44 #e90965 #ff6333 #fff277'],
    ['Laser Club','bit-crush','Bit Crush','#090520 #590da0 #ef29de #51dcfa #ebfffb'],
    ['Laser Club','acid-circuit','Acid Circuit','#040f18 #01474f #05a98c #b4f425 #fffdc6'],
    ['Laser Club','pinball-wizard','Pinball Wizard','#110b30 #3048e7 #c148fe #ff6490 #ffe6ac'],
    ['Laser Club','subwoofer','Subwoofer','#0e0812 #472039 #c64839 #ffad29 #f9ffcf'],
    ['Black Glass','dark-current','Dark Current','#010409 #06131f #16344d #277f94 #86e2e8'],
    ['Black Glass','pulse-red','Pulse Red','#060405 #26040a #680618 #cf0923 #ff6a46'],
    ['Black Glass','midnight-chrome','Midnight Chrome','#030407 #16191f #424c58 #8999ae #f5faff'],
    ['Black Glass','ultraviolet-ink','Ultraviolet Ink','#08040f #1d0e35 #44205e #8346b3 #e6bbff'],
    ['Black Glass','verdigris-steel','Verdigris Steel','#050e0d #0e2320 #19453b #3f9072 #c4fda9'],
    ['Black Glass','smoked-quartz','Smoked Quartz','#090608 #21191e #504048 #936f65 #ffbf94'],
    ['Saltwater','aegean-tiles','Aegean Tiles','#041b47 #0356a1 #159ed3 #6de5db #fff4ca'],
    ['Saltwater','kelp-forest','Kelp Forest','#071e22 #0c4851 #508572 #98bc69 #ffda91'],
    ['Saltwater','moon-jelly','Moon Jelly','#141a38 #303580 #6b7ddf #aac3fb #ffd5ed'],
    ['Saltwater','lagoon-sand','Lagoon Sand','#062d39 #13888c #63cebd #e4c394 #fef6cb'],
    ['Saltwater','cold-swell','Cold Swell','#0a162c #184065 #4b8095 #88b2ba #e9efe7'],
    ['Saltwater','coral-spawn','Coral Spawn','#28162a #7c294e #d25368 #ffad8c #fcffd7'],
    ['Signal Flags','regatta','Regatta','#14233d #174fa3 #e72c35 #f9c222 #fbf9ec'],
    ['Signal Flags','hazard-tape','Hazard Tape','#141415 #423e37 #ca5c05 #f0bd05 #f8f4d0'],
    ['Signal Flags','diving-bell','Diving Bell','#002e38 #007179 #c94b21 #ff9c33 #fcf4d7'],
    ['Signal Flags','freight-yard','Freight Yard','#24212a #87252b #e6592a #5ab2ac #e9e9d4'],
    ['Signal Flags','semaphore','Semaphore','#161e36 #66317c #fe4354 #86ddcb #f5f5c2'],
    ['Signal Flags','crosswind','Crosswind','#171c26 #004f88 #008ac8 #f9ac04 #fff3e1'],
    ['Film Stock','bleach-bypass','Bleach Bypass','#14191c #34434c #718086 #b59e89 #f0e6ce'],
    ['Film Stock','drive-in','Drive In','#240e22 #683459 #ba5671 #d28f62 #fddca2'],
    ['Film Stock','expired-roll','Expired Roll','#27172b #624455 #9c6e4f #e8ad77 #f7edbb'],
    ['Film Stock','contact-print','Contact Print','#0e0e0d #383934 #7e7d77 #c1bfb5 #fcfbef'],
    ['Film Stock','redscale','Redscale','#200a08 #701711 #b84319 #e79038 #ffd389'],
    ['Film Stock','day-for-night','Day for Night','#0b1021 #122d5d #3e6489 #83a2b0 #d7e9d7'],
    ['Greenhouse','rain-on-ferns','Rain on Ferns','#061c19 #12583e #479f54 #b1cf64 #f6f2ba'],
    ['Greenhouse','dragon-fruit','Dragon Fruit','#22172a #7f1f51 #e84575 #acd551 #ffffd9'],
    ['Greenhouse','cactus-bloom','Cactus Bloom','#27282e #276658 #7e9a6f #ee8093 #fbdcbd'],
    ['Greenhouse','water-lily','Water Lily','#13203d #276861 #60ada1 #db8ea9 #ffefee'],
    ['Greenhouse','lemon-balm','Lemon Balm','#2b2c14 #496823 #89b537 #eedf58 #fffae0'],
    ['Greenhouse','pitcher-plant','Pitcher Plant','#220e18 #732342 #b14e3e #94a650 #eae8a2'],
    ['Desert Sky','utah-noon','Utah Noon','#2c1a28 #893528 #d27144 #5db8c5 #ffe3b5'],
    ['Desert Sky','violet-mesa','Violet Mesa','#211533 #604873 #a482b2 #e99b79 #fce1a1'],
    ['Desert Sky','calima','Calima','#32211e #805045 #c38e60 #e0bb81 #f7eac8'],
    ['Desert Sky','blue-hour-dunes','Blue Hour Dunes','#0c1530 #19396b #3656a0 #ab83bd #f7b897'],
    ['Desert Sky','dry-riverbed','Dry Riverbed','#2d2424 #6a584c #a6916d #d3bd8f #e9f6ec'],
    ['Desert Sky','sand-viper','Sand Viper','#1b130a #643a12 #b8731c #f0c548 #f8f4ba'],
    ['Porcelain','cobalt-brush','Cobalt Brush','#071342 #1c3e87 #497acd #a5c9e6 #f8f9ee'],
    ['Porcelain','rice-paper','Rice Paper','#312928 #745d56 #aa9a85 #ded4b7 #fff9e7'],
    ['Porcelain','crackle-glaze','Crackle Glaze','#182632 #3f5b69 #91aab0 #c6ddce #fbf8e1'],
    ['Porcelain','tea-stain','Tea Stain','#37221f #854434 #c47862 #e3bf93 #fff6dc'],
    ['Porcelain','peony-bowl','Peony Bowl','#401739 #95355d #c9748f #edced5 #fff7f1'],
    ['Porcelain','willow-pattern','Willow Pattern','#142c25 #166350 #4e9686 #a8d4b8 #fcfce8'],
    ['Polar Night','norwegian-sea','Norwegian Sea','#090f25 #182652 #28609e #4ba8c9 #e0feff'],
    ['Polar Night','glacier-vein','Glacier Vein','#051c2f #074862 #088c9c #69dacc #e7fff0'],
    ['Polar Night','frost-halo','Frost Halo','#1e1e35 #504c79 #8b86b5 #d2b6d3 #fff8e0'],
    ['Polar Night','snow-blind','Snow Blind','#39506a #6689a3 #98bfd5 #cceaf4 #feffff'],
    ['Polar Night','long-december','Long December','#151223 #352348 #90506e #e99477 #fdeab1'],
    ['Polar Night','magnetic-north','Magnetic North','#09152a #273267 #086c77 #20db91 #eaff78'],
    ['Electric Orchard','cherry-soda','Cherry Soda','#25031c #820341 #ed0751 #fd7b79 #ffe2a7'],
    ['Electric Orchard','lime-voltage','Lime Voltage','#0d162d #183888 #2294bc #97f526 #fbffac'],
    ['Electric Orchard','mango-rush','Mango Rush','#30102c #9a1d5e #ed4e33 #ffb000 #fff7a0'],
    ['Electric Orchard','tangerine-tango','Tangerine Tango','#291239 #6f27b8 #de3f78 #ff8e1b #ffeab4'],
    ['Electric Orchard','grape-laser','Grape Laser','#160831 #530ec7 #ab46fd #dda5ff #caffc6'],
    ['Electric Orchard','blue-raspberry','Blue Raspberry','#13062b #3424a8 #0ca3ea #15fde0 #fdfdb4'],
    ['Embers','kiln-door','Kiln Door','#0a0705 #4c1307 #b2320a #ff8016 #fff4a4'],
    ['Embers','magma-chamber','Magma Chamber','#130715 #47093b #a51344 #f75423 #fbe882'],
    ['Embers','blacksmith','Blacksmith','#0f131a #2d3641 #865243 #f18d32 #fff4c3'],
    ['Embers','volcanic-ash','Volcanic Ash','#171215 #443737 #7a6060 #c58160 #f8cbb1'],
    ['Embers','campfire-smoke','Campfire Smoke','#1c192a #3d4665 #a74f54 #ed9459 #f7e0ad'],
    ['Embers','coal-spark','Coal Spark','#07080a #171821 #64252c #f14712 #ffd648'],
    ['City Lights','train-window','Train Window','#0b111c #264157 #428f96 #e5925e #fdf1b8'],
    ['City Lights','arcade-token','Arcade Token','#150e2c #511f51 #ab3275 #f49a34 #fff59b'],
    ['City Lights','wet-asphalt','Wet Asphalt','#0c101b #2d3554 #537999 #94b6dd #fceacc'],
    ['City Lights','rooftop-pool','Rooftop Pool','#12163e #164580 #0288c6 #44ddce #fce9ad'],
    ['City Lights','last-tram','Last Tram','#15151f #3a2854 #a53e56 #f37264 #fde5cf'],
    ['City Lights','street-lamp','Street Lamp','#101824 #17423e #797740 #e9b947 #fff3c4'],
    ['Paper Cut','bauhaus-blocks','Bauhaus Blocks','#171822 #214189 #d82531 #f4bb19 #f9eed3'],
    ['Paper Cut','carnival-poster','Carnival Poster','#281632 #8d3084 #f0445a #34c4b8 #f6e9a8'],
    ['Paper Cut','forest-collage','Forest Collage','#1e2926 #366857 #b55536 #d6a44f #faf2d3'],
    ['Paper Cut','school-atlas','School Atlas','#212641 #345888 #7eb4a3 #f3a687 #f8f2d8'],
    ['Paper Cut','indigo-sun','Indigo Sun','#171431 #443184 #7659c1 #fd7938 #ffe57b'],
    ['Paper Cut','paper-kite','Paper Kite','#242344 #275b9b #5fb9db #fb5960 #fef2b4'],
    ['Soft Light','cloudberries','Cloudberries','#734359 #b56a73 #f09072 #fed6a4 #fff6df'],
    ['Soft Light','lilac-linen','Lilac Linen','#463762 #847199 #b6a0c9 #ebd7e8 #fff8fb'],
    ['Soft Light','coconut-foam','Coconut Foam','#405857 #74938a #a4c1af #e2ebd0 #fffeeb'],
    ['Soft Light','morning-swim','Morning Swim','#365175 #4e8aaf #8bc8d4 #c1e5de #fff2ca'],
    ['Soft Light','baby-bluebells','Baby Bluebells','#515196 #6f8bd0 #9cc8f5 #dae6ff #fff3f8'],
    ['Soft Light','rose-quartz','Rose Quartz','#602645 #995c81 #cd91aa #f3c2c1 #fff1e8'],
    ['Duotone','blueprint-negative','Blueprint Negative','#031530 #103c7d #236bc8 #73b4ed #dff8ff'],
    ['Duotone','radioactive','Radioactive','#021007 #043f15 #07943e #35fa57 #ddffb7'],
    ['Duotone','carmine-proof','Carmine Proof','#1b0209 #5e071c #ac1337 #fa4b60 #ffe4ce'],
    ['Duotone','thermal-paper','Thermal Paper','#150820 #421179 #8a27cc #e679fb #fff1ff'],
    ['Duotone','warm-sepia','Warm Sepia','#1f120a #60371a #a96f30 #e4b467 #fff4d0'],
    ['Duotone','printer-toner','Printer Toner','#000207 #26272a #696b70 #b9bbbe #ffffff'],
  ].map(([category,id,name,stops]) => ({category,id:'study-'+id,name,colors:stops.split(' ')}));
  const palettes = Object.freeze([...classicPalettes,...paletteFamilies.flatMap(([id,category,stops]) =>
    paletteHues.map((hue,index) => ({id:id+'-'+index,name:category+' · '+hue,category,
      colors:stops.map(([offset,s,l])=>hslHex(30*index+offset,s,l))}))),
    ...outrunPalettes,...studioPalettes,...expandedPalettes
  ].map(entry=>Object.freeze({...entry,colors:Object.freeze(entry.colors)})));
  const palettePositions=new Map(palettes.map((entry,i)=>[entry.id,i]));
  function generator(id,version=RNG_VERSION) {
    const result = globalThis.EntropyGenerators.find(entry => entry.id === id);
    if (!result) throw new RangeError('Unknown generator.');
    if(version<4 && result.originalParams)return {...result,quick:undefined,params:result.originalParams};
    if(version<6 && result.v5Params)return {...result,quick:undefined,params:result.v5Params};
    return result;
  }
  function object(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
  function uint(value) {
    if (!Number.isInteger(value) || value < 0 || value > MAX_SEED) throw new RangeError('The seed must be an integer between 0 and 4294967295.');
    return value;
  }
  function snap(value, spec) {
    if (!Number.isFinite(value)) throw new TypeError('A finite number is required.');
    const within = Math.min(spec.max, Math.max(spec.min, value));
    const quantized = spec.min + Math.round((within - spec.min) / spec.step) * spec.step;
    return Number(Math.max(spec.min, Math.min(spec.max, quantized)).toFixed(10));
  }
  // Strict at document boundaries. Interactive controls still snap to their step.
  function normalizeParameter(spec, value, path=spec.key) {
    const fail=reason=>{throw new RangeError(path+': '+reason);};
    if(spec.type==='enum') {
      if(!Array.isArray(spec.options) || !spec.options.length ||
         !spec.options.every(v=>typeof v==='string' && v.length) ||
         new Set(spec.options).size!==spec.options.length)fail('Invalid choices.');
      if(!spec.options.includes(value))fail('Choose one of '+spec.options.join(', ')+'.');
      return value;
    }
    const kind=spec.type ?? 'number';
    if(!['number','integer','log'].includes(kind))fail('Unknown parameter type.');
    const {min,max,step}=spec;
    if(![min,max,step].every(Number.isFinite) || min>=max || step<=0 || step>max-min)
      fail('Invalid numeric range.');
    if(kind==='log' && min<=0)fail('Logarithmic bounds must be positive.');
    if(kind==='integer' && ![min,max,step,value].every(Number.isSafeInteger))fail('A whole number is required.');
    if(!Number.isFinite(value))fail('A finite number is required.');
    if(value<min || value>max)fail('Expected a value between '+min+' and '+max+'.');
    return kind==='log' ? value : snap(value,spec);
  }
  function parameterPosition(spec,value) {
    const n=normalizeParameter(spec,value);
    if(spec.type==='enum')throw new TypeError(spec.key+': Numeric scale required.');
    return spec.type==='log' ? (Math.log(n)-Math.log(spec.min))/(Math.log(spec.max)-Math.log(spec.min)) :
      (n-spec.min)/(spec.max-spec.min);
  }
  function paramsFor(gen, values, strict = false, path=gen.id+'.params') {
    if (!object(values)) throw new TypeError(path+': Invalid parameter list.');
    const params = {};
    for (const spec of gen.params) {
      const fallback = strict ? (spec.legacyValue ?? spec.value) : spec.value;
      const value = Object.hasOwn(values, spec.key) ? values[spec.key] : fallback;
      params[spec.key] = strict ? normalizeParameter(spec,value,path+'.'+spec.key) : snap(value,spec);
    }
    return params;
  }
  function keysFor(gen) { return [...SYSTEM_KEYS, ...gen.params.map(p => p.key)]; }
  function locksFor(gen, values) {
    if (!object(values)) throw new TypeError('Invalid lock list.');
    const result = {};
    for (const key of keysFor(gen)) {
      if (!Object.hasOwn(values, key)) continue;
      if (typeof values[key] !== 'boolean') throw new TypeError('Invalid lock value.');
      if (values[key]) result[key] = true;
    }
    return result;
  }
  function validateColors(values) {
    if (!Array.isArray(values) || values.length !== 5 || !Array.from(values).every(v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))) throw new TypeError('Five six-digit hex colors are required.');
    return values.map(v=>v.toLowerCase());
  }
  function colors(state) {
    if (state.palette === 'custom') return validateColors(state.customColors);
    const palette = palettes.find(p => p.id === state.palette);
    if (!palette) throw new RangeError('Unknown palette.');
    return [...palette.colors];
  }
  function mergeColorLocks(state, incoming) {
    if (!COLOR_LOCKS.some(key=>state.locks[key])) return incoming;
    const retained = colors(state);
    return incoming.map((color,i)=>state.locks[COLOR_LOCKS[i]] ? retained[i] : color);
  }
  function validateNames(names) {
    if (!Array.isArray(names) || names.length !== 5 ||
        !Array.from(names).every(name=>typeof name === 'string' && name.length <= 80 && !/[\u0000-\u001f\u007f]/.test(name)))
      throw new TypeError('Expected five single-line swatch names of up to 80 characters.');
    return [...names];
  }
  function withNames(state, candidate, incomingNames) {
    const before = colors(state), after = colors(candidate);
    const names = after.map((color,i)=>{
      if (incomingNames && !state.locks[COLOR_LOCKS[i]]) return incomingNames[i];
      return color === before[i] ? state.colorNames?.[i] ?? '' : '';
    });
    if (names.some(Boolean)) candidate.colorNames = names;
    else delete candidate.colorNames;
    return candidate;
  }
  function setCustomColors(state, values, names) {
    const incoming = validateColors(values), merged = mergeColorLocks(state,incoming);
    const prior = colors(state);
    const keepPalette = merged.every((color,i)=>color===prior[i]) && COLOR_LOCKS.some(key=>state.locks[key]);
    if (keepPalette && names === undefined) return state;
    const candidate = keepPalette ? {...state} : {...state,palette:'custom',customColors:merged};
    return withNames(state,candidate,names === undefined ? undefined : validateNames(names));
  }
  function setColorNames(state,names) {
    return withNames(state,{...state},validateNames(names));
  }
  function ensurePalette(id, customColors) {
    if (id === 'custom') { validateColors(customColors); return id; }
    if (!palettes.some(palette => palette.id === id)) throw new RangeError('Unknown palette.');
    return id;
  }
  function create(id) {
    const initial = id ?? (globalThis.EntropyGenerators.some(g => g.id === 'silk') ? 'silk' : globalThis.EntropyGenerators[0]?.id);
    const gen = generator(initial);
    return {version:VERSION, rngVersion:RNG_VERSION, generator:gen.id, seed:71519, palette:gen.defaultPalette ?? 'study-aurora-arc', params:paramsFor(gen, {}), locks:{}, sequence:0, memory:{}};
  }
  function validate(raw) {
    if (!object(raw)) throw new TypeError('Invalid project file.');
    if (raw.version === 0) raw = {...raw, version:1, generator:raw.generator ?? raw.world, params:raw.params ?? raw.settings ?? {}, locks:raw.locks ?? {}};
    if (raw.version !== VERSION) throw new RangeError('Unsupported project version.');
    if (raw.rngVersion !== undefined && ![1,2,3,4,5,RNG_VERSION].includes(raw.rngVersion)) throw new RangeError('Unsupported random source version.');
    const gen = generator(raw.generator,raw.rngVersion??1);
    const result = {...create(gen.id), rngVersion:raw.rngVersion??1, seed:normalizeParameter({key:'seed',type:'integer',min:0,max:MAX_SEED,step:1},raw.seed), palette:ensurePalette(raw.palette, raw.customColors), params:paramsFor(gen, raw.params, true),
      locks:locksFor(gen, raw.locks ?? {}), sequence:uint(raw.sequence ?? 0)};
    if (raw.customColors !== undefined) result.customColors = validateColors(raw.customColors);
    if (raw.colorNames !== undefined) result.colorNames = validateNames(raw.colorNames);
    const memory = raw.memory ?? {};
    if (!object(memory)) throw new TypeError('Invalid generator history list.');
    for (const item of globalThis.EntropyGenerators) {
      const entry = generator(item.id,result.rngVersion);
      if (entry.id === gen.id || !Object.hasOwn(memory, entry.id)) continue;
      const snapshot = memory[entry.id];
      if (!object(snapshot)) throw new TypeError('Invalid generator history entry.');
      result.memory[entry.id] = {params:paramsFor(entry, snapshot.params, true,'memory.'+entry.id+'.params'), locks:locksFor(entry, snapshot.locks)};
    }
    return result;
  }
  function selectGenerator(state, id, useDefaultPalette=true) {
    const target = generator(id,state.rngVersion??1);
    if (id === state.generator) return state;
    const memory = {...state.memory, [state.generator]:{params:{...state.params}, locks:{...state.locks}}};
    const stored = memory[id];
    delete memory[id];
    const params = paramsFor(target, stored?.params ?? {});
    const locks = {};
    for (const key of SYSTEM_KEYS) if (state.locks[key]) locks[key] = true;
    for (const spec of target.params) {
      if (stored?.locks[spec.key]) locks[spec.key] = true;
      if (state.locks[spec.key] && Object.hasOwn(state.params, spec.key) && snap(state.params[spec.key], spec) === state.params[spec.key]) {
        locks[spec.key] = true;
        params[spec.key] = state.params[spec.key];
      }
    }
    const next={...state,generator:id,params,locks,memory};
    if (useDefaultPalette && !stored && target.defaultPalette && state.palette===(state.rngVersion>=4?'study-aurora-arc':'ember') && !state.locks.palette)
      return setPalette(next,target.defaultPalette);
    return next;
  }
  function toggleLock(state, key) {
    if (!keysFor(generator(state.generator,state.rngVersion??1)).includes(key)) throw new RangeError('Unknown lock.');
    const locks = {...state.locks};
    if (locks[key]) delete locks[key]; else locks[key] = true;
    return {...state, locks};
  }
  function setParam(state, key, value) {
    const spec = generator(state.generator,state.rngVersion??1).params.find(p => p.key === key);
    if (!spec) throw new RangeError('Unknown parameter.');
    return {...state, params:{...state.params, [key]:snap(value, spec)}};
  }
  const setSeed = (state, seed) => ({...state, seed:uint(seed)});
  function setPalette(state, id) {
    const candidate={...state,palette:ensurePalette(id,state.customColors)};
    if (!COLOR_LOCKS.some(key=>state.locks[key])) return withNames(state,candidate);
    const incoming=colors(candidate), merged=mergeColorLocks(state,incoming);
    if (merged.every((color,i)=>color===incoming[i])) return withNames(state,candidate);
    return setCustomColors(state,incoming);
  }
  function rng(seed, version=RNG_VERSION) {
    if (![1,2,3,4,5,RNG_VERSION].includes(version)) throw new RangeError('Unsupported random source version.');
    let count = seed >>> 0;
    return () => {
      count = (count + 0x6d2b79f5) >>> 0;
      let n = Math.imul(count ^ (count >>> 15), count | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(text) {
    let value = 2166136261;
    for (let i=0; i<text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
    return value >>> 0;
  }
  function paramGroup(spec) {
    if (spec.group) return spec.group;
    if (/density|grain|rough|detail|noise|stroke|width|line|count|steps|ink|smooth|sharp|octave|sample|contrast/i.test(spec.key)) return 'texture';
    if (/offset|shift|center|rotation|angle|scale|zoom|focal|spread|tilt|position|phase/i.test(spec.key)) return 'composition';
    return 'geometry';
  }
  function eligibleWorlds(state,pool,batch,includeCurrent=false) {
    // Older projects retain the catalog used when their batch was created.
    // An explicit choice of newer worlds opts this pool into those entries.
    const all=globalThis.EntropyGenerators, version=state.rngVersion??1;
    const worlds=version>=4 ? all.filter(g=>!g.retired || version<(g.retiredSince??4)).map(g=>generator(g.id,version)) :
      all.filter(g=>(g.catalogVersion??1)<=version || pool?.worlds.includes(g.id)).map(g=>generator(g.id,version));
    const pinned=Object.keys(state.params).filter(key=>state.locks[key]);
    // A restricted batch starts each draw at the same artwork. Keep that
    // artwork eligible, otherwise one selected world would always be missing.
    const includeSource=includeCurrent || (batch && pool && pool.worlds.length<worlds.length);
    const candidates=worlds.filter(g=>(!pool || pool.worlds.includes(g.id)) &&
      (includeSource || g.id!==state.generator) && pinned.every(key=>{
        const spec=g.params.find(p=>p.key===key);
        const saved=state.memory[g.id];
        return spec && snap(state.params[key],spec)===state.params[key] &&
          (!saved?.locks[key] || saved.params[key]===state.params[key]);
      }));
    if(!candidates.length && pool && !pool.worlds.includes(state.generator))
      throw Error('No world in Random pool fits the locked parameters. Expand the pool or change the locks.');
    return candidates;
  }

  function shuffledWorlds(state,pool,batchSeed,count) {
    if(!Number.isInteger(count) || count<1 || count>1000)throw RangeError('Invalid shuffle length.');
    if(state.locks.generator)return Array(count).fill(state.generator);
    const ids=eligibleWorlds(state,pool,true,true).map(g=>g.id);
    if(!ids.length)throw Error('No eligible world for this batch.');
    // Independent stream: planning a round never consumes palette or parameter
    // draws. A longer export with the same seed keeps the shorter one's prefix.
    const random=rng(hash([state.seed,batchSeed,'rounds-v1',state.generator].join('|')),state.rngVersion??1);
    const order=[];
    while(order.length<count){
      const round=ids.slice();
      for(let i=round.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [round[i],round[j]]=[round[j],round[i]];
      }
      if(round.length>1 && order.at(-1)===round[0]){
        const j=1+Math.floor(random()*(round.length-1));
        [round[0],round[j]]=[round[j],round[0]];
      }
      order.push(...round);
    }
    return order.slice(0,count);
  }

  function randomize(state, scope='all', strength=1, nonce, pool, plannedWorld) {
    if (!['all','colors','generator','composition','geometry','texture','variation'].includes(scope)) throw new RangeError('Unknown variation mode.');
    if (!Number.isFinite(strength) || strength < 0 || strength > 1) throw new RangeError('Variation strength must be between 0 and 1.');
    if (strength === 0) return state;
    const random = rng(hash([state.seed,nonce === undefined ? state.sequence : uint(nonce),scope,state.generator].join('|')),state.rngVersion??1);
    let next = state;
    if (['all','generator'].includes(scope) && !state.locks.generator && (strength >= 1 || random() < strength)) {
      const candidates=eligibleWorlds(state,pool,nonce!==undefined,plannedWorld!==undefined);
      if (candidates.length) {
        const draw=candidates[Math.floor(random()*candidates.length)];
        const target=plannedWorld===undefined ? draw : candidates.find(g=>g.id===plannedWorld);
        if(!target)throw Error('Planned world conflicts with the pool or locks.');
        next=selectGenerator(state,target.id,false);
      }
    }
    if (['all','colors'].includes(scope) && !next.locks.palette && (strength >= 1 || random()<strength)) {
      const current = colors(next);
      // A v1 artwork without an explicit palette pool keeps the original 130
      // choices. A saved explicit v1 pool also keeps its old full/subset rule.
      const version=state.rngVersion??1;
      let limit=version===1 ? LEGACY_PALETTE_COUNT : version<5 ? 160 : palettes.length;
      // Preserve the full/subset distinction for explicit v1–v4 jobs too.
      if(pool && limit<palettes.length) {
        for(const id of pool.palettes) {
          const index=palettePositions.get(id);
          if(index>=160){limit=palettes.length;break;}
          if(index>=LEGACY_PALETTE_COUNT)limit=160;
        }
      }
      const selection=limit===palettes.length?palettes:palettes.slice(0,limit);
      const includeSource=nonce!==undefined && pool && pool.palettes.length<selection.length;
      const options = selection.filter(p => (!pool || pool.palettes.includes(p.id)) &&
        (includeSource || p.id !== next.palette) && (scope !== 'colors' ||
        p.colors.some((color,i) => !next.locks[COLOR_LOCKS[i]] && color !== current[i])));
      if (options.length) next = setPalette(next, options[Math.floor(random()*options.length)].id);
    }
    if (['all','composition'].includes(scope) && !next.locks.seed && (strength >= 1 || random()<strength)) {
      next = setSeed(next, Math.floor(random()*4294967296));
    }
    if (scope !== 'generator' && scope !== 'colors') {
      const params = {...next.params};
      for (const spec of generator(next.generator,next.rngVersion??1).params) {
        if (next.locks[spec.key] || (!['all','variation'].includes(scope) && scope !== paramGroup(spec))) continue;
        // A triangular distribution's mode is the generator author's recommended default.
        const split = (spec.value-spec.min)/(spec.max-spec.min || 1);
        const u = random();
        const sample = u < split ? Math.sqrt(u*split) : 1-Math.sqrt((1-u)*(1-split));
        // Keep render precision independent of random composition changes.
        if(next.rngVersion>=4 && ['orbitDetail','threadDetail'].includes(spec.key))continue;
        const target = spec.min + sample*(spec.max-spec.min);
        params[spec.key] = snap(params[spec.key] + strength*(target-params[spec.key]), spec);
      }
      next = {...next, params};
    }
    return {...next, sequence:(state.sequence+1)>>>0};
  }
  const studies = {
    'synthwave-outrun':[
      ['Miami Grid','outrun-miami',{horizon:.68,sun:.17,glow:.93,grid:.22,palms:1},'A turquoise grid, golden sun and silhouettes of coastal palms.'],
      ['Midnight Highway','outrun-midnight',{horizon:.46,sun:.105,glow:.45,grid:.51,road:.80,palms:0},'Violet moonlight over a wide highway with dashed lane markings.']
    ],
    "rossler-coil": [["Copper Spiral","ember",{zoom:.87,drive:5.48},"A close view of tilted spiral turns."],["Cold Loop","glacier",{zoom:1,drive:6.11,samples:77000},"A denser orbit with stronger damping."]],
    "henon-fold": [["Fine Fold","lapis",{zoom:.98,fold:1.39,ink:2},"A thin line follows the chaotic orbit."],["Velvet Arc","orchid",{zoom:1.28,fold:1.33,ink:9},"Soft, thickened branches seen up close."]],
    "ikeda-knot": [["Cavity Light","abyss",{zoom:1.02,drive:.87,samples:61000},"A spreading knot with weaker feedback."],["Laser Path","neon",{zoom:1.1,drive:.9,samples:94000},"A dense resonator orbit in bright colors."]],
    "dejong-smoke": [["Gentle Current","lunar",{zoom:.86,twist:1.72,samples:61000},"Misty orbit densities in silver gray."],["Parting Smoke","cherry",{zoom:1.23,twist:2.08,samples:87000},"A close view of orbit branches with stronger torsion."]],
    "turing-activator": [["Striped Skin","reef",{zoom:.87,steps:410,gain:.81},"A continuous, high-contrast pattern."],["Fine Speckles","willow",{zoom:.69,steps:480,gain:.71},"A smaller skin pattern with gentler activation."]],
    "brusselator-cells": [["Cell Division","orchid",{zoom:.91,steps:530,feed:1.98},"Mature autocatalytic cells."],["Emerging Cells","marine",{zoom:1.32,steps:260,feed:1.86},"A magnified view of an early growth stage."]],
    "excitable-waves": [["Breaking Wave","lapis",{zoom:.81,steps:70,recovery:.42},"Dense, short-lived wavefronts."],["Aftershock","sunset",{zoom:1.25,steps:120,recovery:.24},"Wide, warm bands trace the slow variable."]],
    "snowflake-front": [["Ice Star","glacier",{zoom:1.23,steps:50,branch:.41},"Narrow, pronounced crystal axes."],["Dense Frost","marine",{zoom:.86,steps:80,branch:.75},"An ice front covered with bushy side branches."]],
    "faceted-nucleation": [["Pyrite Section","gold",{scale:2.1,facets:4},"Angular grains in gold tones."],["Crushed Calcite","glacier",{scale:3.7,facets:9},"Many small seeds with fine facets."]],
    "dendritic-front": [["Copper Skeleton","ember",{zoom:1.36,steps:70,bias:.58},"A close view of narrow branches."],["Silver Branch","lunar",{zoom:.91,steps:90,bias:.8},"Growth strongly favors the main axes."]],
    "airy-aperture": [["Clear Aperture","glacier",{density:8,obstruction:0},"A bright central peak from an unobstructed circular aperture."],["Ring Mirror","indigo",{density:12,obstruction:.68},"Central obstruction produces stronger rings."]],
    "newton-basins": [["Porcelain Junction","glacier",{relaxation:.8,zoom:2.65},"Slow convergence draws pale terraces around the three-way junction."],["Ember Archipelago","ember",{relaxation:1.55,zoom:.85},"Long steps scatter warm islands along the basin boundaries."]],
    "apollonian-medallion": [["Gilded Orrery","gold",{balance:.36,depth:5,engraving:6},"Fine concentric gold scales fill the smallest gaps."],["Glacial Seals","glacier",{balance:.69,depth:2,engraving:1},"An asymmetric field of pale seals with single engraved rims."]],
    "burning-ship": [["Copper Drydock","sienna",{zoom:.78,bands:.18},"A broad hull surrounded by widely spaced copper contours."],["Signal Masts","glacier",{zoom:5.2,bands:.56},"Dense silver contours pick out towers near the bow."]],
    "newton-film": [["Glass Contact","marine",{density:8,tilt:.09},"Nearly concentric bands of reflected light."],["Tilted Film","sunset",{density:17,tilt:.75},"Dense, offset thin-film fringes."]],
    "talbot-grating": [["Near Projection","lunar",{density:8,distance:.26},"An early high-contrast grating projection."],["Self-Image Field","lapis",{density:13,distance:1.15},"A finer grating imaged on a more distant plane."]],
    "moire-zone": [["Twin Focus","orchid",{density:10,offset:.12},"Slow beats from closely spaced plates."],["Offset Optics","neon",{density:17,offset:.5},"A larger separation between centers packs the bands more closely."]],
    "polarized-stress": [["Glass Bridge","glacier",{density:8,load:.36},"Halos around closely spaced load points."],["Loaded Plate","sunset",{density:15,load:.77},"Widely separated stress fields."]],
    "mycelial-flow": [["Fine Mycelium","willow",{zoom:.91,flow:2.2,trails:900},"Fewer threads travel together for longer stretches."],["Running Threads","abyss",{zoom:1.13,flow:4.7,trails:2200},"Dense trails cluster into small eddies."]],
    "leaf-venation": [["Pressed Leaf","willow",{density:7,warp:.2},"Sparse, nearly straight lateral veins."],["Glass Veins","reef",{density:12,warp:1.23},"A dense, curving vein network."]],
    "cell-membranes": [["Tissue Section","cherry",{scale:2.4,warp:.79},"Large cells with wavy walls."],["Membrane Tissue","marine",{scale:4.8,warp:.17},"Small, more regularly spaced cells."]],
    "lichen-colonies": [["Colony Edge","sienna",{scale:3.1,coverage:.56},"Separate patches with thick rims."],["Mossy Bark","willow",{scale:5.7,coverage:.43},"Small, interconnected colonies."]],
    "siphonophore": [["Deep-Sea Colony","abyss",{density:8,warp:.91},"Slowly repeating, curved translucent chambers."],["Luminous Chain","neon",{density:14,warp:.35},"A denser chain of chambers with small deflections."]],
    "silk": [["Violet Pleat","study-ultraviolet-haze",{"threads":172.0,"fold":1.86,"spread":84.0},"Violet threads gather in narrow bundles."],["Water Mirror","marine",{"threads":96.0,"fold":0.76,"spread":168.0},"Broad, shallow waves in marine tones."]],
    "guilloche-lines": [["Banknote Engraving","willow",{"petals":19.0,"layers":98.0},"A dense, fine-lined rosette in olive green."],["Five Lobes","gold",{"petals":5.0,"layers":39.0},"Five clearly defined branches of gold thread."]],
    "sunflower-disc": [["Golden Seeds","gold",{"count":2300.0,"angle":137.51},"A densely and evenly dotted golden-angle seed head."],["Spoked Seed Head","willow",{"count":940.0,"angle":138.5},"A shift from the golden angle groups seeds into spokes."]],
    "truchet-arcs": [["Blue Metro","lapis",{"tiles":17.0,"bands":3.0},"Thin arcs in small cells."],["Porcelain Path","glacier",{"tiles":6.0,"bands":8.0},"A few tiles with thick parallel arcs."]],
    "moire-plates": [["Twin Moons","lunar",{"rings":66.0,"offset":206.0},"Silver rings around two distant centers."],["Convergence","orchid",{"rings":138.0,"offset":67.0},"Closely spaced centers produce a dense plate pattern."]],
    "harmonograph-damped": [["Third","indigo",{"ratio":1.503,"damping":0.006},"A near 3:2 frequency ratio draws a slowly drifting triple loop."],["Damping","ember",{"ratio":2.57,"damping":0.022},"Small inner loops close more rapidly."]],
    "packing-discs": [["Bubble Reef","reef",{"attempts":3650.0,"cap":82.0},"Tiny islands nestle between large discs."],["Seed Store","willow",{"attempts":2800.0,"cap":29.0},"Dense green discs of similar sizes."]],
    "division-print": [["Type Blocks","lunar",{"levels":5.0,"gap":13.0},"Wide gaps divide a few large rectangles."],["Fired Mosaic","sienna",{"levels":9.0,"gap":3.0},"Deep recursion with fine terracotta joints."]],
    "branch-crown": [["Wind Tree","willow",{"depth":11.0,"angle":0.31},"Narrow, upward-reaching branches."],["Coral Tree","reef",{"depth":9.0,"angle":0.91},"Spreading branches in coral red."]],
    "dragon-fold": [["Paper Dragon","lunar",{"order":9.0,"width":0.81},"Fewer folds make each turn easy to follow."],["Ember Maze","ember",{"order":14.0,"width":0.4},"A fine angular path with deep recursion."]],
    "rose-window": [["Light Gate","gold",{"points":720.0,"factor":3.0},"A threefold mapping produces bright inner arcs."],["Cathedral","orchid",{"points":560.0,"factor":16.0},"A window pattern with many small cusps."]],
    "hilbert-track": [["Printed Circuit","willow",{"order":6.0,"weight":0.32},"A thin, tightly wound line forms one continuous path."],["Step Drawing","sienna",{"order":3.0,"weight":0.8},"A bold first-order path that is easy to trace."]],
    "pendant-orbits": [["Short Orbits","glacier",{"orbits":18.0,"ecc":0.19},"A few nearly circular orbits."],["Comet Swarm","gold",{"orbits":74.0,"ecc":0.77},"A dense fan of elongated ellipses."]],
    "clifford-cloud": [["Magnetic Dust","indigo",{"samples":86000.0,"curl":1.69},"A densely sampled chaotic trajectory."],["Dust Layer","sienna",{"samples":33000.0,"curl":1.34},"A sparse brown point cloud."]],
    "lorenz-ribbon": [["Twin Vortex","abyss",{"rho":29.0,"time":11900.0},"Repeated turns trace the outline of both vortices."],["Flight Path","gold",{"rho":34.0,"time":4100.0},"A shorter trajectory with stronger forcing."]],
    "fern-ifs": [["Pressed Fern","willow",{"samples":79000.0,"slope":0.035},"Small, sharply defined leaflets."],["Frost Fern","glacier",{"samples":45000.0,"slope":-0.05},"A cool-toned print that bends in the opposite direction."]],
    "wavefront-score": [["Desert Score","sienna",{"rows":75.0,"peaks":3.0},"Occasional peaks rise above closely spaced lines."],["Aurora","abyss",{"rows":37.0,"peaks":9.0},"Many wave packets in loose green bands."]],
    "braided-stream": [["River Delta","marine",{"lanes":21.0,"meander":2.6},"A sweeping channel splits into many branches."],["Narrow Current","ember",{"lanes":7.0,"meander":0.9},"A few copper streams meander gently."]],
    "contour-mesh": [["Land Survey","lunar",{"grid":31.0,"relief":127.0},"Steep relief on a moderately dense grid."],["Silk Hill","willow",{"grid":72.0,"relief":62.0},"A soft surface with a fine grid."]],
    "aperture-weave": [["Linen Weave","sienna",{"spacing":19.0,"repeat":3.0},"A fine textile rhythm in warm tones."],["Indigo Basket","indigo",{"spacing":43.0,"repeat":7.0},"Broad strands cross at long intervals."]],
    "stars-depth": [["Hyperspace","glacier",{"stars":2900.0,"trail":0.38},"Long, bright star trails."],["Messier Field","indigo",{"stars":2150.0,"trail":0.035},"Fine star points with short perspective trails."]],
    "magnet-stream": [["Iron Core","lunar",{"flux":95.0,"sep":142.0},"Field lines concentrate between closely spaced poles."],["Polar Bridge","abyss",{"flux":32.0,"sep":315.0},"Wide arcs connect distant poles."]],
    "dla-crystal": [["Frost Flower","glacier",{"walkers":860.0,"drift":0.3},"A bright dendrite grown from many random steps."],["Copper Sediment","ember",{"walkers":350.0,"drift":0.73},"Fewer grains with a strong directional drift."]],
    "radial-loom": [["Sun Disc","gold",{"layers":42.0,"breaks":5.0},"Long golden arcs in concentric layers."],["Color Code Wheel","reef",{"layers":21.0,"breaks":19.0},"Widely spaced layers of short colored segments."]],
    "veined-marble": [["Green Onyx","marine",{"scale":3.1,"warp":1.57},"Cool mineral veins with tight twists."],["Warm Calcite","sienna",{"scale":1.55,"warp":0.71},"Wide, gently curving rock bands."]],
    "contour-islands": [["Tide Map","marine",{"scale":1.65,"density":16.0},"Tight contour lines surround broad coastal forms."],["Mountain Range","willow",{"scale":4.3,"density":7.0},"Many small peaks with widely spaced contours."]],
    "timber-rings": [["Cut Cedar","sienna",{"density":14.0,"warp":0.54},"Dense growth rings on a gently rippling section."],["Driftwood","lunar",{"density":7.0,"warp":1.48},"Strongly folded grain in silver gray."]],
    "dune-light": [["Silk Dunes · Smooth","glacier",{"scale":2.05,"warp":0.56,"grain":0},"Broad sand ridges in warm light."],["Wind Furrows · Grain","sienna",{"scale":5.8,"warp":1.12,"grain":100},"Closely spaced ridges shaped by the wind."]],
    "folded-silk": [["Night Velvet","orchid",{"scale":1.95,"warp":1.35},"Large folds in deep purple."],["Icy Pleats","glacier",{"scale":4.15,"warp":0.75},"Dense, angular folds in silver blue."]],
    "fresnel-basin": [["Close Tuning","indigo",{"density":18.0,"distance":0.28},"Dense waves from closely spaced sources."],["Wave Meeting","reef",{"density":11.0,"distance":1.16},"Broad wave bands from distant focal points."]],
    "chladni-plate": [["Interlocking petals","neon",{"density":4.0,"width":0.09,"overtone":5,"bend":0.14},"Thin nodal lines at lower vibration modes."],["Blue Membrane","glacier",{"density":9.0,"width":0.24,"overtone":2,"bend":1.03},"Higher vibration modes in wide, bright bands."]],
    "polar-lace": [["Meridian","gold",{"density":6.0,"twist":0.44},"A six-sector radial pattern with little distortion."],["Reverse Twist","orchid",{"density":14.0,"twist":-2.83},"Many lace sectors twist in the opposite direction."]],
    "metaball-lagoon": [["Oxbow","marine",{"density":5,"radius":0.24},"A few green pools flow into each other."],["Mercury Drops","lunar",{"density":12,"radius":0.12},"Many small metallic islands with sharp contours."]],
    "glass-cells": [["Amber Glass","gold",{"scale":2.0,"width":0.22},"Large amber panes with thick edges."],["Sea Mosaic","marine",{"scale":6.7,"width":0.09},"A fine lead lattice around small, cool-colored panes."]],
    "halftone-screen": [["Newsprint","lunar",{"density":25.0,"scale":3.35},"A dense gray halftone screen."],["Raster Poster","cherry",{"density":8.0,"scale":1.35},"Large magenta printing dots."]],
    "caustic-network": [["Pool Floor","marine",{"scale":2.8,"width":0.09},"Thin turquoise caustics cross a broad surface."],["Glowing Net","ember",{"scale":5.25,"width":0.22},"Many broad bands of glowing light."]],
    "gabor-weave": [["Magnetic Film","lunar",{"scale":4.0,"density":5.0},"Small local wave packets in black and white."],["Silk Ribbon","orchid",{"scale":1.75,"density":2.0},"Broad wave bands change direction slowly."]],
    "saddle-grid": [["Golden Saddle","gold",{"scale":2.45,"width":0.11},"Sparse hyperbolas drawn in fine gold lines."],["Spatial Grid","indigo",{"scale":7.1,"width":0.28},"A dense saddle field in deep indigo."]],
    "spiral-galaxy": [["Two-Arm Nebula","indigo",{"density":2.0,"twist":3.12},"Two large spiral arms wrap around the core."],["Copper Galaxy","ember",{"density":5.0,"twist":5.45},"Many curled arms in warm stardust."]],
    "egg-carton": [["Embossed Print","sienna",{"scale":1.7,"height":3.9},"A few tall hills in strong side light."],["Corrugated Sheet","glacier",{"scale":4.5,"height":1.35},"A fine metallic wave relief."]],
    "quasicrystal": [["Fivefold Diffraction","lapis",{"density":5.0,"scale":3.4},"Gold and blue interference along five wave axes."],["Eleven Axes","neon",{"density":11.0,"scale":6.2},"Fine multiple symmetries in neon light."]],
    "mandelbrot-coast": [["Cardioid Coast","indigo",{"zoom":0.82,"bands":0.19},"A wide view with gently spaced color bands."],["Coastal Folds","gold",{"zoom":1.6,"bands":0.37},"More frequent color changes closer to the cardioid."]],
    "julia-filaments": [["Porcelain Island","glacier",{"real":-0.82,"imag":0.16},"Loose icy filaments on the complex plane."],["Mauve Mist","orchid",{"real":-0.61,"imag":0.36},"Warmer filaments from a different complex constant."]],
    "gray-scott": [["Coral Colony","reef",{"morphology":0.12,"steps":730,"scale":0.75},"Interlocking channels in turquoise and coral."],["Cell Islands","orchid",{"morphology":0.97,"steps":940,"scale":1.65},"A dense, mature island pattern in mauve."]],
    "moire-grid": [["Brass Screen","gold",{"density":18,"angle":4},"A dense gold grid with broad beat fields."],["Neon Printing Plate","neon",{"density":9,"angle":17},"Wider line spacing and more closely repeating bright spots."]],
    "orbit-trap": [["Coral Courtyard","reef",{"radius":.31,"straightness":0,"zoom":1.31},"Coral filaments emerge from a circular trap."],["Indigo Horizon","indigo",{"radius":.52,"straightness":1,"zoom":.94},"A straight trap with dense lines and an open background."]],
    'ringed-giant':[
      ['Blue Meridian','study-ion-tail',{radius:.73,tilt:.16,phase:.81},'A broad day side above a slim blue ring.'],
      ['Copper Crescent','study-iron-oxide',{radius:.49,tilt:.45,phase:-.41},'Warm ice dust crosses the night side.']],
    'aurora-fjord':[
      ['Violet Sound','study-ultraviolet-haze',{folds:3.2,horizon:.27,lift:.63},'Dense violet curtains and a broad reflection.'],
      ['Glacial Dawn','glacier',{folds:1.04,horizon:.62,lift:.8},'Long pale rays over a low shoreline.']],
    'kicked-rotor':[
      ['Quiet Resonance','lapis',{kick:.65,turns:9,zoom:.88},'An open phase portrait with repeating islands.'],
      ['Broken Orbits','study-solar-flare',{kick:2.08,turns:18,zoom:1.72},'A close view of chaotic boundaries in hot orange.']],
    'vortex-hologram':[
      ['Split Fringe','study-red-curtain',{charge:2,fringes:7,curvature:0},'Two extra red fringes split a parallel pattern.'],
      ['Golden Spiral','gold',{charge:9,fringes:1,curvature:-2.3},'Nine curved arms wind around a dark center.']],
    'scallop-brocade':[
      ['Porcelain Fans','study-blue-hydrangea',{scale:2.1,ribs:19,flare:.94},'Tall arcs with many fine flutes.'],
      ['Coral Coins','reef',{scale:4.7,ribs:7,flare:.52},'A tight overlap of shallow coral shells.']],
    'prism-steps':[
      ['Sunken Brass','gold',{scale:1.32,steps:8,inset:.92},'Deep, close-set brass terraces.'],
      ['Ice Blocks','study-mint-offset',{scale:3.8,steps:3,inset:.37},'Small blocks with a subtle stepped bevel.']],
    'cathedral-glass':[
      ['Amber Cloister','study-persimmon',{petals:6,lead:.024,opening:.32},'Wide petals and heavy amber tracery.'],
      ['Sea Chapel','abyss',{petals:15,lead:.009,opening:.57},'An intricate outer crown in deep ocean tones.']],
    'tidal-press':[
      ['Long Swell','study-blue-note',{rows:5,chop:.42,hatching:9},'Spacious blue waves cut with fine lines.'],
      ['Storm Print','study-obsidian-glass',{rows:11,chop:1.23,hatching:3},'Short breaking crests in smoky glass tones.']],
    "inversion-garden": [["Glass Flower","reef",{"density":4.0,"offset":0.74},"Loose floral networks with few mirror folds."],["Mirror Chamber","glacier",{"density":8.0,"offset":1.14},"Repeated inversion produces dense blue discs."]],
  };
  // Separate IDs keep the numbered studies stable across collection edits.
  const wallpapers = {
    'silk':['Redline','study-pulse-red',{threads:213,fold:2.21,spread:148},2912,'Fine scarlet ribbons meet across a black field.'],
    'folded-silk':['Nightfall','study-midnight-chrome',{scale:4.4,warp:1.43},81811,'Silver folds curve around deep black pools.'],
    'dune-light':['Afterglow','study-blue-hour-dunes',{scale:1.2,warp:1.05,grain:5},533,'A smooth wave of rose light crosses a blue ridge.'],
    'veined-marble':['Mineral Vein','study-verdigris-steel',{scale:3.25,warp:1.37},2117,'Soft jade channels twist through dark stone.'],
    'quasicrystal':['Frozen Glass','study-glacier-vein',{density:7,scale:1.6,facet:5.1},906,'Ice blue rings interlock across a sevenfold lattice.'],
    'contour-islands':['Salt Flats','study-dry-riverbed',{scale:1.65,density:11},431,'Fine contour lines follow pale ochre islands.'],
    'spiral-galaxy':['Night Bloom','study-ultraviolet-ink',{density:4,twist:5.3,inclination:2.85},5102,'Four violet arms spiral around an inclined galactic core.'],
    'ringed-giant':['Blue Eclipse','study-wet-asphalt',{radius:0.72,tilt:0.22,phase:0.18},1169,'A pale blue ring system crosses the shadow of a planet.'],
    'aurora-fjord':['Solstice','study-magnetic-north',{folds:2.45,horizon:0.3,lift:0.62},2398,'Green curtains of light reflect off a midnight fjord.'],
    'contour-mesh':['Lidar','study-laser-cathedral',{grid:76,relief:130,framing:1.88},716,'A luminous cyan terrain grid rises against black.'],
    'mycelial-flow':['Moonlit Silk','study-moon-jelly',{zoom:1.26,flow:2.55,trails:1800,weft:.35,drift:.79},2718,'A tide of silver filaments against deep indigo.'],
    'orbit-trap':['Tidal Lock','study-moon-jelly',{radius:0.66,straightness:0.63,zoom:1.65},2718,'Two arcs of tiny spirals enclose a pool of blue.'],
    'polar-lace':['Corona','study-magma-chamber',{density:7,twist:-3.45},193,'Seven waves of fire spiral into a dark center.'],
  };
  function presets(id) {
    const gen = generator(id);
    const base = create(id);
    const recipes = studies[id] ?? [
      ['Cool Tones','glacier',{},'The default generator form in a cool palette.'],
      ['Intaglio','indigo',{},'The default generator form in an indigo palette.'],
    ];
    const items=[{id:id+'-alap',name:gen.defaultPresetName ?? gen.name+' · Original study',description:gen.description ?? gen.name,state:base},
      ...recipes.map(([name,palette,values,description],index) => ({
        id:id+'-'+(index+1), name, description,
        state:{...base,seed:hash(id+'-'+index),palette,params:paramsFor(gen,values)}
      }))];
    if (wallpapers[id]) {
      const [name,palette,values,seed,description]=wallpapers[id];
      items.push({id:id+'-wallpaper',name,description,collection:'Wallpapers',
        state:{...base,seed,palette,params:paramsFor(gen,values)}});
    }
    return items;
  }
  function applyPreset(state, preset) {
    if (preset.generator !== state.generator) throw new RangeError('This preset belongs to another world.');
    const params = {...state.params};
    for (const key of Object.keys(params)) {
      if (!state.locks[key]) params[key] = preset.params[key];
    }
    const updated={...state,params,seed:state.locks.seed ? state.seed : preset.seed};
    if (state.locks.palette) return updated;
    return preset.palette==='custom' ? setCustomColors(updated,colors(preset),preset.colorNames) : setPalette(updated,preset.palette);
  }
  function upgradeRandomCatalog(state) {
    if(state.rngVersion===RNG_VERSION)return state;
    const updated=validate({...state,rngVersion:RNG_VERSION});
    // A migrated v1 file can carry the old 256-bin fallback into every subsequent draw.
    for(const entry of [updated,...Object.values(updated.memory)]){
      for(const key of ['threadDetail','orbitDetail']){
        if(entry.params[key]===0 && !entry.locks[key])entry.params[key]=100;
      }
    }
    return updated;
  }
  function serialize(state) { return JSON.stringify(validate(state), null, 2); }
  function deserialize(source) {
    if (typeof source !== 'string' || source.length > 1048576) throw new RangeError('Projects must be 1 MiB or smaller.');
    return validate(JSON.parse(source));
  }
  function history(initial, limit=80, onRatio=()=>{}) {
    if (!Number.isInteger(limit) || limit < 2 || limit > 1000) throw new RangeError('Invalid history limit.');
    let entries = [{text:serialize(initial)}];
    let index = 0;
    const current = () => deserialize(entries[index].text);
    return {current, canUndo:()=>index>0, canRedo:()=>index+1<entries.length,
      push(state, ratioChange) {
        const text = serialize(state);
        if (entries[index].text === text && !ratioChange) return current();
        entries = entries.slice(0,index+1);
        entries.push({text,ratioChange});
        if (entries.length > limit) entries.shift();
        index = entries.length-1;
        return current();
      },
      undo() { if(index>0)onRatio(entries[index--].ratioChange?.before); return current(); },
      redo() { if(index+1<entries.length)onRatio(entries[++index].ratioChange?.after); return current(); },
    };
  }
  globalThis.StudioModel = Object.freeze({generator, normalizeParameter, parameterPosition, upgradeRandomCatalog, palettes, colorLocks:Object.freeze(COLOR_LOCKS), colors, setCustomColors, setColorNames, create, validate, selectGenerator, setParam, setSeed, setPalette, toggleLock, randomize, shuffledWorlds, presets, applyPreset, serialize, deserialize, history, rng, paramGroup});
})();
