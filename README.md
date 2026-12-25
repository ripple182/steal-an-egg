# Steal an Egg
Run `npm start`, then open http://localhost:5173 (no install needed, three.js is in `vendor/`).

- `js/data.js`: all tuning (biomes, boss speeds, prices, XP). Start here to change the game.
- `js/game.js`: the game loop, boss chase, pen, workout, camera.
- `js/biomes/*.js`: one file per biome (scenery, boss, animals). `js/extras.js`: extra secret, omega and Christmas shop animals.
- `js/shop.js`: the market stall and hats. Prices and items are in `js/data.js` (`SHOP`).
- `js/update.js`: the "Update ready" button. Run `node tools/release.mjs` before publishing so players are told.
- `js/home.js`, `js/player.js`, `js/ui.js`, `js/audio.js`, `js/fx.js`: base, hero, menus, sound, particles.

Play it at https://ripple182.github.io/steal-an-egg/ . On an Android tablet, open that address in Chrome and choose Add to Home screen.

three.js (MIT) is in `vendor/`. The fonts Lilita One and Nunito (SIL Open Font License) are in `fonts/`.
