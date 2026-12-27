# Raszteres mezők

Az előnézetek a tényleges alapbeállításokkal és a 310-es seeddel készültek. A skalármezők a rövidebb képszélen normalizált globális koordinátákat használnak. Eltérő képaránynál több látszik a kompozícióból a hosszabb tengely mentén. A képpontok függetlenek, ezért a mezők sávokban is számolhatók. A skalármezők 1024 elemű sRGB színtáblát használnak, az Outrun tájkép pedig öt külön szerepet rendel a színekhez. Nagy frekvencián a kisméretű előnézetben aliasing jelentkezhet.

## Marble Veins

![Marble Veins](field-previews/veined-marble.png)

Multiscale noise bends thin layers of sediment.

Család: Mineral. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (0.5…9, alapérték 2.4). Size of the pattern along the shorter image edge.
- **Distortion** (0…1.8, alapérték 1.15). Amplitude of the internal displacement.

## Contour Islands

![Contour Islands](field-previews/contour-islands.png)

Closely spaced contour lines trace a height field built from noise octaves.

Család: Landscapes. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (0.5…9, alapérték 2.15). Size of the pattern along the shorter image edge.
- **Density** (2…18, alapérték 12). Number of repeating details.

## Tree Rings

![Tree Rings](field-previews/timber-rings.png)

Fine fibers and irregular annual bands follow a cross section cut away from the heart of the tree.

Család: Mineral. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (2…18, alapérték 7). Number of repeating details.
- **Distortion** (0…1.8, alapérték 0.56). Amplitude of the internal displacement.
- **Latewood** (0.1…1, alapérték 0.68). Density of dark wood deposited at the end of each season.
- **Cut offset** (0…2.7, alapérték 1.52). Move the heart of the trunk across the edge of the frame.
- **Fine grain** (0…1, alapérték 0.43). Reveal fine fibers between growth bands.

## Dune Light

![Dune Light](field-previews/dune-light.png)

Surface slopes catch the light along rolling dune crests.

Család: Landscapes. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (0.5…9, alapérték 3). Size of the pattern along the shorter image edge.
- **Distortion** (0…1.8, alapérték 0.7). Amplitude of the internal displacement.
- **Grain** (0…100, alapérték 20). Sand texture strength. Set to 0 for smooth dunes or 100 for the original texture.

## Folded Silk

![Folded Silk](field-previews/folded-silk.png)

Overlapping sine fields create shaded folds.

Család: Optics. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (0.5…9, alapérték 2.7). Size of the pattern along the shorter image edge.
- **Distortion** (0…1.8, alapérték 1.05). Amplitude of the internal displacement.

## Diffraction Basin

![Diffraction Basin](field-previews/fresnel-basin.png)

Waves from coherent point sources combine into bright and dark interference cells.

Család: Optics. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (3…21, alapérték 10). Number of repeating details.
- **Source distance** (0.18…1.3, alapérték 0.65). Distance from the emitters to the center.

## Resonant Plate

![Resonant Plate](field-previews/chladni-plate.png)

Nodal lines from two vibration modes of a rectangular plate.

Család: Optics. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (2…12, alapérték 5). Number of repeating details.
- **Band width** (0.04…0.5, alapérték 0.12). Width of the bright region.
- **Mode separation** (1…12, alapérték 4). Interval between the two standing waves.
- **Plate curvature** (0…1.35, alapérték 0.31). Bend the vibrating surface along two axes.

## Polar Lace

![Polar Lace](field-previews/polar-lace.png)

Radial harmonics intersect a logarithmic spiral grid.

Család: Geometry. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (3…18, alapérték 9). Number of repeating details.
- **Twist** (-4…4, alapérték 1.7). Logarithmic angular offset.

## Merging Lagoons

![Merging Lagoons](field-previews/metaball-lagoon.png)

Contours of overlapping inverse-square fields form soft islands.

Család: Fields. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (3…14, alapérték 7). Number of repeating details.
- **Source radius** (0.08…0.38, alapérték 0.2). Relative reach of each point source.

## Stained Glass

![Stained Glass](field-previews/glass-cells.png)

Voronoi cell centers set the colors. Distance differences define the edges.

Család: Geometry. Pixelenkénti költség: 9 szomszéd.

- **Scale** (0.5…9, alapérték 3.9). Size of the pattern along the shorter image edge.
- **Band width** (0.04…0.5, alapérték 0.12). Width of the bright region.

## Halftone Screen

![Halftone Screen](field-previews/halftone-screen.png)

Local noise sets dot size on a rotated screen.

Család: Print. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (4…32, alapérték 14). Number of repeating details.
- **Scale** (0.5…9, alapérték 2). Size of the pattern along the shorter image edge.

## Caustic Network

![Caustic Network](field-previews/caustic-network.png)

Two interfering wave surfaces share a network of bright contours.

Család: Optics. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (0.5…9, alapérték 3.8). Size of the pattern along the shorter image edge.
- **Band width** (0.04…0.5, alapérték 0.1). Width of the bright region.

## Gabor Weave (archív)

![Gabor Weave](field-previews/gabor-weave.png)

Overlapping waves with compact, curved envelopes form a directional field.

Család: Fields. Pixelenkénti költség: 9 hullámmag.

- **Scale** (0.5…9, alapérték 2.9). Size of the pattern along the shorter image edge.
- **Density** (1…10, alapérték 4). Number of repeating details.
- **Thread curvature** (0…1.4, alapérték 0.61). Bend the local interference bands.

## Saddle Surface

![Saddle Surface](field-previews/saddle-grid.png)

A hyperbolic product field and saddle contours form an optical grid.

Család: Geometry. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (0.5…9, alapérték 4). Size of the pattern along the shorter image edge.
- **Band width** (0.04…0.5, alapérték 0.16). Width of the bright region.

## Spiral Galaxy

![Spiral Galaxy](field-previews/spiral-galaxy.png)

Interstellar dust gathers in logarithmic arms around a dense core.

Család: Cosmos. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Spiral arms** (2…7, alapérték 3). Number of repeating details.
- **Arm twist** (1…7, alapérték 3.8). Winding angle of the arms around the galactic center.
- **Disc inclination** (1…3.8, alapérték 1.76). View the spiral from above or along its edge.
- **Zoom** (0.38…2.8, alapérték 1.08). Move from a distant group of galaxies into a dust lane.
- **Galaxies** (1…4, alapérték 1). Number of luminous disks in the frame.
- **Dust lanes** (0…1, alapérték 0.63). How much light is absorbed by the dust between arms.
- **Star field** (0…1.8, alapérték 0.87). Brightness of individual stars and stellar clusters.
- **Disc angle** (-135…135, alapérték -14). Rotate the primary disk in degrees.

## Relief Print

![Relief Print](field-previews/egg-carton.png)

Light on a periodic relief surface brings out its contours.

Család: Geometry. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (0.5…9, alapérték 2.1). Size of the pattern along the shorter image edge.
- **Relief depth** (0.2…5, alapérték 2.2). Strength of the surface slope.

## Quasicrystal

![Quasicrystal](field-previews/quasicrystal.png)

Evenly rotated plane waves build aperiodic rosettes.

Család: Optics. Pixelenkénti költség: 3–11 hullám.

- **Density** (3…11, alapérték 5). Number of repeating details.
- **Scale** (0.5…9, alapérték 2.5). Size of the pattern along the shorter image edge.
- **Facet sharpness** (1…19, alapérték 9.5). Contrast and width of the rosette edges.
- **Zoom** (0.24…2.5, alapérték 0.9). Zoom out for a larger patch of the interference pattern.
- **Edge light** (0…1, alapérték 0.57). Illuminate the fine boundaries between facets.

## Mandelbrot Coast (archív)

![Mandelbrot Coast](field-previews/mandelbrot-coast.png)

Escape times of the z²+c map near the main cardioid.

Család: Fractals. Pixelenkénti költség: legfeljebb 58 iteráció.

- **Zoom** (0.65…7, alapérték 1.1). Magnification of the complex-plane view.
- **Band spacing** (0.05…0.48, alapérték 0.23). Period of the escape-time color scale.

## Julia Filaments

![Julia Filaments](field-previews/julia-filaments.png)

Escape times for a fixed complex constant reveal colored filaments.

Család: Fractals. Pixelenkénti költség: legfeljebb 46 iteráció.

- **Real component** (-0.92…-0.28, alapérték -0.73). Real part of the complex constant.
- **Imaginary component** (0.06…0.55, alapérték 0.19). Imaginary part of the complex constant.

## Inversion Garden

![Inversion Garden](field-previews/inversion-garden.png)

Repeated folds and circle inversions build layered floral discs.

Család: Fractals. Pixelenkénti költség: 2–9 hajtás.

- **Density** (2…9, alapérték 5). Number of repeating details.
- **Offset** (0.48…1.35, alapérték 0.86). Axis of the mirror fold.

## Reaction Garden

![Reaction Garden](field-previews/gray-scott.png)

Two reacting and diffusing substances grow spots, dividing islands and labyrinths.

Család: Simulation. Pixelenkénti költség: 16 koncentrációérték bikubikus interpolációja.

- **Reaction balance** (0…1, alapérték 0.6). Adjust feed and decay together.
- **Growth time** (80…960, alapérték 480). Simulation steps since the initial spots.
- **Scale** (0.55…2, alapérték 1). Size of the pattern along the shorter image edge.
- **Edge relief** (0…1, alapérték 0.72). Catch the light along the reaction front.
- **Flow bend** (0.14…1.22, alapérték 0.58). Curve the fronts in the image plane without enlarging lattice cells.

## Moiré Grid

![Moiré Grid](field-previews/moire-grid.png)

Two rotated square grids create broad interference bands from fine lines.

Család: Optics. Pixelenkénti költség: hat koszinusz.

- **Density** (6…24, alapérték 12). Number of repeating details.
- **Angle difference** (2…22, alapérték 8). Angle between the two grid axes in degrees.

A két négyzetrács hullámvektorainak különbsége adja a nagyobb léptékű verést. Ha a rácsfrekvencia f és a szögkülönbség θ, a verés periódusa 1 / (2f sin(θ/2)) a mező koordinátaegységében. A seed a közös tájolást és a relatív fázist változtatja. A sűrű beállítások finom vonalai kis bélyegképen aliasolhatnak. A generátor raszteres PNG-sávokban exportálható.

## Orbit Trap (archív)

![Orbit Trap](field-previews/orbit-trap.png)

Near passes of a complex orbit to a circle or line trace the fractal filaments.

Család: Fractals. Pixelenkénti költség: legfeljebb 36 komplex iteráció.

- **Trap position** (0.12…0.9, alapérték 0.42). Circle radius or vertical offset of the line from the center.
- **Trap shape** (0…1, alapérték 0.28). Zero uses a circle, one uses a horizontal line. Intermediate values blend the distances.
- **Zoom** (0.75…2.1, alapérték 1.15). Magnification of the complex-plane view.

A z ← z² + c pálya kezdőpontja a képpont komplex koordinátája. A seed a c állandót és a kompozíció tájolását is módosítja. Az egyes lépésekben mért két távolság a körhöz ||z| − r|, az egyeneshez |Im(z) − r|. A választott keverék legkisebb értéke világosítja a pixelt, a késői találat visszafogottabb tónust kap. A számítás legfeljebb 36 lépésig vagy a 8 egységnyi szökési sugárig tart. Nagyításkor több látszik a véges iteráció apró részleteiből. A generátor raszteres PNG-sávokban exportálható.

## Rössler Coil

![Rössler Coil](field-previews/rossler-coil.png)

Oblique projection of the spiral trajectory of the Rössler system.

Család: Simulation. Pixelenkénti költség: felbontásfüggő pályasűrűség, legfeljebb 16 millió cella.

- **Zoom** (0.55…1.8, alapérték 1.13). Magnification of the simulated orbit or grid.
- **Feedback** (4.8…6.2, alapérték 5.7). Damping of the third state variable.
- **Orbit points** (12000…100000, alapérték 48000). Base sample budget after warm-up. Large images use additional samples.
- **Orbit detail** (0…100, alapérték 100). Higher values resolve finer paths at export size. Set to 0 for the original 256 × 256 rendering.
- **Elevation** (-78…78, alapérték 32). Tilt the orbital plane toward or away from the viewer.
- **Orbit rotation** (-135…135, alapérték -34). Turn the coil around its vertical axis.
- **Coil opening** (0.12…1.42, alapérték 0.84). Stretch the excursion away from the plane.

Középpontos integrálás 0,044-es időlépéssel, két állítható forgástengely. Az első 800 állapot kimarad. Az egymást követő pályapontokat folytonos ívként mintavételezzük.

## Hénon Fold

![Hénon Fold](field-previews/henon-fold.png)

A fan of projected quadratic orbits traces overlapping ribbons.

Család: Simulation. Pixelenkénti költség: felbontásfüggő pályasűrűség, legfeljebb 16 millió cella.

- **Zoom** (0.55…1.8, alapérték 1.18). Magnification of the simulated orbit or grid.
- **Fold** (1.25…1.4, alapérték 1.4). Coefficient of the quadratic term.
- **Softness** (1…12, alapérték 2). Smoothing radius of the density grid.
- **Orbit detail** (0…100, alapérték 100). Higher values resolve finer paths at export size. Set to 0 for the original 256 × 256 rendering.
- **Fold spread** (0.22…1.62, alapérték 1.02). Open a fan of nested projections.
- **Ribbon arc** (0.35…2.4, alapérték 1.18). Bend the stack of folds around its center.
- **Roll** (-1.6…1.6, alapérték -0.38). Rotate the whole family of ribbons.

100 elforgatott vetület és 81 000 alapminta. A hajtási együttható a vetületet és a pályacsaládot is befolyásolja.

## Ikeda Knot

![Ikeda Knot](field-previews/ikeda-knot.png)

An optical cavity map rotates the field by an intensity-dependent phase.

Család: Simulation. Pixelenkénti költség: felbontásfüggő pályasűrűség, legfeljebb 16 millió cella.

- **Zoom** (0.55…1.8, alapérték 1.2). Magnification of the simulated orbit or grid.
- **Feedback** (0.83…0.92, alapérték 0.89). Amplitude of the returning field.
- **Orbit points** (12000…100000, alapérték 48000). Base sample budget after warm-up. Large images use additional samples.
- **Orbit detail** (0…100, alapérték 100). Higher values resolve finer paths at export size. Set to 0 for the original 256 × 256 rendering.
- **Phase depth** (5.65…6.55, alapérték 5.98). Phase shift of the returning beam.
- **Lens rotation** (-1.55…1.55, alapérték 0.29). Rotate the focal plane of the returning beam.

A nyaláb fázisa kismértékben változik. A távoli medencébe kilépő pálya új kezdőpontról folytatódik.

## De Jong Smoke

![De Jong Smoke](field-previews/dejong-smoke.png)

Sine and cosine maps build a dense cloud of orbit points.

Család: Simulation. Pixelenkénti költség: felbontásfüggő pályasűrűség, legfeljebb 16 millió cella.

- **Zoom** (0.55…1.8, alapérték 1.19). Magnification of the simulated orbit or grid.
- **Torsion** (0.45…4.7, alapérték 1.83). Feedback of one sine term.
- **Orbit points** (12000…100000, alapérték 74000). Base sample budget after warm-up. Large images use additional samples.
- **Orbit detail** (0…100, alapérték 100). Higher values resolve finer paths at export size. Set to 0 for the original 256 × 256 rendering.
- **Phase shift** (-1.45…1.45, alapérték 0.24). Offset the two feedback waves.
- **Filament focus** (0.1…1, alapérték 0.91). Resolve narrow ridges in the orbit density.

A folyamat a teljes render előtt nyolc paraméterkombinációig ellenőrzi a pálya lefedését, majd szükség esetén rögzített tartalék leképezést használ.

## Turing Skin

![Turing Skin](field-previews/turing-activator.png)

A cubic activator and faster-diffusing inhibitor produce stripes and spots.

Család: Simulation. Pixelenkénti költség: mintavétel 256²-es szimulációrácsból.

- **Zoom** (0.55…1.8, alapérték 1). Magnification of the simulated orbit or grid.
- **Growth time** (10…600, alapérték 230). Number of discrete simulation steps.
- **Activation** (0.67…0.85, alapérték 0.77). Linear self-feedback of the activator.
- **Edge relief** (0…1, alapérték 0.72). Catch the light along the reaction front.
- **Flow bend** (0.14…1.22, alapérték 0.58). Curve the fronts in the image plane without enlarging lattice cells.

Periodikus rács, lokális köbös aktiváció, kilencpontos diffúzió. A képnagyítás interpolációt használ.

## Brusselator

![Brusselator](field-previews/brusselator-cells.png)

The autocatalytic A + U²V reaction produces a cellular diffusion pattern.

Család: Simulation. Pixelenkénti költség: mintavétel 256²-es szimulációrácsból.

- **Zoom** (0.55…1.8, alapérték 1.04). Magnification of the simulated orbit or grid.
- **Growth time** (40…650, alapérték 420). Number of discrete simulation steps.
- **Feed** (1.74…2.04, alapérték 1.92). The B parameter of the Brusselator.
- **Edge relief** (0…1, alapérték 0.72). Catch the light along the reaction front.
- **Flow bend** (0.14…1.22, alapérték 0.58). Curve the fronts in the image plane without enlarging lattice cells.

Periodikus rács, két eltérő diffúziós együttható és U²V autokatalízis. A koncentráció korlátozott tartományon belül marad.

## Excitable Waves

![Excitable Waves](field-previews/excitable-waves.png)

Brief pulses propagate through a FitzHugh–Nagumo excitable medium.

Család: Simulation. Pixelenkénti költség: mintavétel 256²-es szimulációrácsból.

- **Zoom** (0.55…1.8, alapérték 1). Magnification of the simulated orbit or grid.
- **Growth time** (40…240, alapérték 80). Number of discrete simulation steps.
- **Recovery** (0.18…0.47, alapérték 0.3). Return rate of the slow variable.
- **Edge relief** (0…1, alapérték 0.72). Catch the light along the reaction front.
- **Flow bend** (0.14…1.22, alapérték 0.58). Curve the fronts in the image plane without enlarging lattice cells.

Periodikus rács. A magokból kiinduló gyors gerjesztés mellett lassú regeneráció fut. A kiválasztott időpont statikus állapot.

## Snowflake Front

![Snowflake Front](field-previews/snowflake-front.png)

Six radial spines grow cut-glass plates, tapered arms and fine ice needles.

Család: Mineral. Pixelenkénti költség: analitikus távolságok hatszoros szimmetriában.

- **Zoom** (0.55…1.8, alapérték 0.96). Magnification of the simulated orbit or grid.
- **Growth time** (40…80, alapérték 60). Set the length of the central spines.
- **Branching** (0.25…0.84, alapérték 0.65). Add branches and extend their tips.
- **Crystal bevel** (0…1, alapérték 0.8). Gloss and edge contrast along crystal branches.
- **Plate width** (0.08…0.44, alapérték 0.28). Grow translucent hexagons around the central star.

Hat tükrözött jégág. A tűk élsimítása a kimeneti pixel méretéhez igazodik.

## Crystal Grains

![Crystal Grains](field-previews/faceted-nucleation.png)

Anisotropic growth fronts meet between weighted seeds.

Család: Mineral. Pixelenkénti költség: kilenc szomszédos mag anizotrop távolsága.

- **Scale** (1.3…4.2, alapérték 2.4). Size of the pattern along the shorter image edge.
- **Crystal directions** (4…12, alapérték 6). Number of polygon directions.

Súlyozott növekedési modell helyi magokkal. A használt távolság geometriai idealizáció.

## Dendritic Plate

![Dendritic Plate](field-previews/dendritic-front.png)

Long currents split into three scales of slanted frost needles on tinted glass.

Család: Mineral. Pixelenkénti költség: három elágazási szint helyi távolságai.

- **Zoom** (0.55…1.8, alapérték 1.12). Magnification of the simulated orbit or grid.
- **Growth time** (40…90, alapérték 70). Extend the lateral branches across the glass.
- **Directional bias** (0.22…0.85, alapérték 0.62). Change the spacing and slant of the needles.
- **Crystal bevel** (0…1, alapérték 0.8). Gloss and edge contrast along crystal branches.
- **Frond angle** (-0.88…0.88, alapérték -0.43). Rotate the direction of growth across the glass.

A jégpáfrány három szinten ágazik el, hajlásszögét és hosszát folytonos koordinátákon számítjuk.

## Airy Disc

![Airy Disc](field-previews/airy-aperture.png)

Far-field diffraction from a circular aperture with a central mask.

Család: Optics. Pixelenkénti költség: interpoláció 2048 tagú intenzitástáblából.

- **Density** (3…16, alapérték 9). Number of repeating details.
- **Central obstruction** (0…0.78, alapérték 0.42). Inner disc radius relative to the aperture.

A távoli diffrakció amplitúdóját 32 szögminta közelíti. A maszk gyűrűs, a táblán kívüli intenzitást nullának vesszük.

## Newton Rings

![Newton Rings](field-previews/newton-film.png)

Two reflected waves interfere as a curved thin film changes thickness.

Család: Optics. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (4…22, alapérték 11). Number of repeating details.
- **Wedge slope** (0…0.85, alapérték 0.35). Linear thickness gradient in addition to the curvature.

A görbület és a lineáris dőlés a rétegvastagságot, két eltérő hullámfrekvencia az intenzitást adja. A sűrű gyűrűk kis bélyegképen aliasolhatnak.

## Talbot Weave

![Talbot Weave](field-previews/talbot-grating.png)

Spatial frequencies combine at the self-imaging distance of a periodic grating.

Család: Optics. Pixelenkénti költség: hat térfrekvencia.

- **Density** (4…16, alapérték 9). Number of repeating details.
- **Talbot distance** (0.12…1.25, alapérték 0.63). Propagation distance in units of the self-imaging length.

A négyszögszerű rács amplitúdójának hat felharmonikusa szerepel. A terjedési távolság a kép egyik tengelye mentén változik.

## Zone Plate Beats

![Zone Plate Beats](field-previews/moire-zone.png)

Two quadratic-phase zone plates produce curved beat bands.

Család: Optics. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (5…20, alapérték 12). Number of repeating details.
- **Plate offset** (0.06…0.7, alapérték 0.28). Distance between the centers of the zone plates.

Az összegzett képen a különbségi fázis és az egyes zónalemezek finomabb struktúrája együtt látszik.

## Photoelastic Stress

![Photoelastic Stress](field-previews/polarized-stress.png)

Stress axes and retardation in a loaded sample viewed through crossed polarizers.

Család: Optics. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (3…17, alapérték 9). Number of repeating details.
- **Load spacing** (0.22…0.9, alapérték 0.57). Half the distance between the positive and negative stress sources.

A két szabályozott mérőpont körüli mező optikai közelítés. A tónus a helyi szögből és a fáziskésleltetésből adódik.

## Mycelium Flow

![Mycelium Flow](field-previews/mycelial-flow.png)

Particles leave threads in a divergence-free flow derived from noise.

Család: Organic. Pixelenkénti költség: folytonos részecskeívek, legfeljebb 16 millió sűrűségcella.

- **Zoom** (0.55…1.8, alapérték 1.08). Magnify the full-frame flow. The lowest setting still fills the canvas.
- **Flow scale** (1.2…5.4, alapérték 2.8). Number of cells in the noise-derived velocity field.
- **Threads** (400…2400, alapérték 1700). Number of independent particle trails.
- **Thread detail** (0…100, alapérték 100). Resolve finer strands at export size. Lower to reduce render cost.
- **Cross flow** (0…0.76, alapérték 0.27). Deflect neighboring trails across the current.
- **Drift** (-0.98…0.98, alapérték 0.46). Carry the strands across the frame on a curved current.

Az örvénylő sebesség zajmező véges differenciáiból készül. Minden részecske legfeljebb 52 lépést tesz. A pályapontokat Catmull–Rom ívek kötik össze. A régi fájlok Thread detail 0 beállítása megtartja a 256²-es pontrácsot. A v4 a teljes látómezőből és pereméről indítja a részecskéket.

## Leaf Veins

![Leaf Veins](field-previews/leaf-venation.png)

Successively finer veins branch from a curved midrib toward the leaf margin.

Család: Organic. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (4…14, alapérték 8). Number of repeating details.
- **Distortion** (0…1.8, alapérték 0.55). Amplitude of the internal displacement.

A főér és oldalerek növényi geometriát közelítő analitikus mezők. A levél kontúrja lezárja a mezőt.

## Cell Membranes

![Cell Membranes](field-previews/cell-membranes.png)

Nuclei sit inside soft cell walls separated by thin membranes.

Család: Organic. Pixelenkénti költség: kilenc sejtközéppont mezője.

- **Scale** (1.7…5.5, alapérték 3). Size of the pattern along the shorter image edge.
- **Distortion** (0…1.8, alapérték 0.38). Amplitude of the internal displacement.

A sejtközéppontok Gauss-mezői csak a környező kilenc cellából járulnak hozzá. A két összehasonlítható súlyú mag határán erősödik a hártya.

## Lichen Colonies

![Lichen Colonies](field-previews/lichen-colonies.png)

Thresholded noise at several scales creates colonies with grainy circular margins.

Család: Organic. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Scale** (1.5…7.5, alapérték 4.1). Size of the pattern along the shorter image edge.
- **Coverage** (0.33…0.68, alapérték 0.5). Lower values allow more colonies.

Zajküszöbbel és peremvastagsággal leírt geometria. A legfinomabb szemcse kis előnézeten összemosódhat.

## Siphonophore (archív)

![Siphonophore](field-previews/siphonophore.png)

Translucent ribbed chambers follow a curved body axis.

Család: Organic. Pixelenkénti költség: rögzített számú aritmetikai és mezőművelet.

- **Density** (4…16, alapérték 10). Number of repeating details.
- **Distortion** (0…1.8, alapérték 0.75). Amplitude of the internal displacement.

A kamrák közös, ívelt tengelyen sorakoznak. A fény a kamrahatárt és a sávozott belsőt rajzolja ki.

## Synthwave / Outrun

![Synthwave / Outrun](field-previews/synthwave-outrun.png)

A striped sun above mountain ridges, a glowing perspective grid and palm silhouettes.

Család: Landscapes. Pixelenkénti költség: két gerincprofil, napmaszk vagy talajvetület és soronként metszett pálmapoligonok.

- **Horizon** (0.36…0.77, alapérték 0.62). Horizon position measured from the top of the image.
- **Sun disc** (0.085…0.33, alapérték 0.23). Solar radius relative to the shorter image edge.
- **Glow** (0…1, alapérték 0.75). Intensity of the atmospheric halo and neon lines.
- **Grid spacing** (0.18…0.64, alapérték 0.36). Longitudinal and transverse divisions of the perspective grid.
- **Highway** (0…1, alapérték 0). Width of the dark road. At zero the grid runs continuously.
- **Palms** (0…1, alapérték 0). Silhouette size. At zero the foreground stays open.

A nap és a horizont a képhez igazodik. Két zajprofil adja a hegygerinceket. A talajsík perspektivikus távolságából számolt vonalak a horizontnál elhalványulnak. A pálmák fogazott levélpoligonok, a teljes kompozíció globális koordinátákon, PNG-sávonként is kirajzolható.

## Burning Ship (archív)

![Burning Ship](field-previews/burning-ship.png)

Folded complex orbits carve dark hulls and branching masts into escape-time contours.

Család: Fractals. Pixelenkénti költség: legfeljebb 72 iteráció.

- **Magnification** (0.65…7, alapérték 1.3). Move from the full hull into the antenna near its bow.
- **Contour frequency** (0.08…0.75, alapérték 0.32). Set the spacing between escape-time contours.

A komplex komponensek abszolútértéke utáni négyzetes iteráció. A lépéshatáron belül nem kilépő pontok sötétek.

## Newton Basins

![Newton Basins](field-previews/newton-basins.png)

Three cubic roots divide the plane into basins with interlocking boundaries.

Család: Fractals. Pixelenkénti költség: legfeljebb 40 Newton-lépés.

- **Relaxation** (0.55…1.6, alapérték 1). Scale each Newton step to change the basin boundaries.
- **Magnification** (0.55…4, alapérték 1.1). Magnify the boundary near the center of the three basins.

A három köbgyök befogási tartománya. A pólus és a lépéshatáron belül nem konvergáló pont sötét.

## Ringed Giant

![Ringed Giant](field-previews/ringed-giant.png)

A grazing light reveals the cloud belts of a planet between the near and far sides of an icy ring.

Család: Space. Pixelenkénti költség: egy gömbmetszet vagy vetített gyűrű és sávos zaj.

- **Planet radius** (0.29…0.87, alapérték 0.61). Size of the planet relative to half the short edge.
- **Ring opening** (0.09…0.61, alapérték 0.29). Open the projected ring plane towards the viewer.
- **Light phase** (-0.78…0.95, alapérték 0.42). Move the terminator across the cloud deck.

A gyűrűk és a bolygó láthatósága analitikus. Az árnyék közelítő, álló képen a gyűrű széle kilóghat.

## Aurora Fjord

![Aurora Fjord](field-previews/aurora-fjord.png)

Ribbons of polar light and a distant ridgeline ripple in a dark inlet.

Család: Landscapes. Pixelenkénti költség: két függöny és rétegezett hegyprofil.

- **Curtain folds** (0.65…4.2, alapérték 1.8). Gather the curtains into tighter folds.
- **Waterline** (0.07…0.75, alapérték 0.45). Balance the sky and its reflection.
- **Curtain height** (0.15…0.85, alapérték 0.53). Extend the rays above the lower rim.

A víztükör zajjal eltolt függőleges mintavétel, a part helye rögzített a seed forgatásakor is.

## Kicked Rotor

![Kicked Rotor](field-previews/kicked-rotor.png)

Repeated momentum kicks reveal stable islands inside a chaotic sea on the phase plane.

Család: Chaos. Pixelenkénti költség: 4–24 standard leképezés az érintővektorral.

- **Kick strength** (0.28…3.8, alapérték 1.36). Control how strongly the rotor changes momentum.
- **Iterations** (4…24, alapérték 14). Follow each trajectory for this many kicks.
- **Magnification** (0.6…2.4, alapérték 1.28). Zoom in around the central stable island.

A standard leképezés véges idejű nyúlását ábrázolja. Nem aszimptotikus Ljapunov-kitevő. Erős nyúlásnál a finom rajzolat kontrasztja csökken.

## Vortex Hologram

![Vortex Hologram](field-previews/vortex-hologram.png)

A tilted reference beam splits into forked fringes around a spiral wavefront.

Család: Optics. Pixelenkénti költség: egy komplex nyalábpár intenzitása.

- **Vortex charge** (1…12, alapérték 5). Number of extra fringes around the dark core.
- **Reference tilt** (1…12, alapérték 4). Increase the number of interference bands.
- **Wave curvature** (-4…4, alapérték 1.45). Bend straight fringes into open or closed rings.

A hullámok intenzitása skaláris. A magasabb töltés az origó közelében nagy felbontást igényel.

## Scallop Brocade

![Scallop Brocade](field-previews/scallop-brocade.png)

Overlapping shells carry radiating ribs, growth lines and a pale nacre rim.

Család: Organic. Pixelenkénti költség: legfeljebb két kagylósor és egy helyi polármező.

- **Scale** (1.3…6, alapérték 3.1). Size of the pattern along the shorter image edge.
- **Radial ribs** (4…24, alapérték 12). Number of ridges across each shell.
- **Shell flare** (0.46…0.98, alapérték 0.79). Curve the scalloped lower edges.

Az átfedés soronként történik. Sűrű bordázatnál a kis előnézetben interferencia jelenhet meg.

## Prism Steps

![Prism Steps](field-previews/prism-steps.png)

Three rhombus faces fold into an isometric grid of stepped reliefs with alternating depths.

Család: Geometry. Pixelenkénti költség: három sorból a legközelebbi középpont és három lehetséges lap.

- **Scale** (0.95…5, alapérték 2.2). Size of the pattern along the shorter image edge.
- **Terraces** (2…10, alapérték 5). Carve nested ledges into each diamond.
- **Recess depth** (0.05…0.96, alapérték 0.68). Deepen the center and shade the terrace edges.

A három rombuszlap a térhatás illúzióját adja, a nézőpont izometrikus és rögzített.

## Cathedral Glass

![Cathedral Glass](field-previews/cathedral-glass.png)

Mirror sectors turn offset circles into a rose window with lead seams and jewel-like panes.

Család: Geometry. Pixelenkénti költség: négy ívtávolság és három koncentrikus kör.

- **Rose petals** (4…18, alapérték 9). Number of mirrored lobes around the center.
- **Lead width** (0.004…0.045, alapérték 0.014). Widen the dark outlines of each pane.
- **Inner rose** (0.18…0.7, alapérték 0.41). Move the inner row of circular arches.

A tükrözött körívek síkbeli mintázatot alkotnak. Vastag ólomkeretnél az apró rekeszek bezáródhatnak.

## Tidal Press

![Tidal Press](field-previews/tidal-press.png)

Stacked wave profiles break into fine engraved foam lines towards the foreground.

Család: Landscapes. Pixelenkénti költség: legfeljebb négy egymást takaró hullámfront.

- **Wave rows** (4…15, alapérték 8). Layer more swells between the top and bottom.
- **Choppiness** (0.14…1.3, alapérték 0.83). Sharpen and lift the windward crests.
- **Engraved lines** (2…11, alapérték 6). Cut more fine lines into each wave.

A rétegeket analitikus hullámprofilok határolják. A sűrű karcolás kisméretű előnézeten összemosódhat.

A Reakciókert 256 × 256-os periodikus rácson integrálja a Gray–Scott-egyenleteket. Az A és B koncentráció diffúziós együtthatója 0,21 és 0,105. Az AB² reakció az első anyagot fogyasztja, a másodikat termeli. Egy Euler-lépés időegysége 1. A reakcióarány a betáplálást 0,025–0,046 és a lebomlást 0,054–0,064 között összekapcsolva vezérli. A seed a kezdeti foltok helyét, méretét és koncentrációját választja ki. A rácsot egy rendereléshez egyszer számoljuk ki, majd az export minden sávja ugyanazt mintavételezi. A nagyítás megőrzi a mintát, a szimuláció részletességét a fix rács korlátozza.

## Szakirodalom

A hullámmag és Gauss-burkoló kombinálásának szakirodalmi háttere: [Lagae és mtsai., Procedural Noise using Sparse Gabor Convolution, SIGGRAPH 2009](https://doi.org/10.1145/1531326.1531360). A stúdió saját egyszerűsített, rácsra helyezett magokat használ.
