import React, { useState } from 'react';
import { useGameStore } from '../../stores/useGameStore';
import { useUIStore } from '../../stores/useUIStore';
import { FantasyButton } from '../common/FantasyButton';
import { gameEventBus } from '../../events/gameEventBus';
import { Play, RotateCcw, Backpack, Map, Sliders, Home, AlertTriangle, Heart, Shield, Clock } from 'lucide-react';

export const PauseMenu: React.FC = () => {
  const {
    currentTerritoryName,
    currentCheckpointName,
    chapterName,
    playtimeSeconds,
    heroine,
    companion,
    setPaused,
    saveCurrentProgress,
    resetSession,
  } = useGameStore();

  const { openOverlay, closeOverlay, setView } = useUIStore();

  const [confirmRestart, setConfirmRestart] = useState(false);
  const [confirmMainMenu, setConfirmMainMenu] = useState(false);

  const formatPlaytime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleResume = () => {
    setPaused(false);
    closeOverlay();
  };

  const handleRestartCheckpoint = () => {
    gameEventBus.emit('UI:RESTART_CHECKPOINT', undefined);
    setConfirmRestart(false);
    handleResume();
  };

  const handleExitToMainMenu = async () => {
    await saveCurrentProgress();
    resetSession();
    setView('main-menu');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-love-midnight/90 select-none"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="relative w-full max-w-2xl pixel-box-pink p-6 sm:p-7 overflow-hidden">
        <div className="text-center mb-5">
          <h2 className="font-pixel-display text-xl sm:text-2xl text-love-cream drop-shadow-[3px_3px_0_#5125A8]">
            GAME PAUSED
          </h2>
          <p className="font-pixel-ui text-[11px] text-love-gold uppercase tracking-widest mt-1">
            16-BIT CHRONICLE SUSPENDED
          </p>
        </div>

        {/* Status Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 pixel-box mb-5 text-xs">
          <div className="space-y-1.5">
            <p className="font-pixel-display text-[10px] text-love-gold">{currentTerritoryName.toUpperCase()}</p>
            <p className="text-love-cream truncate">{currentCheckpointName}</p>
            <p className="text-love-softPink/75 text-[10px]">{chapterName}</p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-love-cream">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-love-softPink" />
                <span>TIME</span>
              </span>
              <span className="font-pixel-display text-[10px] text-love-gold">{formatPlaytime(playtimeSeconds)}</span>
            </div>

            <div className="flex items-center justify-between text-love-cream">
              <span className="flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-love-pink" />
                <span>HP</span>
              </span>
              <span className="font-pixel-display text-[10px] text-love-pink">{heroine.hp}/{heroine.maxHp}</span>
            </div>

            <div className="flex items-center justify-between text-love-cream">
              <span className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-love-gold" />
                <span>ELINORE</span>
              </span>
              <span className="font-pixel-display text-[10px] text-love-gold">
                {companion.abilityReady ? 'READY' : 'WAIT'}
              </span>
            </div>
          </div>
        </div>

        {confirmRestart && (
          <div className="p-3.5 mb-4 bg-red-950 border-2 border-red-400 text-red-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-300 shrink-0" />
              <p className="text-xs">Restart from the last activated shrine checkpoint?</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FantasyButton size="sm" variant="secondary" onClick={() => setConfirmRestart(false)}>
                Cancel
              </FantasyButton>
              <FantasyButton size="sm" variant="danger" onClick={handleRestartCheckpoint}>
                Restart
              </FantasyButton>
            </div>
          </div>
        )}

        {confirmMainMenu && (
          <div className="p-3.5 mb-4 pixel-box-gold text-love-cream flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-love-gold shrink-0" />
              <p className="text-xs">Save progress and return to the title screen?</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FantasyButton size="sm" variant="secondary" onClick={() => setConfirmMainMenu(false)}>
                Stay
              </FantasyButton>
              <FantasyButton size="sm" variant="primary" onClick={handleExitToMainMenu}>
                Save &amp; Exit
              </FantasyButton>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FantasyButton
            variant="primary"
            size="md"
            fullWidth
            icon={<Play className="w-3.5 h-3.5 fill-current" />}
            onClick={handleResume}
          >
            Resume (ESC)
          </FantasyButton>

          <FantasyButton
            variant="secondary"
            size="md"
            fullWidth
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setConfirmRestart(true)}
          >
            Restart Shrine
          </FantasyButton>

          <FantasyButton
            variant="secondary"
            size="md"
            fullWidth
            icon={<Backpack className="w-3.5 h-3.5" />}
            onClick={() => openOverlay('inventory')}
          >
            Inventory
          </FantasyButton>

          <FantasyButton
            variant="secondary"
            size="md"
            fullWidth
            icon={<Map className="w-3.5 h-3.5" />}
            onClick={() => openOverlay('map')}
          >
            World Map
          </FantasyButton>

          <FantasyButton
            variant="secondary"
            size="md"
            fullWidth
            icon={<Sliders className="w-3.5 h-3.5" />}
            onClick={() => openOverlay('settings')}
          >
            Settings
          </FantasyButton>

          <FantasyButton
            variant="gold"
            size="md"
            fullWidth
            icon={<Home className="w-3.5 h-3.5" />}
            onClick={() => setConfirmMainMenu(true)}
          >
            Main Menu
          </FantasyButton>
        </div>
      </div>
    </div>
  );
};
