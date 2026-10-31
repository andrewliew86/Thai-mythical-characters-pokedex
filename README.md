# Thai Mythidex

A playful Pokedex-inspired field guide and 3D adventure featuring mythical and
legendary characters from across Thailand.

**Live app:** [andrewliew86.github.io/Thai-mythical-characters-pokedex](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/)

![The rebuilt Thai Mythidex 3D island with rounded folklore characters, smooth trees, winding paths, collectibles, temples, and a live minimap](assets/screenshots/thai-mythidex-3d-world.png)

## Features

### Field Guide

- Browse legends from Central, Northern, Southern, and Eastern Thailand.
- Read short origin stories, lore ages, powers, dimensions, and folklore stats.
- Store and extend all character information in a simple CSV file.
- Use responsive layouts designed for desktop and mobile screens.

### 3D World

- Explore a cozy isometric island with continuous rolling terrain, sandy shores,
  winding paths, wooden river crossings, fruit trees, flowers, butterflies, Thai
  temples, and an offshore pier. Switch between afternoon and golden-hour light.
- Play as a rounded explorer with a straw hat, backpack, and animated limbs.
- Walk over mangoes, lotus flowers, and shells to collect them automatically.
  F and the Collect button also work from nearby. Items return after two minutes.
  Give each legend their requested gift to build twelve friendships and earn the
  Island Friend journal keepsake.
- Open the pocket journal with J to inspect inventory and friendships. Discoveries,
  gifts, inventory, and harvest timers save automatically in this browser.
- Use the live minimap to locate legends and keep track of your position.
- Meet twelve individually designed folklore figurines with large expressive eyes,
  blinking, crown-free sculpted hairstyles, embroidered outfits, and distinct silhouettes.
  Manora has animated feathered wings; Macchanu has a merfolk tail; Chalawan
  has a tapered crocodile tail; and the monk has a calm face and an alms bowl.
- Explore beneath curved, ringed coconut palms with arching fronds, smooth
  broadleaf crowns, and rounded conifer branches.
- Switch the full cast between the rounded default style and the original
  Minecraft-inspired boxy style; the preference is remembered automatically.
- Walk into a character to open their card automatically. Dismissing it keeps
  it closed until you step away and return. E and Meet remain optional shortcuts.
- Open the in-world question-mark guide at any time for movement and discovery
  instructions.
- Listen to an original Thai-inspired chiptune soundtrack with plucked melodies,
  bass, and gong accents.
- Move with WASD or the arrow keys, press E to meet a nearby legend, and press R
  to return to the trailhead. Hold Shift to run.
- Use the on-screen directional controls on touch devices.

## Project Structure

- `index.html`, `styles.css`, and `app.js` power the Field Guide.
- `explore.html`, `explore.css`, and `explore.js` power the Three.js 3D World.
- `island-life.js` handles collecting, gifts, the journal, map, and ambient wildlife.
- `island-progress.js` validates saved progress and gift transactions.
- `island-contact.js` handles contact entry, exit, and repeat-trigger prevention.
- `folklore-characters.js` builds and animates the redesigned rounded cast.
- `village-character-head.js` shares the approved soft eyes, smile, blinking, and sculpted hair across the cast and explorer.
- `mekhala-redesign.js` builds the approved Mekhala model.
- `cast-review.html` shows all twelve updated legends together for design review.
- `island-trees.js` builds the curved coconut palms.
- `tests/island-progress.test.mjs` checks save recovery and the friendship loop.
- `tests/island-contact.test.mjs` checks automatic contacts, dismissal, re-entry,
  overlapping characters, modal pauses, and collectible respawns.
- `data/creatures.csv` stores the folklore entries.
- `assets/creatures/*.png` stores the Field Guide character portraits.
- `explore.js` assembles the world, handles movement, and retains the original
  boxy character builders as an optional style.
- `assets/screenshots/` stores README and project screenshots.

The project is entirely static and can be hosted directly on GitHub Pages.

## Run Locally

Start a small static server from the repository root:

```bash
python -m http.server 8000
```

Open the Field Guide at `http://localhost:8000` or open the 3D World directly at
`http://localhost:8000/explore.html`.

## Add a New Character

1. Add a row to `data/creatures.csv`.
2. Put a matching portrait PNG in `assets/creatures`.
3. Set the row's `image` value, for example
   `assets/creatures/new-legend.png`.
4. Add the character's world position in `explore.js`.
5. Register a rounded builder in `folklore-characters.js` and a boxy builder in
   `createBoxyCharacterModel()` in `explore.js`.
6. Add a gift request in `island-progress.js`.

Keep values containing commas inside quotes, such as
`"Songkhla, Pattani, and sea routes"`.

## Character Art Direction

The active cast is assembled in `folklore-characters.js` from smooth sculptural
geometry. Faces follow the approved Mekhala design, with relaxed eyelids, shaded
irises, restrained highlights, warm smiles, subtle blush, and occasional blinks.
Hair uses continuous sculpted shells with fine strand shading, short cuts, bobs,
and longer styles; the monk remains bald and Macchanu retains his pale monkey mask. Costumes use curved profiles, gold embroidery, jeweled accents, and
crown-free hairstyles. Each legend has its own accessories and silhouette;
Mount Meru has sandy light-brown slopes and a soft snow cap to match the island.
The twins have complementary dresses, Phra Aphai Mani holds his flute, Suthon
carries a bow and quiver, and Nang Phisua Samut has tusks and braided hair.

The Characters switch swaps the cast live without clearing discoveries or
friendships. Rounded is the default for new visitors. Add `?cast-preview` to
`explore.html` for an unobstructed, front-facing arrangement of all twelve designs.

## Publish on GitHub Pages

1. Push the project to the `main` branch.
2. Open **Settings > Pages** in the GitHub repository.
3. Choose **Deploy from a branch**.
4. Select `main` and `/root`, then save.

## Validate island progress

Run `node tests/island-progress.test.mjs` and
`node tests/island-contact.test.mjs` from the repository root. The checks
cover malformed saves, inventory bounds, gift prerequisites, duplicate gifts,
save round-trips, and completing all twelve friendships. For a browser check,
walk over the mango near the trailhead, walk into Macchanu, give the mango, and reload:
the journal should retain the friendship and the consumed inventory.

The island is an original cozy interpretation of the existing folklore world.
Character requests are fictional game dialogue, separate from the sourced lore.
The supplied Mini Biome World screenshot informed the cozy world direction.

## Crystal and thunder update

Mekhala, Ramasura (Ramasun), and Arjuna (Phra Arjun) live in the Celestial
Realm near the symbolic Mount Meru in the northeast. Their rounded and boxy
models use the existing cast builders, with a crystal, diamond axe, and sword
and shield respectively. All twelve legends support discovery and gifts;
older saves retain their existing progress.

Open `preview.html` for the combined character and world review.
Preview the new area at `explore.html?meru-preview`, or all twelve rounded
figures at `explore.html?cast-preview`. The Field Guide has a Celestial filter.
Mount Meru is an island-scale interpretation with a cute Fuji-inspired light-brown cone,
scalloped snow cap, and a little smiling face.

Lore references: [Thailand Cultural Encyclopedia](https://db.sac.or.th/thailand-cultural-encyclopedia/detail.php?id=25852)
and [ThaiFolk's thunder legend](https://www.thaifolk.com/doc/mekkala_e.htm).
The entries follow the Thai Ramakien episode; variants differ. Dimensions,
stats, friendly dialogue, accessories, and the peaceful reunion are game design.
