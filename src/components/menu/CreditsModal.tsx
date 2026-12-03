import React from 'react';
import { ModalWrapper } from '../common/ModalWrapper';
import { Heart, Sparkles, Code, Music, Palette } from 'lucide-react';

interface CreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ isOpen, onClose }) => {
  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="STAFF ROLL &amp; CREDITS"
      subtitle="LOVEBOUND 16-Bit Edition"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5 text-center py-2">
        <div>
          <h3 className="font-pixel-display text-lg text-love-pink drop-shadow-[2px_2px_0_#5125A8]">
            LOVEBOUND
          </h3>
          <p className="font-pixel-ui text-xs text-love-gold uppercase tracking-widest mt-1">
            16-Bit Side-Scrolling Fantasy Action-Adventure
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-xs">
          <div className="p-4 pixel-box">
            <div className="flex items-center gap-2 text-love-pink font-pixel-display text-[10px] uppercase mb-1.5">
              <Heart className="w-3.5 h-3.5" />
              <span>STORY &amp; WORLD</span>
            </div>
            <p className="font-pixel-ui text-xs text-love-cream font-bold">The LOVEBOUND Guild</p>
            <p className="text-[11px] text-love-softPink/80 mt-1">
              Astraea and Princess Elinore confronting HATA, BUNNY, and RISHI across three enchanted realms.
            </p>
          </div>

          <div className="p-4 pixel-box">
            <div className="flex items-center gap-2 text-love-gold font-pixel-display text-[10px] uppercase mb-1.5">
              <Code className="w-3.5 h-3.5" />
              <span>16-BIT ENGINE</span>
            </div>
            <p className="font-pixel-ui text-xs text-love-cream font-bold">React + Phaser 3 (480x270)</p>
            <p className="text-[11px] text-love-softPink/80 mt-1">
              Nearest-neighbor pixel scaling, Zustand stores, Tailwind CSS, and IndexedDB battery saves.
            </p>
          </div>

          <div className="p-4 pixel-box">
            <div className="flex items-center gap-2 text-love-violet font-pixel-display text-[10px] uppercase mb-1.5">
              <Palette className="w-3.5 h-3.5" />
              <span>PIXEL GRAPHICS</span>
            </div>
            <p className="font-pixel-ui text-xs text-love-cream font-bold">16-Bit Indexed Sprites</p>
            <p className="text-[11px] text-love-softPink/80 mt-1">
              Custom multi-frame spritesheets, CRT scanlines, and stepped RPG window frames.
            </p>
          </div>

          <div className="p-4 pixel-box">
            <div className="flex items-center gap-2 text-love-softPink font-pixel-display text-[10px] uppercase mb-1.5">
              <Music className="w-3.5 h-3.5" />
              <span>CHIPTUNE SOUND</span>
            </div>
            <p className="font-pixel-ui text-xs text-love-cream font-bold">Web Audio 16-Bit Synth</p>
            <p className="text-[11px] text-love-softPink/80 mt-1">
              Square, triangle, and sawtooth chiptune sequencer for themes and combat SFX.
            </p>
          </div>
        </div>

        <div className="p-3 pixel-box-gold flex items-center justify-center gap-2.5">
          <Sparkles className="w-4 h-4 text-love-gold shrink-0" />
          <p className="text-[11px] text-love-cream font-pixel-ui">
            THANK YOU FOR PLAYING LOVEBOUND!
          </p>
        </div>
      </div>
    </ModalWrapper>
  );
};
