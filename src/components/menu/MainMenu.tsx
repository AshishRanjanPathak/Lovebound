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
import { Volume2, VolumeX, Maximize2, Minimize2, Play, PlusCircle, Sliders, Gamepad2, Info, FileCheck } from 'lucide-react';

export const MainMenu: React.FC = () => {
  const { currentOverlay, openOverlay, closeOverlay, setView } = useUIStore();
  const { initializeSession } = useGameStore();
  const { settings, updateSetting } = useSettingsStore();

  const [hasSaves, setHasSaves] = useState(false);
  const [saveSlotMode, setSaveSlotMode] = useState<'select' | 'new-game'>('select');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(1); // Default to New Game if no save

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

  // Keyboard up/down/enter navigation like a classic 16-bit menu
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
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          let next = (prev + 1) % 5;
          if (next === 0 && !hasSaves) next = 1;
          return next;
        });
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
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
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none pixel-dither-bg text-love-cream">
      {/* 16-bit Stepped Forest Skyline Backdrop */}
      <div className="absolute inset-x-0 bottom-0 h-44 pointer-events-none z-0 opacity-60">
        <svg viewBox="0 0 320 72" preserveAspectRatio="none" className="w-full h-full" shapeRendering="crispEdges">
          <rect x="0" y="56" width="320" height="16" fill="#101323" />
          <polygon points="0,56 16,32 32,56" fill="#21162F" />
          <polygon points="24,56 44,24 64,56" fill="#1B122A" />
          <polygon points="56,56 76,34 96,56" fill="#21162F" />
          <polygon points="100,56 124,20 148,56" fill="#181026" />
          <polygon points="140,56 164,30 188,56" fill="#21162F" />
          <polygon points="180,56 208,18 236,56" fill="#1B122A" />
          <polygon points="230,56 254,32 278,56" fill="#21162F" />
          <polygon points="270,56 296,22 320,56" fill="#181026" />
          <rect x="0" y="54" width="320" height="2" fill="#55306F" />
        </svg>
      </div>

      {/* Header Bar */}
      <header className="relative z-20 flex items-center justify-between px-4 sm:px-8 py-4 border-b-2 border-love-secondaryPurple/40 bg-love-midnight/75">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 bg-love-pink animate-pulse-glow" />
          <span className="font-pixel-display text-[10px] sm:text-xs text-love-softPink uppercase">
            GREMLIN WOODS STAGE
          </span>
        </div>

        {/* Quick Utilities */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => openOverlay('asset-report')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 pixel-box text-[10px] font-pixel-ui text-love-gold hover:text-white"
            title="Inspect Asset Manifest &amp; Fallbacks"
          >
            <FileCheck className="w-3.5 h-3.5 text-love-gold" />
            <span className="hidden sm:inline">ASSETS</span>
          </button>

          <button
            onClick={toggleSound}
            className="p-2 pixel-box text-love-softPink hover:text-white"
            title={settings.audio.muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {settings.audio.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-love-gold" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 pixel-box text-love-softPink hover:text-white"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Center Stage: Title, Retro Command Box & Pixel Character Standby */}
      <main className="relative z-10 flex-1 flex flex-col lg:flex-row items-center justify-between px-6 sm:px-12 lg:px-20 py-4 max-w-6xl mx-auto w-full gap-6">
        {/* Left Side: Logo & 16-bit Menu Frame */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left max-w-md w-full">
          <div className="mb-6">
            <MissingAssetPlaceholder assetId="branding-logo-main" type="logo" className="w-full max-w-md" />
          </div>

          <div className="w-full max-w-xs p-3.5 pixel-box-pink space-y-2.5">
            <FantasyButton
              variant="primary"
              size="md"
              fullWidth
              selected={focusedIndex === 0}
              icon={<Play className="w-3.5 h-3.5 fill-current" />}
              disabled={!hasSaves}
              onMouseEnter={() => setFocusedIndex(0)}
              onClick={handleContinue}
            >
              Continue
            </FantasyButton>

            <FantasyButton
              variant="gold"
              size="md"
              fullWidth
              selected={focusedIndex === 1}
              icon={<PlusCircle className="w-3.5 h-3.5" />}
              onMouseEnter={() => setFocusedIndex(1)}
              onClick={handleNewGame}
            >
              New Game
            </FantasyButton>

            <FantasyButton
              variant="secondary"
              size="sm"
              fullWidth
              selected={focusedIndex === 2}
              icon={<Sliders className="w-3.5 h-3.5" />}
              onMouseEnter={() => setFocusedIndex(2)}
              onClick={() => openOverlay('settings')}
            >
              Settings
            </FantasyButton>

            <FantasyButton
              variant="secondary"
              size="sm"
              fullWidth
              selected={focusedIndex === 3}
              icon={<Gamepad2 className="w-3.5 h-3.5" />}
              onMouseEnter={() => setFocusedIndex(3)}
              onClick={() => openOverlay('controls')}
            >
              Controls
            </FantasyButton>

            <FantasyButton
              variant="secondary"
              size="sm"
              fullWidth
              selected={focusedIndex === 4}
              icon={<Info className="w-3.5 h-3.5" />}
              onMouseEnter={() => setFocusedIndex(4)}
              onClick={() => openOverlay('credits')}
            >
              Credits
            </FantasyButton>
          </div>
        </div>

        {/* Right Side: Pixel Heroine & Princess Companion Standby */}
        <div className="relative flex-1 w-full h-[260px] sm:h-[360px] lg:h-[440px] flex items-end justify-center lg:justify-end">
          <div className="absolute right-36 sm:right-52 lg:right-64 bottom-2 w-36 sm:w-48 h-[68%] z-10">
            <MissingAssetPlaceholder
              assetId="princess-menu-illustration"
              type="princess"
              className="w-full h-full"
            />
          </div>

          <div className="relative z-20 w-52 sm:w-72 lg:w-80 h-full flex items-end justify-center">
            <MissingAssetPlaceholder
              assetId="heroine-menu-illustration"
              type="heroine"
              className="w-full h-full"
            />
          </div>
        </div>
      </main>

      {/* Footer Bar */}
      <footer className="relative z-20 px-4 sm:px-8 py-3 border-t-2 border-love-secondaryPurple/40 bg-love-midnight/85 flex flex-col sm:flex-row items-center justify-between text-[10px] font-pixel-ui text-love-softPink/80 gap-2">
        <div className="flex items-center gap-3">
          <span>LOVEBOUND 16-BIT v0.2.0</span>
          <span className="hidden sm:inline">|</span>
          <span>480x270 PIXEL ENGINE</span>
        </div>

        <div>
          <span>&copy; 2026 LOVEBOUND GUILD &bull; ARROWS/ENTER TO SELECT</span>
        </div>
      </footer>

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
