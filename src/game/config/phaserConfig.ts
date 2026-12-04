import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { GremlinWoodsScene } from '../scenes/GremlinWoodsScene';

export const LOGICAL_WIDTH = 400;
export const LOGICAL_HEIGHT = 225;

export const createPhaserConfig = (parent: HTMLElement): Phaser.Types.Core.GameConfig => {
  return {
    type: Phaser.AUTO,
    parent,
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
    backgroundColor: '#101323',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 660 },
        debug: false,
      },
    },
    render: {
      antialias: false,
      pixelArt: true,
      roundPixels: true,
    },
    scene: [BootScene, GremlinWoodsScene],
  };
};
