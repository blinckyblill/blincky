# Kitchen Studio Pro (preview)

Static page served by GitHub Pages at /studio-next-pro/. The public site links here. /studio-next/ redirects to this page and keeps its query string and hash. The page stays noindex.

- index.html, app.css, js/*.js are plain ES modules. Three.js 0.180.0 loads from jsDelivr through an import map, the same as studio-next.
- js/catalog.js holds the cabinets, fronts and materials. All sizes are in mm. There are no prices.
- js/i18n.js holds the NL / EN / RO dictionary. The header switch, ?lang=nl|en|ro and localStorage choose the language. The URL wins over a saved choice. A missing key falls back to Dutch. Stylesheet, app.js and local module imports use ?v=8 so a cached older script is not reused.
- js/model.js holds the design state, snapping and collision rules, starter layouts and the share-link encoding.
- js/scene.js holds the Three.js scene (PBR, shadows, procedural textures) and selection/drag in 3D.
- js/plan.js produces the SVG floor plan and the elevations used for the montageblad.
- js/xr.js is WebXR: immersive-ar with passthrough and hit-test, with immersive-vr as the fallback. It supports Quest controllers and hands.
- js/app.js is the UI: steps, catalog, undo/redo, localStorage, share link, print/PDF.

Designs are stored only in the visitor's browser (localStorage) or in the share link (#d=...). There is no backend and there are no secrets.
