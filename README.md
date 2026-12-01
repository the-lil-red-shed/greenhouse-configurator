# Greenhouse configurator

Interactive greenhouse preview with 3D and floor-plan views, size and style
options, doors, shelves and basket rails.

## Intended GitHub Pages address
https://the-lil-red-shed.github.io/greenhouse-configurator/

## Run locally
No build or package installation is required:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080 in a modern browser with WebGL enabled.
Three.js 0.170.0 loads from jsDelivr; the floor-plan font loads from Google Fonts.
An internet connection is required.

## Responsive layout
- Below 900px: original sticky preview above the scrolling options.
- 900px and wider: viewport-height preview, independently scrolling options,
  persistent Start over button.
- Photo mode hides the options; Show controls restores them.

GitHub Pages serves the repository root on the `fix/desktop-layout` branch.
