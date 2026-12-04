import Phaser from 'phaser';
import { registerRetroPixelTextures, registerRetroAnimations } from '../art/pixelSprites';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    this.load.image('gremlin-woods-bg', '/assets/environments/gremlin-woods-bg.webp');
    registerRetroPixelTextures(this);
  }

  create() {
    registerRetroAnimations(this);
    this.scene.start('GremlinWoodsScene');
  }
}
