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
  portal: { x: 34, z: 13 },        // the gate between World 1 and World 2
  games: { x: 35, z: 51 },         // the mini game arcade
  smithy: { x: 16, z: 52 },        // the weapon shop (dwarf miner)
  easel: { x: 1, z: 52 },          // the drawing studio, next to the weapon shop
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
// World 2: same home and pen, other zones outside the gate. Everything out there is W2.scale times bigger and eggs are heavy.
export const W2 = { minSpeed: 90, scale: 1.5, carry: 0.5 };
const zone2 = (id, name, bossName, [ground, path, sky, fog, accent, ...egg], tune, income, recLevel, side, animals) => ({ id, name, ground, path, sky, fog, accent, tune, egg, income, bossName, bossSpeed: 60, recLevel, nest: { x: 27 * side, z: -56 }, world: 2, animals: six(...animals) });
BIOMES.push(
  zone2('warzone', 'Abandoned War Zone', 'General Ironclank the War Robot', ['#7a7a55', '#5c5444', '#c9b58c', '#c4b691', '#e0812a', '#6f7a45', '#e0a03a'], 5, 150e6, 71, 1,
    [['helmetpup', 'Helmet Pup'], ['radiopigeon', 'Radio Pigeon'], ['camomole', 'Camo Mole'], ['goldtankturtle', 'Golden Tank Turtle'], ['nightraven', 'Night Ops Raven'], ['ironclankpet', 'Ironclank']]),
  zone2('haunted', 'Haunted House', 'Count Cobweb the Vampire', ['#4b4a5e', '#6d5a74', '#2a1c4a', '#43306b', '#ff8a1f', '#ff8a1f', '#2a1c4a'], 2, 390e6, 79, -1,
    [['ghostkitten', 'Ghost Kitten'], ['pumpkinbat', 'Pumpkin Bat'], ['candycornpig', 'Candy Corn Pig'], ['goldskeledog', 'Golden Skeleton Dog'], ['nightmarespider', 'Nightmare Spider'], ['cobwebpet', 'Cobweb']]),
  zone2('july4', '4th of July', 'Captain Kaboom the Eagle', ['#4f9a4a', '#e9e2d0', '#1c2a66', '#33468f', '#ff3b45', '#e8303f', '#3a66e0'], 0, 1e9, 88, 1,
    [['hotdogpup', 'Hot Dog Pup'], ['sparklerfox', 'Sparkler Fox'], ['watermelonbear', 'Watermelon Bear'], ['libertylion', 'Golden Liberty Lion'], ['rocketskunk', 'Midnight Rocket Skunk'], ['kaboompet', 'Kaboom']]),
  zone2('warehouse', 'Abandoned Package Warehouse', 'Boxzilla the Box Monster', ['#9c9488', '#6f6a63', '#cbbd9f', '#d3c6a8', '#d98a3a', '#d9a565', '#4aa0e0'], 3, 2.6e9, 97, -1,
    [['boxcat', 'Box Cat'], ['tapesnail', 'Tape Snail'], ['forkliftbull', 'Forklift Bull'], ['goldparcelpanda', 'Golden Parcel Panda'], ['lostmailmoth', 'Lost Mail Moth'], ['boxzillapet', 'Boxzilla']]),
  zone2('island', 'Treasure Island', 'Captain Clawbeard the Pirate Crab', ['#f2dc9c', '#d9b877', '#5fd0ff', '#bfeeff', '#ff7a4a', '#ffd76a', '#1fb5c9'], 1, 6.8e9, 106, 1,
    [['coconutcrab', 'Coconut Crab'], ['flamingo', 'Flamingo'], ['surfotter', 'Surfing Otter'], ['goldtoucan', 'Golden Toucan'], ['cursedmonkey', 'Cursed Pirate Monkey'], ['clawbeardpet', 'Clawbeard']]),
  zone2('ruins', 'Ancient Ruins', 'Rumblestone the Temple Guardian', ['#8f9c5c', '#cdbb8a', '#f3c98a', '#ead2a0', '#2fc7a0', '#c9b88a', '#2fc7a0'], 2, 18e9, 115, -1,
    [['stonefrog', 'Stone Frog'], ['vineferret', 'Vine Ferret'], ['mosaicsnake', 'Mosaic Snake'], ['goldjaguar', 'Golden Jaguar'], ['cursedidol', 'Cursed Idol Owl'], ['rumblepet', 'Rumblestone']]),
  zone2('dino', 'Dino Valley', 'Rexosaurus the T-Rex', ['#6aa04a', '#a07a4c', '#ffd2a8', '#e9d3b0', '#ff5a2a', '#8fce5a', '#7a4a2c'], 1, 46e9, 124, 1,
    [['babytrike', 'Baby Triceratops'], ['stegopup', 'Stego Pup'], ['raptorchick', 'Raptor Chick'], ['goldptero', 'Golden Pterodactyl'], ['fossilraptor', 'Fossil Raptor'], ['rexpet', 'Rexosaurus']]),
  zone2('west', 'Wild West Town', 'Sheriff Stampede the Buffalo', ['#d9a566', '#b98350', '#ffb86a', '#f7cd96', '#b5432a', '#d98a4a', '#6b3a22'], 3, 120e9, 133, -1,
    [['tumblehog', 'Tumbleweed Hedgehog'], ['cowboycat', 'Cowboy Cat'], ['cactuscoyote', 'Cactus Coyote'], ['goldmustang', 'Golden Mustang'], ['outlawvulture', 'Outlaw Vulture'], ['stampedepet', 'Stampede']]),
  zone2('carnival', 'Crazy Carnival', 'Jumbo Jingles the Circus Elephant', ['#6cb86a', '#f0d9a8', '#5a3fb0', '#8a62d0', '#ff4f8a', '#ff4f6a', '#ffe14d'], 4, 310e9, 143, 1,
    [['popcornchick', 'Popcorn Chick'], ['balloonpoodle', 'Balloon Poodle'], ['jugglingseal', 'Juggling Seal'], ['goldcarousel', 'Golden Carousel Pony'], ['creepyjack', 'Creepy Jack in the Box'], ['jumbopet', 'Jumbo Jingles']]),
  zone2('robotcity', 'Robot City', 'Megabyte the Mega Robot', ['#39415c', '#5a6a90', '#0c1230', '#1c2a5c', '#22e0ff', '#22e0ff', '#39415c'], 5, 800e9, 153, -1,
    [['boltbunny', 'Bolt Bunny'], ['dronebee', 'Drone Bee'], ['magnetmouse', 'Magnet Mouse'], ['goldcybertiger', 'Golden Cyber Tiger'], ['virusviper', 'Virus Viper'], ['megabytepet', 'Megabyte']]),
  zone2('toybox', 'Giant Toy Box', 'Captain Buttons the Teddy Bear', ['#f2c879', '#ff9a8a', '#8fdcff', '#d9f2ff', '#ff4f5e', '#ff4f5e', '#3fa9ff'], 0, 2.1e12, 163, 1,
    [['blockpup', 'Block Puppy'], ['windupmouse', 'Wind-Up Mouse'], ['yoyoyak', 'Yo-Yo Yak'], ['goldrocker', 'Golden Rocking Unicorn'], ['puppetwolf', 'Midnight Puppet Wolf'], ['buttonspet', 'Captain Buttons']]),
  zone2('slime', 'Slime Planet', 'Gloopzilla the Slime King', ['#5fd65a', '#b6f06a', '#3a1f6b', '#5b3a94', '#c6ff3d', '#7dff5a', '#b45cff'], 2, 5.4e12, 173, -1,
    [['slimebunny', 'Slime Bunny'], ['gooturtle', 'Goo Turtle'], ['jellysloth', 'Jelly Sloth'], ['goldgooswan', 'Golden Goo Swan'], ['oozepanther', 'Shadow Ooze Panther'], ['gloopzillapet', 'Gloopzilla']]),
  zone2('crystal', 'Crystal Dragon Cave', 'Prismaw the Crystal Dragon', ['#4a3f78', '#8f84c8', '#160f33', '#2f2360', '#7df0ff', '#7df0ff', '#ff7be0'], 5, 14e12, 184, 1,
    [['gemgecko', 'Gem Gecko'], ['crystalbat', 'Crystal Bat'], ['amethystdillo', 'Amethyst Armadillo'], ['golddiamondram', 'Golden Diamond Ram'], ['voidgemwyrm', 'Void Gem Wyrm'], ['prismawpet', 'Prismaw']]),
);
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
// World 2's three shop eggs: six animals each, common to omega.
export const HERO = { id: 'heroshop', name: 'Superhero Egg', ground: '#e8303f', accent: '#2f6fe0', egg: ['#e8303f', '#ffd23c'], income: 500e6, shop: true,
  animals: six(['superhamster', 'Super Hamster'], ['maskedfrog', 'Masked Frog'], ['laserllama', 'Laser Llama'], ['goldcaptaincat', 'Golden Captain Cat'], ['midnightbat', 'Midnight Cape Bat'], ['thunderduck', 'Omega Thunder Duck']) };
export const SPORT = { id: 'sportshop', name: 'Sports Egg', ground: '#3aa655', accent: '#ff8a1f', egg: ['#ff8a1f', '#ffffff'], income: 10e9, shop: true,
  animals: six(['soccerpup', 'Soccer Pup'], ['skatesloth', 'Skateboard Sloth'], ['hoopgiraffe', 'Basketball Giraffe'], ['goldboxerroo', 'Golden Boxer Kangaroo'], ['ninjashark', 'Shadow Karate Shark'], ['champrhino', 'Omega Champion Rhino']) };
export const MUSIC = { id: 'musicshop', name: 'Music Egg', ground: '#8f5cff', accent: '#2ff0ff', egg: ['#8f5cff', '#2ff0ff'], income: 300e9, shop: true,
  animals: six(['drumbunny', 'Drum Bunny'], ['guitargecko', 'Guitar Gecko'], ['pianopenguin', 'Piano Penguin'], ['goldsaxfox', 'Golden Sax Fox'], ['metalwolf', 'Heavy Metal Wolf'], ['djdragon', 'Omega DJ Dragon']) };
// World 2's limited shop characters.
export const LIMITED2 = { id: 'limited2', name: 'Limited, World 2', ground: '#b45cff', accent: '#1d1a2b', egg: ['#b45cff', '#1d1a2b'], income: 0, hidden: true, animals: [
  { id: 'buffpepper', name: 'Buff Pepper', rarity: 'omega', income: 50e15, price: 10e15 },
  { id: 'krampus', name: 'Krampus', rarity: 'omega', income: 20e15, price: 1e15 },
  { id: 'robosnowman', name: 'Robotic Snowman', rarity: 'omega', income: 200e12, price: 50e12 }] };
// World bosses: one appears every RAID_EVERY seconds. Beat it with a weapon and it joins the pen. Weakest first.
// hp = health, hit = damage per slam (the player has 100), pick = how often it is chosen.
export const RAID_EVERY = 180;
export const RAID1 = { id: 'raid1', name: 'World Bosses', ground: '#ff4f3c', accent: '#1d1a2b', egg: ['#ff4f3c', '#1d1a2b'], income: 0, hidden: true, raid: true, world: 1, animals: [
  { id: 'raidorang', name: 'Coupe Orangutan', rarity: 'epic', income: 5e9, hp: 600, hit: 14, speed: 13, pick: 50, moves: ['charge', 'slam'], color: '#ff7a1f' },
  { id: 'raidhydra', name: 'Three-Headed Hydra', rarity: 'legendary', income: 100e9, hp: 3000, hit: 17, speed: 11, pick: 30, moves: ['triple', 'slam', 'triple'], color: '#58e04a' },
  { id: 'raidbull', name: 'Torch Minotaur', rarity: 'omega', income: 2e12, hp: 12000, hit: 22, speed: 14, pick: 20, moves: ['charge', 'ring', 'slam'], color: '#ff5a1f' }] };
export const RAID2 = { id: 'raid2', name: 'World Bosses, World 2', ground: '#b45cff', accent: '#1d1a2b', egg: ['#8f5cff', '#2ff0ff'], income: 0, hidden: true, raid: true, world: 2, animals: [
  { id: 'raidfrog', name: 'Crazy Frog Man', rarity: 'legendary', income: 1e15, hp: 40000, hit: 18, speed: 17, pick: 50, moves: ['jump', 'line', 'slam'], color: '#6fe03a' },
  { id: 'raidqueen', name: 'Wet Diarrhea Queen', rarity: 'secret', income: 10e15, hp: 160000, hit: 22, speed: 14, pick: 30, moves: ['triple', 'ring', 'slam'], color: '#9a7a2c' },
  { id: 'raidkraken', name: 'Nebula Galaxy Kraken', rarity: 'omega', income: 40e15, hp: 600000, hit: 26, speed: 15, pick: 20, moves: ['line', 'ring', 'triple', 'jump'], color: '#b45cff' }] };
// The weapon shop. dmg = damage per hit. Two weapons per rarity, the second one is the better one.
export const WEAPONS = [
  { id: 'w-stick', name: 'Wooden Sword', rarity: 'common', dmg: 14, price: 500 },
  { id: 'w-pickaxe', name: 'Miner Pickaxe', rarity: 'common', dmg: 20, price: 5000 },
  { id: 'w-iron', name: 'Iron Sword', rarity: 'rare', dmg: 40, price: 100e3 },
  { id: 'w-axe', name: 'Battle Axe', rarity: 'rare', dmg: 60, price: 2e6 },
  { id: 'w-hammer', name: 'War Hammer', rarity: 'epic', dmg: 120, price: 50e6 },
  { id: 'w-ice', name: 'Ice Blade', rarity: 'epic', dmg: 180, price: 1e9 },
  { id: 'w-fire', name: 'Fire Sword', rarity: 'legendary', dmg: 400, price: 25e9 },
  { id: 'w-thunder', name: 'Thunder Hammer', rarity: 'legendary', dmg: 650, price: 500e9 },
  { id: 'w-scythe', name: 'Shadow Scythe', rarity: 'secret', dmg: 1600, price: 20e12 },
  { id: 'w-dragon', name: 'Dragon Blade', rarity: 'secret', dmg: 2600, price: 500e12 },
  { id: 'w-galaxy', name: 'Galaxy Trident', rarity: 'omega', dmg: 6000, price: 10e15 },
  { id: 'w-omega', name: 'Omega Rainbow Sword', rarity: 'omega', dmg: 12000, price: 200e15 },
];
// Draw your own animal: three free ones, then each costs more than the last. They live in the save (see game.js).
export const DRAW = { free: 3, price: bought => 10e18 * Math.pow(2, Math.max(0, bought)), maxIncome: 100e15, maxName: 18 };
export const CUSTOM = { id: 'custom', name: 'My Drawings', ground: '#ffffff', accent: '#ff5f8f', egg: ['#ffffff', '#ff5f8f'], income: 0, hidden: true, animals: [] };
export const SETS = [...BIOMES, XMAS, FROST, MEME, HERO, SPORT, MUSIC];                   // everything that has an index page
export const ALL = [...SETS, LIMITED, LIMITED2, RAID1, RAID2];                               // everything that can be in the pen
export const SET_OF = {}; ALL.forEach((s, i) => s.animals.forEach(a => { SET_OF[a.id] = i; }));
export const POOL = [...ALL, CUSTOM];                                 // index pages plus the drawn animals
export const claimReward = () => 100;   // coins for completing an index page
export const CYCLE = 240, NIGHT = 24;                          // eggs refresh every CYCLE seconds; the last NIGHT seconds are dark
// Shop. price(ctx) with ctx = { income: coins per second, best: highest biome index visited }
const scaled = (base, secs) => c => { const v = Math.max(base, c.income * secs), p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.ceil(v / p) * p; };
export const SHOP = [
  // stock = how many can be bought (kept per save); until = when it leaves the shop
  { id: 'pepper', w: 1, kind: 'egg', tag: 'Best in World 1', name: 'Pepper', desc: 'The bravest Dalmatian firefighter ever', stock: 500 },
  { id: 'skibidi', w: 1, kind: 'egg', name: 'Skibidi Toilet', desc: 'He sings. He flushes. He gets rich.', stock: 500 },
  { id: 'bigrock', w: 1, kind: 'egg', name: 'Big Rock', desc: 'The eyebrow meme himself. Only here for 2 days!', stock: 500, until: Date.parse('2026-12-27T12:00:00-05:00') },
  { id: 'johnpork', w: 1, kind: 'egg', name: 'John Pork', desc: 'John Pork is calling. Pick up!', stock: 500 },
  { id: 'meme', w: 1, kind: 'egg', name: 'Meme Egg', desc: 'Six meme animals you can only get here', price: () => 10000, stock: 500 },
  { id: 'xmas', w: 1, kind: 'egg', name: 'Christmas Egg', desc: 'Six silly Christmas animals you can only get here', price: () => 500 },
  { id: 'frost', w: 1, kind: 'egg', name: 'Frost Egg', desc: 'Six icy animals you can only get here', price: () => 500 },
  { id: 'mystery', w: 1, kind: 'egg', name: 'Mystery Egg', desc: 'A random egg from any biome you have visited', price: c => Math.round(400 * BIOMES[c.best].income) },
  { id: 'buffpepper', w: 2, kind: 'egg', tag: 'Best in whole game', name: 'Buff Pepper', desc: 'She hit the gym. A lot. Still puts out fires.', stock: 500 },
  { id: 'krampus', w: 2, kind: 'egg', name: 'Krampus', desc: 'Santa keeps a list. He keeps a bigger sack.', stock: 500 },
  { id: 'robosnowman', w: 2, kind: 'egg', name: 'Robotic Snowman', desc: 'Half snow, half robot, never melts', stock: 500 },
  { id: 'heroegg', w: 2, kind: 'egg', name: 'Superhero Egg', desc: 'Six caped heroes, Common to Omega', price: () => 25e9 },
  { id: 'sport', w: 2, kind: 'egg', name: 'Sports Egg', desc: 'Six champions, Common to Omega', price: () => 500e9 },
  { id: 'music', w: 2, kind: 'egg', name: 'Music Egg', desc: 'Six rock stars, Common to Omega', price: () => 15e12 },
  { id: 'mystery2', w: 2, kind: 'egg', name: 'World 2 Mystery Egg', desc: 'A random egg from any World 2 zone you have visited', price: c => Math.round(400 * BIOMES[c.best2].income) },
  { id: 'giant', w: 2, kind: 'boost', name: 'Giant Potion', desc: 'Become huge for 60 seconds. Boss slams cannot slow you', price: scaled(5e9, 30), secs: 60 },
  { id: 'party', w: 2, kind: 'boost', name: 'Disco Party', desc: 'Your whole pen dances for 60 seconds and earns 3x', price: scaled(5e9, 60), secs: 60 },
  { id: 'fireworks', w: 2, kind: 'boost', name: 'Firework Show', desc: 'Light up the sky over your base for 20 seconds', price: scaled(1e9, 5), secs: 20 },
  { id: 'luck', kind: 'boost', name: 'Lucky Clover', desc: 'Twice the chance of top eggs at the next refresh', price: scaled(400, 90) },
  { id: 'refresh', kind: 'boost', name: 'Night Bell', desc: 'Bring the night now and refresh every egg', price: scaled(300, 60) },
  { id: 'soda', kind: 'boost', name: 'Speed Soda', desc: 'Run 25% faster for 90 seconds', price: scaled(150, 30), secs: 90 },
  { id: 'coins2', kind: 'boost', name: 'Double Coins', desc: 'Animals earn twice as much for 5 minutes', price: scaled(250, 100), secs: 300 },
  { id: 'shield', kind: 'boost', name: 'Bubble Shield', desc: 'Blocks one boss catch and stuns the boss', price: scaled(200, 45) },
  { id: 'hatchnow', kind: 'boost', name: 'Hot Lamp', desc: 'Hatch every egg in your pen right now', price: scaled(100, 25) },
  { id: 'hat-santa', w: 1, kind: 'hat', name: 'Santa Hat', desc: 'Wear it with pride', price: () => 1000 },
  { id: 'hat-chef', w: 1, kind: 'hat', name: 'Chef Hat', desc: 'Kitchen approved', price: () => 20000 },
  { id: 'hat-crown', w: 1, kind: 'hat', name: 'Royal Crown', desc: 'For egg royalty', price: () => 500000 },
  { id: 'hat-halo', w: 1, kind: 'hat', name: 'Omega Halo', desc: 'The rarest thing you can wear', price: () => 25000000 },
  { id: 'hat-cowboy', w: 2, kind: 'hat', name: 'Cowboy Hat', desc: 'Yeehaw', price: () => 50e9 },
  { id: 'hat-pirate', w: 2, kind: 'hat', name: 'Pirate Hat', desc: 'Skull and crossbones included', price: () => 500e9 },
  { id: 'hat-fire', w: 2, kind: 'hat', name: 'Firefighter Helmet', desc: 'Match with Pepper', price: () => 5e12 },
  { id: 'hat-dino', w: 2, kind: 'hat', name: 'Dino Hood', desc: 'Rawr means hello', price: () => 50e12 },
  { id: 'hat-robot', w: 2, kind: 'hat', name: 'Robot Visor', desc: 'Beep boop, glowing eyes', price: () => 500e12 },
  { id: 'hat-dragon', w: 2, kind: 'hat', name: 'Dragon Crown', desc: 'Real fire on top', price: () => 5e15 },
  { id: 'trail-spark', w: 2, kind: 'trail', name: 'Sparkle Trail', desc: 'Leave glitter wherever you run', price: () => 100e9 },
  { id: 'trail-fire', w: 2, kind: 'trail', name: 'Fire Trail', desc: 'Too fast for the ground', price: () => 10e12 },
  { id: 'trail-rainbow', w: 2, kind: 'trail', name: 'Rainbow Trail', desc: 'A rainbow follows you', price: () => 1e15 },
  { id: 'trail-galaxy', w: 2, kind: 'trail', name: 'Galaxy Trail', desc: 'Stars and planets behind you', price: () => 20e15 },
];
for (const it of SHOP) { const a = [...LIMITED.animals, ...LIMITED2.animals].find(q => q.id === it.id); if (a) { it.limited = true; it.price = () => a.price; it.earns = a.income; } }
// Layout: each world starts again at z = 0. j = place in its own world, len = depth, z0 = home-side edge, s = scale.
const count = { 1: 0, 2: 0 }; BIOMES.forEach(b => { b.world ??= 1; b.j = count[b.world]++; b.s = b.world === 2 ? W2.scale : 1; b.len = ZONE_L * b.s; b.z0 = b.j ? -b.j * b.len : 0; });
export const FIRST2 = count[1], worldEnd = w => -count[w] * ZONE_L * (w === 2 ? W2.scale : 1);   // index of the first World 2 biome; far edge of a world
export const biomeZ = i => BIOMES[i].z0, biomeEnd = i => BIOMES[i].z0 - BIOMES[i].len;
export const nestWorld = i => { const b = BIOMES[i]; return { x: b.nest.x * b.s, z: b.z0 + b.nest.z * b.s }; };
export const animalIncome = (biomeIdx, rarity) => Math.round(ALL[biomeIdx].income * RARITY[rarity].mult);
// Income and sale value of one animal (a = its entry in a set). Limited characters sell for half their price.
export const incomeOf = (setIdx, a) => a.income ?? animalIncome(setIdx, a.rarity);
export const sellPrice = (setIdx, a) => a.price ? a.price / 2 : a.income ? a.income * 10 : animalIncome(setIdx, a.rarity) * 10;

export const MAX_PEN = 14, MAX_BAR = 16;                      // levels run from 1
export const penSlots = lvl => 2 + lvl * 2;                    // 4,6,...30 (eggs + animals)
export const penHalf = lvl => ({ hx: 9 + Math.min(lvl, 9) * 0.7, hz: 8 + Math.min(lvl, 8) * 0.9 });   // half extents of the pen
export const hatchSpeed = lvl => 1 + (lvl - 1) * 0.25;
const PEN_W2 = { 11: 100e9, 12: 5e12, 13: 250e12 }, BAR_W2 = { 13: 200e9, 14: 10e12, 15: 500e12 };   // the last three upgrades are priced for World 2
export const penCost = lvl => PEN_W2[lvl] ?? Math.round(60 * Math.pow(8, Math.min(lvl, 8) - 1) * Math.pow(5, Math.max(0, lvl - 8)));      // cost to go from lvl to lvl+1
export const barCost = lvl => BAR_W2[lvl] ?? Math.round(40 * Math.pow(7, Math.min(lvl, 8) - 1) * Math.pow(5, Math.max(0, lvl - 8)));
export const BAR_XP = [0, 1, 2, 5, 12, 28, 60, 120, 240, 420, 750, 1300, 2300, 4000, 9000, 18000, 36000];        // XP per pull-up, index = bar level
export const repTime = lvl => Math.max(0.3, 1.05 - lvl * 0.05);               // seconds per pull-up
export const PEN_NAMES = ['', 'Stick Pen', 'Picket Pen', 'Ranch Pen', 'Stone Pen', 'Iron Pen', 'Royal Pen', 'Crystal Pen', 'Cosmic Pen', 'Dragon Pen', 'Rainbow Pen', 'Omega Pen', 'Volcano Pen', 'Robo Pen', 'Portal Pen'];
export const BAR_NAMES = ['', 'Tree Branch', 'Rusty Pipe', 'Steel Bar', 'Gym Rig', 'Chrome Rig', 'Golden Rig', 'Plasma Rig', 'Cosmic Rig', 'Lava Rig', 'Diamond Rig', 'Galaxy Rig', 'Rainbow Rig', 'Omega Rig', 'Thunder Rig', 'Dino Rig', 'Portal Rig'];
export const xpNeed = level => Math.ceil(4 * Math.pow(1.2, Math.min(level, 45)) * Math.pow(1.1, Math.min(35, Math.max(0, level - 45))) * Math.pow(1.03, Math.max(0, level - 80))); // XP to go from level to level+1
export const MAX_LEVEL = 195;
export const speedFor = level => 12 + 1.1 * level;             // run speed, units / s
export const fmt = n => { n = Math.floor(n); if (n < 1000) return '' + n; const u = ['K','M','B','T','Qa','Qi','Sx','Sp']; let i = -1; while (n >= 1000 && i < 7) { n /= 1000; i++; } return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i]; };
// Boss speed: at the recommended level you must dodge some slams; 2 levels higher you can get away without dodging.
// t = seconds to run home at the recommended level. Longer runs meet more slams, so those bosses get less of an edge.
BIOMES.forEach((b, i) => { if (!i) return; const v = speedFor(b.recLevel) * (b.world === 2 ? W2.carry : 1), d = -nestWorld(i).z - 2, t = d / v, edge = Math.min(1, 1.6 - .162 * t + 2.2 * t / v) - Math.max(0, t - 21.8) * .75; b.bossSpeed = +(d / (t - edge)).toFixed(1); });
