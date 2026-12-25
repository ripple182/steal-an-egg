// Shared data + tuning. Every module reads from here. No three.js in this file.
export const ZONE_W = 100;      // biome width  (x from -50 to 50)
export const ZONE_L = 90;       // biome length (each biome is 90 deep along -z)
export const PLAY_HALF_W = 44;  // player is clamped to |x| <= 44
// World layout: home (safe zone) is z in [0, 64]. Biome i covers z in [-(i+1)*90, -i*90].
export const HOME = {
  minX: -44, maxX: 44, minZ: 0, maxZ: 60,
  spawn: { x: 0, z: 16 },
  pen: { x: -22, z: 32 },          // centre of the pen
  bar: { x: 20, z: 26 },           // centre of the pull-up bar station
  penBoard: { x: -4, z: 40 },      // sign/kiosk where you upgrade the pen
  shop: { x: -17, z: 9 },          // the market stall (opens the shop)
  barBoard: { x: 30, z: 38 },      // sign/kiosk where you upgrade the bar
};
// Rarities, weakest to strongest. weight = % chance per egg, mult = income multiplier, hatch = seconds.
export const RARITY = {
  common:    { name: 'Common',    color: '#c9d1d9', weight: 40, mult: 1,   hatch: 5 },
  rare:      { name: 'Rare',      color: '#3fa9ff', weight: 26, mult: 2.5, hatch: 8 },
  epic:      { name: 'Epic',      color: '#b45cff', weight: 17, mult: 6,   hatch: 12 },
  legendary: { name: 'Legendary', color: '#ffb81f', weight: 10, mult: 15,  hatch: 18 },
  secret:    { name: 'Secret',    color: '#ff3355', weight: 5,  mult: 50,  hatch: 26 },
  omega:     { name: 'Omega',     color: '#2ff5d0', weight: 2,  mult: 200, hatch: 40 },   // shown as a moving rainbow
};
export const RARITIES = Object.keys(RARITY);
// Six animals per set, always in rarity order. Animal ids are unique across the whole game (saves rely on it).
const six = (...a) => a.map(([id, name], i) => ({ id, name, rarity: RARITIES[i] }));
// nest is LOCAL to the biome: x across, z from 0 (home side) to -90 (far side).
export const BIOMES = [
  { id: 'forest', name: 'Whispering Forest', ground: '#5d9a45', path: '#b89765', sky: '#a9dcf0', fog: '#bfe3d8', accent: '#3d7a35', tune: 0,
    egg: ['#8fce6a', '#4d7d37'], income: 1, bossName: 'Grumblewood the Bear', bossSpeed: 11, recLevel: 0, nest: { x: 27, z: -56 },
    animals: six(['rabbit', 'Rabbit'], ['hedgehog', 'Hedgehog'], ['fox', 'Fox'], ['stag', 'Golden Stag'], ['shadowwolf', 'Shadow Wolf'], ['worldowl', 'Omega Owl']) },
  { id: 'garden', name: 'Blooming Garden', ground: '#7cc455', path: '#d8b98a', sky: '#b5e6ff', fog: '#e4f5d2', accent: '#ff6fa8', tune: 0,
    egg: ['#ffa6cf', '#6cc04a'], income: 1.6, bossName: 'Gnorman the Garden Gnome', bossSpeed: 11, recLevel: 2, nest: { x: -27, z: -56 },
    animals: six(['ladybug', 'Ladybug'], ['gardensnail', 'Garden Snail'], ['bumblebee', 'Bumblebee'], ['goldbutterfly', 'Golden Butterfly'], ['flytrap', 'Midnight Flytrap'], ['gnomepet', 'Omega Gnorman']) },
  { id: 'farm', name: 'Sunny Farm', ground: '#a9bd4e', path: '#c9a063', sky: '#9fd8ff', fog: '#f3e7b8', accent: '#c8402f', tune: 1,
    egg: ['#fff3d6', '#d9503c'], income: 2.6, bossName: 'Big Bertha the Bull', bossSpeed: 11, recLevel: 4, nest: { x: -27, z: -56 },
    animals: six(['chicken', 'Chicken'], ['pig', 'Pig'], ['cow', 'Cow'], ['unicorn', 'Unicorn Pony'], ['robosheep', 'Laser Sheep'], ['goldgoose', 'Omega Goose']) },
  { id: 'swamp', name: 'Misty Swamp', ground: '#56703a', path: '#7d6a48', sky: '#9fb98a', fog: '#8fa67a', accent: '#9ad13c', tune: 2,
    egg: ['#8aa63e', '#4b3a5e'], income: 4.2, bossName: 'Gatorgulp the Alligator', bossSpeed: 11, recLevel: 6, nest: { x: -27, z: -56 },
    animals: six(['tadpole', 'Tadpole'], ['mudbeaver', 'Muddy Beaver'], ['dragonfly', 'Dragonfly'], ['goldheron', 'Golden Heron'], ['witchtoad', 'Bog Witch Toad'], ['gatorpet', 'Omega Gatorgulp']) },
  { id: 'jungle', name: 'Tangled Jungle', ground: '#2f7d43', path: '#8b6b42', sky: '#7cc9b0', fog: '#6fb592', accent: '#e8582c', tune: 2,
    egg: ['#33b892', '#e8582c'], income: 6.8, bossName: 'Kongor the Gorilla', bossSpeed: 11, recLevel: 8, nest: { x: 27, z: -56 },
    animals: six(['frog', 'Tree Frog'], ['parrot', 'Parrot'], ['monkey', 'Monkey'], ['tiger', 'Neon Tiger'], ['ghostpanther', 'Ghost Panther'], ['serpentking', 'Omega Serpent']) },
  { id: 'harvest', name: 'Harvest Field', ground: '#c98f3c', path: '#8f5f36', sky: '#ffc98a', fog: '#f6cf97', accent: '#d9661f', tune: 1,
    egg: ['#f08a2c', '#6b3d1c'], income: 18, bossName: 'Old Strawjaw the Scarecrow', bossSpeed: 11, recLevel: 11, nest: { x: -27, z: -56 },
    animals: six(['fieldmouse', 'Field Mouse'], ['crow', 'Crow'], ['turkey', 'Turkey'], ['pumpkinpup', 'Pumpkin Pup'], ['cornstalker', 'Corn Dragon'], ['harvestmoon', 'Omega Moon Hare']) },
  { id: 'desert', name: 'Scorched Desert', ground: '#e3bd74', path: '#c99a55', sky: '#ffd9a0', fog: '#f5d6a0', accent: '#b8562c', tune: 3,
    egg: ['#f0cf8c', '#b8562c'], income: 46, bossName: 'Skarab the Scorpion', bossSpeed: 11, recLevel: 14, nest: { x: -27, z: -56 },
    animals: six(['lizard', 'Lizard'], ['meerkat', 'Meerkat'], ['camel', 'Camel'], ['sphinx', 'Sphinx Cat'], ['mummyjackal', 'Mummy Jackal'], ['sunscarab', 'Omega Scarab']) },
  { id: 'mountains', name: 'Thunder Mountains', ground: '#7d9466', path: '#a08c74', sky: '#b6d3ee', fog: '#c9d8e2', accent: '#6d7f94', tune: 4,
    egg: ['#a9b4bf', '#556375'], income: 120, bossName: 'Craghorn the Stone Golem', bossSpeed: 11, recLevel: 17, nest: { x: 27, z: -56 },
    animals: six(['goat', 'Mountain Goat'], ['marmot', 'Marmot'], ['eagle', 'Storm Eagle'], ['redpanda', 'Red Panda'], ['rockram', 'Boulder Ram'], ['thunderyak', 'Omega Thunder Yak']) },
  { id: 'snow', name: 'Frozen Peaks', ground: '#e9f3fa', path: '#b9d3e4', sky: '#bcdcf2', fog: '#dcecf7', accent: '#3b8fc4', tune: 4,
    egg: ['#d6f1ff', '#3b8fc4'], income: 310, bossName: 'Frostjaw the Yeti', bossSpeed: 11, recLevel: 21, nest: { x: 27, z: -56 },
    animals: six(['penguin', 'Penguin'], ['seal', 'Seal'], ['polarbear', 'Polar Bear'], ['mammoth', 'Crystal Mammoth'], ['icewolf', 'Blizzard Wolf'], ['aurorawhale', 'Omega Aurora Whale']) },
  { id: 'christmas', name: 'Christmas Village', ground: '#f4f8fb', path: '#c8a27a', sky: '#8fb7e8', fog: '#dbe6f5', accent: '#d8283a', tune: 4,
    egg: ['#e23a46', '#ffffff'], income: 800, bossName: 'Sir Cracksalot the Nutcracker', bossSpeed: 11, recLevel: 25, nest: { x: -27, z: -56 },
    animals: six(['robin', 'Robin'], ['elfcat', 'Elf Cat'], ['snowpup', 'Snowman Pup'], ['reindeer', 'Red-Nosed Reindeer'], ['gingerbear', 'Gingerbread Bear'], ['santadragon', 'Omega Santa Dragon']) },
  { id: 'garage', name: 'Old Garage', ground: '#8d8f96', path: '#5f6168', sky: '#cdbfa8', fog: '#d6cbb8', accent: '#e0662a', tune: 3,
    egg: ['#d9482f', '#5b6470'], income: 1300, bossName: 'Rustbucket the Tow Truck', bossSpeed: 11, recLevel: 27, nest: { x: 27, z: -56 },
    animals: six(['toolboxpup', 'Toolbox Pup'], ['tirepillar', 'Tire-pillar'], ['sparkcat', 'Spark Plug Cat'], ['goldracer', 'Golden Hot Rod Fox'], ['oilraccoon', 'Oil Slick Raccoon'], ['truckpet', 'Omega Rustbucket']) },
  { id: 'kitchen', name: 'Giant Kitchen', ground: '#f3e3c4', path: '#d98a5b', sky: '#ffe2b8', fog: '#ffe9cb', accent: '#e8432e', tune: 1,
    egg: ['#ffd45c', '#e8432e'], income: 2100, bossName: 'Chef Gutbuster', bossSpeed: 11, recLevel: 30, nest: { x: 27, z: -56 },
    animals: six(['toastcat', 'Toast Cat'], ['sushiseal', 'Sushi Seal'], ['burgerturtle', 'Burger Turtle'], ['donutdog', 'Donut Dachshund'], ['pizzaray', 'Pizza Ray'], ['cakeasaurus', 'Omega Cakeasaurus']) },
  { id: 'mystic', name: 'Mystical Forest', ground: '#3c4f86', path: '#7a6aa8', sky: '#6a5acb', fog: '#6d6bc0', accent: '#8f5cff', tune: 2,
    egg: ['#6f7cff', '#ff8df0'], income: 5400, bossName: 'Eldergloom the Ancient Treant', bossSpeed: 11, recLevel: 33, nest: { x: -27, z: -56 },
    animals: six(['glowmoth', 'Glow Moth'], ['mooncat', 'Moon Cat'], ['fairydeer', 'Fairy Deer'], ['jackalope', 'Star Jackalope'], ['mushroomking', 'Mushroom King'], ['cosmicunicorn', 'Omega Dream Alicorn']) },
  { id: 'reef', name: 'Coral Kingdom', ground: '#e2cf9c', path: '#b7a37a', sky: '#2fa4d8', fog: '#3fb0d6', accent: '#ff6f7d', tune: 2,
    egg: ['#40d3d0', '#ff7a86'], income: 14000, bossName: 'Krakzilla the Kraken', bossSpeed: 11, recLevel: 37, nest: { x: 27, z: -56 },
    animals: six(['crab', 'Crab'], ['clownfish', 'Clownfish'], ['seaturtle', 'Sea Turtle'], ['axolotl', 'Royal Axolotl'], ['anglershark', 'Lantern Shark'], ['leviathan', 'Omega Leviathan']) },
  { id: 'volcano', name: 'Molten Volcano', ground: '#4a3a3c', path: '#7a5a50', sky: '#5b2a2c', fog: '#6e3230', accent: '#ff6a1f', tune: 5,
    egg: ['#3a2a2c', '#ff6a1f'], income: 37000, bossName: 'Pyraxis the Dragon', bossSpeed: 11, recLevel: 41, nest: { x: -27, z: -56 },
    animals: six(['salamander', 'Salamander'], ['firebat', 'Fire Bat'], ['lavaturtle', 'Lava Turtle'], ['phoenix', 'Phoenix'], ['magmahound', 'Magma Hound'], ['obsidianrex', 'Omega Obsidian Rex']) },
  { id: 'skylands', name: 'Skylands', ground: '#8fdc9a', path: '#f4e6b4', sky: '#8fd0ff', fog: '#d9f0ff', accent: '#ffc53d', tune: 0,
    egg: ['#eaf7ff', '#ffc53d'], income: 95000, bossName: 'Nimbus the Storm Giant', bossSpeed: 11, recLevel: 45, nest: { x: 27, z: -56 },
    animals: six(['cloudsheep', 'Cloud Sheep'], ['balloonfish', 'Balloon Puffer'], ['windfox', 'Wind Fox'], ['pegasus', 'Pegasus'], ['sungriffin', 'Sun Griffin'], ['skywhale', 'Omega Sky Whale']) },
  { id: 'space', name: 'Outer Space', ground: '#6b6480', path: '#a79fc4', sky: '#120d2c', fog: '#1d1640', accent: '#38e0ff', tune: 5,
    egg: ['#2b2350', '#38e0ff'], income: 250000, bossName: 'Mega-Zorg the Alien King', bossSpeed: 11, recLevel: 49, nest: { x: -27, z: -56 },
    animals: six(['mooncalf', 'Moon Calf'], ['astrohamster', 'Astro Hamster'], ['robodog', 'Robo Dog'], ['alienpus', 'Alien Octopus'], ['blackholecat', 'Black Hole Cat'], ['galaxyturtle', 'Omega Galaxy Turtle']) },
  { id: 'candy', name: 'Candyland', ground: '#ffb3d9', path: '#fff0c9', sky: '#ffd0ec', fog: '#ffe0f2', accent: '#ff4fa3', tune: 1,
    egg: ['#ff8ccf', '#7be3ff'], income: 650000, bossName: 'King Gumdrop the Gummy Bear', bossSpeed: 11, recLevel: 52, nest: { x: 27, z: -56 },
    animals: six(['gummybunny', 'Gummy Bunny'], ['lollipoplamb', 'Lollipop Lamb'], ['cottoncat', 'Cotton Candy Cat'], ['chocofox', 'Golden Choco Fox'], ['licoricewolf', 'Licorice Wolf'], ['rainbowdragon', 'Omega Candy Dragon']) },
  { id: 'school', name: 'Monster School', ground: '#c9b48a', path: '#d9d4c7', sky: '#a8dcff', fog: '#dcebf2', accent: '#2f6fd0', tune: 0,
    egg: ['#ffd23c', '#2f6fd0'], income: 1700000, bossName: 'Principal Grimstone', bossSpeed: 11, recLevel: 55, nest: { x: -27, z: -56 },
    animals: six(['pencilpup', 'Pencil Pup'], ['bookworm', 'Bookworm'], ['backpackbear', 'Backpack Bear'], ['professorowl', 'Professor Owl'], ['detentionbat', 'Detention Bat'], ['geniusdino', 'Omega Genius Dino']) },
  { id: 'deepsea', name: 'Deep Sea', ground: '#1d3a5c', path: '#4a6d8c', sky: '#06182f', fog: '#0b2a48', accent: '#19e3d2', tune: 5,
    egg: ['#123a66', '#19e3d2'], income: 4400000, bossName: 'Abyssor the Megalodon', bossSpeed: 11, recLevel: 58, nest: { x: 27, z: -56 },
    animals: six(['glowshrimp', 'Glow Shrimp'], ['blobfish', 'Blobfish'], ['jellyghost', 'Moon Jelly'], ['goldnautilus', 'Golden Nautilus'], ['vampiresquid', 'Vampire Squid'], ['abyssor', 'Omega Abyssor']) },
  { id: 'arcade', name: 'Arcade', ground: '#2b1f5c', path: '#5a3fa8', sky: '#150c38', fog: '#2a1866', accent: '#ff3fd0', tune: 5,
    egg: ['#ff3fd0', '#2ff0ff'], income: 11500000, bossName: 'Pixelord the Arcade Machine', bossSpeed: 11, recLevel: 61, nest: { x: -27, z: -56 },
    animals: six(['pixelchick', 'Pixel Chick'], ['joystickpup', 'Joystick Pup'], ['clawcrab', 'Claw Machine Crab'], ['pinballpanda', 'Golden Pinball Panda'], ['glitchghost', 'Glitch Ghost Cat'], ['pixelpet', 'Omega Pixelord']) },
  { id: 'waste', name: 'Abandoned Waste Factory', ground: '#5d6448', path: '#8a8a74', sky: '#a9b84a', fog: '#98a850', accent: '#9dff1f', tune: 5,
    egg: ['#9dff1f', '#3c4038'], income: 30000000, bossName: 'Toxigor the Nuclear Mutant', bossSpeed: 11, recLevel: 64, nest: { x: 27, z: -56 },
    animals: six(['barrelrat', 'Barrel Rat'], ['gooslug', 'Goo Slug'], ['threeeyefish', 'Three-Eyed Fish'], ['atomlion', 'Atomic Lion'], ['gasmaskpossum', 'Gas Mask Possum'], ['toxipet', 'Omega Toxigor']) },
];
// Every biome's omega animal is a pet version of that biome's own boss.
export const bossShort = b => b.bossName.split(' the ')[0];
BIOMES.forEach(b => { b.animals[5].name = 'Omega ' + bossShort(b); });
// The shop's Christmas egg: its own set of six goofy Christmas mash-ups (separate from the Christmas biome).
export const XMAS = { id: 'xmasshop', name: 'Christmas Egg', ground: '#d8283a', accent: '#1f8f4e', egg: ['#1f9d55', '#ffd23c'], income: 3, shop: true,
  animals: six(['gingerino', 'Gingerino Biscottino'], ['pandorino', 'Pinguino Pandorino'], ['rennatreno', 'Rennatino Trenino'], ['canenevoso', 'Nevino Candy Canino'], ['orsoalbero', 'Orso Alberello'], ['babbopolpo', 'Babbo Polpolino']) };
// The shop's Frost egg: six icy animals.
export const FROST = { id: 'frostshop', name: 'Frost Egg', ground: '#5cc8ff', accent: '#2f7fd6', egg: ['#aeeaff', '#ffffff'], income: 3, shop: true,
  animals: six(['frostmouse', 'Frost Mouse'], ['icicleduck', 'Icicle Duck'], ['snowlynx', 'Snow Lynx'], ['glacierelk', 'Glacier Elk'], ['frostwraith', 'Frost Wraith Fox'], ['icedragon', 'Omega Ice Dragon']) };
// The shop's Meme egg: six goofy meme animals. Limited stock.
export const MEME = { id: 'memeshop', name: 'Meme Egg', ground: '#ffd23c', accent: '#ff4fa3', egg: ['#ffe14d', '#ff4fa3'], income: 25, shop: true,
  animals: six(['wowdoge', 'Wow Doge'], ['bananacat', 'Banana Cat'], ['chillcapy', 'Chill Capybara'], ['stonksbull', 'Golden Stonks Bull'], ['staringhamster', 'Cursed Staring Hamster'], ['gigagorilla', 'Omega Giga Gorilla']) };
// The shop's limited characters, best first. Each has its own income and price. Their index page has no claim.
export const LIMITED = { id: 'limited', name: 'Limited', ground: '#ffd23c', accent: '#1d1a2b', egg: ['#ffd23c', '#1d1a2b'], income: 0, hidden: true, animals: [
  { id: 'pepper', name: 'Pepper', rarity: 'omega', income: 1e15, price: 15e12 },
  { id: 'skibidi', name: 'Skibidi Toilet', rarity: 'omega', income: 2e9, price: 20e9 },
  { id: 'bigrock', name: 'Big Rock', rarity: 'omega', income: 500e6, price: 50e6 },
  { id: 'johnpork', name: 'John Pork', rarity: 'omega', income: 20e6, price: 35e6 }] };
export const SETS = [...BIOMES, XMAS, FROST, MEME];                   // everything that has an index page
export const ALL = [...SETS, LIMITED];                               // everything that can be in the pen
export const SET_OF = {}; ALL.forEach((s, i) => s.animals.forEach(a => { SET_OF[a.id] = i; }));
export const claimReward = () => 100;   // coins for completing an index page
export const CYCLE = 240, NIGHT = 24;                          // eggs refresh every CYCLE seconds; the last NIGHT seconds are dark
// Shop. price(ctx) with ctx = { income: coins per second, best: highest biome index visited }
const scaled = (base, secs) => c => { const v = Math.max(base, c.income * secs), p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.ceil(v / p) * p; };
export const SHOP = [
  // stock = how many can be bought (kept per save); until = when it leaves the shop
  { id: 'pepper', kind: 'egg', tag: 'Best in whole game', name: 'Pepper', desc: 'The bravest Dalmatian firefighter ever', stock: 500 },
  { id: 'skibidi', kind: 'egg', name: 'Skibidi Toilet', desc: 'He sings. He flushes. He gets rich.', stock: 500 },
  { id: 'bigrock', kind: 'egg', name: 'Big Rock', desc: 'The eyebrow meme himself. Only here for 2 days!', stock: 500, until: Date.parse('2026-12-27T12:00:00-05:00') },
  { id: 'johnpork', kind: 'egg', name: 'John Pork', desc: 'John Pork is calling. Pick up!', stock: 500 },
  { id: 'meme', kind: 'egg', name: 'Meme Egg', desc: 'Six meme animals you can only get here', price: () => 10000, stock: 500 },
  { id: 'xmas', kind: 'egg', name: 'Christmas Egg', desc: 'Six silly Christmas animals you can only get here', price: () => 500 },
  { id: 'frost', kind: 'egg', name: 'Frost Egg', desc: 'Six icy animals you can only get here', price: () => 500 },
  { id: 'mystery', kind: 'egg', name: 'Mystery Egg', desc: 'A random egg from any biome you have visited', price: c => Math.round(400 * BIOMES[c.best].income) },
  { id: 'luck', kind: 'boost', name: 'Lucky Clover', desc: 'Twice the chance of top eggs at the next refresh', price: scaled(400, 90) },
  { id: 'refresh', kind: 'boost', name: 'Night Bell', desc: 'Bring the night now and refresh every egg', price: scaled(300, 60) },
  { id: 'soda', kind: 'boost', name: 'Speed Soda', desc: 'Run 25% faster for 90 seconds', price: scaled(150, 30), secs: 90 },
  { id: 'coins2', kind: 'boost', name: 'Double Coins', desc: 'Animals earn twice as much for 5 minutes', price: scaled(250, 100), secs: 300 },
  { id: 'shield', kind: 'boost', name: 'Bubble Shield', desc: 'Blocks one boss catch and stuns the boss', price: scaled(200, 45) },
  { id: 'hatchnow', kind: 'boost', name: 'Hot Lamp', desc: 'Hatch every egg in your pen right now', price: scaled(100, 25) },
  { id: 'hat-santa', kind: 'hat', name: 'Santa Hat', desc: 'Wear it with pride', price: () => 1000 },
  { id: 'hat-chef', kind: 'hat', name: 'Chef Hat', desc: 'Kitchen approved', price: () => 20000 },
  { id: 'hat-crown', kind: 'hat', name: 'Royal Crown', desc: 'For egg royalty', price: () => 500000 },
  { id: 'hat-halo', kind: 'hat', name: 'Omega Halo', desc: 'The rarest thing you can wear', price: () => 25000000 },
];
for (const it of SHOP) { const a = LIMITED.animals.find(q => q.id === it.id); if (a) { it.limited = true; it.price = () => a.price; it.earns = a.income; } }
export const biomeZ = i => -i * ZONE_L;                       // world z of biome i's home-side edge
export const nestWorld = i => ({ x: BIOMES[i].nest.x, z: biomeZ(i) + BIOMES[i].nest.z });
export const animalIncome = (biomeIdx, rarity) => Math.round(ALL[biomeIdx].income * RARITY[rarity].mult);
// Income and sale value of one animal (a = its entry in a set). Limited characters sell for half their price.
export const incomeOf = (setIdx, a) => a.income ?? animalIncome(setIdx, a.rarity);
export const sellPrice = (setIdx, a) => a.price ? a.price / 2 : animalIncome(setIdx, a.rarity) * 10;

export const MAX_PEN = 11, MAX_BAR = 13;                      // levels run from 1
export const penSlots = lvl => 2 + lvl * 2;                    // 4,6,...24 (eggs + animals)
export const penHalf = lvl => ({ hx: 9 + Math.min(lvl, 9) * 0.7, hz: 8 + Math.min(lvl, 8) * 0.9 });   // half extents of the pen
export const hatchSpeed = lvl => 1 + (lvl - 1) * 0.25;
export const penCost = lvl => Math.round(60 * Math.pow(8, Math.min(lvl, 8) - 1) * Math.pow(5, Math.max(0, lvl - 8)));      // cost to go from lvl to lvl+1
export const barCost = lvl => Math.round(40 * Math.pow(7, Math.min(lvl, 8) - 1) * Math.pow(5, Math.max(0, lvl - 8)));
export const BAR_XP = [0, 1, 2, 5, 12, 28, 60, 120, 240, 420, 750, 1300, 2300, 4000];        // XP per pull-up, index = bar level
export const repTime = lvl => 1.05 - lvl * 0.05;               // seconds per pull-up
export const PEN_NAMES = ['', 'Stick Pen', 'Picket Pen', 'Ranch Pen', 'Stone Pen', 'Iron Pen', 'Royal Pen', 'Crystal Pen', 'Cosmic Pen', 'Dragon Pen', 'Rainbow Pen', 'Omega Pen'];
export const BAR_NAMES = ['', 'Tree Branch', 'Rusty Pipe', 'Steel Bar', 'Gym Rig', 'Chrome Rig', 'Golden Rig', 'Plasma Rig', 'Cosmic Rig', 'Lava Rig', 'Diamond Rig', 'Galaxy Rig', 'Rainbow Rig', 'Omega Rig'];
export const xpNeed = level => Math.ceil(4 * Math.pow(1.2, Math.min(level, 45)) * Math.pow(1.1, Math.max(0, level - 45))); // XP to go from level to level+1
export const MAX_LEVEL = 80;
export const speedFor = level => 12 + 1.1 * level;             // run speed, units / s
export const fmt = n => { n = Math.floor(n); if (n < 1000) return '' + n; const u = ['K','M','B','T','Qa','Qi','Sx','Sp']; let i = -1; while (n >= 1000 && i < 7) { n /= 1000; i++; } return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i]; };
// Boss speed: at the recommended level you must dodge some slams; 2 levels higher you can get away without dodging.
// t = seconds to run home at the recommended level. Longer runs meet more slams, so those bosses get less of an edge.
BIOMES.forEach((b, i) => { if (!i) return; const d = i * ZONE_L + 54, t = d / speedFor(b.recLevel); const v = speedFor(b.recLevel), edge = Math.min(1, 1.6 - .162 * t + 2.2 * t / v) - Math.max(0, t - 21.8) * .75; b.bossSpeed = +(d / (t - edge)).toFixed(1); });
