import Phaser from 'phaser';

export class Heroine extends Phaser.Physics.Arcade.Sprite {
  private moveSpeed = 195;
  private jumpPower = -375;
  private isDodging = false;
  private isAttacking = false;
  private isDominance = false;
  private isInvulnerable = false;
  private wasOnGround = true;
  private lastFired = 0;
  private projectiles: Phaser.Physics.Arcade.Group;
  private auraFx: Phaser.FX.Glow | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, projectiles: Phaser.Physics.Arcade.Group) {
    super(scene, x, y, 'heroine-normal-sheet', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.projectiles = projectiles;

    this.setScale(1);
    this.setCollideWorldBounds(true);
    this.syncBodyToFrame();
    this.setDepth(10);
    this.play('heroine-normal-idle');
  }

  private syncBodyToFrame() {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body) return;
    const fw = this.width || 72;
    const fh = this.height || 72;
    body.setSize(Math.round(fw * 0.36), Math.round(fh * 0.72));
    body.setOffset(Math.round(fw * 0.32), Math.round(fh * 0.25));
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
      this.scene.tweens.add({
        targets: this,
        scaleX: this.baseScale() * 0.9,
        scaleY: this.baseScale() * 1.12,
        duration: 90,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      return true;
    }
    return false;
  }

  public dodge(): boolean {
    if (this.isDodging) return false;
    this.isDodging = true;
    this.isInvulnerable = true;
    const direction = this.flipX ? -1 : 1;
    this.setVelocityX(direction * 360);
    this.setAlpha(0.72);

    const ghost = this.scene.add.sprite(
      this.x,
      this.y,
      this.isDominance ? 'heroine-enraged-sheet' : 'heroine-normal-sheet',
      Math.min(10, (this.texture.frameTotal ?? 2) - 2)
    );
    ghost.setScale(this.scaleX, this.scaleY);
    ghost.setFlipX(this.flipX);
    ghost.setAlpha(0.45);
    ghost.setTint(this.isDominance ? 0x8b5cf6 : 0xff79b7);
    ghost.setDepth(9);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 210,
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
    const spawnX = this.x + (this.flipX ? -26 : 26);
    const bolt = this.projectiles.get(spawnX, this.y - 4, texture) as Phaser.Physics.Arcade.Sprite | null;

    if (bolt) {
      bolt.setActive(true);
      bolt.setVisible(true);
      bolt.setTexture(texture);
      bolt.setScale(1);
      bolt.setDepth(11);
      if (this.scene.game.renderer.type === Phaser.WEBGL && bolt.preFX && bolt.preFX.list.length === 0) {
        bolt.preFX.addGlow(this.isDominance ? 0x8b5cf6 : 0xff79b7, 2.2, 0, false, 0.25, 8);
      }
      const body = bolt.body as Phaser.Physics.Arcade.Body;
      if (body) {
        body.enable = true;
        body.setAllowGravity(false);
        body.setSize(14, 14);
      }
      const speed = this.isDominance ? 420 : 340;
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
    const hitX = this.x + dir * 34;
    const hitY = this.y - 4;

    const slashTex = this.isDominance ? 'magic-slash-violet' : 'magic-slash-pink';
    const slash = this.scene.add.sprite(hitX, hitY, slashTex);
    slash.setFlipX(this.flipX);
    slash.setScale(0.8);
    slash.setDepth(12);
    this.scene.tweens.add({
      targets: slash,
      scaleX: 1.15,
      scaleY: 1.15,
      alpha: 0,
      duration: 140,
      ease: 'Cubic.easeOut',
      onComplete: () => slash.destroy(),
    });

    return new Phaser.Geom.Rectangle(hitX - 24, hitY - 26, 48, 52);
  }

  private triggerAttackAnim() {
    this.isAttacking = true;
    this.scene.time.delayedCall(180, () => {
      this.isAttacking = false;
    });
  }

  private baseScale(): number {
    return this.isDominance ? 1.06 : 1;
  }

  public updateAnimation() {
    const prefix = this.isDominance ? 'heroine-enraged' : 'heroine-normal';
    const body = this.body as Phaser.Physics.Arcade.Body;
    const onGround = Boolean(body && (body.touching.down || body.blocked.down));

    // Landing squash-and-stretch feedback
    if (!this.wasOnGround && onGround) {
      const s = this.baseScale();
      this.setScale(s * 1.12, s * 0.88);
      this.scene.tweens.add({
        targets: this,
        scaleX: s,
        scaleY: s,
        duration: 110,
        ease: 'Quad.easeOut',
      });
    }
    this.wasOnGround = onGround;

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
    const s = this.baseScale();
    this.setScale(s);
    this.syncBodyToFrame();
    this.moveSpeed = active ? 245 : 195;

    if (this.scene.game.renderer.type === Phaser.WEBGL && this.preFX) {
      if (this.auraFx) {
        this.preFX.remove(this.auraFx);
        this.auraFx = null;
      }
      if (active) {
        this.auraFx = this.preFX.addGlow(0x8b5cf6, 2.5, 0, false, 0.2, 10);
      }
    }
  }

  public isDominanceActive(): boolean {
    return this.isDominance;
  }
}
