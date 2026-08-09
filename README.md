# Thai Mythidex

A playful Pokedex-inspired field guide and 3D adventure featuring mythical and
legendary characters from across Thailand.

**Live app:** [andrewliew86.github.io/Thai-mythical-characters-pokedex](https://andrewliew86.github.io/Thai-mythical-characters-pokedex/)

![Thai Mythidex 3D World with the player exploring Central Thailand](assets/screenshots/thai-mythidex-3d-world.png)

## Features

### Field Guide

- Browse legends from Central, Northern, Southern, and Eastern Thailand.
- Read short origin stories, lore ages, powers, dimensions, and folklore stats.
- Store and extend all character information in a simple CSV file.
- Use responsive layouts designed for desktop and mobile screens.

### 3D World

- Explore a procedurally generated isometric world with rivers, forests, beaches,
  Thai temples, pagodas, shrines, and an offshore pier.
- Meet nine rounded low-poly folklore characters with expressive chibi faces,
  Thai costume details, and signature props, placed in environments connected
  to their stories.
- Switch the full cast between the rounded default style and the original
  Minecraft-inspired boxy style; the preference is remembered automatically.
- Discover a character by approaching them, then open their description, powers,
  measurements, and stats.
- Open the in-world question-mark guide at any time for movement and discovery
  instructions.
- Listen to an original Thai-inspired chiptune soundtrack with plucked melodies,
  bass, and gong accents.
- Move with WASD or the arrow keys, press E to meet a nearby legend, and press R
  to return to the trailhead.
- Use the on-screen directional controls on touch devices.

## Project Structure

- `index.html`, `styles.css`, and `app.js` power the Field Guide.
- `explore.html`, `explore.css`, and `explore.js` power the Three.js 3D World.
- `data/creatures.csv` stores the folklore entries.
- `assets/creatures/*.png` stores the Field Guide character portraits.
- `explore.js` builds the web-ready low-poly characters from lightweight Three.js
  geometry, including each legend's costume and signature accessories.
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
5. Add rounded and boxy character builders and register them in
   `createRoundedCharacterModel()` and `createBoxyCharacterModel()` in `explore.js`.

Keep values containing commas inside quotes, such as
`"Songkhla, Pattani, and sea routes"`.

## Character Art Direction

The active 3D cast is assembled directly in `explore.js` from compact, rounded
low-poly geometry. All nine characters share a playful adventurer-style silhouette:
large expressive faces, short proportions, layered outfits, polished gold trim,
and a mix of soft and faceted shapes. Character-specific details keep each legend
readable at game scale: Macchanu has monkey ears, a fish tail and trident; Chalawan
has a crowned crocodile body; Phra Aphai Mani carries his flute; Manora has layered
gold-and-teal wings; and Luang Pu Thuad wears a saffron robe and prayer beads.

Because the characters are generated at runtime, their palettes, proportions,
expressions, and accessories can be adjusted directly in the Three.js source.
The Characters switch in the 3D World swaps the whole cast live without moving
the player or clearing discovered legends. Rounded is the default for new visitors.
Add `?cast-preview` to `explore.html` to gather the full experimental cast near
the trailhead for quick visual review.

## Publish on GitHub Pages

1. Push the project to the `main` branch.
2. Open **Settings > Pages** in the GitHub repository.
3. Choose **Deploy from a branch**.
4. Select `main` and `/root`, then save.
