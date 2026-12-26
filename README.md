# Steal an Egg
Run `npm start`, then open http://localhost:5173 (no install needed, three.js is in `vendor/`).

- `js/data.js`: all tuning (biomes, boss speeds, prices, XP). Start here to change the game.
- `js/game.js`: the game loop, boss chase, pen, workout, camera.
- `js/biomes/*.js`: one file per biome (scenery, boss, animals). `js/extras.js`: extra secret, omega and Christmas shop animals.
- `js/shop.js`: the market stall and hats. Prices and items are in `js/data.js` (`SHOP`).
- World 2: entries with `world: 2` in `js/data.js`. Same base, other zones outside the gate, drawn 1.5 times bigger (`W2`). `js/portal.js` has the portal and the arcade hut.
- `js/minigames.js`, `minigames.css`: the five mini games. `js/cosmetics.js`: World 2 hats and trails. `js/limited2.js`, `js/eggs2.js`: World 2 shop characters and eggs.
- World bosses: `js/raid.js` (timer, fight, health), models in `js/raidboss1-3.js`, numbers in `js/data.js` (`RAID1`, `RAID2`, `RAID_EVERY`, `WEAPONS`). `js/weapons.js` and `js/smithy.js`: the weapons, the weapon shop and the drawing studio.
- Draw your own animal: `js/drawui.js`, `drawui.css` (screen), `js/creature.js` (turns a drawing into an animal), `DRAW` in `js/data.js` (free tries, price).
- `js/update.js`: the "Update ready" button. Run `node tools/release.mjs` before publishing so players are told.
- `js/home.js`, `js/player.js`, `js/ui.js`, `js/audio.js`, `js/fx.js`: base, hero, menus, sound, particles.

Play it at https://ripple182.github.io/steal-an-egg/ . On an Android tablet, open that address in Chrome and choose Add to Home screen.

three.js (MIT) is in `vendor/`. The fonts Lilita One and Nunito (SIL Open Font License) are in `fonts/`.
