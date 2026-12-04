import Phaser from 'phaser';
import availableSheets from '../../assets/availableSheets.json';
import { registerRetroPixelTextures, registerRetroAnimations } from '../art/pixelSprites';

interface SheetEntry {
  path: string;
  frameWidth: number;
  frameHeight: number;
  endFrame?: number;
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    this.load.image('gremlin-woods-bg', '/assets/environments/gremlin-woods-bg.webp');
    this.load.image('enchanted-district-bg', '/assets/environments/enchanted-district-bg.webp');
    this.load.image('greedlands-bg', '/assets/environments/greedlands-bg.webp');

    const sheets = availableSheets as Record<string, SheetEntry>;
    for (const [key, entry] of Object.entries(sheets)) {
      this.load.spritesheet(key, entry.path, {
        frameWidth: entry.frameWidth,
        frameHeight: entry.frameHeight,
      });
    }

    // Wait for real PNG spritesheets before filling any missing fallback sheets in create()
  }

  create() {
    registerRetroPixelTextures(this);
    registerRetroAnimations(this);
    this.scene.start('GremlinWoodsScene');
  }
}
