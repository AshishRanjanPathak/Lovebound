import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { createPhaserConfig } from './config/phaserConfig';
import { useGameStore } from '../stores/useGameStore';
import { useUIStore } from '../stores/useUIStore';
import { GameHUD } from '../components/hud/GameHUD';
import { PauseMenu } from '../components/overlays/PauseMenu';
import { InventoryModal } from '../components/overlays/InventoryModal';
import { MapModal } from '../components/overlays/MapModal';
import { SettingsModal } from '../components/menu/SettingsModal';
import { DialogueOverlay } from '../components/overlays/DialogueOverlay';
import { GameOverModal } from '../components/overlays/GameOverModal';
import { MissionCompleteModal } from '../components/overlays/MissionCompleteModal';
import { RotateCw } from 'lucide-react';

export const PhaserGame: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const { currentOverlay, openOverlay, closeOverlay } = useUIStore();
  const { isPaused, setPaused, incrementPlaytime } = useGameStore();

  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  // Playtime counter
  useEffect(() => {
    const timer = setInterval(() => {
      incrementPlaytime();
    }, 1000);
    return () => clearInterval(timer);
  }, [incrementPlaytime]);

  // Orientation warning on narrow portrait viewports
  useEffect(() => {
    const checkOrientation = () => {
      const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth < 850;
      setIsPortraitMobile(isPortrait);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  // Auto-pause on tab hide / window blur
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !isPaused) {
        setPaused(true);
        openOverlay('pause');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isPaused, openOverlay, setPaused]);

  // Mount Phaser 16-bit engine
  useEffect(() => {
    if (!containerRef.current) return;

    if (!gameRef.current) {
      const config = createPhaserConfig(containerRef.current);
      gameRef.current = new Phaser.Game(config);
    }

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#0a0c17]">
      {/* Phaser 480x270 Pixel-Art Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center overflow-hidden"
      />

      {/* React 16-Bit HUD Overlay */}
      <GameHUD />

      {/* Mobile Landscape Advisory Banner */}
      {isPortraitMobile && (
        <div className="fixed top-4 left-4 right-4 z-50 p-3 pixel-box-gold text-love-cream text-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <RotateCw className="w-5 h-5 text-love-gold animate-spin" />
            <div>
              <p className="font-pixel-display text-[10px] text-love-gold">ROTATE TO LANDSCAPE</p>
              <p className="text-xs font-pixel-body text-love-softPink">Best played in 16:9 widescreen</p>
            </div>
          </div>
          <button
            onClick={() => setIsPortraitMobile(false)}
            className="px-2 py-1 text-[10px] font-pixel-ui bg-love-midnight border border-love-cream text-love-cream"
          >
            OK
          </button>
        </div>
      )}

      {/* Overlays */}
      {currentOverlay === 'pause' && <PauseMenu />}
      <InventoryModal isOpen={currentOverlay === 'inventory'} onClose={closeOverlay} />
      <MapModal isOpen={currentOverlay === 'map'} onClose={closeOverlay} />
      <SettingsModal isOpen={currentOverlay === 'settings'} onClose={closeOverlay} />
      <DialogueOverlay />
      <GameOverModal isOpen={currentOverlay === 'game-over'} />
      <MissionCompleteModal isOpen={currentOverlay === 'mission-complete'} />
    </div>
  );
};
