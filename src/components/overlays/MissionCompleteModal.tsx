import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { FantasyButton } from '../common/FantasyButton';
import { useUIStore } from '../../stores/useUIStore';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { Trophy, Sparkles, CheckCircle2, Award } from 'lucide-react';
import { audioService } from '../../services/audioService';

interface MissionCompleteModalProps {
  isOpen: boolean;
  bossName?: string;
  rewards?: string[];
}

export const MissionCompleteModal: React.FC<MissionCompleteModalProps> = ({
  isOpen,
  bossName = 'HATA (MIRAGE PROTOTYPE)',
  rewards = ['25 Star Shards', '250 Gold Coins', 'Gremlin Woods Clearing Cleared'],
}) => {
  const { currentTerritoryName, saveCurrentProgress, setPaused } = useGameStore();
  const { closeOverlay } = useUIStore();

  useEffect(() => {
    if (!isOpen || useSettingsStore.getState().settings.accessibility.reduceMotion) return;

    const colors = ['#FF79B7', '#E9C77B', '#8B5CF6', '#FFF4EB'];
    confetti({ particleCount: 55, spread: 68, origin: { y: 0.6 }, colors });
    const timer = window.setTimeout(() => {
      confetti({ particleCount: 35, angle: 60, spread: 55, origin: { x: 0.15, y: 0.65 }, colors });
      confetti({ particleCount: 35, angle: 120, spread: 55, origin: { x: 0.85, y: 0.65 }, colors });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleContinue = async () => {
    audioService.playSound('button-click');
    await saveCurrentProgress();
    setPaused(false);
    audioService.playMusic('gremlin-woods');
    closeOverlay();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-love-midnight/90 select-none">
      <div className="relative w-full max-w-lg pixel-box-gold p-6 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 mx-auto bg-love-gold border-2 border-love-cream flex items-center justify-center shadow-[4px_4px_0_#101323]">
          <Trophy className="w-7 h-7 text-love-midnight" />
        </div>

        <div>
          <h2 className="font-pixel-display text-xl sm:text-2xl text-love-gold drop-shadow-[3px_3px_0_#101323]">
            STAGE CLEAR!
          </h2>
          <p className="font-pixel-ui text-xs text-love-softPink uppercase tracking-widest mt-1.5">
            {currentTerritoryName.toUpperCase()} &bull; 16-BIT PROTOTYPE
          </p>
        </div>

        <div className="p-2.5 bg-love-midnight border-2 border-love-secondaryPurple text-xs text-love-cream">
          DEFEATED: <strong className="text-love-gold">{bossName}</strong>
        </div>

        <div className="space-y-2 text-left p-4 pixel-box">
          <span className="font-pixel-display text-[10px] text-love-gold uppercase flex items-center gap-1.5">
            <Award className="w-4 h-4" />
            <span>SPOILS EARNED</span>
          </span>
          <div className="space-y-1.5 text-xs text-love-cream mt-2">
            {rewards.map((r, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-love-pink shrink-0" />
                <span>{r}</span>
              </div>
            ))}
          </div>
        </div>

        <FantasyButton
          variant="gold"
          size="md"
          fullWidth
          icon={<Sparkles className="w-4 h-4" />}
          onClick={handleContinue}
        >
          CONTINUE EXPLORING
        </FantasyButton>
      </div>
    </div>
  );
};
