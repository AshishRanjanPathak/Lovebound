import Phaser from 'phaser';
import { Heroine } from '../entities/Heroine';
import { PrincessCompanion } from '../entities/PrincessCompanion';
import { gameEventBus } from '../../events/gameEventBus';
import { useGameStore } from '../../stores/useGameStore';
import { useUIStore } from '../../stores/useUIStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { audioService } from '../../services/audioService';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../config/phaserConfig';
import { TERRITORY_STAGE_CONFIGS, TerritoryStageConfig } from '../../data/territories';
import { TERRITORY_STORIES } from '../../data/dialogues';
import { TerritoryId } from '../../types/game';

const WORLD_WIDTH = 2400;
const FLOOR_Y = 296;

interface EnemyData {
  hp: number;
  maxHp: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: number;
  shadow?: Phaser.GameObjects.Ellipse;
}

export class GremlinWoodsScene extends Phaser.Scene {
  private territoryId: TerritoryId = 'gremlin-woods';
  private stageCfg: TerritoryStageConfig = TERRITORY_STAGE_CONFIGS['gremlin-woods'];
  private heroine!: Heroine;
  private heroineShadow!: Phaser.GameObjects.Ellipse;
  private companion!: PrincessCompanion;
  private companionShadow!: Phaser.GameObjects.Ellipse;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private enemyOrbs!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private collectibles!: Phaser.Physics.Arcade.Group;
  private shrine!: Phaser.Physics.Arcade.Sprite;
  private shrineActivated = false;
  private hitstopActive = false;
  private checkpointX = 110;
  private checkpointY = 252;

  // Domain Boss State (HATA / BUNNY / RISHI)
  private activeBoss: Phaser.Physics.Arcade.Sprite | null = null;
  private bossTriggered = false;
  private bossDefeated = false;
  private bossHp = 260;
  private bossMaxHp = 260;
  private lastBossShot = 0;
  private lastBossSpecial = 0;

  // Touch directional override
  private touchMoveDir: 'left' | 'right' | 'stop' = 'stop';

  // Keyboard tracking
  private keyMap: Record<string, Phaser.Input.Keyboard.Key> = {};
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super({ key: 'GremlinWoodsScene' });
  }

  init(data?: { territoryId?: TerritoryId }) {
    this.territoryId = data?.territoryId || useGameStore.getState().currentTerritoryId || 'gremlin-woods';
    this.stageCfg = TERRITORY_STAGE_CONFIGS[this.territoryId] ?? TERRITORY_STAGE_CONFIGS['gremlin-woods'];
  }

  create() {
    this.shutdown();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);

    this.shrineActivated = false;
    this.bossTriggered = false;
    this.bossDefeated = false;
    this.activeBoss = null;
    this.lastBossShot = 0;
    this.lastBossSpecial = 0;
    this.bossMaxHp = this.stageCfg.boss.maxHp;
    this.bossHp = this.bossMaxHp;
    this.hitstopActive = false;
    this.checkpointX = 110;
    this.checkpointY = 252;
    this.keyMap = {};
    this.touchMoveDir = 'stop';

    // 1. World & Camera Bounds (640x360 crisp hi-bit resolution)
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, LOGICAL_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, LOGICAL_HEIGHT);

    // 2. Multi-Layer 16-Bit Parallax Environment
    this.create16BitParallaxEnvironment();

    // 3. Groups
    this.projectiles = this.physics.add.group({
      defaultKey: 'magic-bolt-pink',
      maxSize: 24,
    });

    this.enemyOrbs = this.physics.add.group({
      defaultKey: 'gremlin-orb',
      maxSize: 16,
    });

    // 4. Hi-Bit Tile Ground & Floating Rune Platforms
    this.platforms = this.physics.add.staticGroup();
    this.buildLevelPlatforms();

    // 5. Sanctuary Checkpoint Shrine midway (x = 1140)
    this.shrine = this.physics.add.staticSprite(1140, FLOOR_Y, 'shrine-unlit');
    this.shrine.setOrigin(0.5, 1).setScale(1).setDepth(5).refreshBody();

    // 6. Heroine, Contact Shadows & Princess Companion (1:1 uniform scale)
    this.heroineShadow = this.add.ellipse(this.checkpointX, FLOOR_Y, 34, 8, 0x070912, 0.45).setDepth(7);
    this.companionShadow = this.add.ellipse(this.checkpointX - 46, FLOOR_Y, 26, 7, 0x070912, 0.32).setDepth(7);

    this.heroine = new Heroine(this, this.checkpointX, this.checkpointY, this.projectiles);
    this.physics.add.collider(this.heroine, this.platforms);

    this.companion = new PrincessCompanion(this, this.checkpointX - 46, this.checkpointY - 16, this.heroine);

    // Camera Follow (pixel rounded)
    this.cameras.main.startFollow(this.heroine, true, 0.14, 0.14);
    this.cameras.main.setRoundPixels(true);

    // 7. Collectibles (Star Shards & Hearts)
    this.collectibles = this.physics.add.group({ allowGravity: false });
    this.spawnCollectibles();

    // 8. Patrolling Gremlin Imps
    this.enemies = this.physics.add.group();
    this.spawnGremlinImps();
    this.physics.add.collider(this.enemies, this.platforms);

    // 9. Colliders & Overlaps
    this.physics.add.overlap(
      this.projectiles,
      this.enemies,
      this.handleProjectileHitEnemy as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.heroine,
      this.enemies,
      this.handleHeroineTouchEnemy as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.heroine,
      this.enemyOrbs,
      this.handleEnemyOrbHitHeroine as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.heroine,
      this.collectibles,
      this.handleCollectItem as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.heroine,
      this.shrine,
      this.handleShrineOverlap as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );

    // 10. Setup Keys & React Event Bridge
    this.setupKeyboardControls();
    this.setupEventBusListeners();

    useGameStore.getState().updateBoss(null);
    useGameStore.getState().setObjectiveText(this.stageCfg.objective);

    gameEventBus.emit('GAME:SCENE_READY', {
      territoryId: this.territoryId,
      checkpointId: `${this.territoryId}-start`,
    });

    // Play Starting Story for the entered territory automatically once
    const introFlag = `intro_${this.territoryId}`;
    if (!useGameStore.getState().storyFlags[introFlag]) {
      this.time.delayedCall(260, () => {
        if (useUIStore.getState().activeDialogue || useGameStore.getState().isPaused) return;
        useGameStore.getState().setPaused(true);
        useUIStore.getState().setDialogue(TERRITORY_STORIES[this.territoryId].intro, () => {
          useGameStore.getState().setStoryFlag(introFlag, true);
          useGameStore.getState().setPaused(false);
        });
      });
    }
  }

  update(time: number, delta: number) {
    if (this.scene.isPaused() || useGameStore.getState().isPaused) return;

    const bindings = useSettingsStore.getState().settings.controls.keyBindings;
    const leftDown = this.isKeyDown(bindings.moveLeft) || this.isKeyDown('ArrowLeft') || this.touchMoveDir === 'left';
    const rightDown = this.isKeyDown(bindings.moveRight) || this.isKeyDown('ArrowRight') || this.touchMoveDir === 'right';

    if (leftDown) {
      this.heroine.moveLeft();
    } else if (rightDown) {
      this.heroine.moveRight();
    } else {
      this.heroine.stopMoving();
    }

    if (this.isKeyJustDown(bindings.jump) || this.isKeyJustDown('ArrowUp')) {
      if (this.heroine.jump()) {
        audioService.playSound('jump');
      }
    }

    if (this.isKeyJustDown(bindings.attackStaff)) {
      if (this.heroine.attackStaff()) {
        audioService.playSound('magic-cast');
      }
    }

    if (this.isKeyJustDown(bindings.attackBasic)) {
      const hitRect = this.heroine.attackBasic();
      if (hitRect) {
        audioService.playSound('melee-swing');
        this.checkMeleeHit(hitRect);
      }
    }

    if (this.isKeyJustDown(bindings.dodge)) {
      if (this.heroine.dodge()) {
        audioService.playSound('dodge');
      }
    }

    if (this.isKeyJustDown(bindings.companionAbility)) {
      this.triggerCompanionBlessing();
    }

    if (this.isKeyJustDown(bindings.dominanceUltimate)) {
      this.triggerDominanceUltimate();
    }

    this.heroine.updateAnimation();
    this.companion.update(time, delta);
    this.updateShadow(this.heroineShadow, this.heroine.x, this.heroine.y + 32, 36);
    this.updateShadow(this.companionShadow, this.companion.x, this.companion.y + 28, 28);

    // Update Gremlin Imp Patrols
    this.updateEnemies();

    // Trigger & Update Territory Boss (HATA / BUNNY / RISHI)
    if (!this.bossTriggered && !this.bossDefeated && this.heroine.x >= 1820) {
      this.spawnStageBoss();
    }

    if (this.activeBoss && this.activeBoss.active && !this.bossDefeated) {
      this.updateStageBoss(time);
    }
  }

  private applySubtleGlow(sprite: Phaser.GameObjects.Sprite, color: number, outerStrength = 1.6) {
    if (this.game.renderer.type === Phaser.WEBGL && sprite.preFX) {
      sprite.preFX.addGlow(color, outerStrength, 0, false, 0.16, 8);
    }
  }

  private updateShadow(shadow: Phaser.GameObjects.Ellipse | undefined, x: number, footY: number, baseW: number) {
    if (!shadow || !shadow.active) return;
    const heightAboveFloor = Math.max(0, FLOOR_Y - footY);
    const ratio = Phaser.Math.Clamp(1 - heightAboveFloor / 180, 0.35, 1);
    shadow.setPosition(x, FLOOR_Y + 1);
    shadow.setDisplaySize(Math.round(baseW * ratio), Math.max(3, Math.round(8 * ratio)));
    shadow.setAlpha(0.44 * ratio);
  }

  private create16BitParallaxEnvironment() {
    // 1. Territory sky gradient base (fixed)
    const sky = this.add.graphics();
    sky.fillGradientStyle(this.stageCfg.skyTop, this.stageCfg.skyTop, this.stageCfg.skyBottom, this.stageCfg.skyBottom, 1);
    sky.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    sky.setScrollFactor(0);
    sky.setDepth(0);

    if (this.textures.exists(this.stageCfg.bgTexture)) {
      // Seamless hi-res parallax realm diorama framed above cobblestone parapet
      for (let i = 0; i < 3; i++) {
        const bgPanel = this.add.image(i * LOGICAL_WIDTH + LOGICAL_WIDTH / 2, 152, this.stageCfg.bgTexture);
        bgPanel.setDisplaySize(LOGICAL_WIDTH, 310);
        bgPanel.setFlipX(i % 2 === 1);
        bgPanel.setScrollFactor(0.42);
        bgPanel.setDepth(1);
      }

      // Atmospheric realm haze separating background from bright foreground sprites
      const veil = this.add.graphics();
      veil.fillGradientStyle(this.stageCfg.veilTint, this.stageCfg.veilTint, this.stageCfg.veilTint, this.stageCfg.veilTint, 0.22, 0.22, 0.56, 0.56);
      veil.fillRect(0, 0, LOGICAL_WIDTH, FLOOR_Y + 8);
      veil.setScrollFactor(0);
      veil.setDepth(2);
    } else {
      const stars = this.add.graphics();
      stars.setScrollFactor(0.03);
      stars.setDepth(1);
      for (let i = 0; i < 65; i++) {
        const sx = (i * 53 + 17) % WORLD_WIDTH;
        const sy = (i * 31 + 9) % 180;
        stars.fillStyle(i % 3 === 0 ? 0xff79b7 : i % 2 === 0 ? 0xe9c77b : 0xfff4eb, 0.85);
        stars.fillRect(sx, sy, 2, 2);
      }

      const moon = this.add.image(490, 68, 'pixel-moon').setScale(1.4);
      moon.setScrollFactor(0.06);
      moon.setDepth(1);

      for (let x = 30; x < WORLD_WIDTH; x += 96) {
        const tree = this.add.image(x, 224, 'pixel-tree-far').setScale(1.4);
        tree.setScrollFactor(0.28);
        tree.setDepth(2);
      }
      for (let x = 76; x < WORLD_WIDTH; x += 136) {
        const midTree = this.add.image(x, 208, 'pixel-tree-mid').setScale(1.4);
        midTree.setScrollFactor(0.55);
        midTree.setDepth(3);
      }
    }

    // Wrought-iron domain lanterns + additive radial light blooms
    const lanternPositions = [180, 540, 920, 1400, 1820, 2240];
    for (const lx of lanternPositions) {
      const bloom = this.add.image(lx, FLOOR_Y - 52, 'light-bloom');
      bloom.setTint(this.stageCfg.lanternBloomColor).setAlpha(0.26).setScale(1.1).setDepth(3);
      if (this.game.renderer.type === Phaser.WEBGL) {
        bloom.setBlendMode(Phaser.BlendModes.ADD);
      }
      const lamp = this.add.image(lx, FLOOR_Y, 'forest-lantern');
      lamp.setOrigin(0.5, 1).setScale(1).setDepth(4);
      this.tweens.add({
        targets: bloom,
        alpha: 0.36,
        scale: 1.24,
        duration: 1200,
        yoyo: true,
        repeat: -1,
      });
    }

    // Foreground parallax twilight fern silhouettes (depth 17, 1.22x camera scroll)
    for (let x = 80; x < WORLD_WIDTH + 300; x += 360) {
      const frond = this.add.image(x, LOGICAL_HEIGHT, 'fg-foliage');
      frond.setOrigin(0.5, 1).setAlpha(0.75).setScrollFactor(1.22).setDepth(17);
    }

    // Floating realm ambient particles
    const settings = useSettingsStore.getState().settings;
    if (settings.display.particlesEnabled && !settings.accessibility.reduceMotion) {
      this.add.particles(0, 0, 'sparkle-pixel', {
        x: { min: 0, max: WORLD_WIDTH },
        y: { min: 64, max: FLOOR_Y - 18 },
        lifespan: 3400,
        speedY: { min: -12, max: -28 },
        speedX: { min: -8, max: 8 },
        scale: { start: 1, end: 0 },
        alpha: { start: 0.85, end: 0 },
        tint: this.stageCfg.fireflyTints,
        frequency: 120,
        quantity: 1,
      }).setDepth(4);
    }
  }

  private buildLevelPlatforms() {
    // 32x32 domain-tinted cobblestone floor tiles (top edge at FLOOR_Y = 296) + deep masonry parapet
    let tileIdx = 0;
    for (let x = 16; x < WORLD_WIDTH; x += 32) {
      const texKey = tileIdx % 2 === 0 ? 'ground-tile' : 'ground-tile-alt';
      const topTile = this.platforms.create(x, FLOOR_Y + 16, texKey) as Phaser.Physics.Arcade.Sprite;
      topTile.setTint(this.stageCfg.groundTint).setDepth(6).refreshBody();
      this.add.image(x, FLOOR_Y + 48, 'ground-tile-deep').setTint(this.stageCfg.deepTint).setDepth(6);
      tileIdx++;
    }

    // Suspended ancient rune bridge ledges (32x24)
    const bridgeRuns = [
      { startX: 220, count: 4, y: 226 },
      { startX: 410, count: 4, y: 158 },
      { startX: 660, count: 4, y: 226 },
      { startX: 860, count: 4, y: 158 },
      { startX: 1280, count: 4, y: 226 },
      { startX: 1540, count: 4, y: 158 },
      { startX: 1900, count: 4, y: 226 },
      { startX: 2180, count: 4, y: 226 },
    ];

    for (const run of bridgeRuns) {
      for (let i = 0; i < run.count; i++) {
        const tile = this.platforms.create(run.startX + i * 32, run.y, 'platform-tile') as Phaser.Physics.Arcade.Sprite;
        tile.setTint(this.stageCfg.platformTint).setDepth(6).refreshBody();
        const body = tile.body as Phaser.Physics.Arcade.StaticBody;
        if (body) {
          // One-way pass-through platform: jump smoothly upward from underneath
          body.checkCollision.down = false;
          body.checkCollision.left = false;
          body.checkCollision.right = false;
        }
      }
    }
  }

  private spawnCollectibles() {
    const shardCoords = [
      [252, 196],
      [284, 196],
      [442, 128],
      [474, 128],
      [892, 128],
      [924, 128],
      [1312, 196],
      [1572, 128],
    ];
    for (const [x, y] of shardCoords) {
      const shard = this.collectibles.create(x, y, 'star-shard') as Phaser.Physics.Arcade.Sprite;
      shard.setData('kind', 'shard');
      shard.setScale(1).setDepth(7);
      this.applySubtleGlow(shard, 0xe9c77b, 1.8);
      this.tweens.add({
        targets: shard,
        y: y - 5,
        duration: 820,
        yoyo: true,
        repeat: -1,
      });
    }

    const heartCoords = [
      [708, 196],
      [1604, 128],
    ];
    for (const [x, y] of heartCoords) {
      const heart = this.collectibles.create(x, y, 'heart-pickup') as Phaser.Physics.Arcade.Sprite;
      heart.setData('kind', 'heart');
      heart.setScale(1).setDepth(7);
      this.applySubtleGlow(heart, 0xff79b7, 1.8);
      this.tweens.add({
        targets: heart,
        y: y - 5,
        duration: 900,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private spawnGremlinImps() {
    const imps: Array<{ x: number; y: number; minX: number; maxX: number }> = [
      { x: 390, y: 266, minX: 290, maxX: 490 },
      { x: 740, y: 266, minX: 620, maxX: 860 },
      { x: 1000, y: 266, minX: 910, maxX: 1090 },
      { x: 1480, y: 266, minX: 1330, maxX: 1700 },
    ];

    for (const cfg of imps) {
      const imp = this.enemies.create(cfg.x, cfg.y, 'gremlin-imp-sheet', 0) as Phaser.Physics.Arcade.Sprite;
      imp.setScale(1);
      imp.setTint(this.stageCfg.impTint);
      imp.setDepth(8);
      imp.setCollideWorldBounds(true);
      const body = imp.body as Phaser.Physics.Arcade.Body;
      body.setSize(28, 32);
      body.setOffset(10, 14);
      imp.play('gremlin-imp-walk');
      const shadow = this.add.ellipse(cfg.x, FLOOR_Y + 1, 26, 6, 0x070912, 0.4).setDepth(7);
      const data: EnemyData = {
        hp: this.stageCfg.impHp,
        maxHp: this.stageCfg.impHp,
        minX: cfg.minX,
        maxX: cfg.maxX,
        speed: this.stageCfg.impSpeed,
        dir: 1,
        shadow,
      };
      imp.setData('enemyData', data);
    }
  }

  private updateEnemies() {
    this.enemies.children.each((child) => {
      const imp = child as Phaser.Physics.Arcade.Sprite;
      if (!imp.active || imp === this.activeBoss) return true;
      const data = imp.getData('enemyData') as EnemyData | undefined;
      if (!data) return true;

      if (imp.x <= data.minX) data.dir = 1;
      if (imp.x >= data.maxX) data.dir = -1;

      imp.setVelocityX(data.speed * data.dir);
      imp.setFlipX(data.dir < 0);
      this.updateShadow(data.shadow, imp.x, imp.y + 22, 26);
      return true;
    });
  }

  private spawnStageBoss() {
    this.bossTriggered = true;
    const bossCfg = this.stageCfg.boss;
    audioService.playMusic('boss');
    useGameStore.getState().setObjectiveText(this.stageCfg.bossObjective);

    const startY = bossCfg.id === 'rishi' ? FLOOR_Y - 52 : 190;
    const boss = this.enemies.create(2160, startY, bossCfg.sheetKey, 0) as Phaser.Physics.Arcade.Sprite;
    boss.setScale(1);
    boss.setDepth(9);
    const body = boss.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(bossCfg.bodyWidth, bossCfg.bodyHeight);
    body.setOffset(bossCfg.bodyOffsetX, bossCfg.bodyOffsetY);
    boss.play(bossCfg.animKey);
    this.applySubtleGlow(boss, bossCfg.glowColor, 2.6);
    this.activeBoss = boss;

    useGameStore.getState().updateBoss({
      id: bossCfg.id,
      name: bossCfg.name,
      title: bossCfg.title,
      hp: this.bossHp,
      maxHp: this.bossMaxHp,
      active: true,
      portraitAssetId: bossCfg.portraitAssetId,
      accentColor: bossCfg.accentColor,
    });

    this.spawnFloatingText(2080, 128, `${bossCfg.name} APPEARS!`, bossCfg.accentHex);
  }

  private spawnBossProjectile(x: number, y: number, angle: number, speed: number) {
    const bossCfg = this.stageCfg.boss;
    const orb = this.enemyOrbs.get(x, y, bossCfg.orbKey) as Phaser.Physics.Arcade.Sprite | null;
    if (!orb) return;
    orb.setTexture(bossCfg.orbKey);
    orb.setActive(true);
    orb.setVisible(true);
    orb.setScale(1);
    orb.setDepth(10);
    this.applySubtleGlow(orb, bossCfg.glowColor, 1.8);
    const body = orb.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.enable = true;
      body.setAllowGravity(false);
    }
    orb.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

    this.time.delayedCall(3000, () => {
      if (orb.active) {
        this.enemyOrbs.killAndHide(orb);
        if (orb.body) (orb.body as Phaser.Physics.Arcade.Body).enable = false;
      }
    });
  }

  private updateStageBoss(time: number) {
    if (!this.activeBoss || !this.activeBoss.active) return;
    const bossCfg = this.stageCfg.boss;
    this.activeBoss.setFlipX(this.heroine.x < this.activeBoss.x);

    if (bossCfg.id === 'bunny') {
      // BUNNY: Enchanted aerial float + periodic blossom blink + 3-way spread fan
      this.activeBoss.y = 202 + Math.sin(time * 0.0034) * 30;
      if (time > this.lastBossSpecial + 3600) {
        this.lastBossSpecial = time;
        this.spawnPixelBurst(this.activeBoss.x, this.activeBoss.y, 0xf472b6);
        this.activeBoss.x = this.activeBoss.x > 2110 ? 1980 : 2250;
        this.spawnPixelBurst(this.activeBoss.x, this.activeBoss.y, 0x8b5cf6);
      }
      if (time > this.lastBossShot + 1750) {
        this.lastBossShot = time;
        const baseAngle = Phaser.Math.Angle.Between(this.activeBoss.x, this.activeBoss.y, this.heroine.x, this.heroine.y);
        for (const offset of [-0.24, 0, 0.24]) {
          this.spawnBossProjectile(this.activeBoss.x, this.activeBoss.y, baseAngle + offset, 215);
        }
      }
      return;
    }

    if (bossCfg.id === 'rishi') {
      // RISHI: Ground-stomping boar charge sweeps + 3-way stone tablet splinter barrage
      const sweep = Math.sin(time * 0.0022);
      this.activeBoss.x = 2130 + sweep * 135;
      this.activeBoss.y = FLOOR_Y - 52 - Math.abs(Math.cos(time * 0.0044)) * 10;
      if (time > this.lastBossSpecial + 3400) {
        this.lastBossSpecial = time;
        if (useSettingsStore.getState().settings.display.screenShake) {
          this.cameras.main.shake(120, 0.009);
        }
        this.spawnPixelBurst(this.activeBoss.x, FLOOR_Y - 6, 0xe9c77b);
      }
      if (time > this.lastBossShot + 1850) {
        this.lastBossShot = time;
        const baseAngle = Phaser.Math.Angle.Between(this.activeBoss.x, this.activeBoss.y - 10, this.heroine.x, this.heroine.y);
        for (const offset of [-0.32, -0.1, 0.14]) {
          this.spawnBossProjectile(this.activeBoss.x, this.activeBoss.y - 12, baseAngle + offset, 235);
        }
      }
      return;
    }

    // HATA: Figure-8 hover weave + aimed emerald curse orb
    this.activeBoss.y = 208 + Math.sin(time * 0.003) * 28;
    this.activeBoss.x = 2160 + Math.cos(time * 0.0018) * 86;
    if (time > this.lastBossShot + 1550) {
      this.lastBossShot = time;
      const angle = Phaser.Math.Angle.Between(this.activeBoss.x, this.activeBoss.y, this.heroine.x, this.heroine.y);
      this.spawnBossProjectile(this.activeBoss.x - 16, this.activeBoss.y, angle, 215);
    }
  }

  private checkMeleeHit(hitRect: Phaser.Geom.Rectangle) {
    this.enemies.children.each((child) => {
      const target = child as Phaser.Physics.Arcade.Sprite;
      if (!target.active) return true;
      if (Phaser.Geom.Intersects.RectangleToRectangle(hitRect, target.getBounds())) {
        const dmg = this.heroine.isDominanceActive() ? 70 : 35;
        this.applyDamageToEnemy(target, dmg);
      }
      return true;
    });
  }

  private handleProjectileHitEnemy(
    projectile: Phaser.Physics.Arcade.Sprite,
    target: Phaser.Physics.Arcade.Sprite
  ) {
    if (!projectile.active || !target.active) return;
    this.projectiles.killAndHide(projectile);
    if (projectile.body) (projectile.body as Phaser.Physics.Arcade.Body).enable = false;

    const dmg = this.heroine.isDominanceActive() ? 65 : 30;
    this.applyDamageToEnemy(target, dmg);
  }

  private applyDamageToEnemy(target: Phaser.Physics.Arcade.Sprite, damage: number) {
    audioService.playSound('enemy-hit');
    const isDom = this.heroine.isDominanceActive();
    useGameStore.getState().addDominance(isDom ? 5 : 14);

    if (useSettingsStore.getState().settings.gameplay.showDamageNumbers) {
      this.spawnFloatingText(
        target.x,
        target.y - 12,
        `${damage}${isDom ? '!' : ''}`,
        isDom ? '#8B5CF6' : '#FF79B7'
      );
    }

    if (useSettingsStore.getState().settings.display.screenShake && isDom) {
      this.cameras.main.shake(90, 0.008);
    }

    // Crisp 32ms combat hitstop + white hit flash
    if (!this.hitstopActive) {
      this.hitstopActive = true;
      this.physics.pause();
      window.setTimeout(() => {
        this.hitstopActive = false;
        if (!this.scene?.isPaused() && !useGameStore.getState().isPaused && this.physics?.world) {
          this.physics.resume();
        }
      }, 32);
    }

    target.setTint(0xffffff);
    this.time.delayedCall(90, () => {
      if (target.active) target.clearTint();
    });

    if (target === this.activeBoss) {
      const bossCfg = this.stageCfg.boss;
      this.bossHp = Math.max(0, this.bossHp - damage);
      useGameStore.getState().updateBoss({
        id: bossCfg.id,
        name: bossCfg.name,
        title: bossCfg.title,
        hp: this.bossHp,
        maxHp: this.bossMaxHp,
        active: this.bossHp > 0,
        portraitAssetId: bossCfg.portraitAssetId,
        accentColor: bossCfg.accentColor,
      });

      if (this.bossHp <= 0 && !this.bossDefeated) {
        this.bossDefeated = true;
        this.activeBoss.destroy();
        this.activeBoss = null;
        this.spawnPixelBurst(target.x, target.y, bossCfg.glowColor);
        const store = useGameStore.getState();
        store.addShards(this.territoryId === 'greedlands' ? 75 : this.territoryId === 'enchanted-district' ? 40 : 25);
        store.updateBoss(null);
        store.completeTerritoryStage(this.territoryId);
        audioService.playMusic('victory');
        store.setPaused(true);

        // Play Post-Boss Victory Epilogue Story, then reveal Stage Clear modal
        useUIStore.getState().setDialogue(TERRITORY_STORIES[this.territoryId].victory, () => {
          store.setStoryFlag(`victory_${this.territoryId}`, true);
          useUIStore.getState().openOverlay('mission-complete');
        });
      }
      return;
    }

    const data = target.getData('enemyData') as EnemyData | undefined;
    if (data) {
      data.hp -= damage;
      const knockDir = target.x >= this.heroine.x ? 1 : -1;
      target.setVelocityX(knockDir * 95);
      if (data.hp <= 0) {
        this.spawnPixelBurst(target.x, target.y, 0x34d399);
        useGameStore.getState().addShards(2);
        data.shadow?.destroy();
        target.destroy();
      }
    }
  }

  private handleHeroineTouchEnemy(_heroine: Phaser.Physics.Arcade.Sprite, enemy: Phaser.Physics.Arcade.Sprite) {
    if (!enemy.active) return;
    this.damageHeroine(12);
  }

  private handleEnemyOrbHitHeroine(_heroine: Phaser.Physics.Arcade.Sprite, orb: Phaser.Physics.Arcade.Sprite) {
    if (!orb.active) return;
    this.enemyOrbs.killAndHide(orb);
    if (orb.body) (orb.body as Phaser.Physics.Arcade.Body).enable = false;
    this.damageHeroine(16);
  }

  private damageHeroine(amount: number) {
    if (!this.heroine.canTakeDamage() || this.companion.hasShield()) return;

    audioService.playSound('heroine-damage');
    this.heroine.takeHitFlash();

    const diff = useSettingsStore.getState().settings.gameplay.difficulty;
    const scaled = diff === 'easy' ? Math.ceil(amount * 0.6) : diff === 'hard' ? Math.ceil(amount * 1.4) : amount;

    if (useSettingsStore.getState().settings.display.screenShake) {
      this.cameras.main.shake(120, 0.01);
    }

    this.spawnFloatingText(this.heroine.x, this.heroine.y - 14, `-${scaled}`, '#EF4444');
    const isDead = useGameStore.getState().damageHeroine(scaled);
    if (isDead) {
      useGameStore.getState().setPaused(true);
      useUIStore.getState().openOverlay('game-over');
    }
  }

  private handleCollectItem(_heroine: Phaser.Physics.Arcade.Sprite, item: Phaser.Physics.Arcade.Sprite) {
    if (!item.active) return;
    const kind = item.getData('kind');
    audioService.playSound('pickup');
    this.spawnPixelBurst(item.x, item.y, kind === 'heart' ? 0xff79b7 : 0xe9c77b);

    if (kind === 'heart') {
      useGameStore.getState().healHeroine(25);
      this.spawnFloatingText(item.x, item.y - 10, '+25 HP', '#FF79B7');
    } else {
      useGameStore.getState().addShards(3);
      this.spawnFloatingText(item.x, item.y - 10, '+3 SHARDS', '#E9C77B');
    }
    item.destroy();
  }

  private handleShrineOverlap() {
    if (this.shrineActivated) return;
    this.shrineActivated = true;
    this.shrine.setTexture('shrine-lit');
    this.applySubtleGlow(this.shrine, 0xe9c77b, 2.2);
    const bloom = this.add.image(this.shrine.x, this.shrine.y - 46, 'light-bloom');
    bloom.setTint(0xff79b7).setAlpha(0.32).setScale(1.2).setDepth(4);
    if (this.game.renderer.type === Phaser.WEBGL) bloom.setBlendMode(Phaser.BlendModes.ADD);

    this.checkpointX = this.shrine.x;
    this.checkpointY = this.shrine.y - 42;

    audioService.playSound('checkpoint-activate');
    const store = useGameStore.getState();
    store.healHeroine(50);
    store.reachCheckpoint({
      id: `${this.territoryId}-mid`,
      territoryId: this.territoryId,
      name: this.stageCfg.shrineName,
      description: 'Checkpoint activated and vitality restored.',
      x: this.checkpointX,
      y: this.checkpointY,
      activated: true,
    });

    this.spawnFloatingText(this.shrine.x, this.shrine.y - 84, 'SHRINE SAVED!', '#E9C77B');

    // Trigger Middle Story interlude automatically on reaching midpoint Shrine
    const midFlag = `mid_${this.territoryId}`;
    if (!store.storyFlags[midFlag]) {
      this.time.delayedCall(350, () => {
        if (useUIStore.getState().activeDialogue || useGameStore.getState().isPaused) return;
        useGameStore.getState().setPaused(true);
        useUIStore.getState().setDialogue(TERRITORY_STORIES[this.territoryId].mid, () => {
          useGameStore.getState().setStoryFlag(midFlag, true);
          useGameStore.getState().setPaused(false);
        });
      });
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string) {
    const text = this.add
      .text(Math.round(x), Math.round(y), label, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        color,
        stroke: '#101323',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: text,
      y: Math.round(y - 22),
      alpha: 0,
      duration: 750,
      ease: 'Stepped',
      onComplete: () => text.destroy(),
    });
  }

  private spawnPixelBurst(x: number, y: number, tint: number) {
    const emitter = this.add.particles(x, y, 'sparkle-pixel', {
      speed: { min: 35, max: 95 },
      lifespan: 420,
      scale: { start: 1.5, end: 0 },
      tint,
      emitting: false,
    }).setDepth(15);
    emitter.explode(12);
    this.time.delayedCall(500, () => emitter.destroy());
  }

  private triggerCompanionBlessing() {
    const store = useGameStore.getState();
    if (store.companion.abilityReady) {
      audioService.playSound('companion-assist');
      this.companion.activateBlessing();
      store.updateCompanion({ abilityReady: false, abilityCooldown: 12, statusText: 'Starlight Shield Active!' });
      this.spawnFloatingText(this.heroine.x, this.heroine.y - 18, 'MOIRA BLESSING!', '#E9C77B');

      this.time.delayedCall(12000, () => {
        useGameStore.getState().updateCompanion({
          abilityReady: true,
          abilityCooldown: 0,
          statusText: 'Blessing Ready',
        });
      });
    }
  }

  private triggerDominanceUltimate() {
    const canUse = useGameStore.getState().consumeDominance();
    if (canUse) {
      audioService.playSound('dominance-burst');
      this.heroine.setDominanceMode(true);
      this.spawnFloatingText(this.heroine.x, this.heroine.y - 20, 'DOMINANCE SURGE!', '#8B5CF6');

      if (useSettingsStore.getState().settings.display.screenShake) {
        this.cameras.main.shake(220, 0.015);
      }

      this.time.delayedCall(10000, () => {
        if (this.heroine.active) {
          this.heroine.setDominanceMode(false);
        }
      });
    }
  }

  private setupKeyboardControls() {
    if (!this.input.keyboard) return;
    const allCodes = [
      'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK', 'KeyE', 'KeyQ', 'KeyF',
      'Space', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp',
    ];
    for (const code of allCodes) {
      const kc = (Phaser.Input.Keyboard.KeyCodes as Record<string, number>)[code.replace('Key', '').toUpperCase()];
      if (kc) {
        this.keyMap[code] = this.input.keyboard.addKey(kc);
      }
    }
  }

  private getKey(code: string): Phaser.Input.Keyboard.Key | undefined {
    if (!this.input.keyboard) return undefined;
    if (!this.keyMap[code]) {
      const clean = code.replace('Key', '').replace('ShiftLeft', 'SHIFT').replace('Space', 'SPACE').toUpperCase();
      const kc = (Phaser.Input.Keyboard.KeyCodes as Record<string, number>)[clean];
      if (kc) {
        this.keyMap[code] = this.input.keyboard.addKey(kc);
      }
    }
    return this.keyMap[code];
  }

  private isKeyDown(code: string): boolean {
    return this.getKey(code)?.isDown ?? false;
  }

  private isKeyJustDown(code: string): boolean {
    const k = this.getKey(code);
    return k ? Phaser.Input.Keyboard.JustDown(k) : false;
  }

  private setupEventBusListeners() {
    this.unsubscribers.push(
      gameEventBus.on('UI:PAUSE_GAME', () => {
        this.physics.pause();
        this.anims.pauseAll();
        audioService.pauseMusic();
      }),
      gameEventBus.on('UI:RESUME_GAME', () => {
        this.physics.resume();
        this.anims.resumeAll();
        audioService.resumeMusic();
      }),
      gameEventBus.on('UI:RESTART_CHECKPOINT', () => {
        this.heroine.setPosition(this.checkpointX, this.checkpointY);
        this.heroine.setVelocity(0, 0);
        useGameStore.getState().updateHeroine({ hp: 100, magic: 80 });
        if (this.bossTriggered && !this.bossDefeated) {
          this.bossHp = this.bossMaxHp;
          const bossCfg = this.stageCfg.boss;
          useGameStore.getState().updateBoss({
            id: bossCfg.id,
            name: bossCfg.name,
            title: bossCfg.title,
            hp: this.bossHp,
            maxHp: this.bossMaxHp,
            active: true,
            portraitAssetId: bossCfg.portraitAssetId,
            accentColor: bossCfg.accentColor,
          });
        }
      }),
      gameEventBus.on('UI:CHANGE_TERRITORY', ({ territoryId }) => {
        this.scene.restart({ territoryId });
      }),
      gameEventBus.on('UI:MOVE_INPUT', ({ direction }) => {
        this.touchMoveDir = direction;
      }),
      gameEventBus.on('UI:JUMP_INPUT', () => {
        if (this.heroine.jump()) audioService.playSound('jump');
      }),
      gameEventBus.on('UI:ATTACK_STAFF_INPUT', () => {
        if (this.heroine.attackStaff()) audioService.playSound('magic-cast');
      }),
      gameEventBus.on('UI:ATTACK_BASIC_INPUT', () => {
        const hitRect = this.heroine.attackBasic();
        if (hitRect) {
          audioService.playSound('melee-swing');
          this.checkMeleeHit(hitRect);
        }
      }),
      gameEventBus.on('UI:DODGE_INPUT', () => {
        if (this.heroine.dodge()) audioService.playSound('dodge');
      }),
      gameEventBus.on('UI:COMPANION_ABILITY_INPUT', () => this.triggerCompanionBlessing()),
      gameEventBus.on('UI:DOMINANCE_ULTIMATE_INPUT', () => this.triggerDominanceUltimate())
    );
  }

  shutdown() {
    this.unsubscribers.forEach((unsub) => unsub());
    this.unsubscribers = [];
  }
}
