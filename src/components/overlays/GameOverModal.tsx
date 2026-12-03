import React, { useState } from 'react';
import { FantasyButton } from '../common/FantasyButton';
import { useGameStore } from '../../stores/useGameStore';
import { useUIStore } from '../../stores/useUIStore';
import { gameEventBus } from '../../events/gameEventBus';
import { RotateCcw, Home, HeartCrack } from 'lucide-react';

interface GameOverModalProps {
  isOpen: boolean;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ isOpen }) => {
  const { currentCheckpointName, resetSession, saveCurrentProgress, setPaused } = useGameStore();
  const { closeOverlay, setView } = useUIStore();
  const [confirmHome, setConfirmHome] = useState(false);

  if (!isOpen) return null;

  const handleRestart = () => {
    setPaused(false);
    gameEventBus.emit('UI:RESTART_CHECKPOINT', undefined);
    closeOverlay();
  };

  const handleReturnHome = async () => {
    await saveCurrentProgress();
    resetSession();
    setView('main-menu');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 select-none">
      <div className="relative w-full max-w-lg bg-[#1a0b12] border-4 border-red-500 shadow-[6px_6px_0_#000] p-6 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 mx-auto bg-red-950 border-2 border-red-400 flex items-center justify-center">
          <HeartCrack className="w-7 h-7 text-red-400 animate-pulse" />
        </div>

        <div>
          <h2 className="font-pixel-display text-2xl text-red-400 drop-shadow-[3px_3px_0_#000]">
            GAME OVER
          </h2>
          <p className="font-pixel-ui text-xs text-red-200 uppercase mt-2">
            THE BOND WAS SHATTERED...
          </p>
        </div>

        <div className="p-3 bg-love-midnight border-2 border-red-800 text-xs text-red-200">
          SHRINE: <strong className="text-white">{currentCheckpointName}</strong>
        </div>

        {confirmHome ? (
          <div className="p-3 bg-red-950 border-2 border-red-400 text-xs space-y-3">
            <p className="text-red-100">Return to title screen? Progress up to the last shrine is saved.</p>
            <div className="flex justify-center gap-3">
              <FantasyButton size="sm" variant="secondary" onClick={() => setConfirmHome(false)}>
                Cancel
              </FantasyButton>
              <FantasyButton size="sm" variant="danger" onClick={handleReturnHome}>
                Quit to Title
              </FantasyButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <FantasyButton
              variant="primary"
              size="md"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={handleRestart}
            >
              RETRY SHRINE
            </FantasyButton>

            <FantasyButton
              variant="secondary"
              size="md"
              icon={<Home className="w-4 h-4" />}
              onClick={() => setConfirmHome(true)}
            >
              TITLE SCREEN
            </FantasyButton>
          </div>
        )}
      </div>
    </div>
  );
};
