import React, { useState, useEffect } from 'react';
import { gameEventBus } from '../../events/gameEventBus';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { audioService } from '../../services/audioService';
import { Sparkles, Shield, Zap, ArrowUp, Sword } from 'lucide-react';

export const VirtualControls: React.FC = () => {
  const { settings } = useSettingsStore();
  const { heroine, companion, consumeDominance } = useGameStore();
  const [activeDirection, setActiveDirection] = useState<'left' | 'right' | null>(null);
  const [showTouchPad, setShowTouchPad] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      setShowTouchPad(coarse || window.innerWidth < 900);
    };
    updateVisibility();
    window.addEventListener('resize', updateVisibility);
    return () => window.removeEventListener('resize', updateVisibility);
  }, []);

  if (!settings.controls.touchControlsEnabled || !showTouchPad) return null;

  const handleMoveStart = (dir: 'left' | 'right') => {
    setActiveDirection(dir);
    gameEventBus.emit('UI:MOVE_INPUT', { direction: dir });
  };

  const handleMoveEnd = () => {
    setActiveDirection(null);
    gameEventBus.emit('UI:MOVE_INPUT', { direction: 'stop' });
  };

  const handleJump = () => {
    gameEventBus.emit('UI:JUMP_INPUT', undefined);
  };

  const handleAttackBasic = () => {
    gameEventBus.emit('UI:ATTACK_BASIC_INPUT', undefined);
  };

  const handleAttackStaff = () => {
    gameEventBus.emit('UI:ATTACK_STAFF_INPUT', undefined);
  };

  const handleDodge = () => {
    gameEventBus.emit('UI:DODGE_INPUT', undefined);
  };

  const handleCompanion = () => {
    if (companion.abilityReady) {
      gameEventBus.emit('UI:COMPANION_ABILITY_INPUT', undefined);
    }
  };

  const handleDominance = () => {
    if (heroine.dominanceMeter >= 100) {
      audioService.playSound('dominance-burst');
      consumeDominance();
      gameEventBus.emit('UI:DOMINANCE_ULTIMATE_INPUT', undefined);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex justify-between items-end p-3 sm:p-6 select-none">
      {/* Left: 16-Bit Retro Cross D-Pad */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          onTouchStart={(e) => { e.preventDefault(); handleMoveStart('left'); }}
          onTouchEnd={handleMoveEnd}
          onMouseDown={() => handleMoveStart('left')}
          onMouseUp={handleMoveEnd}
          onMouseLeave={handleMoveEnd}
          className={`w-12 h-12 sm:w-14 sm:h-14 border-2 font-pixel-display text-sm flex items-center justify-center shadow-[3px_3px_0_#101323] active:translate-y-[2px] ${
            activeDirection === 'left'
              ? 'bg-love-pink text-love-midnight border-love-cream'
              : 'bg-love-midnight/85 text-love-cream border-love-pink/70'
          }`}
          aria-label="Move Left"
        >
          &larr;
        </button>

        <button
          onTouchStart={(e) => { e.preventDefault(); handleMoveStart('right'); }}
          onTouchEnd={handleMoveEnd}
          onMouseDown={() => handleMoveStart('right')}
          onMouseUp={handleMoveEnd}
          onMouseLeave={handleMoveEnd}
          className={`w-12 h-12 sm:w-14 sm:h-14 border-2 font-pixel-display text-sm flex items-center justify-center shadow-[3px_3px_0_#101323] active:translate-y-[2px] ${
            activeDirection === 'right'
              ? 'bg-love-pink text-love-midnight border-love-cream'
              : 'bg-love-midnight/85 text-love-cream border-love-pink/70'
          }`}
          aria-label="Move Right"
        >
          &rarr;
        </button>
      </div>

      {/* Right: SNES-Style Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={handleDominance}
            disabled={heroine.dominanceMeter < 100}
            className={`w-10 h-10 border-2 flex items-center justify-center shadow-[3px_3px_0_#101323] ${
              heroine.dominanceMeter >= 100
                ? 'bg-love-deepViolet border-love-violet text-white animate-pulse active:translate-y-[2px]'
                : 'bg-love-midnight/75 border-love-deepViolet/40 text-love-violet/40 cursor-not-allowed'
            }`}
            title="Q: Dominance Ultimate"
          >
            <Zap className="w-4 h-4 fill-current" />
          </button>

          <button
            onClick={handleCompanion}
            disabled={!companion.abilityReady}
            className={`w-10 h-10 border-2 flex items-center justify-center shadow-[3px_3px_0_#101323] ${
              companion.abilityReady
                ? 'bg-love-darkPurple border-love-gold text-love-gold active:translate-y-[2px]'
                : 'bg-love-midnight/75 border-love-secondaryPurple/40 text-love-gold/40 cursor-not-allowed'
            }`}
            title="E: Princess Blessing"
          >
            <Shield className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDodge}
            className="w-11 h-11 bg-love-midnight/85 border-2 border-love-softPink text-love-softPink flex items-center justify-center text-[9px] font-pixel-display shadow-[3px_3px_0_#101323] active:translate-y-[2px]"
            title="Shift: Dodge"
          >
            DASH
          </button>

          <button
            onClick={handleAttackBasic}
            className="w-11 h-11 bg-love-midnight/85 border-2 border-love-cream text-love-cream flex items-center justify-center shadow-[3px_3px_0_#101323] active:translate-y-[2px]"
            title="J: Melee Strike"
          >
            <Sword className="w-4 h-4" />
          </button>

          <button
            onClick={handleAttackStaff}
            className="w-12 h-12 bg-love-darkPurple border-2 border-love-pink text-love-pink flex items-center justify-center shadow-[3px_3px_0_#101323] active:translate-y-[2px]"
            title="K: Staff Magic"
          >
            <Sparkles className="w-5 h-5" />
          </button>

          <button
            onClick={handleJump}
            className="w-12 h-12 sm:w-14 sm:h-14 bg-love-pink border-2 border-love-cream text-love-midnight flex items-center justify-center shadow-[3px_3px_0_#101323] active:translate-y-[2px]"
            title="Space: Jump"
          >
            <ArrowUp className="w-6 h-6 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
};
