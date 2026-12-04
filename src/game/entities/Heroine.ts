import Phaser from 'phaser';

export class Heroine extends Phaser.Physics.Arcade.Sprite {
  private moveSpeed = 138;
  private jumpPower = -275;
  private isDodging = false;
  private isAttacking = false;
  private isDominance = false;
  private isInvulnerable = false;
  private lastFired = 0;
  private projectiles: Phaser.Physics.Arcade.Group;
  private auraFx: Phaser.FX.Glow | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, projectiles: Phaser.Physics.Arcade.Group) {
    super(scene, x, y, 'heroine-normal-sheet', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.projectiles = projectiles;

    this.setScale(1.65);
    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(12, 20);
    body.setOffset(6, 3);
    this.setDepth(10);
    this.play('heroine-normal-idle');
  }

  public moveLeft() {
    if (this.isDodging) return;
    this.setVelocityX(-this.moveSpeed);
    this.setFlipX(true);
  }

  public moveRight() {
    if (this.isDodging) return;
    this.setVelocityX(this.moveSpeed);
    this.setFlipX(false);
  }

  public stopMoving() {
    if (this.isDodging) return;
    this.setVelocityX(0);
  }

  public jump(): boolean {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body && (body.touching.down || body.blocked.down)) {
      this.setVelocityY(this.jumpPower);
      return true;
    }
    return false;
  }

  public dodge(): boolean {
    if (this.isDodging) return false;
    this.isDodging = true;
    this.isInvulnerable = true;
    const direction = this.flipX ? -1 : 1;
    this.setVelocityX(direction * 255);
    this.setAlpha(0.68);

    // 16-bit dash afterimage ghost
    const ghost = this.scene.add.sprite(
      this.x,
      this.y,
      this.isDominance ? 'heroine-enraged-sheet' : 'heroine-normal-sheet',
      7
    );
    ghost.setScale(this.scaleX);
    ghost.setFlipX(this.flipX);
    ghost.setAlpha(0.45);
    ghost.setTint(this.isDominance ? 0x8b5cf6 : 0xff79b7);
    ghost.setDepth(9);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 220,
      onComplete: () => ghost.destroy(),
    });

    this.scene.time.delayedCall(220, () => {
      if (!this.active) return;
      this.isDodging = false;
      this.isInvulnerable = false;
      this.setAlpha(1);
      this.setVelocityX(0);
    });
    return true;
  }

  public attackStaff(): boolean {
    const time = this.scene.time.now;
    if (time < this.lastFired + 240) return false;
    this.lastFired = time;
    this.triggerAttackAnim();

    const texture = this.isDominance ? 'magic-bolt-violet' : 'magic-bolt-pink';
    const spawnX = this.x + (this.flipX ? -18 : 18);
    const bolt = this.projectiles.get(spawnX, this.y - 3, texture) as Phaser.Physics.Arcade.Sprite | null;

    if (bolt) {
      bolt.setActive(true);
      bolt.setVisible(true);
      bolt.setTexture(texture);
      bolt.setScale(1.35);
      bolt.setDepth(11);
      if (this.scene.game.renderer.type === Phaser.WEBGL && bolt.preFX && bolt.preFX.list.length === 0) {
        bolt.preFX.addGlow(this.isDominance ? 0x8b5cf6 : 0xff79b7, 2, 0, false, 0.25, 8);
      }
      const body = bolt.body as Phaser.Physics.Arcade.Body;
      if (body) {
        body.enable = true;
        body.setAllowGravity(false);
        body.setSize(10, 10);
      }
      const speed = this.isDominance ? 300 : 235;
      bolt.setVelocityX(this.flipX ? -speed : speed);
      bolt.setVelocityY(0);

      this.scene.time.delayedCall(1500, () => {
        if (bolt.active) {
          this.projectiles.killAndHide(bolt);
          if (bolt.body) (bolt.body as Phaser.Physics.Arcade.Body).enable = false;
        }
      });
      return true;
    }
    return false;
  }

  public attackBasic(): Phaser.Geom.Rectangle | null {
    const time = this.scene.time.now;
    if (time < this.lastFired + 200) return null;
    this.lastFired = time;
    this.triggerAttackAnim();

    const dir = this.flipX ? -1 : 1;
    const hitX = this.x + dir * 22;
    const hitY = this.y - 4;

    // 16-bit crisp pixel crescent slash
    const slash = this.scene.add.graphics();
    slash.setDepth(12);
    slash.fillStyle(this.isDominance ? 0x8b5cf6 : 0xff79b7, 0.92);
    slash.fillRect(hitX - 6, hitY - 12, 12, 24);
    slash.fillStyle(0xfff4eb, 1);
    slash.fillRect(hitX + (dir * 3) - 2, hitY - 9, 4, 18);

    this.scene.time.delayedCall(120, () => slash.destroy());

    return new Phaser.Geom.Rectangle(hitX - 15, hitY - 16, 30, 32);
  }

  private triggerAttackAnim() {
    this.isAttacking = true;
    this.scene.time.delayedCall(180, () => {
      this.isAttacking = false;
    });
  }

  public updateAnimation() {
    const prefix = this.isDominance ? 'heroine-enraged' : 'heroine-normal';
    const body = this.body as Phaser.Physics.Arcade.Body;
    const onGround = body && (body.touching.down || body.blocked.down);

    if (this.isDodging) {
      this.play(`${prefix}-dodge`, true);
    } else if (this.isAttacking) {
      this.play(`${prefix}-attack`, true);
    } else if (!onGround) {
      this.play(`${prefix}-jump`, true);
    } else if (Math.abs(body?.velocity.x ?? 0) > 10) {
      this.play(`${prefix}-run`, true);
    } else {
      this.play(`${prefix}-idle`, true);
    }
  }

  public takeHitFlash() {
    if (this.isInvulnerable) return;
    this.isInvulnerable = true;
    this.setTint(0xff79b7);
    this.scene.tweens.add({
      targets: this,
      alpha: 0.4,
      duration: 80,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        if (!this.active) return;
        this.clearTint();
        this.setAlpha(1);
        this.isInvulnerable = false;
      },
    });
  }

  public canTakeDamage(): boolean {
    return !this.isInvulnerable;
  }

  public setDominanceMode(active: boolean) {
    this.isDominance = active;
    this.setTexture(active ? 'heroine-enraged-sheet' : 'heroine-normal-sheet', 0);
    this.setScale(active ? 1.8 : 1.65);
    this.moveSpeed = active ? 175 : 138;

    if (this.scene.game.renderer.type === Phaser.WEBGL && this.preFX) {
      if (this.auraFx) {
        this.preFX.remove(this.auraFx);
        this.auraFx = null;
      }
      if (active) {
        this.auraFx = this.preFX.addGlow(0x8b5cf6, 3, 0, false, 0.2, 10);
      }
    }
  }

  public isDominanceActive(): boolean {
    return this.isDominance;
  }
}
