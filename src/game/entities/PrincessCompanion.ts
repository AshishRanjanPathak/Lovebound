import Phaser from 'phaser';

export class PrincessCompanion extends Phaser.GameObjects.Sprite {
  private target: Phaser.GameObjects.Sprite;
  private shieldGraphics: Phaser.GameObjects.Graphics | null = null;
  private isShieldActive = false;

  constructor(scene: Phaser.Scene, x: number, y: number, target: Phaser.GameObjects.Sprite) {
    super(scene, x, y, 'princess-sheet', 0);
    scene.add.existing(this);
    this.target = target;
    this.setScale(1.45);
    this.setDepth(9);
    this.play('princess-float');
  }

  public update(time: number, _delta: number) {
    if (!this.target || !this.target.active) return;

    const targetX = this.target.x + (this.target.flipX ? 28 : -28);
    const targetY = this.target.y - 16 + Math.round(Math.sin(time * 0.005) * 4);

    this.x = Phaser.Math.Linear(this.x, targetX, 0.09);
    this.y = Phaser.Math.Linear(this.y, targetY, 0.09);
    this.setFlipX(this.target.flipX);

    if (this.isShieldActive && this.shieldGraphics) {
      this.shieldGraphics.clear();
      const px = Math.round(this.target.x);
      const py = Math.round(this.target.y);
      // 16-bit pixel octagon-like starlight shield around enlarged Heroine
      this.shieldGraphics.lineStyle(2, 0xe9c77b, 0.9);
      this.shieldGraphics.strokeRect(px - 22, py - 24, 44, 48);
      this.shieldGraphics.lineStyle(1, 0xff79b7, 0.75);
      this.shieldGraphics.strokeRect(px - 25, py - 27, 50, 54);
    }
  }

  public activateBlessing() {
    this.isShieldActive = true;
    if (!this.shieldGraphics) {
      this.shieldGraphics = this.scene.add.graphics();
      this.shieldGraphics.setDepth(13);
    }

    this.scene.time.delayedCall(4000, () => {
      this.isShieldActive = false;
      if (this.shieldGraphics) {
        this.shieldGraphics.clear();
      }
    });
  }

  public hasShield(): boolean {
    return this.isShieldActive;
  }
}
