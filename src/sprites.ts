// Pixel art, as rows of characters. Each character is a colour from PALETTE; "." is transparent.
// A sprite added here can be used by name in a scenario frame (see scenarios.ts).

/** One character per colour, shared by every sprite. At most 31 entries (the display's limit is 32 with "."). */
export const PALETTE: Record<string, string> = {
  B: "#8CCBF2", // Pip's body
  W: "#FFFFFF", // eye whites
  P: "#111111", // pupils and closed eyes
  D: "#2E5F8A", // mouth
  R: "#E5484D", // gift box, apple
  Y: "#FFD966", // ribbon, stars, the bird's body
  H: "#FF5A8A", // heart
  Z: "#6FA8DC", // sleep "z", speaker cone
  G: "#D99A1E", // the bird's wing, roots, the tent, firewood
  O: "#FF7A3D", // the bird's beak, flames
  E: "#222222", // the bird's eye
  S: "#F3EAD8", // eggshell, the moon
  T: "#C9B48A", // eggshell speck, dirt
  C: "#5A4A30", // eggshell crack
  N: "#7CE38B", // a green friend, stems and leaves
  K: "#000000", // black: covers what is behind it, such as the clock
};

// Pip is 9x8: two rows of head, two of eyes, two of mouth, two of feet.
// A frame picks the eyes and the mouth separately, so every pair of them is a face.
export const HEAD = ["..BBBBB..", ".BBBBBBB."];
export const FEET = [".BBBBBBB.", ".BB...BB."];

/** Pip's eyes, by the name a frame's `eyes` uses: the two eye rows. */
export const EYES = {
  open: ["BBWWBWWBB", "BBWWBWWBB"],
  closed: ["BBBBBBBBB", "BBPPBPPBB"],
  happy: ["BBPPBPPBB", "BBBBBBBBB"],
  sleepy: ["BBBBBBBBB", "BBWWBWWBB"],
  wink: ["BBWWBBBBB", "BBWWBPPBB"],
};

/**
 * Which eyes have a pupil, drawn over the whites at run time.
 * `low` keeps the pupil on the eye's bottom row, for half-closed eyes.
 */
export const PUPILS: Record<string, { left: boolean; right: boolean; low?: boolean }> = {
  open: { left: true, right: true },
  sleepy: { left: true, right: true, low: true },
  wink: { left: true, right: false },
};

/** Pip's mouth, by the name a frame's `mouth` uses: the two mouth rows. */
export const MOUTHS = {
  smile: ["BBDBBBDBB", "BBBDDDBBB"],
  flat: ["BBBBBBBBB", "BBBDDDBBB"],
  o: ["BBBBDBBBB", "BBBBDBBBB"],
  open: ["BBBDDDBBB", "BBBDDDBBB"],
  frown: ["BBBDDDBBB", "BBDBBBDBB"],
  yawn: ["BBDDDDDBB", "BBDDDDDBB"],
};

/** Where the pupil sits inside each 2x2 eye, [left eye, right eye], as [x, y]. */
export const LOOK = {
  forward: [[1, 1], [0, 1]],
  left: [[0, 1], [0, 1]],
  right: [[1, 1], [1, 1]],
  up: [[1, 0], [0, 0]],
  upleft: [[0, 0], [0, 0]],
  upright: [[1, 0], [1, 0]],
};

/** Pip's right arm, as pixels relative to Pip's top-left corner. The left arm is its mirror image. */
export const ARMS = {
  down: [[9, 4], [10, 5]],
  up1: [[9, 3], [10, 2], [10, 1]],
  up2: [[9, 3], [10, 3], [11, 2]],
};

/** Things that share the display with Pip, by the name a frame's `props` uses. */
export const PROPS = {
  gift: [".Y.Y.", "RRYRR", "RRYRR", "RRYRR"],
  heart: [".H.H.", "HHHHH", ".HHH.", "..H.."],
  star: [".Y.", "YYY", ".Y."],
  spark: ["Y"],
  z: ["ZZZ", ".Z.", "ZZZ"],
  zz: ["ZZZZ", "..Z.", ".Z..", "ZZZZ"],
  apple: [".G.", "RRR", "RRR"],
  root: ["..G", ".GG", "GG."],
  dirt: ["T.T", ".T."],
  "mini-clock": [".WWW.", "WWPWW", "WWPPW", "WWWWW", ".WWW."],
  speaker: ["DDDDD", "DZZZD", "DZDZD", "DZZZD", "DDDDD", "DDZDD", "DDDDD"],
  note: [".YY", ".Y.", "YY."],
  "note-pink": [".HH", ".H.", "HH."],
  guest: ["WW.WW", "PW.WP"],
  // Play: the picnic's blanket and basket, a frog, a bunny with a ball, and a ladybird.
  "blanket-roll": ["RWR", "WRW"],
  "blanket-half": ["RWRWRWRWRWRW"],
  blanket: ["RWRWRWRWRWRWRWRWRWRWRWRW"],
  basket: [".C.", "GTG", "GGG"],
  frog: [".P.P.", "NNNNN", "NN.NN"],
  "frog-leap": [".P.P.", "NNNNN", "N...N"],
  bunny: [".W.W.", ".W.W.", "WWWWW", "WPWPW", "WWHWW", "W.W.W"],
  ball: ["OO", "OO"],
  ladybird: ["RPR", "PRP"],
  // New Year's Eve: the table, a glass of juice, the countdown's digits, and fireworks small and wide.
  table: ["GGGGGGGGGGGGG", ".G.........G.", ".G.........G.", ".G.........G."],
  juice: [".W", "OO", "OO"],
  n0: ["YYY", "Y.Y", "Y.Y", "Y.Y", "YYY"],
  n1: [".Y.", "YY.", ".Y.", ".Y.", "YYY"],
  n2: ["YYY", "..Y", "YYY", "Y..", "YYY"],
  n3: ["YYY", "..Y", "YYY", "..Y", "YYY"],
  n4: ["Y.Y", "Y.Y", "YYY", "..Y", "..Y"],
  n5: ["YYY", "Y..", "YYY", "..Y", "YYY"],
  n6: ["YYY", "Y..", "YYY", "Y.Y", "YYY"],
  n7: ["YYY", "..Y", ".Y.", ".Y.", ".Y."],
  n8: ["YYY", "Y.Y", "YYY", "Y.Y", "YYY"],
  n9: ["YYY", "Y.Y", "YYY", "..Y", "YYY"],
  "boom-y": [".Y.Y.", "Y...Y", "..Y..", "Y...Y", ".Y.Y."],
  "boom-h": [".H.H.", "H...H", "..H..", "H...H", ".H.H."],
  "boom-n": [".N.N.", "N...N", "..N..", "N...N", ".N.N."],
  "bloom-y": ["..Y.Y..", ".Y...Y.", "Y.....Y", "...Y...", "Y.....Y", ".Y...Y.", "..Y.Y.."],
  "bloom-h": ["..H.H..", ".H...H.", "H.....H", "...H...", "H.....H", ".H...H.", "..H.H.."],
  "bloom-z": ["..Z.Z..", ".Z...Z.", "Z.....Z", "...Z...", "Z.....Z", ".Z...Z.", "..Z.Z.."],
  // A question and a discovery, above Pip's head.
  what: ["YYY", "..Y", ".Y.", "...", ".Y."],
  bang: ["Y", "Y", "Y", ".", "Y"],
  // Pip's friends at a party.
  "friend-pink": [".HHH.", "HPHPH", "HHHHH", "H.H.H"],
  "friend-green": [".NNN.", "NPNPN", "NNNNN", "N.N.N"],
  "friend-yellow": [".YYY.", "YPYPY", "YYYYY", "Y.Y.Y"],
  tent: ["....G....", "...GGG...", "..GGKGG..", ".GGKKKGG.", "GGGKKKGGG"],
  "fire-a": [".O.", "OYO", "OYO", "GGG"],
  "fire-b": ["O..", ".OO", "OYO", "GGG"],
  moon: [".SS", "SS.", "SS.", ".SS"],
  "bird-up": ["..G....", "...GYY.", "YYYYYEO", ".YYYYY.", "......."],
  "bird-down": [".......", "....YY.", "YYYYYEO", ".YYGYY.", "...G..."],
  "bird-dive": [".......", ".......", "YYYYYEO", ".YYYYY.", "......."],
  "bird-dazed": [".......", ".......", "....YYE", "YYYYYYO", ".YYYYY."],
  "bird-tumble": [".YYYYY.", "YYYYYYO", "....YYE", ".......", "......."],
  egg: ["..S..", ".SSS.", "SSTSS", "SSSSS", "STSSS", ".SSS."],
  "egg-crack1": ["..S..", ".SSS.", "SSCSS", "SCSCS", "STSSS", ".SSS."],
  "egg-crack2": ["..S..", ".SCS.", "SCCSS", "CSCSC", "STSSS", ".SSS."],
  "shell-top": ["..S..", ".SCS.", "SCCSS"],
  "shell-bottom": ["CSCSC", "STSSS", ".SSS."],
  // The garden, one look for each day of its nine-day cycle: three growing, three in bloom, three decaying.
  "garden-0": ["......", "......", "......", "......", "......", "TCTTCT"],
  "garden-1": ["......", "......", "......", "......", ".N..N.", ".N..N."],
  "garden-2": ["......", "......", "....H.", ".Y..N.", "NN..NN", ".N..N."],
  "garden-3": ["....Y.", ".H.YRY", "HYH.Y.", ".H..N.", ".NN.N.", ".N.NN."],
  "garden-4": [".H..Y.", "HYHYRY", ".H..Y.", ".N..N.", ".NN.N.", ".N.NN."],
  "garden-5": [".H..Y.", "HYHYRY", ".H..Y.", ".N.RN.", ".NN.N.", ".N.NN."],
  "garden-6": ["......", "....Y.", ".H.YRY", "HYH.N.", ".N..N.", ".N.HN."],
  "garden-7": ["......", "......", "......", ".G..G.", "GT..TG", ".T..T."],
  "garden-8": ["......", "......", "......", "......", ".T....", ".T..T."],
  // The same garden across the whole display, during a visit: each plant is a stem with a head on it (garden.ts).
  "stem-1": ["N"],
  "stem-2": ["N.", "N."],
  "stem-3": ["N.", "NN", "N."],
  "stem-4": ["N.", "N.", "NN", "N."],
  "stem-5": ["N.", "N.", "N.", "NN", "N."],
  "dry-1": ["T"],
  "dry-2": ["T", "T"],
  "dry-3": ["T", "T", "T"],
  "dry-4": ["T", "T", "T", "T"],
  "dry-5": ["T", "T", "T", "T", "T"],
  "head-pink": [".H.", "HYH", ".H."],
  "head-yellow": [".Y.", "YRY", ".Y."],
  "head-red": [".R.", "RYR", ".R."],
  "bud-red": ["R"],
  husk: ["G"],
  // Gardening things.
  can: ["..ZZZ", ".ZZZZ", "Z.ZZZ"],
  drop: ["Z"],
  seed: ["C"],
  bag: ["TTT", "TCT", "TTT"],
  stalk: ["G", "T", "T"],
  petal: ["H"],
  "fly-a": ["H.H", ".Y."],
  "fly-b": [".Y.", "H.H"],
  // The holiday season: decorations, the reindeer, and Santa's things.
  tree: ["..Y..", "..N..", ".NNN.", ".NRN.", "NNNNN", "NYNNN", "..G.."],
  snowman: [".SS.", ".SO.", "SSSS", "SSSS", "SSSS", ".SS."],
  lights: ["R.Y.N.H.Z.R.Y.N.H.Z.R.Y."],
  snow: ["...S.........S.......S..", "........................", ".S.......S.......S......", "........................", ".....S........S.......S."],
  wreath: [".NNN.", "NR.NN", "N...N", "NN.RN", ".NNN."],
  elf: ["..Y..", ".RRR.", ".NNN.", "NPNPN", "NNNNN", "N.N.N"],
  stocking: ["SS.", "RR.", "RRR", "RRR"],
  "reindeer-a": [".....G.G", "......GG", "TTTTTTTR", "TTTTTT..", "T.T.T.T."],
  "reindeer-b": [".....G.G", "......GG", "TTTTTTTR", "TTTTTT..", ".T.T.T.."],
  sleigh: ["R....R", "RRRRRR", ".RRRR.", "Y....Y", ".YYYY."],
  cookies: [".G.G.", "SSSSS"],
  milk: ["SS", "SS", "SS", "SS"],
  sack: [".GG..", "RRRRR", "RRRRR", "RRRRR", ".RRR."],
  // Meals and treats: a small table, things to eat, the cat and the mouse who come by, an ice cream cart and a balloon.
  "side-table": ["GGGGGGG", ".G...G.", ".G...G."],
  bowl: ["WOOOW", ".WWW."],
  steam: ["S.", ".S", "S."],
  sandwich: ["TTTT", "NHNH", "TTTT"],
  pizza: ["YRY", "YYY", ".T."],
  pasta: [".YRY.", "WWWWW"],
  meatball: ["RR", "RR"],
  candle: ["O", "S", "S"],
  crumb: ["SS"],
  cat: ["O...O.", "OOOOO.", "OPOPOO", "OOOOO.", ".O.O.."],
  "cat-nap": ["O.O....", "OOOOOO.", "OOOOOOO"],
  mouse: ["..S.S", "HSPSS", ".SSSS"],
  cart: ["HWHWHWH", ".W...W.", "ZZZZZZZ", "ZZZZZZZ", ".G...G."],
  cone: ["TTT", ".T."],
  "scoop-h": ["HHH", "HHH"],
  "scoop-n": ["NNN", "NNN"],
  "scoop-s": ["SSS", "SSS"],
  balloon: [".RR.", "RRRR", "RRRR", ".RR.", "..S."],
  // A piece of the clock, and the hole it leaves: black over the clock's first digit, smaller as Pip mends it.
  chunk: ["WW", "WW"],
  "damage-3": ["KKKK...", "KKKKKK.", "KKKKKKK", "KKKKKK.", "KKKK...", "K.K...."],
  "damage-2": [".......", "KKKK...", "KKKKK..", "KKKK...", "KK....."],
  "damage-1": [".......", "KK.....", "KKK....", "K......"],
};

/**
 * What Pip can wear, drawn over Pip: rows of pixels and where the first row goes, from Pip's top-left corner.
 * The season picks one a day (season.ts); a frame can name one in `wear`.
 */
export const WEAR = {
  "santa-hat": { dx: 0, dy: -3, rows: [".....RS..", "...RRRR..", "..SSSSS.."] },
  "elf-hat": { dx: 0, dy: -3, rows: [".....NY..", "...NNNN..", "..RRRRR.."] },
  antlers: { dx: 0, dy: -3, rows: ["G.G...G.G", ".GG...GG.", "..G...G.."] },
  "red-nose": { dx: 4, dy: 3, rows: ["R"] },
  scarf: { dx: 0, dy: 6, rows: [".RSRSRSR.", ".......R."] },
  "bell-collar": { dx: 0, dy: 6, rows: [".NNNYNNN."] },
  earmuffs: { dx: 0, dy: -1, rows: ["..RRRRR..", ".........", ".........", "R.......R", "R.......R"] },
  "star-top": { dx: 0, dy: -3, rows: ["....Y....", "...YYY...", "....Y...."] },
  // Santa: the hat, a beard beside the mouth and a red suit.
  santa: { dx: 0, dy: -3, rows: [".....RS..", "...RRRR..", "..SSSSS..", ".........", ".........", ".........", ".........", "SS.....SS", "SSS...SSS", ".RRRSRRR.", ".RR...RR."] },
};

// The names a scenario can use. A misspelled one fails the type check, which lists the valid ones.
export type SpriteName = keyof typeof PROPS;
export type EyesName = keyof typeof EYES;
export type MouthName = keyof typeof MOUTHS;
export type LookName = keyof typeof LOOK;
export type ArmName = keyof typeof ARMS;
export type WearName = keyof typeof WEAR;
