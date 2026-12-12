# Thai Mythidex

Meet twelve legends from Thai folklore. Follow the river to find Macchanu and Chalawan, then head northeast to meet the celestial trio beneath Mount Meru.

**[Explore the 3D island](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/explore.html)** · **[Open the Field Guide](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/)** · **[Compare portraits and 3D models](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/cast-review.html#compare)**

[![The explorer meets Macchanu and Chalawan at a wooden bridge over a lotus-filled river](assets/screenshots/island-river.jpg)](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/explore.html)

## Your first island friendship

Pick up the mango by the trailhead and walk over to Macchanu, the white monkey prince with a merfolk tail. Open his card and offer him the mango. Your pocket journal keeps track of gifts, discoveries and friendships, even after you close the tab.

Each legend has a favourite gift. Look for mangoes, lotus flowers and shells as you explore. They return after two minutes. Befriend all twelve legends to earn the **Island Friend** keepsake.

| Action | Keyboard |
| --- | --- |
| Walk or run | Arrow keys or WASD, hold Shift to run |
| Meet a legend or gather an item | Walk up to it, or press E to meet and F to gather |
| Open the journal | J |
| Zoom in or out | Z |
| Return to the trailhead | R |

On a phone or tablet, use the on-screen controls. Tap the question mark for help. Progress is saved in the current browser.

## From the Field Guide to the island

<p align="center">
  <img src="assets/portraits/macchanu.webp" alt="Macchanu" width="19%">
  <img src="assets/portraits/chalawan.webp" alt="Chalawan" width="19%">
  <img src="assets/portraits/mekhala.webp" alt="Mekhala" width="16%">
  <img src="assets/portraits/manora.webp" alt="Manora" width="19%">
  <img src="assets/portraits/phra-phuean-phaeng.webp" alt="Phra Phuean and Phra Phaeng" width="19%">
</p>

Choose a region in the [Field Guide](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/) and turn the pages to read each legend’s story. Expand **Field notes** for sources, measurements and lore ages. The gifts, dialogue, dimensions and playful stats are creative additions to the game.

The [3D gallery](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/cast-review.html#faces) shows how the illustrated portraits inspired the figures’ expressions, from Ramasura’s arched brows to Luang Pu Thuad’s closed-eye smile. On the island, you can switch between rounded and boxy figures, change the light to golden hour and turn on the music.

### Where does thunder come from?

[Visit Mount Meru](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/explore.html?meru-preview) to meet Mekhala, Ramasura and Arjuna. In this telling of a Thai Ramakien episode, Mekhala’s crystal flashes like lightning as Ramasura pursues her. Different versions of the story exist. Read more in the [Thailand Cultural Encyclopedia](https://db.sac.or.th/thailand-cultural-encyclopedia/detail.php?id=25852) and [ThaiFolk’s thunder legend](https://www.thaifolk.com/doc/mekkala_e.htm).

## Run locally

The project uses HTML, CSS, JavaScript and Three.js. It runs on GitHub Pages without a build step. From the repository root, start a local server with Python 3.

```bash
python -m http.server 8000
```

Open the [local Field Guide](http://localhost:8000/) or the [local island](http://localhost:8000/explore.html). The 3D world loads Three.js from a CDN, so it needs an internet connection.

## Project guide

| Area | Files |
| --- | --- |
| Field Guide and shared cards | `index.html`, `app.js`, `styles.css`, `legend-card.js`, `legend-card.css` |
| Stories and artwork | `data/creatures.csv`, `assets/portraits/` |
| Island and scenery | `explore.html`, `explore.js`, `explore.css`, `island-scenery.js`, `island-trees.js` |
| Figures and expressions | `folklore-characters.js`, `village-character-head.js`, `mekhala-redesign.js`, `soft-finish.js` |
| Encounters, gifts and saves | `island-life.js`, `island-contact.js`, `island-progress.js` |
| Gallery | `cast-review.html`, `cast-review.js` |

### Add a legend

1. Add a row to `data/creatures.csv`. Quote any values containing commas.
2. Save a transparent WebP portrait in `assets/portraits/` using the legend’s ID as the filename. Set the CSV image field to its relative path.
3. Add the island position and boxy model in `explore.js` and register the rounded model in `folklore-characters.js`.
4. Add a gift request in `island-progress.js` and a gallery entry in `cast-review.js`.

### Test the island

Run both checks with Node.js from the repository root.

```bash
node tests/island-contact.test.mjs
node tests/island-progress.test.mjs
```

They cover encounters, collectible respawns, save recovery, inventory limits and friendships. To check persistence in the browser, give Macchanu a mango, reload the island and check your journal.
