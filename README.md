# Jose Gaston — personal site
A GitHub Pages/Jekyll website. The design is original and uses Deep Winter colors, responsive layouts, accessible focus states, and reduced-motion support.

## Publish
Enable GitHub Pages from the default branch, root folder. GitHub builds Jekyll and generates the blog archive and RSS. For local development with Ruby, install the GitHub Pages gem and run `jekyll serve`.

## Writing
Keep drafts private. Add only author-approved Markdown in `_posts/YYYY-MM-DD-title.md`, with YAML front matter containing title and description. The layout and archive are automatic. Do not commit private project content, third-party images without suitable rights, or unpublished drafts.

## Design
Original geometric horizon illustration with fictional distant ruins and atmospheric light. Uno Noir’s Elden Ring virtual photography is a linked artistic inspiration, not an asset source; no third-party artwork is reproduced.

## Time-of-day design
The site follows each visitor's local clock: dawn (05:00–08:00), day
(08:00–17:00), dusk (17:00–20:00), and night (20:00–05:00). The original
horizon and Deep Winter palette shift together. The circular control on the
celestial disc cycles preview moods before returning to automatic mode.
Preview choices live only in the current browser tab's session storage;
automatic mode is the default. The local clock never leaves the browser.
The article layout uses the same themes and has an equivalent control.
Transitions respect the system's reduced-motion preference.

## Projects and influences
The portfolio uses the explicitly curated `_data/projects.yml` and `_data/influences.yml` lists. A private project shows a text lock badge but no destination. Only include public-facing details there; never put a private URL or internal material into the public repository.
The scene title changes with each mood. The celestial preview control appears on hovering or keyboard focus on pointer devices and remains visible on touch devices.

The original **Eustochia** scene (good aim, from Greek εὐστοχία) portrays a solitary armored wanderer with a symbolic celestial mark and fictional ancient mountain ruins. It is a fresh vector composition, not a game screenshot. The small live clock displays browser-local time and remains independent of the mood preview.

The traveler has four poses on the same mountain ridge: cooking at dawn, standing by day, resting by the fire at dusk, and sleeping beside the cold campfire at night.

A single stationary luminous orb changes color and glow with the four palettes. The hover/focus cycle stays in a fixed position in every mood.

The local clock includes seconds and the visitor’s short local timezone. A small Reset button appears only when the current mood differs from the local-time mood; reset clears the session preview. The caption reserves its reset slot at every width, and the article navigation has its own reserved slot. Hover states never change link padding or row height; Reset returns focus to the cycle control without scrolling.

A discreet, accessible handwritten AI credit appears beside the home hero or article footer on hover, keyboard focus, or tap. It uses a self-contained Caveat subset (SIL OFL 1.1, see licenses/Caveat-OFL.txt) with local cursive fallbacks and no external font requests.


## Layout regression
Run `node tests/theme.test.js` and `python3 tests/accessibility.py`. For a rendered site, `python3 tests/layout.py http://127.0.0.1:4000/` (with Playwright and Chromium installed) checks 12 widths including 529/530/531px, pointer and touch cycling/reset, hover geometry, and scroll stability in a short viewport.

The shared masthead sticks to the viewport top with an adaptive glass background, stable height, and anchor clearance. It avoids backdrop blur on narrow/touch devices for smooth scrolling. The projects grid also includes Agora as a locked project with its own mark; private repository URLs remain absent.
