# Arrow Escape

A cute mobile-first puzzle: arrows are packed into a hidden **mystery shape**. Tap an arrow to slide it out of the board in the direction it points. If another arrow is in the way it crashes and you lose a heart (3 per level). Clear every arrow to reveal the shape.

**Play:** https://rajpootatif160-spec.github.io/arrow-escape/

## Features
- 40 levels, 27 mystery shapes (heart, star, house, moon, apple, tree, gem, cloud, snowman, bell, mushroom, cat, crown, paw print, key, ghost, duck, umbrella, rocket, butterfly, flower, letters ...) on grids from 18 up to 30 cells, with a faint grey silhouette behind the arrows
- Thin dark single-stroke arrows that wind through the grid like a maze (median 5 cells, up to 29), small sharp heads, light clean theme. The last straight run before every head is at least 2 cells, so a head never sits right after a bend
- Hearts (3 per level), 1-3 stars, hints (3 per level, orange highlight), restart, pinch / wheel / +/- zoom and drag-to-pan
- Level map with progress saved in localStorage; sounds (CC0) and optional generative music

## Every level is solvable
Levels are built by reverse construction (`src/gen.js`): arrows are created in removal order, each head is exposed (its ray crosses only earlier arrows or empty space) and its body grows backwards into the unassigned mask, so the mask is covered 100% and the level is solvable by construction. An independent greedy solver (`solve()`) re-checks it, because removing a free arrow never blocks another one.

```
npm run gen         # regenerate src/levels.json (deterministic seeds)
npm run test:solve  # solver check over all shipped levels
node tests/e2e.mjs  # Playwright: real taps through level 1, bump, hint, lose, persistence, screenshots
```

## Credits
Sound effects are samples from Kenney's starter kits ([City Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder), [3D Platformer](https://github.com/KenneyNL/Starter-Kit-3D-Platformer), [Match 3](https://github.com/KenneyNL/Starter-Kit-Match-3)). Kenney's sound effects are CC0; the kit repositories are MIT. Whoosh, win fanfare and music are synthesized with WebAudio. Font: Fredoka (OFL) via @fontsource.
