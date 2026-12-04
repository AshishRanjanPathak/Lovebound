import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/useUIStore';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { saveService } from '../../services/saveService';
import { FantasyButton } from '../common/FantasyButton';
import { MissingAssetPlaceholder } from '../common/MissingAssetPlaceholder';
import { SaveSlotModal } from './SaveSlotModal';
import { SettingsModal } from './SettingsModal';
import { ControlsModal } from './ControlsModal';
import { CreditsModal } from './CreditsModal';
import { AssetReportModal } from './AssetReportModal';
import { Volume2, VolumeX, Maximize2, Minimize2, Play, PlusCircle, Sliders, Gamepad2, Info, FileCheck, Lock } from 'lucide-react';

export const MainMenu: React.FC = () => {
  const { currentOverlay, openOverlay, closeOverlay, setView } = useUIStore();
  const { initializeSession } = useGameStore();
  const { settings, updateSetting } = useSettingsStore();

  const [hasSaves, setHasSaves] = useState(false);
  const [saveSlotMode, setSaveSlotMode] = useState<'select' | 'new-game'>('select');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(1);

  useEffect(() => {
    saveService.hasAnySave().then((exists) => {
      setHasSaves(exists);
      setFocusedIndex(exists ? 0 : 1);
    });

    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [currentOverlay]);

  const handleContinue = async () => {
    const latestSlot = await saveService.getLatestSaveSlot();
    if (latestSlot !== null) {
      const data = await saveService.getSave(latestSlot);
      if (data) {
        initializeSession(latestSlot, data);
        setView('gameplay');
      }
    } else {
      setSaveSlotMode('select');
      openOverlay('save-selection');
    }
  };

  const handleNewGame = () => {
    setSaveSlotMode('new-game');
    openOverlay('save-selection');
  };

  // Keyboard navigation across primary + secondary buttons
  useEffect(() => {
    if (currentOverlay !== null) return;

    const actions = [
      () => { if (hasSaves) handleContinue(); },
      handleNewGame,
      () => openOverlay('settings'),
      () => openOverlay('controls'),
      () => openOverlay('credits'),
    ];

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          let next = (prev + 1) % 5;
          if (next === 0 && !hasSaves) next = 1;
          return next;
        });
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          let next = (prev + 4) % 5;
          if (next === 0 && !hasSaves) next = 4;
          return next;
        });
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        actions[focusedIndex]?.();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentOverlay, focusedIndex, hasSaves]);

  const toggleSound = () => {
    updateSetting('audio', { muted: !settings.audio.muted });
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none bg-love-midnight text-love-cream">
      {/* Full-Bleed Animated 16-Bit SNES Twilight Village & Gremlin Woods Diorama */}
      <div className="absolute inset-0 z-0">
        <MissingAssetPlaceholder
          assetId="branding-bg-main-menu"
          type="background"
          className="w-full h-full"
        />
        {/* Subtle depth vignette so centered logo & arcade buttons pop cleanly */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65 pointer-events-none" />
      </div>

      {/* Top Minimal Corner HUD (Party Portraits Crest + Utilities) */}
      <header className="relative z-20 flex items-center justify-between px-4 sm:px-6 pt-3.5 sm:pt-4">
        {/* Heroine & Princess Party Medallion */}
        <div className="flex items-center gap-2 px-2.5 py-1.5 bg-love-midnight/80 border border-love-gold/50 shadow-[0_3px_12px_rgba(0,0,0,0.65)]">
          <div className="flex -space-x-1.5">
            <div className="w-8 h-8 border-2 border-love-pink bg-love-midnight overflow-hidden">
              <MissingAssetPlaceholder assetId="heroine-portrait-normal" type="portrait" className="w-full h-full" />
            </div>
            <div className="w-8 h-8 border-2 border-love-gold bg-love-darkPurple overflow-hidden">
              <MissingAssetPlaceholder assetId="princess-portrait" type="portrait" className="w-full h-full" />
            </div>
          </div>
          <div className="hidden sm:flex flex-col leading-tight pr-1">
            <span className="font-pixel-display text-[8px] text-love-gold tracking-wider">ASTRAEA &amp; ELINORE</span>
            <span className="font-sans text-[10px] font-semibold text-love-softPink/90">Gremlin Woods Edition</span>
          </div>
        </div>

        {/* Right Quick Icons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => openOverlay('asset-report')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-love-midnight/85 border border-love-gold/50 text-[10px] font-pixel-ui text-love-gold hover:border-love-gold hover:text-white transition-colors"
            title="Inspect Asset Manifest &amp; Status"
          >
            <FileCheck className="w-3.5 h-3.5 text-love-gold" />
            <span className="hidden sm:inline">ASSETS</span>
          </button>

          <button
            onClick={toggleSound}
            className="p-2 bg-love-midnight/85 border border-love-cream/40 text-love-softPink hover:text-white hover:border-love-pink transition-colors"
            title={settings.audio.muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {settings.audio.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-love-gold" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 bg-love-midnight/85 border border-love-cream/40 text-love-softPink hover:text-white hover:border-love-pink transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Center Stage: Mustache-Protocol Style Centered Arcade Diorama */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-12 sm:pb-14">
        {/* Eyebrow Credit */}
        <p className="font-sans text-xs sm:text-sm font-semibold tracking-widest uppercase text-love-cream/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] mb-1">
          A 16-Bit Magical Action Adventure
        </p>

        {/* Centered 3D Extruded SNES Pixel Title Logo */}
        <div className="w-full max-w-[460px] sm:max-w-[580px] lg:max-w-[640px] max-h-[34vh] flex items-center justify-center animate-float-slow drop-shadow-[0_10px_28px_rgba(16,19,35,0.92)]">
          <MissingAssetPlaceholder
            assetId="branding-logo-main"
            type="logo"
            className="w-full h-full max-h-[32vh]"
          />
        </div>

        {/* Centered Arcade Action Stack */}
        <div className="mt-4 sm:mt-6 w-full max-w-sm flex flex-col items-center gap-2.5">
          {/* Primary Wide Arcade CTA (New Game) */}
          <div className="relative w-full">
            <div className="hidden sm:block absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 border-2 border-love-gold bg-love-midnight shadow-[0_3px_10px_rgba(0,0,0,0.85)] pointer-events-none">
              <MissingAssetPlaceholder assetId="heroine-portrait-normal" type="portrait" className="w-full h-full" />
            </div>
            <button
              type="button"
              onMouseEnter={() => setFocusedIndex(1)}
              onClick={handleNewGame}
              className={`w-full py-3 sm:py-3.5 px-6 arcade-cta font-pixel-display text-xs sm:text-sm tracking-[0.14em] text-white uppercase flex items-center justify-center gap-2.5 cursor-pointer transition-transform ${
                focusedIndex === 1 ? 'ring-2 ring-love-gold' : ''
              }`}
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>New Game</span>
            </button>
          </div>

          {/* Compact Secondary Row (Continue / Settings / Controls / Credits) */}
          <div className="w-full flex items-center gap-2">
            <FantasyButton
              variant="secondary"
              size="sm"
              className="flex-1 bg-love-midnight/85"
              selected={focusedIndex === 0}
              icon={hasSaves ? <Play className="w-3.5 h-3.5 fill-current text-love-gold" /> : <Lock className="w-3.5 h-3.5" />}
              disabled={!hasSaves}
              onMouseEnter={() => setFocusedIndex(0)}
              onClick={handleContinue}
            >
              Continue
            </FantasyButton>

            <button
              type="button"
              onMouseEnter={() => setFocusedIndex(2)}
              onClick={() => openOverlay('settings')}
              aria-label="Settings"
              title="Settings"
              className={`px-3 py-2 bg-love-midnight/85 border-2 border-love-cream/60 text-love-cream hover:border-love-pink hover:text-love-pink shadow-[3px_3px_0_#101323] flex items-center justify-center cursor-pointer ${
                focusedIndex === 2 ? 'ring-2 ring-love-gold border-love-gold text-love-gold' : ''
              }`}
            >
              <Sliders className="w-4 h-4" />
            </button>

            <button
              type="button"
              onMouseEnter={() => setFocusedIndex(3)}
              onClick={() => openOverlay('controls')}
              aria-label="Controls"
              title="Controls"
              className={`px-3 py-2 bg-love-midnight/85 border-2 border-love-cream/60 text-love-cream hover:border-love-pink hover:text-love-pink shadow-[3px_3px_0_#101323] flex items-center justify-center cursor-pointer ${
                focusedIndex === 3 ? 'ring-2 ring-love-gold border-love-gold text-love-gold' : ''
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onMouseEnter={() => setFocusedIndex(4)}
              onClick={() => openOverlay('credits')}
              aria-label="Credits"
              title="Credits"
              className={`px-3 py-2 bg-love-midnight/85 border-2 border-love-cream/60 text-love-cream hover:border-love-pink hover:text-love-pink shadow-[3px_3px_0_#101323] flex items-center justify-center cursor-pointer ${
                focusedIndex === 4 ? 'ring-2 ring-love-gold border-love-gold text-love-gold' : ''
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      {/* Subtle Corner Version / Copyright (leaves center free for keybindings bar) */}
      <div className="relative z-20 px-4 pb-2 flex items-center justify-between text-[9px] font-sans text-love-cream/60 pointer-events-none">
        <span>LOVEBOUND v0.2.0 &bull; SNES 16-BIT</span>
        <span className="hidden lg:inline">&copy; 2026 LOVEBOUND GUILD</span>
      </div>

      {/* Active Modals */}
      <SaveSlotModal
        isOpen={currentOverlay === 'save-selection'}
        onClose={closeOverlay}
        mode={saveSlotMode}
      />
      <SettingsModal isOpen={currentOverlay === 'settings'} onClose={closeOverlay} />
      <ControlsModal isOpen={currentOverlay === 'controls'} onClose={closeOverlay} />
      <CreditsModal isOpen={currentOverlay === 'credits'} onClose={closeOverlay} />
      <AssetReportModal isOpen={currentOverlay === 'asset-report'} onClose={closeOverlay} />
    </div>
  );
};
