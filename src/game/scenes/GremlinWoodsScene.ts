import Phaser from 'phaser';
import { Heroine } from '../entities/Heroine';
import { PrincessCompanion } from '../entities/PrincessCompanion';
import { gameEventBus } from '../../events/gameEventBus';
import { useGameStore } from '../../stores/useGameStore';
import { useUIStore } from '../../stores/useUIStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { audioService } from '../../services/audioService';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../config/phaserConfig';

const WORLD_WIDTH = 1920;

interface EnemyData {
  hp: number;
  maxHp: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: number;
}

export class GremlinWoodsScene extends Phaser.Scene {
  private heroine!: Heroine;
  private companion!: PrincessCompanion;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private enemyOrbs!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private collectibles!: Phaser.Physics.Arcade.Group;
  private shrine!: Phaser.Physics.Arcade.Sprite;
  private shrineActivated = false;
  private checkpointX = 64;
  private checkpointY = 224;

  // Boss Prototype (HATA Mirage)
  private hataBoss: Phaser.Physics.Arcade.Sprite | null = null;
  private bossTriggered = false;
  private bossDefeated = false;
  private bossHp = 260;
  private bossMaxHp = 260;
  private lastBossShot = 0;

  // Touch directional override
  private touchMoveDir: 'left' | 'right' | 'stop' = 'stop';

  // Keyboard tracking
  private keyMap: Record<string, Phaser.Input.Keyboard.Key> = {};
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super({ key: 'GremlinWoodsScene' });
  }

  create() {
    this.shrineActivated = false;
    this.bossTriggered = false;
    this.bossDefeated = false;
    this.bossHp = 260;
    this.checkpointX = 64;
    this.checkpointY = 224;

    // 1. World & Camera Bounds (4 screens wide: 1920 x 270)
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

    // 4. 16-bit Tile Ground & Floating Platforms
    this.platforms = this.physics.add.staticGroup();
    this.buildLevelPlatforms();

    // 5. Sanctuary Checkpoint Shrine midway (x = 960)
    this.shrine = this.physics.add.staticSprite(960, 236, 'shrine-unlit');
    this.shrine.setDepth(5);

    // 6. Heroine & Princess Companion
    this.heroine = new Heroine(this, this.checkpointX, this.checkpointY, this.projectiles);
    this.physics.add.collider(this.heroine, this.platforms);

    this.companion = new PrincessCompanion(this, this.checkpointX - 20, this.checkpointY - 12, this.heroine);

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
    useGameStore.getState().setObjectiveText('Traverse Gremlin Woods & break HATA’s Mirage');

    gameEventBus.emit('GAME:SCENE_READY', {
      territoryId: 'gremlin-woods',
      checkpointId: 'whispering-grove',
    });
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

    // Update Gremlin Imp Patrols
    this.updateEnemies();

    // Trigger & Update HATA Mirage Boss Prototype
    if (!this.bossTriggered && !this.bossDefeated && this.heroine.x >= 1460) {
      this.spawnHataMirageBoss();
    }

    if (this.hataBoss && this.hataBoss.active && !this.bossDefeated) {
      this.updateHataBoss(time);
    }
  }

  private create16BitParallaxEnvironment() {
    // 1. Night sky gradient base (fixed)
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x0c0f1d, 0x0c0f1d, 0x241638, 0x241638, 1);
    sky.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    sky.setScrollFactor(0);
    sky.setDepth(0);

    if (this.textures.exists('gremlin-woods-bg')) {
      // High-craft 16-bit SNES parallax backdrop panels (alternating flipX for seamless edges)
      for (let i = 0; i < 3; i++) {
        const bgPanel = this.add.image(i * LOGICAL_WIDTH + LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2, 'gremlin-woods-bg');
        bgPanel.setDisplaySize(LOGICAL_WIDTH, LOGICAL_HEIGHT);
        bgPanel.setFlipX(i % 2 === 1);
        bgPanel.setScrollFactor(0.45);
        bgPanel.setDepth(1);
      }

      // Soft twilight ground mist fade so foreground ground tiles & sprites pop crisply
      const mist = this.add.graphics();
      mist.fillGradientStyle(0x101323, 0x101323, 0x101323, 0x101323, 0, 0, 0.55, 0.55);
      mist.fillRect(0, 185, LOGICAL_WIDTH, 85);
      mist.setScrollFactor(0);
      mist.setDepth(2);
    } else {
      // Procedural parallax fallback if asset file is absent
      const stars = this.add.graphics();
      stars.setScrollFactor(0.03);
      stars.setDepth(1);
      for (let i = 0; i < 45; i++) {
        const sx = (i * 47 + 13) % WORLD_WIDTH;
        const sy = (i * 29 + 7) % 130;
        stars.fillStyle(i % 3 === 0 ? 0xff79b7 : i % 2 === 0 ? 0xe9c77b : 0xfff4eb, 0.8);
        stars.fillRect(sx, sy, 1, 1);
      }

      const moon = this.add.image(380, 52, 'pixel-moon');
      moon.setScrollFactor(0.06);
      moon.setDepth(1);

      for (let x = 20; x < WORLD_WIDTH; x += 72) {
        const tree = this.add.image(x, 194, 'pixel-tree-far');
        tree.setScrollFactor(0.28);
        tree.setDepth(2);
      }

      for (let x = 60; x < WORLD_WIDTH; x += 110) {
        const midTree = this.add.image(x, 180, 'pixel-tree-mid');
        midTree.setScrollFactor(0.55);
        midTree.setDepth(3);
      }
    }

    // Foreground glowing wrought-iron forest lanterns along cobblestone promenade
    const lanternPositions = [110, 410, 740, 1110, 1460, 1830];
    for (const lx of lanternPositions) {
      const glow = this.add.circle(lx, 224, 22, 0xe9c77b, 0.14);
      glow.setDepth(3);
      const lamp = this.add.image(lx, 236, 'forest-lantern');
      lamp.setDepth(4);
      this.tweens.add({
        targets: glow,
        alpha: 0.24,
        scale: 1.15,
        duration: 1100,
        yoyo: true,
        repeat: -1,
      });
    }

    // Floating firefly pixel particles if enabled
    const settings = useSettingsStore.getState().settings;
    if (settings.display.particlesEnabled && !settings.accessibility.reduceMotion) {
      this.add.particles(0, 0, 'sparkle-pixel', {
        x: { min: 0, max: WORLD_WIDTH },
        y: { min: 70, max: 240 },
        lifespan: 3200,
        speedY: { min: -10, max: -22 },
        speedX: { min: -6, max: 6 },
        scale: { start: 1, end: 0 },
        alpha: { start: 0.85, end: 0 },
        tint: [0xff79b7, 0xe9c77b, 0x8b5cf6],
        frequency: 140,
        quantity: 1,
      }).setDepth(4);
    }
  }

  private buildLevelPlatforms() {
    // Solid continuous mossy floor tiles (16x16 along y = 262 so top edge is 254)
    for (let x = 8; x < WORLD_WIDTH; x += 16) {
      this.platforms.create(x, 262, 'ground-tile').setDepth(6).refreshBody();
    }

    // Floating ancient rune bridge ledges
    const bridgeRuns = [
      { startX: 180, count: 4, y: 208 },
      { startX: 310, count: 5, y: 170 },
      { startX: 480, count: 4, y: 204 },
      { startX: 640, count: 5, y: 162 },
      { startX: 800, count: 4, y: 198 },
      { startX: 1080, count: 5, y: 202 },
      { startX: 1240, count: 4, y: 166 },
      { startX: 1540, count: 4, y: 196 },
      { startX: 1740, count: 4, y: 196 },
    ];

    for (const run of bridgeRuns) {
      for (let i = 0; i < run.count; i++) {
        const tile = this.platforms.create(run.startX + i * 16, run.y, 'platform-tile');
        tile.setDepth(6).refreshBody();
      }
    }
  }

  private spawnCollectibles() {
    const shardCoords = [
      [196, 188],
      [216, 188],
      [334, 150],
      [354, 150],
      [664, 142],
      [684, 142],
      [1104, 182],
      [1264, 146],
    ];
    for (const [x, y] of shardCoords) {
      const shard = this.collectibles.create(x, y, 'star-shard') as Phaser.Physics.Arcade.Sprite;
      shard.setData('kind', 'shard');
      shard.setDepth(7);
      this.tweens.add({
        targets: shard,
        y: y - 4,
        duration: 800,
        yoyo: true,
        repeat: -1,
      });
    }

    const heartCoords = [
      [500, 184],
      [1284, 146],
    ];
    for (const [x, y] of heartCoords) {
      const heart = this.collectibles.create(x, y, 'heart-pickup') as Phaser.Physics.Arcade.Sprite;
      heart.setData('kind', 'heart');
      heart.setDepth(7);
      this.tweens.add({
        targets: heart,
        y: y - 4,
        duration: 900,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private spawnGremlinImps() {
    const imps: Array<{ x: number; y: number; minX: number; maxX: number }> = [
      { x: 280, y: 230, minX: 210, maxX: 390 },
      { x: 560, y: 230, minX: 460, maxX: 680 },
      { x: 760, y: 230, minX: 700, maxX: 880 },
      { x: 1180, y: 230, minX: 1050, maxX: 1350 },
    ];

    for (const cfg of imps) {
      const imp = this.enemies.create(cfg.x, cfg.y, 'gremlin-imp-sheet', 0) as Phaser.Physics.Arcade.Sprite;
      imp.setDepth(8);
      imp.setCollideWorldBounds(true);
      const body = imp.body as Phaser.Physics.Arcade.Body;
      body.setSize(12, 14);
      body.setOffset(2, 2);
      imp.play('gremlin-imp-walk');
      const data: EnemyData = {
        hp: 60,
        maxHp: 60,
        minX: cfg.minX,
        maxX: cfg.maxX,
        speed: 42,
        dir: 1,
      };
      imp.setData('enemyData', data);
    }
  }

  private updateEnemies() {
    this.enemies.children.each((child) => {
      const imp = child as Phaser.Physics.Arcade.Sprite;
      if (!imp.active || imp === this.hataBoss) return true;
      const data = imp.getData('enemyData') as EnemyData | undefined;
      if (!data) return true;

      if (imp.x <= data.minX) data.dir = 1;
      if (imp.x >= data.maxX) data.dir = -1;

      imp.setVelocityX(data.speed * data.dir);
      imp.setFlipX(data.dir < 0);
      return true;
    });
  }

  private spawnHataMirageBoss() {
    this.bossTriggered = true;
    audioService.playMusic('boss');
    useGameStore.getState().setObjectiveText('Defeat HATA’s Mirage in the Clearing!');

    const boss = this.enemies.create(1760, 200, 'hata-boss-sheet', 0) as Phaser.Physics.Arcade.Sprite;
    boss.setDepth(9);
    const body = boss.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(20, 24);
    body.setOffset(4, 2);
    boss.play('hata-boss-hover');
    this.hataBoss = boss;

    useGameStore.getState().updateBoss({
      id: 'hata-mirage',
      name: 'HATA (Mirage)',
      title: 'Gremlin Trickster Prototype',
      hp: this.bossHp,
      maxHp: this.bossMaxHp,
      active: true,
    });

    this.spawnFloatingText(1660, 120, 'HATA MIRAGE APPEARS!', '#34D399');
  }

  private updateHataBoss(time: number) {
    if (!this.hataBoss || !this.hataBoss.active) return;

    // Hover weave
    this.hataBoss.y = 196 + Math.sin(time * 0.003) * 26;
    this.hataBoss.x = 1720 + Math.cos(time * 0.0018) * 70;
    this.hataBoss.setFlipX(this.heroine.x < this.hataBoss.x);

    // Fire emerald curse orbs every 1.6s
    if (time > this.lastBossShot + 1600) {
      this.lastBossShot = time;
      const orb = this.enemyOrbs.get(this.hataBoss.x - 10, this.hataBoss.y, 'gremlin-orb') as Phaser.Physics.Arcade.Sprite | null;
      if (orb) {
        orb.setActive(true);
        orb.setVisible(true);
        orb.setDepth(10);
        const body = orb.body as Phaser.Physics.Arcade.Body;
        if (body) {
          body.enable = true;
          body.setAllowGravity(false);
        }
        const angle = Phaser.Math.Angle.Between(this.hataBoss.x, this.hataBoss.y, this.heroine.x, this.heroine.y);
        orb.setVelocity(Math.cos(angle) * 145, Math.sin(angle) * 145);

        this.time.delayedCall(3000, () => {
          if (orb.active) {
            this.enemyOrbs.killAndHide(orb);
            if (orb.body) (orb.body as Phaser.Physics.Arcade.Body).enable = false;
          }
        });
      }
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

    // Flash hit
    target.setTint(0xffffff);
    this.time.delayedCall(90, () => {
      if (target.active) target.clearTint();
    });

    if (target === this.hataBoss) {
      this.bossHp = Math.max(0, this.bossHp - damage);
      useGameStore.getState().updateBoss({
        id: 'hata-mirage',
        name: 'HATA (Mirage)',
        title: 'Gremlin Trickster Prototype',
        hp: this.bossHp,
        maxHp: this.bossMaxHp,
        active: this.bossHp > 0,
      });

      if (this.bossHp <= 0 && !this.bossDefeated) {
        this.bossDefeated = true;
        this.hataBoss.destroy();
        this.hataBoss = null;
        this.spawnPixelBurst(target.x, target.y, 0x34d399);
        useGameStore.getState().addShards(25);
        useGameStore.getState().updateBoss(null);
        audioService.playMusic('victory');
        useGameStore.getState().setPaused(true);
        useUIStore.getState().openOverlay('mission-complete');
      }
      return;
    }

    const data = target.getData('enemyData') as EnemyData | undefined;
    if (data) {
      data.hp -= damage;
      if (data.hp <= 0) {
        this.spawnPixelBurst(target.x, target.y, 0x34d399);
        useGameStore.getState().addShards(2);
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
    this.checkpointX = this.shrine.x;
    this.checkpointY = this.shrine.y - 14;

    audioService.playSound('checkpoint-activate');
    useGameStore.getState().healHeroine(50);
    useGameStore.getState().reachCheckpoint({
      id: 'whispering-grove-mid',
      territoryId: 'gremlin-woods',
      name: 'Whispering Grove Sanctuary Shrine',
      description: 'Checkpoint activated and vitality restored.',
      x: this.checkpointX,
      y: this.checkpointY,
      activated: true,
    });

    this.spawnFloatingText(this.shrine.x, this.shrine.y - 26, 'SHRINE SAVED!', '#E9C77B');
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string) {
    const text = this.add
      .text(Math.round(x), Math.round(y), label, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color,
        stroke: '#101323',
        strokeThickness: 2,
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
      this.spawnFloatingText(this.heroine.x, this.heroine.y - 18, 'ELINORE BLESSING!', '#E9C77B');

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
          useGameStore.getState().updateBoss({
            id: 'hata-mirage',
            name: 'HATA (Mirage)',
            title: 'Gremlin Trickster Prototype',
            hp: this.bossHp,
            maxHp: this.bossMaxHp,
            active: true,
          });
        }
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
