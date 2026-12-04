import React from 'react';
import { useGameStore } from '../../stores/useGameStore';
import { useUIStore } from '../../stores/useUIStore';
import { MissingAssetPlaceholder } from '../common/MissingAssetPlaceholder';
import { VirtualControls } from './VirtualControls';
import { Pause, Zap, Sparkles, MapPin, Skull } from 'lucide-react';
import { SAMPLE_INTRO_DIALOGUE } from '../../data/dialogues';

export const GameHUD: React.FC = () => {
  const {
    heroine,
    companion,
    boss,
    currentTerritoryName,
    objectiveText,
    coins,
    shards,
    setPaused,
    addDominance,
  } = useGameStore();

  const { openOverlay, setDialogue } = useUIStore();

  const handlePauseClick = () => {
    setPaused(true);
    openOverlay('pause');
  };

  const hpPercent = Math.max(0, Math.min(100, (heroine.hp / heroine.maxHp) * 100));
  const mpPercent = Math.max(0, Math.min(100, (heroine.magic / heroine.maxMagic) * 100));
  const domPercent = Math.max(0, Math.min(100, heroine.dominanceMeter));
  const bossHpPercent = boss ? Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)) : 0;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-2.5 sm:p-4 select-none overflow-hidden">
      {/* Top Row: Heroine Status + Objective/Boss + Territory & Pause */}
      <div className="flex items-start justify-between w-full gap-2">
        {/* Top-Left: 16-Bit RPG Status Box */}
        <div className="pointer-events-auto flex items-center gap-2.5 p-2 pixel-box-pink">
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 border-2 border-love-cream bg-love-midnight">
            <MissingAssetPlaceholder
              assetId={heroine.isDominanceMode ? 'heroine-portrait-enraged' : 'heroine-portrait-normal'}
              type="portrait"
              className="w-full h-full"
            />
            <span className="absolute bottom-0 inset-x-0 bg-love-midnight/95 text-center font-pixel-display text-[7px] text-love-gold py-[1px]">
              LV{heroine.level}
            </span>
          </div>

          <div className="w-32 sm:w-44 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-pixel-display text-[9px] text-love-cream">
                {heroine.name.toUpperCase()}
              </span>
              {heroine.isDominanceMode && (
                <span className="font-pixel-display text-[7px] text-love-violet animate-pulse">
                  RAGE!
                </span>
              )}
            </div>

            {/* Segmented Pixel HP Bar */}
            <div className="space-y-0.5">
              <div className="flex justify-between text-[8px] font-pixel-display text-love-softPink">
                <span>HP</span>
                <span>{heroine.hp}/{heroine.maxHp}</span>
              </div>
              <div className="w-full h-2.5 bg-love-midnight border border-love-cream/70 p-[1px]">
                <div
                  className="h-full bg-love-pink transition-all duration-150"
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>

            {/* Segmented Pixel MP Bar */}
            <div className="space-y-0.5">
              <div className="flex justify-between text-[8px] font-pixel-display text-love-gold">
                <span>MP</span>
                <span>{heroine.magic}/{heroine.maxMagic}</span>
              </div>
              <div className="w-full h-2 bg-love-midnight border border-love-gold/70 p-[1px]">
                <div
                  className="h-full bg-love-gold transition-all duration-150"
                  style={{ width: `${mpPercent}%` }}
                />
              </div>
            </div>

            {/* Shards & Coins */}
            <div className="flex items-center justify-between text-[8px] font-pixel-display text-love-cream/90 pt-0.5">
              <span className="text-love-gold">SHARD:{shards}</span>
              <span className="text-love-softPink">G:{coins}</span>
            </div>
          </div>
        </div>

        {/* Center Top: Boss Health Bar (with Portrait) OR Objective Banner */}
        <div className="hidden md:flex flex-col items-center gap-1.5 max-w-md w-full">
          {boss && boss.active ? (
            <div className="pointer-events-auto w-full p-2 bg-love-midnight/95 border-2 border-emerald-400 shadow-[4px_4px_0_#101323] flex items-center gap-2.5">
              <div className="w-10 h-10 shrink-0 border-2 border-emerald-400 bg-black overflow-hidden">
                <MissingAssetPlaceholder assetId="boss-hata-portrait" type="boss" className="w-full h-full" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-[9px] font-pixel-display text-emerald-300 mb-1">
                  <span className="flex items-center gap-1.5">
                    <Skull className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{boss.name.toUpperCase()}</span>
                  </span>
                  <span>{boss.hp}/{boss.maxHp}</span>
                </div>
                <div className="w-full h-3 bg-black border border-emerald-400 p-[1px]">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-100"
                    style={{ width: `${bossHpPercent}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto px-3 py-1.5 pixel-box text-[9px] font-pixel-display text-love-cream flex items-center gap-2">
              <span className="w-2 h-2 bg-love-gold animate-pulse" />
              <span className="text-love-gold">QUEST:</span>
              <span className="truncate max-w-[260px]">{objectiveText}</span>
            </div>
          )}
        </div>

        {/* Top-Right: Story Dialogue + Territory + Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setDialogue(SAMPLE_INTRO_DIALOGUE)}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 pixel-box-gold text-[9px] font-pixel-display text-love-gold hover:bg-love-gold hover:text-love-midnight"
            title="Play Story Dialogue"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>TALK</span>
          </button>

          <div className="hidden lg:flex flex-col items-end px-2.5 py-1.5 pixel-box">
            <span className="font-pixel-display text-[9px] text-love-cream flex items-center gap-1">
              <MapPin className="w-3 h-3 text-love-pink" />
              <span>{currentTerritoryName.toUpperCase()}</span>
            </span>
            <span className="font-pixel-ui text-[9px] text-love-gold mt-0.5">
              16-BIT STAGE
            </span>
          </div>

          <button
            onClick={handlePauseClick}
            className="p-2.5 pixel-box-pink text-love-cream hover:bg-love-pink hover:text-love-midnight active:translate-y-[2px]"
            title="Pause Game (ESC)"
          >
            <Pause className="w-4 h-4 fill-current" />
          </button>
        </div>
      </div>

      {/* Bottom Center: Companion + Segmented Dominance Meter (clears bottom keybindings pill) */}
      <div className="self-center pointer-events-auto flex items-center gap-3 p-2 pixel-box mb-1 md:mb-10">
        <div className="flex items-center gap-2 pr-3 border-r-2 border-love-secondaryPurple">
          <div className="w-9 h-9 border-2 border-love-gold bg-love-darkPurple shrink-0">
            <MissingAssetPlaceholder
              assetId="princess-portrait"
              type="portrait"
              className="w-full h-full"
            />
          </div>
          <div className="text-left hidden sm:block">
            <p className="font-pixel-display text-[8px] text-love-gold">ELINORE</p>
            <p className="text-[9px] font-pixel-ui text-love-softPink mt-0.5">
              {companion.abilityReady ? '[E] SHIELD OK' : 'RECHARGING'}
            </p>
          </div>
        </div>

        <div className="w-36 sm:w-56 space-y-1">
          <div className="flex justify-between text-[8px] font-pixel-display">
            <span className="text-love-violet flex items-center gap-1">
              <Zap className="w-3 h-3" />
              <span>DOMINANCE [Q]</span>
            </span>
            <span className={domPercent >= 100 ? 'text-love-gold animate-pulse' : 'text-love-cream'}>
              {domPercent >= 100 ? 'MAX!' : `${domPercent}%`}
            </span>
          </div>

          <div
            onClick={() => addDominance(25)}
            className="w-full h-2.5 bg-love-midnight border border-love-violet p-[1px] cursor-pointer"
            title="Click to test charging Dominance Meter (+25%)"
          >
            <div
              className={`h-full transition-all duration-150 ${
                domPercent >= 100 ? 'bg-love-gold animate-pulse' : 'bg-love-violet'
              }`}
              style={{ width: `${domPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Virtual Touch Pad */}
      <VirtualControls />
    </div>
  );
};
