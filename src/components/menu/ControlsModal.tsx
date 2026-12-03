import React, { useState } from 'react';
import { ModalWrapper } from '../common/ModalWrapper';
import { Keyboard, Smartphone, Sparkles, Heart } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface ControlsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ControlsModal: React.FC<ControlsModalProps> = ({ isOpen, onClose }) => {
  const [platform, setPlatform] = useState<'desktop' | 'mobile'>('desktop');
  const { settings } = useSettingsStore();
  const keys = settings.controls.keyBindings;

  const formatKey = (key: string) => {
    return key.replace('Key', '').replace('Left', '').replace('Right', '').toUpperCase();
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="COMMAND MANUAL"
      subtitle="Master the Staff of Love &amp; 16-Bit Combos"
      maxWidth="max-w-4xl"
    >
      <div className="flex items-center justify-center gap-3 mb-6">
        <button
          onClick={() => setPlatform('desktop')}
          className={`flex items-center gap-2 px-4 py-2.5 font-pixel-display text-[10px] uppercase border-2 ${
            platform === 'desktop'
              ? 'bg-love-pink text-love-midnight border-love-cream shadow-[3px_3px_0_#101323]'
              : 'bg-love-darkPurple text-love-softPink border-love-secondaryPurple hover:border-love-pink'
          }`}
        >
          <Keyboard className="w-4 h-4" />
          <span>Keyboard</span>
        </button>

        <button
          onClick={() => setPlatform('mobile')}
          className={`flex items-center gap-2 px-4 py-2.5 font-pixel-display text-[10px] uppercase border-2 ${
            platform === 'mobile'
              ? 'bg-love-pink text-love-midnight border-love-cream shadow-[3px_3px_0_#101323]'
              : 'bg-love-darkPurple text-love-softPink border-love-secondaryPurple hover:border-love-pink'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>16-Bit Pad</span>
        </button>
      </div>

      {platform === 'desktop' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 pixel-box space-y-3">
            <h3 className="font-pixel-display text-[11px] uppercase text-love-gold flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-love-gold" />
              <span>MOVEMENT &amp; DODGE</span>
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-love-secondaryPurple/40">
                <span>Move Left / Right</span>
                <div className="flex items-center gap-1">
                  <kbd className="px-2 py-1 bg-love-midnight border-2 border-love-pink text-love-cream font-pixel-display text-[10px]">
                    {formatKey(keys.moveLeft)}
                  </kbd>
                  <kbd className="px-2 py-1 bg-love-midnight border-2 border-love-pink text-love-cream font-pixel-display text-[10px]">
                    {formatKey(keys.moveRight)}
                  </kbd>
                </div>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-love-secondaryPurple/40">
                <span>Jump</span>
                <kbd className="px-2.5 py-1 bg-love-midnight border-2 border-love-pink text-love-cream font-pixel-display text-[10px]">
                  {formatKey(keys.jump)}
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-love-secondaryPurple/40">
                <span>Dodge Dash (I-Frames)</span>
                <kbd className="px-2.5 py-1 bg-love-midnight border-2 border-love-pink text-love-cream font-pixel-display text-[10px]">
                  {formatKey(keys.dodge)}
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1">
                <span>Pause Menu</span>
                <kbd className="px-2.5 py-1 bg-love-midnight border-2 border-love-pink text-love-cream font-pixel-display text-[10px]">
                  {formatKey(keys.pause)}
                </kbd>
              </div>
            </div>
          </div>

          <div className="p-4 pixel-box-pink space-y-3">
            <h3 className="font-pixel-display text-[11px] uppercase text-love-pink flex items-center gap-2">
              <Heart className="w-3.5 h-3.5 text-love-pink" />
              <span>MAGIC &amp; SYNERGY</span>
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-love-secondaryPurple/40">
                <div>
                  <p className="text-love-cream">Melee Staff Slash</p>
                  <p className="text-[10px] text-love-softPink/70">Close crescent strike</p>
                </div>
                <kbd className="px-2.5 py-1 bg-love-midnight border-2 border-love-pink text-love-cream font-pixel-display text-[10px]">
                  {formatKey(keys.attackBasic)}
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-love-secondaryPurple/40">
                <div>
                  <p className="text-love-cream">Love Magic Bolt</p>
                  <p className="text-[10px] text-love-softPink/70">Fires pink love orb</p>
                </div>
                <kbd className="px-2.5 py-1 bg-love-midnight border-2 border-love-pink text-love-cream font-pixel-display text-[10px]">
                  {formatKey(keys.attackStaff)}
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-love-secondaryPurple/40">
                <div>
                  <p className="text-love-cream">Princess Blessing</p>
                  <p className="text-[10px] text-love-softPink/70">4s starlight barrier</p>
                </div>
                <kbd className="px-2.5 py-1 bg-love-midnight border-2 border-love-gold text-love-gold font-pixel-display text-[10px]">
                  {formatKey(keys.companionAbility)}
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-love-cream">Dominance Ultimate</p>
                  <p className="text-[10px] text-love-violet">Enraged Violet Mode (100%)</p>
                </div>
                <kbd className="px-2.5 py-1 bg-love-deepViolet border-2 border-love-violet text-love-cream font-pixel-display text-[10px]">
                  {formatKey(keys.dominanceUltimate)}
                </kbd>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="p-4 pixel-box-gold">
            <h3 className="font-pixel-display text-[11px] text-love-gold mb-3 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-love-gold" />
              <span>SNES-STYLE VIRTUAL GAMEPAD</span>
            </h3>

            <div className="relative w-full h-44 bg-love-midnight border-2 border-love-secondaryPurple flex items-center justify-between px-6">
              {/* Retro D-Pad visual */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-love-darkPurple border-2 border-love-pink flex items-center justify-center font-pixel-display text-xs">
                    &larr;
                  </div>
                  <div className="w-10 h-10 bg-love-darkPurple border-2 border-love-pink flex items-center justify-center font-pixel-display text-xs">
                    &rarr;
                  </div>
                </div>
                <span className="text-[9px] font-pixel-display text-love-softPink mt-2">D-PAD</span>
              </div>

              <div className="text-center hidden sm:block">
                <p className="font-pixel-display text-[10px] text-love-cream">480x270 16:9</p>
                <p className="text-[10px] text-love-gold mt-1">LANDSCAPE VIEW</p>
              </div>

              {/* A/B/X/Y Retro Face Buttons */}
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-love-deepViolet border-2 border-love-violet flex items-center justify-center font-pixel-display text-[10px]">
                    Q
                  </div>
                  <div className="w-8 h-8 bg-love-darkPurple border-2 border-love-gold flex items-center justify-center font-pixel-display text-[10px] text-love-gold">
                    E
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-love-darkPurple border-2 border-love-pink flex items-center justify-center font-pixel-display text-[9px] text-love-pink">
                    ATK
                  </div>
                  <div className="w-10 h-10 bg-love-pink border-2 border-love-cream text-love-midnight flex items-center justify-center font-pixel-display text-[9px]">
                    JMP
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </ModalWrapper>
  );
};
