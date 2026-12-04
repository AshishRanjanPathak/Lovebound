import React, { useEffect, useRef, useState } from 'react';
import nipplejs from 'nipplejs';
import { gameEventBus } from '../../events/gameEventBus';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { audioService } from '../../services/audioService';
import { Sparkles, Shield, Zap, ArrowUp, Sword } from 'lucide-react';

export const VirtualControls: React.FC = () => {
  const { settings } = useSettingsStore();
  const { heroine, companion, consumeDominance } = useGameStore();
  const [showTouchPad, setShowTouchPad] = useState(false);
  const joystickZoneRef = useRef<HTMLDivElement>(null);
  const lastDirRef = useRef<'left' | 'right' | 'stop'>('stop');

  useEffect(() => {
    const updateVisibility = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      setShowTouchPad(coarse || window.innerWidth < 900);
    };
    updateVisibility();
    window.addEventListener('resize', updateVisibility);
    return () => window.removeEventListener('resize', updateVisibility);
  }, []);

  useEffect(() => {
    const zone = joystickZoneRef.current;
    if (!showTouchPad || !settings.controls.touchControlsEnabled || !zone) {
      return;
    }

    const manager = nipplejs.create({
      zone,
      mode: 'static',
      position: { left: '54px', bottom: '50px' },
      size: 82,
      threshold: 0.14,
      color: {
        front: '#ff79b7',
        back: 'rgba(16, 19, 35, 0.5)',
      },
      restOpacity: 0.65,
      lockX: false,
    });

    const emitMove = (dir: 'left' | 'right' | 'stop') => {
      if (lastDirRef.current !== dir) {
        lastDirRef.current = dir;
        gameEventBus.emit('UI:MOVE_INPUT', { direction: dir });
      }
    };

    manager.on('move', (evt) => {
      const vx = evt.data.vector?.x ?? 0;
      if (Math.abs(vx) < 0.2) {
        emitMove('stop');
      } else {
        emitMove(vx < 0 ? 'left' : 'right');
      }
    });

    manager.on('end', () => {
      emitMove('stop');
    });

    return () => {
      emitMove('stop');
      manager.destroy();
    };
  }, [showTouchPad, settings.controls.touchControlsEnabled]);

  if (!settings.controls.touchControlsEnabled || !showTouchPad) return null;

  const triggerAction = (e: React.PointerEvent, action: () => void) => {
    e.preventDefault();
    e.stopPropagation();
    action();
  };

  const handleJump = () => gameEventBus.emit('UI:JUMP_INPUT', undefined);
  const handleAttackBasic = () => gameEventBus.emit('UI:ATTACK_BASIC_INPUT', undefined);
  const handleAttackStaff = () => gameEventBus.emit('UI:ATTACK_STAFF_INPUT', undefined);
  const handleDodge = () => gameEventBus.emit('UI:DODGE_INPUT', undefined);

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
    <div
      className="absolute inset-0 pointer-events-none z-20 flex justify-between items-end pt-2 select-none touch-none"
      style={{
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Left: Semi-transparent NippleJS Analog Joystick */}
      <div
        ref={joystickZoneRef}
        className="pointer-events-auto relative w-32 h-28 shrink-0"
        aria-label="Movement Analog Stick"
      />

      {/* Right: Compact Circular Translucent Arcade Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5 pb-1 pr-1">
        {/* Utility Row: Ultimate, Shield, Dash */}
        <div className="flex items-center gap-1.5 pr-1">
          <button
            type="button"
            onPointerDown={(e) => triggerAction(e, handleDominance)}
            disabled={heroine.dominanceMeter < 100}
            className={`w-8 h-8 rounded-full border flex items-center justify-center backdrop-blur-[2px] transition-transform ${
              heroine.dominanceMeter >= 100
                ? 'bg-love-deepViolet/85 border-love-violet text-white animate-pulse active:scale-90'
                : 'bg-love-midnight/50 border-love-deepViolet/40 text-love-violet/40 cursor-not-allowed'
            }`}
            title="Q: Dominance Ultimate"
            aria-label="Dominance Ultimate"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => triggerAction(e, handleCompanion)}
            disabled={!companion.abilityReady}
            className={`w-8 h-8 rounded-full border flex items-center justify-center backdrop-blur-[2px] transition-transform ${
              companion.abilityReady
                ? 'bg-love-darkPurple/80 border-love-gold/90 text-love-gold active:scale-90'
                : 'bg-love-midnight/50 border-love-secondaryPurple/40 text-love-gold/35 cursor-not-allowed'
            }`}
            title="E: Princess Blessing"
            aria-label="Princess Blessing"
          >
            <Shield className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => triggerAction(e, handleDodge)}
            className="w-9 h-9 rounded-full bg-love-midnight/65 border border-love-softPink/80 text-love-softPink flex items-center justify-center font-pixel-display text-[6px] backdrop-blur-[2px] active:scale-90"
            title="Shift: Dodge"
            aria-label="Dodge Dash"
          >
            DASH
          </button>
        </div>

        {/* Primary Action Row: Melee, Staff, Jump */}
        <div className="flex items-end gap-2">
          <button
            type="button"
            onPointerDown={(e) => triggerAction(e, handleAttackBasic)}
            className="w-10 h-10 rounded-full bg-love-midnight/65 border-2 border-love-cream/85 text-love-cream flex items-center justify-center backdrop-blur-[2px] active:scale-90"
            title="J: Melee Strike"
            aria-label="Melee Strike"
          >
            <Sword className="w-4 h-4" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => triggerAction(e, handleAttackStaff)}
            className="w-10 h-10 rounded-full bg-love-darkPurple/75 border-2 border-love-pink/90 text-love-pink flex items-center justify-center backdrop-blur-[2px] active:scale-90"
            title="K: Staff Magic"
            aria-label="Staff Magic"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => triggerAction(e, handleJump)}
            className="w-12 h-12 rounded-full bg-love-pink/80 border-2 border-love-cream text-love-midnight flex items-center justify-center shadow-[0_2px_10px_rgba(255,121,183,0.45)] backdrop-blur-[2px] active:scale-90"
            title="Space: Jump"
            aria-label="Jump"
          >
            <ArrowUp className="w-5 h-5 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
};
