# ENTROPY STUDIO

Create procedural art in a single offline HTML file. Open **[Entropy-Studio.html](Entropy-Studio.html)** in a desktop browser to explore 71 visual worlds, 213 presets and 130 palettes. All rendering and export run locally.

![The studio showing Silk Stream, with the generator library on the left and editing controls on the right](docs/screenshots/studio.png)

## Create your first artwork

1. Start with **Silk Stream** or choose a generator from the library. **All presets** lets you search by preset or world name.
2. Select a palette or click **Random**. Lock a setting to keep it through randomization and preset changes. Open **Advanced** to reset or randomize individual parameters.
3. Save a variation to the **Gallery**. Give it a title, add tags and place it in one or more collections. Use the filters to find it again. Choose **Duplicate** on a saved artwork to keep a separate variation, then **Rename** to give it a title. Open **Compare artworks** to reveal two saved versions with a split slider and shared zoom. Choose **Save project** for a portable copy of the artwork, graph and timeline. The studio also saves your current work in the browser.
4. Choose **Export**, then set the dimensions, aspect ratio and format. A batch download includes the images and the project data needed to reproduce them.

In the **Color lab**, browse palettes, generate a color harmony or extract five colors from a local image. Lock individual colors in the inspector or the lab. In **Evolution**, select parents, generate offspring or return to an earlier generation.

Press **R** to randomize, **Ctrl/Cmd+Z** to undo, **Ctrl/Cmd+Shift+Z** to redo and **Ctrl/Cmd+K** to search commands and generators. Drag the canvas to pan. Click the zoom percentage to reset the view. Press **Escape** to close the active dialog.

## Generate a color harmony

In the **Color lab**, select a harmony. Set **Hue source** to **Fixed** to choose a base hue on the wheel or with the arrow keys on the slider. The studio maps out-of-gamut colors along their OKLab hue and lightness. Near saturated blue it follows the outer sRGB boundary to keep gradual changes smooth. The large marker shows the base hue, and the smaller markers show the other hue directions. **Tetradic** places the colors a quarter-turn apart. **Generate palette** varies the lightness and chroma while keeping the selected hue and locked colors.

Open **Preview tones** beneath the Color lab preview to inspect its luminance histogram, range and mean. The report updates when you change the palette.

Under **Edit, import or export a palette**, each swatch has an optional name. **Export palette** saves the five colors and their names in order. **Import palette** also opens older color-only files. Locked swatches retain their color and name.

## Palette studies

In the **Color lab**, select **Darkroom**, **Ceramic** or **Bioluminescence** under **Palette family**. Each family has five palettes. The sheet shows the five color stops and the same two scenes in every row, with Burning Ship on the left and Newton Basins on the right.

![Fifteen palettes rendered on Burning Ship and Newton Basins](docs/palette-studies.png)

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
