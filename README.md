# ENTROPY STUDIO

Create procedural art in a single offline HTML file. Open **[Entropy-Studio.html](Entropy-Studio.html)** in a desktop browser to explore 72 active visual worlds, 228 presets and 250 palettes. All rendering and export run locally.

![The studio showing Spiral Galaxy, with the generator library on the left and editing controls on the right](docs/screenshots/studio-v71.jpg)

## Artwork controls in v71

Use the **←** button beside **Random** to go back one step with Random history closed. After a reload, the button can recover the preceding recent draw when the current artwork and aspect ratio match the saved history.

- **Spiral Galaxy** lets you frame one to four galaxies. Try **Zoom**, **Galaxies** and **Disc inclination** in Quick edit. Advanced adds control over the arms, dust lanes, stars and orientation.
- Zoom out to **0.24** in **Quasicrystal** and adjust **Facet sharpness** independently. **Tree Rings** layers fine grain over softer bands.
- **Reaction Garden**, **Turing Skin**, **Brusselator** and **Excitable Waves** use a 256 × 256 simulation, diagonal diffusion and cubic sampling. **Snowflake Front** and **Dendritic Plate** draw branching ice at output resolution.
- Tilt and rotate **Rössler Coil**, bend the layers of **Hénon Fold** or adjust **Filament focus** in **De Jong Smoke**. **Ikeda Knot** checks for short orbits before rendering. **Mycelium Flow** sweeps strands across the frame with **Drift**.
- **Gabor Weave** and **Orbit Trap** are archived. **Moonlit Silk** takes the place of **Tidal Lock** in Wallpapers.

## Wallpapers and color sets in v70

Open **Wallpapers** above the preset strip for twelve ready-to-edit compositions. Start with **Redline** for black and scarlet ribbons, **Solstice** for a northern sky, or **Nightfall** for liquid silver. Each preset has a fixed seed and its own palette. Your locks still apply. Use the default 16∶9 canvas for the framing shown in this v70 reference.

![Twelve wallpaper presets rendered by the studio](docs/wallpapers-v70.jpg)

### Try six palettes on the same artwork

1. Select **Compare** beside **Color palette**, or press **Ctrl+K** and type *Compare palettes*. Six previews use your current world, seed, parameters, canvas ratio and locked colors.
2. Use **New 90** to browse the 15 new families. Search by name or hex, filter by family, or shuffle the results. Click a preview to apply it. Undo restores the previous artwork.
3. Star up to 12 palettes. The star count opens your shortlist. **Use in pool** lets you review it before changing the colors available to Random, RND and Full random. Stars are saved locally where browser storage is available.
4. **Export ZIP** renders the starred palettes on the current composition without changing the open project. Choose a long edge from 1280 to 3840 pixels and PNG, JPEG or WebP. JPEG and WebP use 100% quality. Each ZIP includes a manifest and one editable artwork file per image. Large sets have separate download links. Download all parts before closing the dialog.

The artwork files contain the generator settings and colors. Use the manifest for output dimensions. The node graph, animation and local shortlist stay out of these files. The full **Save project** command includes the graph and timeline. High-resolution exports need a browser with worker rendering.

[View all 90 new palettes on Silk Stream and Newton Basins](docs/palettes-v70.jpg)

## What changed in v68

The desktop canvas adapts to the available browser height. Random, its controls and the preset strip stay visible on a typical 1080p display. The library scrolls independently. New work opens in Aurora Arc. Opening saved work keeps its colors.

- **Resonant Plate** changes the spacing between vibration modes. Open Advanced to bend the plate. **Quasicrystal** has a facet sharpness control.
- **Tree Rings** and **Gabor Weave** use continuous bands. Reaction Garden, Turing Skin, Brusselator and Excitable Waves use a larger simulation grid with cubic interpolation and adjustable edge relief.
- **Spiral Galaxy** adds inclination, dust lanes and stars. **Hénon Fold** layers projected trajectories. **De Jong Smoke** explores a wider torsion range and screens out short cycles. **Ikeda Knot** accumulates multiple returning beams.
- **Mycelium Flow** seeds the visible frame including its margins. **Framing** controls how tightly Harmonograph, Branching Canopy, Terrain Mesh and Clifford Cloud fill the image.

[Compare nine compositions at the same seed](docs/entropy-comparison.jpg) · [Inspect eight 4K crops](docs/entropy-detail.jpg) · [Compare random variations and grain levels](docs/entropy-variations.jpg)

**Existing projects.** Open a saved artwork to keep its original renderer. Select **Update this artwork** to try the revised controls and catalog. Undo reverts the change. New draws exclude Mandelbrot Coast, Siphonophore, Burning Ship, Braided River, Branching Canopy, Gabor Weave and Orbit Trap. Existing saved artwork and interrupted batches still have their original renderers. If your pool contained only archived worlds, choose an active world or reset the pool.

## Create your first artwork

1. Start with **Silk Stream** or choose a generator from the library. **All presets** lets you search by preset or world name.
2. Click **RND** beside **Color palette** to try another palette with the same composition. Use **Random** for broader changes. Lock a setting to keep it through randomization and preset changes. Open **Advanced** to reset or randomize individual parameters.
3. Save a variation to the **Gallery**. Give it a title, add tags and place it in one or more collections. Use the filters to find it again. Choose **Duplicate** on a saved artwork to keep a separate variation, then **Rename** to give it a title. Open **Compare artworks** to reveal two saved versions with a split slider and shared zoom. Choose **Save project** for a portable copy of the artwork, graph and timeline. The studio also saves your current work in the browser.
4. Choose **Export**, then set the dimensions, aspect ratio and format. A batch download includes the images and the project data needed to reproduce them.

In **Mycelium Flow**, open **Advanced → Thread detail**. New artwork starts at 100 for continuous strands. Reduce it to lower rendering cost. Files that predate this control open at 0 to keep their dotted texture. Set it to 100 and save a copy to upgrade a favorite. [Compare the original and new paths at preview, 4K and 8K sizes](docs/mycelium-comparison.png)

For **Rössler Coil**, **Ikeda Knot**, **Hénon Fold** and **De Jong Smoke**, open **Advanced → Orbit detail**. New scenes start at 100. Lower settings trade fine detail for faster large exports. Projects that predate the detail setting open at 0 to reproduce their original image. Set the value to 100 and save a copy to use the finer rendering. [Compare 4K and 8K PNG crops](docs/orbit-comparison.png)

In **Dune Light**, adjust **Grain** to set the sand texture. New scenes start at 20. Set it to 0 for smooth shading or 100 for the original texture. Older saved scenes open at their original strength. [Preview and full-resolution comparisons](docs/dune-grain.png)

In the **Color lab**, browse palettes, generate a color harmony or extract five colors from a local image. Lock individual colors in the inspector or the lab. In **Evolution**, select parents, generate offspring or return to an earlier generation.

Press **R** to randomize, **Ctrl/Cmd+Z** to undo, **Ctrl/Cmd+Shift+Z** to redo and **Ctrl/Cmd+K** to search commands and generators. Drag the canvas to pan. Click the zoom percentage to reset the view. Press **Escape** to close the active dialog.

## Diagnose a project that will not open

A message such as `silk.params.threads` identifies the world and the invalid setting. A path starting with `memory.` points to a setting saved for another world. Opening a file with an invalid parameter leaves the current artwork intact.

## Recover an autosave

If this version cannot open an autosave from a newer release, it tries the previous snapshot. Editing the recovered artwork saves a separate copy and keeps the unsupported document intact. Use **Separate autosaves** to download the copy, or **Save project** to keep a portable file. Browser storage limits still apply.

## Check file size before exporting

New canvases and the Export dialog default to **16∶9**. Choose **Canvas** to match a different preview ratio. Saved view settings and export recipes keep their own ratios.

Increase **Image count** to start a **Full random** batch. The estimate shows how many distinct worlds the sequence will use. A world lock, parameter locks or a restricted random pool may narrow the selection. Choose **Variations of current artwork** to keep one world. Existing variation recipes keep their mode. Starting a batch with SVG, transparency or the 16K preset selected preserves those settings by selecting Variations.

For vector artwork, choose **PNG** and **Background → Transparent** to see a checkerboard preview next to the file size. The checkerboard stays out of the downloaded image. In a variation batch the preview shows the first image.

JPEG and WebP start at **100% quality**. Check **Smaller files (90% quality)** to reduce file size for a single image or the entire batch. Maximum quality still depends on the browser encoder. Use PNG when you need lossless pixels.

**Export** shows the estimated download size, including ZIP overhead, and the limit for the selected destination. Large jobs use scaled samples. **Full random** shows up to six previews from the actual sequence. For mixed batches, it can measure up to eight additional images and weight the results by the number of raster and vector artworks in the full plan. The extra measurements take a few seconds and leave the export order unchanged. The range is approximate and highly varied scenes can fall outside it. During export, the panel shows bytes written, the projected total, the last image size, the average size and the estimated remaining image data. The final size appears when the download starts or the ZIP is saved.

## Fine-tune an artwork

Drag a parameter to preview its effect. Release it to commit one edit. Use **Undo** and **Redo** to compare the two versions. The **Strength** readout shows the effective value. **Subtle variation** limits the movement toward a random target to 20% at the highest slider position, with rounding to each control's step. Locked controls stay fixed.

## Skip flat previews

Turn on **Skip flat previews** beside Random to reject nearly uniform or entirely transparent previews. The studio tries up to four candidates using small CPU renders. If all fail, the artwork stays unchanged. The option also applies to palette RND. In **Evolution**, enable the separate checkbox to try up to four candidates per requested child. A generation may contain fewer children, and the previous generation stays open if all candidates fail. The filter is off by default and does not change batch export.

## Revisit a random draw

Open **Random history** under the Random controls. The strip keeps 20 recent draws, including palette and parameter changes made with the random buttons. Batch exports do not add entries. Click a preview to restore its artwork and aspect ratio. Undo takes you back in one step.

- **Pin** keeps up to 10 additional picks. **Jump to pinned** takes you to them.
- **Save** opens Gallery for that pick. Enter a title and choose **Save to gallery**. Removing a pick leaves the gallery copy intact.
- Picks are local to this browser. Only settings are stored. Small previews are rendered when you open the strip. Use **Save project** for a portable copy.

## Frame the same artwork for another screen

Choose an output ratio such as **9∶16** or **21∶9**, then choose **Framing** in Export.

- **Recompose** renders directly at the new size. This is the default.
- **Crop** fills the output by removing equal amounts from opposite edges, within one pixel.
- **Fit** keeps the entire canvas. Margins use the first palette color or transparency.

The dialog shows the crop or fitted size. Recipes use the current canvas ratio. A paused batch retains its original ratio. Raster framing needs a second canvas and checks its size before rendering. If it exceeds the limit, use a smaller size or Recompose.

## Limit random choices

Click **Random pool** in the generator list or next to **Color palette**. Select **Worlds** or **Palettes**, click **Clear** and check the entries you want. Search by name or category. Keep at least one entry on each list, then click **Apply pool**. The counts appear on **Random**. Use **Reset both** and **Apply pool** to restore the full catalog.

**Random**, palette **RND** and **Full random** batches use the same local selection. Locks take priority. You can still pick any world or palette manually. The export dialog takes a snapshot of your choices when it opens. A resumed batch keeps its original selection, even if you have changed the pool since then. A new export from a recipe uses the current pool.

## Shuffle worlds and inspect a series

In **Export**, set **Image count** above one and choose **Full random**. Turn on **Shuffle worlds before repeating** for even coverage. With all 72 worlds available, the first 72 images use each world once. A 100-image batch then uses 28 different worlds from the second round. The last world of one round cannot start the next unless only one world is eligible.

- Each round includes the current world if it fits your pool and locks. A world lock keeps every image in that world. Parameter locks may narrow the selection.
- Leave the checkbox off for independent random draws. Existing recipes use that behavior. New recipes remember your choice.
- Select a thumbnail below **Batch seed** to inspect its world, image seed and estimated size. Up to six samples span the batch. **Scaled samples** use a smaller render, so fine details and file sizes may change at full resolution.
- **New seed** refreshes the plan. To repeat a batch, keep the same shuffle setting along with the seed and source artwork.

## Repeat or resume a batch

- **Batch seed** controls the sequence. Use **New seed** or enter a number from 0 to 4294967295. Keep the same source artwork, locks, random pool, settings and app version to repeat it. Leave it blank for a fresh Full random sequence or to base variations on the artwork seed. The first variation is always the original. The ZIP includes the batch seed, source and individual projects in `manifest.json`.
- **Keep progress after reload** temporarily stores the project and encoded images in this browser. Allow space for a second copy. Click **Pause**, then reopen **Export** in the same browser profile and location. **Resume** copies verified images into a new ZIP and renders only the missing ones. Choose the destination again for large batches. **Discard** deletes the local copy. Clearing site data also deletes saved progress.
- If the cache fills up during rendering, the export continues and the last cached image remains the recovery point. The cache is cleared when the ZIP is saved or the download starts. With recovery off, **Cancel** lets you restart at image 1 in the same dialog. The final disk commit cannot be canceled.

## Save export settings

1. Set up a single image or a batch in **Export**. Open **Export recipes**, enter a name and click **Save new**. The first recipe becomes your favorite.
2. Select a saved recipe and click **Apply** to edit its settings for this export. To rename it, type the new name and click **Rename**. Click **★ Favorite** to change the toolbar shortcut.
3. **Quick export** immediately exports a single image up to 4K UHD in pixel count. For batches and larger images, review the estimate and click **Export**. Choose a destination if prompted.

Recipes are local to the browser. They remember the output dimensions, aspect selection, format, quality, background, filename template, batch settings and recovery preference. They always use the current artwork and locks. Set **Batch seed** after applying a recipe if you want to repeat a sequence.

## Export 100 random 4K PNGs

Open **Export** and click **100 random 4K PNGs**. Optionally select **Shuffle worlds before repeating**. Review the samples and estimated ZIP size, then click **Export**. Choose where to save the ZIP in desktop Chrome or Edge. The studio renders 100 lossless 3840 × 2160 images in sequence and writes them into the archive as they finish. Each entry, including the first, randomizes the unlocked world, palette, seed and parameters. The manifest contains the settings for each image. To use a different size or count, adjust the fields before exporting.

## Generate a color harmony

In the **Color lab**, select a harmony. Set **Hue source** to **Fixed** to choose a base hue on the wheel or with the arrow keys on the slider. The studio maps out-of-gamut colors along their OKLab hue and lightness. Near saturated blue it follows the outer sRGB boundary to keep gradual changes smooth. The large marker shows the base hue, and the smaller markers show the other hue directions. **Tetradic** places the colors a quarter-turn apart. **Generate palette** varies the lightness and chroma while keeping the selected hue and locked colors.

Open **Gradient editor** in the Color lab. Add or remove interior stops, edit their colors and type a position from 1–99%. The start and end stay at 0% and 100%. Overlapping interior stops form a hard edge. Click **Use gradient colors** to sample five colors, respecting individual locks. Click **Apply palette** to save those swatches to the artwork. Stop positions remain in the open lab session.

Open **Preview tones** beneath the Color lab preview to inspect its luminance histogram, range, mean and brightness center. The center reports the horizontal and vertical displacement of visible light from the image center. The report updates when you change the palette.

Under **Edit, import or export a palette**, each swatch has an optional name. **Export palette** saves the five colors and their names in order. **Import palette** also opens older color-only files. Locked swatches retain their color and name.

## Palette studies

In the **Color lab**, select **Darkroom**, **Ceramic** or **Bioluminescence** under **Palette family**. Each family has five palettes. This historical comparison shows five color stops with archived Burning Ship on the left and Newton Basins on the right.

![Fifteen palettes rendered on Burning Ship and Newton Basins](docs/palette-studies.png)

The additional six families are **After Hours**, **Geology**, **Botanical**, **Space Weather**, **Retro Print** and **High Key**. Each contains five hand-authored color studies. The contact sheet compares the same two fractals, Burning Ship and Newton Basins, with each palette.

![Thirty new palettes rendered on Burning Ship and Newton Basins](docs/palette-expansion.png)

New projects draw from all 250 built-in palettes. Opening a saved project keeps its original artwork. Use **Update this artwork** to change the current drawing, or **Undo** to restore it. Choosing a world or preset, using **Entire composition** or **Switch generator**, and starting a new **Full random** batch all use the current catalog. Single exports, variations and resumed jobs keep the saved rendering. A manually selected Random pool can also include new worlds and colors.

## Eight new worlds

Choose a row in **Visual world** or search **All presets** by name. Each row below shows the starting composition and two variations. Try **Aurora Fjord** with a low waterline, change the illumination in **Ringed Giant**, or turn **Vortex Hologram** from parallel fringes into a spiral. To generate a series from just these worlds, open **Random pool**, clear **Worlds**, check the eight names and apply the pool.

![Three studies each for Ringed Giant, Aurora Fjord, Kicked Rotor, Vortex Hologram, Scallop Brocade, Prism Steps, Cathedral Glass and Tidal Press](docs/world-expansion.jpg)

## Synthwave / Outrun

Search for **Outrun** in **All presets**. **Neon Sunset** places a pink sun over an open neon grid. Palms frame the turquoise grid in **Miami Grid**. In **Midnight Highway**, lane markings lead toward distant mountains beneath violet light.

![Neon Sunset, Miami Grid and Midnight Highway, from left to right](docs/outrun-presets.png)

Adjust the horizon, sun size and glow in the inspector. Open **Advanced** to change grid spacing, road width and palm size. The scene uses the five colors of the selected palette.

## Graph and animation

In the **Node editor**, blend images, build masks and reorder layers. In **Animation**, set keyframes and play or export at up to 60 FPS. Continuous tracks interpolate between slider steps, and an optional smooth return closes the loop. PNG sequences and WebCodecs-based WebM exports render each scheduled frame individually. [Animation guide (Hungarian)](docs/ANIMATION.md)

## Development

Python 3 builds the standalone HTML from the files in `src/`. Node.js 22 or later is recommended for the tests. The lockfile pins the TypeScript compiler.

```sh
npm ci
npm run build
npm run lint
npm run typecheck
npm test
```

Install the Python dependencies in `tests/requirements.txt`, then run `python3 scripts/browser-tests.py` for the Chromium suite. Use `--large` to include the 16K and 1,000-image export checks. See [testing](TESTING.md) and [known limits](KNOWN_ISSUES.md) for details. Both documents are in Hungarian.

The full development checkpoint includes the Git history in `repository.bundle`. To restore a working copy, run `git clone -b studio repository.bundle entropy-studio`. The [handoff notes](HANDOFF.md) describe the current development state in Hungarian.

To build in a separate directory, run `python3 scripts/build.py --output-dir dist`. Open the resulting `dist/Entropy-Studio.html` directly. Run `python3 scripts/test_offline_build.py` to compare two clean, source-only builds with the shipped HTML.

Run `python3 scripts/test_inventory.py` after building. The offline HTML embeds a JSON inventory in `#studio-components`. Each entry records a source path, its SHA-256 revision, origin and license status. The project owner has not designated a public license.
