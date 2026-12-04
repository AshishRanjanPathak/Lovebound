import Phaser from 'phaser';

export type PixelPalette = Record<string, string>;

/**
 * 16-Bit Master Palette aligned with LOVEBOUND's anime fantasy colors
 */
export const PIXEL_PALETTE: PixelPalette = {
  '.': '', // transparent
  k: '#101323', // deep midnight outline
  d: '#21162F', // dark purple shadow
  m: '#55306F', // mid purple
  p: '#FF79B7', // love magic pink
  l: '#F49AC2', // soft pink highlight
  w: '#FFF4EB', // cream white highlight
  v: '#8B5CF6', // dominance violet
  u: '#5125A8', // deep violet
  g: '#E9C77B', // warm gold
  o: '#B8863B', // shaded gold / bronze
  s: '#FFE0C8', // anime skin
  a: '#E8B89A', // skin shadow
  h: '#3B1F4E', // dark plum hair
  e: '#34D399', // gremlin emerald
  f: '#065F46', // gremlin dark green
  r: '#EF4444', // crimson / enemy eye
  c: '#60A5FA', // ice/magic accent
  b: '#1B1833', // twilight tree dark
  t: '#2C224A', // twilight tree mid
};

/**
 * Draws an indexed string-grid frame onto a 2D canvas context at offset (ox, oy)
 */
export function drawGridToContext(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  ox = 0,
  oy = 0,
  palette: PixelPalette = PIXEL_PALETTE
) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

/**
 * Renders a multi-frame horizontal spritesheet and registers it with Phaser TextureManager
 */
function registerSpriteSheet(
  scene: Phaser.Scene,
  key: string,
  frameWidth: number,
  frameHeight: number,
  frames: string[][],
  palette: PixelPalette = PIXEL_PALETTE
) {
  if (scene.textures.exists(key)) return;

  const totalWidth = frameWidth * frames.length;
  const canvasTex = scene.textures.createCanvas(key, totalWidth, frameHeight);
  if (!canvasTex) return;

  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, totalWidth, frameHeight);

  frames.forEach((grid, idx) => {
    drawGridToContext(ctx, grid, idx * frameWidth, 0, palette);
  });

  canvasTex.refresh();

  // Add individual sprite frames so Phaser animations work seamlessly
  for (let i = 0; i < frames.length; i++) {
    canvasTex.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
  }
}

/**
 * Renders a single static pixel texture into Phaser
 */
function registerSingleTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  drawFn: (ctx: CanvasRenderingContext2D) => void
) {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, width, height);
  drawFn(ctx);
  canvasTex.refresh();
}

// ============================================================================
// 24x24 HEROINE SPRITE FRAMES (8 frames: idle1, idle2, run1, run2, run3, jump, attack, dodge)
// ============================================================================

const HEROINE_BASE_IDLE_1 = [
  '........................',
  '..................g.w...',
  '.................gppg...',
  '........kkkkk.....gg....',
  '.......klllllkk...gk....',
  '......klpplllllk..gk....',
  '.....klppkssskplk.g.....',
  '.....klpksssssklk.k.....',
  '.....klpkskwskslk.g.....',
  '......kpkssssskk..k.....',
  '......kkkaaaakkk..g.....',
  '.....kllkmmmmkllk.k.....',
  '....kllpkdmmddkllkg.....',
  '....klpkdppppddkskk.....',
  '.....kk.kmmmmk..kk......',
  '.......kmmppmmk...k.....',
  '......kmmppppmmk..k.....',
  '.....kmmppppppmmk.......',
  '.....kddmmmmmmddk.......',
  '......kkk....kkk........',
  '.......kk....kk.........',
  '.......dk....dk.........',
  '.......kk....kk.........',
  '........................',
];

const HEROINE_BASE_IDLE_2 = [
  '..................w.....',
  '.................gppg...',
  '..................gg....',
  '........kkkkk.....gk....',
  '.......klllllkk...gk....',
  '......klpplllllk..g.....',
  '.....klppkssskplk.k.....',
  '.....klpksssssklk.g.....',
  '.....klpkskwskslk.k.....',
  '......kpkssssskk..g.....',
  '......kkkaaaakkk..k.....',
  '.....kllkmmmmkllk.g.....',
  '....kllpkdmmddkllkk.....',
  '....klpkdppppddkskg.....',
  '.....kk.kmmmmk..kk......',
  '.......kmmppmmk...k.....',
  '......kmmppppmmk..k.....',
  '.....kmmppppppmmk.......',
  '.....kddmmmmmmddk.......',
  '......kkk....kkk........',
  '.......kk....kk.........',
  '.......dk....dk.........',
  '.......kk....kk.........',
  '........................',
];

const HEROINE_RUN_1 = [
  '........................',
  '........................',
  '........kkkkk...........',
  '.......klllllkk.........',
  '......klpplllllk...gppg.',
  '.....klppkssskplk...gg..',
  '.....klpksssssklk..gk...',
  '....kllpkskwskslk.gk....',
  '...kllpksssssskk.gk.....',
  '...klpkkkaaaakkk.k......',
  '....kk.kmmmmkllkkg......',
  '......kdppppdksskk......',
  '......kmmmmmmk.kk.......',
  '.....kmmppppmmk.........',
  '....kddmmmmmmddk........',
  '.....kkk....kkk.........',
  '....kk........kk........',
  '...dk..........dk.......',
  '...kk..........kk.......',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

const HEROINE_RUN_2 = [
  '........................',
  '........kkkkk...........',
  '.......klllllkk.........',
  '......klpplllllk........',
  '.....klppkssskplk..gppg.',
  '.....klpksssssklk...gg..',
  '.....klpkskwskslk..gk...',
  '....kllpkssssskk..gk....',
  '...kllpkkaaaakkk.gk.....',
  '....kk.kmmmmkllk.k......',
  '......kdppppdksskg......',
  '......kmmmmmmk.kk.......',
  '.....kmmppppmmk.........',
  '.....kddmmmmddk.........',
  '.......kkkkkkk..........',
  '.......kk..kk...........',
  '.......dk..dk...........',
  '.......kk..kk...........',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

const HEROINE_RUN_3 = [
  '........................',
  '........................',
  '........kkkkk...........',
  '.......klllllkk.........',
  '......klpplllllk...gppg.',
  '.....klppkssskplk...gg..',
  '.....klpksssssklk..gk...',
  '....kllpkskwskslk.gk....',
  '...kllpksssssskk.gk.....',
  '...klpkkkaaaakkk.k......',
  '....kk.kmmmmkllkkg......',
  '......kdppppdksskk......',
  '......kmmmmmmk.kk.......',
  '.....kmmppppmmk.........',
  '....kddmmmmmmddk........',
  '.......kkk..kkk.........',
  '........kk..kk..........',
  '.......dk....dk.........',
  '.......kk....kk.........',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

const HEROINE_JUMP = [
  '.................w......',
  '........kkkkk...gppg....',
  '.......klllllkk..gg.....',
  '......klpplllllk.gk.....',
  '.....klppkssskplkgk.....',
  '....kllpksssssklkg......',
  '...kllppkskwskslkk......',
  '...klppksssssskk.g......',
  '....kkkkaaaakkk..k......',
  '......kmmmmkllkkg.......',
  '.....kdppppdksskk.......',
  '....kmmmmmmmmk.kk.......',
  '...kddppppppddk.........',
  '...kkkmmmmmmkkk.........',
  '......kk..kk............',
  '.....dk....dk...........',
  '.....kk....kk...........',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

const HEROINE_ATTACK = [
  '........................',
  '........................',
  '........kkkkk...........',
  '.......klllllkk.........',
  '......klpplllllk........',
  '.....klppkssskplk.......',
  '.....klpksssssklk.......',
  '.....klpkskwskslk.......',
  '......kpkssssskk.....w..',
  '......kkkaaaakkk....gppg',
  '.....kllkmmmmkllkkkkggpg',
  '....kllpkdmmddkssgggggg.',
  '.....kk.kdppppdk.kk.g...',
  '.......kmmmmmmk.........',
  '......kmmppppmmk........',
  '.....kddmmmmmmddk.......',
  '......kkk....kkk........',
  '.....kk........kk.......',
  '.....dk........dk.......',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

const HEROINE_DODGE = [
  '........................',
  '........................',
  '.........kkkkk..........',
  '........klllllkk........',
  '.......klpplllllk.......',
  '......klppkssskplk......',
  '.....kllpksssssklk......',
  '....kllppkskwskslk......',
  '....klppksssssskk.......',
  '.....kkkkaaaakkk........',
  '..gggggkkmmmmkllk.......',
  '.gppggkkdppppdkss.......',
  '..ggg..kmmmmmmk.........',
  '......kmmppppmmk........',
  '.....kddmmmmmmddk.......',
  '......kkk....kkk........',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

// Enraged palette swaps love pink -> dominance violet, soft pink -> purple aura, hair/eyes glowing
const ENRAGED_PALETTE: PixelPalette = {
  ...PIXEL_PALETTE,
  p: '#8B5CF6',
  l: '#C4B5FD',
  m: '#5125A8',
  g: '#DDD6FE',
  w: '#FFFFFF',
};

// ============================================================================
// 16x20 PRINCESS ELINORE COMPANION SPRITE FRAMES (4 float frames)
// ============================================================================
const PRINCESS_FRAMES: string[][] = [
  [
    '......g.g.......',
    '.....ggggg......',
    '....klllllk.....',
    '...kllwwwllk....',
    '...klksssklk....',
    '...klskwsksk....',
    '....ksssssk.....',
    '....kkagakk.....',
    '...kggpppggk....',
    '..kllpppppplk...',
    '..klppppppplk...',
    '...klllllllk....',
    '..kllwwwwwllk...',
    '..kdddddddddk...',
    '...kkkkkkkkk....',
    '....w.....w.....',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '................',
    '......g.g.......',
    '.....ggggg......',
    '....klllllk.....',
    '...kllwwwllk....',
    '...klksssklk....',
    '...klskwsksk....',
    '....ksssssk.....',
    '....kkagakk.....',
    '...kggpppggk....',
    '..kllpppppplk...',
    '..klppppppplk...',
    '...klllllllk....',
    '..kllwwwwwllk...',
    '..kdddddddddk...',
    '...kkkkkkkkk....',
    '.....p...p......',
    '................',
    '................',
    '................',
  ],
  [
    '......g.g.......',
    '.....ggggg......',
    '....klllllk.....',
    '...kllwwwllk....',
    '...klksssklk....',
    '...klskwsksk....',
    '....ksssssk.....',
    '....kkagakk.....',
    '...kggpppggk....',
    '..kllpppppplk...',
    '..klppppppplk...',
    '...klllllllk....',
    '..kllwwwwwllk...',
    '..kdddddddddk...',
    '...kkkkkkkkk....',
    '.....g...g......',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '.......w........',
    '......g.g.......',
    '.....ggggg......',
    '....klllllk.....',
    '...kllwwwllk....',
    '...klksssklk....',
    '...klskwsksk....',
    '....ksssssk.....',
    '....kkagakk.....',
    '...kggpppggk....',
    '..kllpppppplk...',
    '..klppppppplk...',
    '...klllllllk....',
    '..kllwwwwwllk...',
    '..kdddddddddk...',
    '...kkkkkkkkk....',
    '................',
    '................',
    '................',
    '................',
  ],
];

// ============================================================================
// 16x16 GREMLIN IMP ENEMY SPRITE FRAMES (4 frames)
// ============================================================================
const GREMLIN_IMP_FRAMES: string[][] = [
  [
    '.kk..........kk.',
    'keek..kkkk..keek',
    '.keekeeeeeekeek.',
    '..keeeeeeeeeek..',
    '..keerkkkreeek..',
    '..keeeeeeeeeek..',
    '...keewwwwwek...',
    '....kkkkkkkk....',
    '...kffmmmmffk...',
    '..kffeeeeeffk...',
    '..kf.kffffk.fk..',
    '.....kffffk.....',
    '....kff..ffk....',
    '....kk....kk....',
    '...ffk....kff...',
    '................',
  ],
  [
    '................',
    '.kk..........kk.',
    'keek..kkkk..keek',
    '.keekeeeeeekeek.',
    '..keeeeeeeeeek..',
    '..keerkkkreeek..',
    '..keeeeeeeeeek..',
    '...keewwwwwek...',
    '....kkkkkkkk....',
    '...kffmmmmffk...',
    '..kffeeeeeffk...',
    '...k.kffffk.k...',
    '....kff..ffk....',
    '...ffk....kff...',
    '................',
    '................',
  ],
  [
    '.kk..........kk.',
    'keek..kkkk..keek',
    '.keekeeeeeekeek.',
    '..keeeeeeeeeek..',
    '..keegkkkeeegk..',
    '..keeeeeeeeeek..',
    '...keewwwwwek...',
    '....kkkkkkkk....',
    '...kffmmmmffk...',
    '..kffeeeeeffk...',
    '..kf.kffffk.fk..',
    '.....kffffk.....',
    '....kff..ffk....',
    '....kk....kk....',
    '...ffk....kff...',
    '................',
  ],
  [
    '................',
    '.kk..........kk.',
    'keek..kkkk..keek',
    '.keekeeeeeekeek.',
    '..keeeeeeeeeek..',
    '..keerkkkreeek..',
    '..keeeeeeeeeek..',
    '...keewwwwwek...',
    '....kkkkkkkk....',
    '...kffmmmmffk...',
    '..kffeeeeeffk...',
    '...k.kffffk.k...',
    '....kff..ffk....',
    '....kk....kk....',
    '...ffk....kff...',
    '................',
  ],
];

// ============================================================================
// 28x28 HATA BOSS PROTOTYPE SPRITE FRAMES (4 hover/cast frames)
// ============================================================================
const HATA_BOSS_FRAME_1 = [
  '.............kkkk...........',
  '............kffffk..........',
  '....kk.....kffmmffk.....kk..',
  '...keek...kffmmmmffk...keek.',
  '....keek.kffmmmmmmffk.keek..',
  '.....keekffmmmmmmmmffkeek...',
  '......kffmeeeeeeeeeemffk....',
  '......kfmeerkkkkkkreeemk....',
  '......kfmeeeeeeeeeeeeemk....',
  '.......kmeeewwwwwwweeemk....',
  '........kfffffffffffffk.....',
  '..eee....kmmmmggggmmmk......',
  '.ewwee..kmmggggggggmmmk.....',
  '..eee..kmmmgddmmddgmmmk.....',
  '...o...kmmmgddmmddgmmmk.....',
  '...o..kffmmggggggggmmffk....',
  '...o..kffmmmmmmmmmmmmffk....',
  '...o..kffmmmmmmmmmmmmffk....',
  '...o...kfffmmmmmmmmfffk.....',
  '...o....kffffmmmmffffk......',
  '...o.....kffffffffffk.......',
  '...o......kff....ffk........',
  '...o......kkk....kkk........',
  '............................',
  '............................',
  '............................',
  '............................',
  '............................',
];

const HATA_BOSS_FRAME_2 = [
  '............................',
  '.............kkkk...........',
  '............kffffk..........',
  '....kk.....kffmmffk.....kk..',
  '...keek...kffmmmmffk...keek.',
  '....keek.kffmmmmmmffk.keek..',
  '.....keekffmmmmmmmmffkeek...',
  '......kffmeeeeeeeeeemffk....',
  '......kfmeerkkkkkkreeemk....',
  '......kfmeeeeeeeeeeeeemk....',
  '.......kmeeewwwwwwweeemk....',
  '..www...kfffffffffffffk.....',
  '.weeew...kmmmmggggmmmk......',
  '..eee...kmmggggggggmmmk.....',
  '...o...kmmmgddmmddgmmmk.....',
  '...o...kmmmgddmmddgmmmk.....',
  '...o..kffmmggggggggmmffk....',
  '...o..kffmmmmmmmmmmmmffk....',
  '...o..kffmmmmmmmmmmmmffk....',
  '...o...kfffmmmmmmmmfffk.....',
  '...o....kffffmmmmffffk......',
  '...o.....kffffffffffk.......',
  '...o......kff....ffk........',
  '...o......kkk....kkk........',
  '............................',
  '............................',
  '............................',
  '............................',
];

// ============================================================================
// SMALL PIXEL OBJECTS & TILES
// ============================================================================
const MAGIC_BOLT_PINK = [
  '....pppp....',
  '..ppwwwwpp..',
  '.pwwllllwwp.',
  'pwllwwwwllwp',
  'pwlwwwwwwlwp',
  'pwlwwwwwwlwp',
  'pwllwwwwllwp',
  '.pwwllllwwp.',
  '..ppwwwwpp..',
  '....pppp....',
  '............',
  '............',
];

const MAGIC_BOLT_VIOLET = [
  '...vvvvvv...',
  '.vvwwwwwwvv.',
  'vwwvvvvvvwwv',
  'vwvwwwwwwvwv',
  'vwvwwwwwwvwv',
  'vwvwwwwwwvwv',
  'vwvwwwwwwvwv',
  'vwwvvvvvvwwv',
  '.vvwwwwwwvv.',
  '...vvvvvv...',
  '............',
  '............',
];

const GREMLIN_ORB = [
  '..eeeeee..',
  '.eewwwwee.',
  'eewffffwee',
  'ewfwwwwfwe',
  'ewfwwwwfwe',
  'eewffffwee',
  '.eewwwwee.',
  '..eeeeee..',
  '..........',
  '..........',
];

const STAR_SHARD = [
  '.....gg.....',
  '....gwwg....',
  '....gppg....',
  '..ggpwwpgg..',
  '.gwwpwwpwwg.',
  'gwppwwwwppwg',
  '.gwwpwwpwwg.',
  '..ggpwwpgg..',
  '....gppg....',
  '....gwwg....',
  '.....gg.....',
  '............',
];

const HEART_PICKUP = [
  '.kkk....kkk.',
  'kpppk..kpppk',
  'pwwppkkppppk',
  'pwwppppppppk',
  'pppppppppppk',
  '.pppppppppk.',
  '..pppppppk..',
  '...pppppk...',
  '....pppk....',
  '.....kk.....',
  '............',
  '............',
];

export function registerRetroPixelTextures(scene: Phaser.Scene) {
  // 1. Heroine Normal & Enraged (24x24, 8 frames)
  const heroineFrames = [
    HEROINE_BASE_IDLE_1,
    HEROINE_BASE_IDLE_2,
    HEROINE_RUN_1,
    HEROINE_RUN_2,
    HEROINE_RUN_3,
    HEROINE_JUMP,
    HEROINE_ATTACK,
    HEROINE_DODGE,
  ];
  registerSpriteSheet(scene, 'heroine-normal-sheet', 24, 24, heroineFrames, PIXEL_PALETTE);
  registerSpriteSheet(scene, 'heroine-enraged-sheet', 24, 24, heroineFrames, ENRAGED_PALETTE);

  // 2. Princess Companion (16x20, 4 frames)
  registerSpriteSheet(scene, 'princess-sheet', 16, 20, PRINCESS_FRAMES, PIXEL_PALETTE);

  // 3. Gremlin Imp (16x16, 4 frames)
  registerSpriteSheet(scene, 'gremlin-imp-sheet', 16, 16, GREMLIN_IMP_FRAMES, PIXEL_PALETTE);

  // 4. HATA Boss (28x28, 4 frames)
  registerSpriteSheet(
    scene,
    'hata-boss-sheet',
    28,
    28,
    [HATA_BOSS_FRAME_1, HATA_BOSS_FRAME_2, HATA_BOSS_FRAME_1, HATA_BOSS_FRAME_2],
    PIXEL_PALETTE
  );

  // 5. Projectiles & Collectibles
  registerSingleTexture(scene, 'magic-bolt-pink', 12, 12, (ctx) =>
    drawGridToContext(ctx, MAGIC_BOLT_PINK)
  );
  registerSingleTexture(scene, 'magic-bolt-violet', 12, 12, (ctx) =>
    drawGridToContext(ctx, MAGIC_BOLT_VIOLET)
  );
  registerSingleTexture(scene, 'gremlin-orb', 10, 10, (ctx) =>
    drawGridToContext(ctx, GREMLIN_ORB)
  );
  registerSingleTexture(scene, 'star-shard', 12, 12, (ctx) =>
    drawGridToContext(ctx, STAR_SHARD)
  );
  registerSingleTexture(scene, 'heart-pickup', 12, 12, (ctx) =>
    drawGridToContext(ctx, HEART_PICKUP)
  );

  // 6. 16-bit Carved Twilight Cobblestone & Mossy Ground Tile (16x16)
  registerSingleTexture(scene, 'ground-tile', 16, 16, (ctx) => {
    // Deep forest earth base
    ctx.fillStyle = '#12101f';
    ctx.fillRect(0, 0, 16, 16);
    // Cobblestone pavement top slab
    ctx.fillStyle = '#4a3d5c';
    ctx.fillRect(0, 1, 16, 4);
    ctx.fillStyle = '#7c658f';
    ctx.fillRect(0, 1, 7, 1);
    ctx.fillRect(9, 1, 6, 1);
    ctx.fillStyle = '#101323';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(7, 1, 1, 4);
    ctx.fillRect(15, 1, 1, 4);
    // Subtle twilight pink/moss glint tufts
    ctx.fillStyle = '#34d399';
    ctx.fillRect(2, 1, 2, 1);
    ctx.fillStyle = '#f49ac2';
    ctx.fillRect(11, 2, 2, 1);
    // Shaded stonework lower masonry
    ctx.fillStyle = '#251a38';
    ctx.fillRect(1, 6, 6, 4);
    ctx.fillRect(9, 6, 6, 4);
    ctx.fillRect(4, 11, 7, 3);
    ctx.fillStyle = '#1a122a';
    ctx.fillRect(2, 7, 4, 2);
    ctx.fillRect(10, 7, 4, 2);
    ctx.fillStyle = '#101323';
    ctx.fillRect(0, 5, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
  });

  // 6b. Enchanted Wrought-Iron Forest Streetlamp (14x38)
  registerSingleTexture(scene, 'forest-lantern', 14, 38, (ctx) => {
    // Base & post
    ctx.fillStyle = '#101323';
    ctx.fillRect(4, 32, 6, 6);
    ctx.fillRect(6, 12, 2, 21);
    ctx.fillStyle = '#3b2b54';
    ctx.fillRect(5, 33, 4, 4);
    ctx.fillRect(6, 13, 1, 19);
    // Top arch cap
    ctx.fillStyle = '#101323';
    ctx.fillRect(3, 2, 8, 2);
    ctx.fillRect(2, 4, 10, 2);
    ctx.fillStyle = '#e9c77b';
    ctx.fillRect(4, 1, 6, 1);
    // Lantern glass glow
    ctx.fillStyle = '#e9c77b';
    ctx.fillRect(4, 6, 6, 6);
    ctx.fillStyle = '#fff4eb';
    ctx.fillRect(5, 7, 4, 4);
    ctx.fillStyle = '#101323';
    ctx.fillRect(3, 6, 1, 6);
    ctx.fillRect(10, 6, 1, 6);
    ctx.fillRect(4, 12, 6, 1);
  });

  // 7. 16-bit Floating Rune Bridge Tile (16x12)
  registerSingleTexture(scene, 'platform-tile', 16, 12, (ctx) => {
    ctx.fillStyle = '#101323';
    ctx.fillRect(0, 0, 16, 12);
    ctx.fillStyle = '#E9C77B';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillStyle = '#55306F';
    ctx.fillRect(1, 2, 14, 7);
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(3, 4, 3, 2);
    ctx.fillRect(10, 4, 3, 2);
    ctx.fillStyle = '#21162F';
    ctx.fillRect(0, 9, 16, 3);
  });

  // 8. Ancient Sanctuary Shrine (Unlit & Lit) 24x36
  const drawShrine = (ctx: CanvasRenderingContext2D, lit: boolean) => {
    // Pedestal
    ctx.fillStyle = '#101323';
    ctx.fillRect(2, 30, 20, 6);
    ctx.fillStyle = '#55306F';
    ctx.fillRect(3, 31, 18, 4);
    // Pillar
    ctx.fillStyle = '#21162F';
    ctx.fillRect(6, 12, 12, 18);
    ctx.fillStyle = '#55306F';
    ctx.fillRect(7, 13, 3, 16);
    // Engraved Rune
    ctx.fillStyle = lit ? '#FF79B7' : '#3E2753';
    ctx.fillRect(11, 16, 2, 10);
    ctx.fillRect(9, 19, 6, 2);
    // Top Arch & Gem
    ctx.fillStyle = '#E9C77B';
    ctx.fillRect(4, 10, 16, 2);
    ctx.fillStyle = lit ? '#FFF4EB' : '#55306F';
    ctx.fillRect(10, 2, 4, 6);
    if (lit) {
      ctx.fillStyle = '#FF79B7';
      ctx.fillRect(9, 3, 6, 4);
      ctx.fillStyle = '#FFF4EB';
      ctx.fillRect(11, 4, 2, 2);
    }
  };
  registerSingleTexture(scene, 'shrine-unlit', 24, 36, (ctx) => drawShrine(ctx, false));
  registerSingleTexture(scene, 'shrine-lit', 24, 36, (ctx) => drawShrine(ctx, true));

  // 9. Crisp 3x3 pixel particle
  registerSingleTexture(scene, 'sparkle-pixel', 3, 3, (ctx) => {
    ctx.fillStyle = '#FFF4EB';
    ctx.fillRect(1, 0, 1, 3);
    ctx.fillRect(0, 1, 3, 1);
  });

  // 10. Pixelated Moon & Parallax Trees
  registerSingleTexture(scene, 'pixel-moon', 48, 48, (ctx) => {
    const r = 20;
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const dx = x - 24;
        const dy = y - 24;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= 23 && dist > 19 && (x + y) % 2 === 0) {
          ctx.fillStyle = '#FF79B7';
          ctx.fillRect(x, y, 1, 1);
        } else if (dist <= r) {
          ctx.fillStyle = (dx + dy < -6) ? '#FFF4EB' : '#F49AC2';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });

  // Far parallax pine/fantasy tree silhouette (48x140)
  registerSingleTexture(scene, 'pixel-tree-far', 48, 140, (ctx) => {
    ctx.fillStyle = '#18142C';
    ctx.fillRect(20, 60, 8, 80);
    for (let tier = 0; tier < 3; tier++) {
      const topY = 12 + tier * 24;
      for (let row = 0; row < 28; row++) {
        const halfW = Math.floor((row / 28) * (14 + tier * 4));
        ctx.fillStyle = tier === 0 ? '#241B3E' : '#1B1533';
        ctx.fillRect(24 - halfW, topY + row, halfW * 2, 1);
      }
    }
  });

  // Mid parallax twisted glowing tree (64x170)
  registerSingleTexture(scene, 'pixel-tree-mid', 64, 170, (ctx) => {
    ctx.fillStyle = '#140E24';
    ctx.fillRect(26, 52, 12, 118);
    ctx.fillStyle = '#2B183D';
    ctx.fillRect(28, 55, 3, 110);
    // Canopy clusters
    const clusters = [
      [32, 36, 22],
      [18, 48, 14],
      [46, 48, 14],
    ];
    for (const [cx, cy, rad] of clusters) {
      for (let y = cy - rad; y <= cy + rad; y++) {
        for (let x = cx - rad; x <= cx + rad; x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 <= rad ** 2) {
            ctx.fillStyle = y < cy - 6 ? '#3D205A' : '#1D1230';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
    // Glowing bioluminescent blossoms
    ctx.fillStyle = '#FF79B7';
    ctx.fillRect(16, 44, 2, 2);
    ctx.fillRect(30, 26, 2, 2);
    ctx.fillRect(46, 42, 2, 2);
    ctx.fillStyle = '#E9C77B';
    ctx.fillRect(24, 34, 2, 2);
    ctx.fillRect(38, 30, 2, 2);
  });
}

/**
 * Registers Phaser sprite animations from the generated pixel sheets
 */
export function registerRetroAnimations(scene: Phaser.Scene) {
  if (!scene.anims.exists('heroine-normal-idle')) {
    scene.anims.create({
      key: 'heroine-normal-idle',
      frames: scene.anims.generateFrameNumbers('heroine-normal-sheet', { start: 0, end: 1 }),
      frameRate: 3,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-normal-run',
      frames: scene.anims.generateFrameNumbers('heroine-normal-sheet', { frames: [2, 3, 4, 3] }),
      frameRate: 10,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-normal-jump',
      frames: [{ key: 'heroine-normal-sheet', frame: 5 }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-normal-attack',
      frames: [{ key: 'heroine-normal-sheet', frame: 6 }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-normal-dodge',
      frames: [{ key: 'heroine-normal-sheet', frame: 7 }],
      frameRate: 1,
    });
  }

  if (!scene.anims.exists('heroine-enraged-idle')) {
    scene.anims.create({
      key: 'heroine-enraged-idle',
      frames: scene.anims.generateFrameNumbers('heroine-enraged-sheet', { start: 0, end: 1 }),
      frameRate: 4,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-enraged-run',
      frames: scene.anims.generateFrameNumbers('heroine-enraged-sheet', { frames: [2, 3, 4, 3] }),
      frameRate: 12,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-enraged-jump',
      frames: [{ key: 'heroine-enraged-sheet', frame: 5 }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-enraged-attack',
      frames: [{ key: 'heroine-enraged-sheet', frame: 6 }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-enraged-dodge',
      frames: [{ key: 'heroine-enraged-sheet', frame: 7 }],
      frameRate: 1,
    });
  }

  if (!scene.anims.exists('princess-float')) {
    scene.anims.create({
      key: 'princess-float',
      frames: scene.anims.generateFrameNumbers('princess-sheet', { start: 0, end: 3 }),
      frameRate: 5,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('gremlin-imp-walk')) {
    scene.anims.create({
      key: 'gremlin-imp-walk',
      frames: scene.anims.generateFrameNumbers('gremlin-imp-sheet', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('hata-boss-hover')) {
    scene.anims.create({
      key: 'hata-boss-hover',
      frames: scene.anims.generateFrameNumbers('hata-boss-sheet', { start: 0, end: 3 }),
      frameRate: 5,
      repeat: -1,
    });
  }
}

/**
 * Character pixel grids used by React 16-bit portrait placeholders (16x16 crisp SVG grids)
 */
export const PIXEL_PORTRAITS: Record<string, string[]> = {
  'heroine-portrait-normal': [
    '....kkkkkkkk....',
    '...kllllllllk...',
    '..kllppppppplk..',
    '..klpksssskplk..',
    '.kllpksssskpllk.',
    '.klpkskwskskplk.',
    '.klpksssssskplk.',
    '..kpkssppsskpk..',
    '..kkkkaaaakkkk..',
    '..klkmmmmmmklk..',
    '.kllkmgppgmkllk.',
    '.klpkdppppddkpk.',
    '..kk.kmmmmk.kk..',
    '.....kddddk.....',
    '....kkkkkkkk....',
    '................',
  ],
  'heroine-portrait-enraged': [
    '....kkkkkkkk....',
    '...kllllllllk...',
    '..kllvvvvvvvlk..',
    '..klvksssskvlk..',
    '.kllvksssskvllk.',
    '.klvkskwskskvlk.',
    '.klvkwwwwwwkvlk.',
    '..kvkssvvsskvk..',
    '..kkkkaaaakkkk..',
    '..klkuuuuuuklk..',
    '.kllkugvvgukul.',
    '.klvkdvvvvddkvk.',
    '..kk.kuuuuk.kk..',
    '.....kddddk.....',
    '....kkkkkkkk....',
    '................',
  ],
  'princess-portrait': [
    '.....g.gg.g.....',
    '....gggggggg....',
    '...kllllllllk...',
    '..klllwwwwlllk..',
    '..kllksssskllk..',
    '..klkskwsksklk..',
    '..klkssssssklk..',
    '...kkssppsskk...',
    '...kkkaaaakkk...',
    '..kggppppppggk..',
    '..kllppwwppllk..',
    '..kllppppppllk..',
    '...kllllllllk...',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],
  'boss-hata-portrait': [
    '.kk..........kk.',
    'keek..kkkk..keek',
    '.keekfffffekeek.',
    '..kfeffffffefk..',
    '..kfeeeeeeeefk..',
    '..kfeerkkreefk..',
    '..keeeeeeeeeek..',
    '...keewwwwwek...',
    '...kffffffffk...',
    '..kffmmmmmmffk..',
    '..kfmggggggmfk..',
    '..kfmmmmmmmmfk..',
    '...kffffffffk...',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],
  'boss-bunny-portrait': [
    '...kk......kk...',
    '..kppk....kppk..',
    '..kplk....kplk..',
    '...kpk....kpk...',
    '...kkkkkkkkkk...',
    '..kllllllllllk..',
    '..klksssssskllk.',
    '..klksrssrskllk.',
    '..klksssssskllk.',
    '...kkssppsskk...',
    '...kkkaaaakkk...',
    '..kmmppppppmmk..',
    '..kmddddddddmk..',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],
  'boss-rishi-portrait': [
    '................',
    '..gg.kkkkkk.gg..',
    '.gwwkddddddkwwg.',
    '.gwkddddddddkwg.',
    '..kddrrrrrrddk..',
    '..kddddddddddk..',
    '.kwwddddddddwwk.',
    '.gwwdkkkkkkdwwg.',
    '..kkdaaaaaadkk..',
    '..kggggggggggk..',
    '.kggooodddoooggk',
    '.kggoooooooooggk',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
  ],
};
