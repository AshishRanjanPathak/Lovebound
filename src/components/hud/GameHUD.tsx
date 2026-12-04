import React from 'react';
import { useGameStore } from '../../stores/useGameStore';
import { useUIStore } from '../../stores/useUIStore';
import { MissingAssetPlaceholder } from '../common/MissingAssetPlaceholder';
import { VirtualControls } from './VirtualControls';
import { Pause, Zap, Sparkles, MapPin, Skull } from 'lucide-react';
import { TERRITORY_STORIES } from '../../data/dialogues';

export const GameHUD: React.FC = () => {
  const {
    heroine,
    companion,
    boss,
    currentTerritoryId,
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
    <div
      className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-start select-none overflow-hidden"
      style={{
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: '0.5rem',
      }}
    >
      {/* Top Row: Compact Status Strip + Boss/Objective + Controls */}
      <div className="flex items-start justify-between w-full gap-1.5 sm:gap-2">
        {/* Top-Left: Rayvee Vitals + Moira Dominance Pill (side by side, ultra compact on mobile) */}
        <div className="flex items-start gap-1.5 sm:gap-2 min-w-0">
          {/* Heroine Compact Card */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 bg-love-midnight/85 border-2 border-love-pink shadow-[2px_2px_0_#101323] sm:shadow-[4px_4px_0_#101323]">
            <div className="relative w-8 h-8 sm:w-11 sm:h-11 shrink-0 border border-love-cream sm:border-2 bg-love-midnight">
              <MissingAssetPlaceholder
                assetId={heroine.isDominanceMode ? 'heroine-portrait-enraged' : 'heroine-portrait-normal'}
                type="portrait"
                className="w-full h-full"
              />
              <span className="absolute bottom-0 inset-x-0 bg-love-midnight/95 text-center font-pixel-display text-[6px] sm:text-[7px] text-love-gold leading-tight">
                LV{heroine.level}
              </span>
            </div>

            <div className="w-24 sm:w-36 space-y-0.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-pixel-display text-[7px] sm:text-[9px] text-love-cream truncate">
                  {heroine.name.toUpperCase()}
                </span>
                {heroine.isDominanceMode && (
                  <span className="font-pixel-display text-[6px] sm:text-[7px] text-love-violet animate-pulse shrink-0">
                    RAGE!
                  </span>
                )}
              </div>

              {/* Slim Pixel HP Bar */}
              <div className="space-y-[1px]">
                <div className="flex justify-between text-[6px] sm:text-[7px] font-pixel-display text-love-softPink leading-none">
                  <span>HP</span>
                  <span>{heroine.hp}/{heroine.maxHp}</span>
                </div>
                <div className="w-full h-1.5 sm:h-2 bg-love-midnight border border-love-cream/70 p-[1px]">
                  <div
                    className="h-full bg-love-pink transition-all duration-150"
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>
              </div>

              {/* Slim Pixel MP Bar */}
              <div className="space-y-[1px]">
                <div className="flex justify-between text-[6px] sm:text-[7px] font-pixel-display text-love-gold leading-none">
                  <span>MP</span>
                  <span>{heroine.magic}/{heroine.maxMagic}</span>
                </div>
                <div className="w-full h-1.5 sm:h-2 bg-love-midnight border border-love-gold/70 p-[1px]">
                  <div
                    className="h-full bg-love-gold transition-all duration-150"
                    style={{ width: `${mpPercent}%` }}
                  />
                </div>
              </div>

              {/* Shards & Coins */}
              <div className="flex items-center justify-between text-[6px] sm:text-[7px] font-pixel-display text-love-cream/90 leading-none pt-[1px]">
                <span className="text-love-gold">S:{shards}</span>
                <span className="text-love-softPink">G:{coins}</span>
              </div>
            </div>
          </div>

          {/* Moira Companion & Dominance Meter moved cleanly to Top Bar */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 bg-love-midnight/85 border-2 border-love-gold/85 shadow-[2px_2px_0_#101323] sm:shadow-[4px_4px_0_#101323]">
            <div className="relative w-7 h-7 sm:w-9 sm:h-9 border border-love-gold bg-love-darkPurple shrink-0">
              <MissingAssetPlaceholder
                assetId="princess-portrait"
                type="portrait"
                className="w-full h-full"
              />
              <span
                className={`absolute -top-0.5 -right-0.5 w-2 h-2 border border-love-midnight ${
                  companion.abilityReady ? 'bg-emerald-400' : 'bg-love-secondaryPurple'
                }`}
                title={companion.abilityReady ? 'Princess Blessing Ready' : 'Recharging'}
              />
            </div>

            <div className="w-16 sm:w-28 space-y-0.5">
              <div className="flex justify-between items-center text-[6px] sm:text-[7px] font-pixel-display leading-none">
                <span className="text-love-violet flex items-center gap-0.5">
                  <Zap className="w-2.5 h-2.5 shrink-0" />
                  <span className="hidden sm:inline">DOM [Q]</span>
                  <span className="sm:hidden">DOM</span>
                </span>
                <span className={domPercent >= 100 ? 'text-love-gold animate-pulse' : 'text-love-cream'}>
                  {domPercent >= 100 ? 'MAX' : `${domPercent}%`}
                </span>
              </div>

              <div
                onClick={() => addDominance(25)}
                className="w-full h-1.5 sm:h-2 bg-love-midnight border border-love-violet p-[1px] cursor-pointer"
                title="Click to test charging Dominance Meter (+25%)"
              >
                <div
                  className={`h-full transition-all duration-150 ${
                    domPercent >= 100 ? 'bg-love-gold animate-pulse' : 'bg-love-violet'
                  }`}
                  style={{ width: `${domPercent}%` }}
                />
              </div>

              <p className="text-[6px] sm:text-[7px] font-pixel-ui text-love-softPink truncate leading-none pt-[1px]">
                <span className="hidden sm:inline">{companion.abilityReady ? '[E] SHIELD OK' : 'SHIELD CD'}</span>
                <span className="sm:hidden">{companion.abilityReady ? 'SHLD OK' : 'CD'}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Center Top: Boss Health Bar (always visible when fighting) OR Quest Banner (desktop) */}
        <div className="flex flex-1 justify-center min-w-0 px-1">
          {boss && boss.active ? (
            <div
              data-testid="boss-health-bar"
              className={`pointer-events-auto w-full max-w-[210px] sm:max-w-xs p-1 sm:p-1.5 bg-love-midnight/90 border-2 shadow-[3px_3px_0_#101323] flex items-center gap-1.5 sm:gap-2 ${
                boss.accentColor === 'fuchsia'
                  ? 'border-fuchsia-400'
                  : boss.accentColor === 'amber'
                    ? 'border-amber-400'
                    : 'border-emerald-400'
              }`}
            >
              <div className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 border border-love-cream/60 bg-black overflow-hidden">
                <MissingAssetPlaceholder
                  assetId={boss.portraitAssetId || 'boss-hata-portrait'}
                  type="boss"
                  className="w-full h-full"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div
                  className={`flex items-center justify-between text-[7px] sm:text-[8px] font-pixel-display mb-0.5 gap-1 ${
                    boss.accentColor === 'fuchsia'
                      ? 'text-fuchsia-300'
                      : boss.accentColor === 'amber'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  <span className="flex items-center gap-1 truncate">
                    <Skull className="w-3 h-3 shrink-0" />
                    <span className="truncate">{boss.name.toUpperCase()}</span>
                  </span>
                  <span className="shrink-0">{boss.hp}/{boss.maxHp}</span>
                </div>
                <div className="w-full h-2 sm:h-2.5 bg-black border border-love-cream/50 p-[1px]">
                  <div
                    className={`h-full transition-all duration-100 ${
                      boss.accentColor === 'fuchsia'
                        ? 'bg-fuchsia-400'
                        : boss.accentColor === 'amber'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${bossHpPercent}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden lg:flex pointer-events-auto px-3 py-1.5 bg-love-midnight/85 border-2 border-love-gold/75 shadow-[3px_3px_0_#101323] text-[8px] font-pixel-display text-love-cream items-center gap-2">
              <span className="w-2 h-2 bg-love-gold animate-pulse shrink-0" />
              <span className="text-love-gold">QUEST:</span>
              <span className="truncate max-w-[240px]">{objectiveText}</span>
            </div>
          )}
        </div>

        {/* Top-Right: Story Dialogue + Territory + Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              setPaused(true);
              setDialogue(TERRITORY_STORIES[currentTerritoryId].intro, () => setPaused(false));
            }}
            className="flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-2 bg-love-midnight/85 border-2 border-love-gold text-[7px] sm:text-[8px] font-pixel-display text-love-gold shadow-[2px_2px_0_#101323] hover:bg-love-gold hover:text-love-midnight"
            title="Play Story Dialogue"
          >
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">TALK</span>
          </button>

          <div className="hidden xl:flex flex-col items-end px-2.5 py-1 bg-love-midnight/85 border-2 border-love-secondaryPurple shadow-[3px_3px_0_#101323]">
            <span className="font-pixel-display text-[8px] text-love-cream flex items-center gap-1">
              <MapPin className="w-3 h-3 text-love-pink" />
              <span>{currentTerritoryName.toUpperCase()}</span>
            </span>
            <span className="font-pixel-ui text-[8px] text-love-gold mt-0.5">
              16-BIT STAGE
            </span>
          </div>

          <button
            onClick={handlePauseClick}
            className="p-1.5 sm:p-2 bg-love-midnight/85 border-2 border-love-pink text-love-cream shadow-[2px_2px_0_#101323] hover:bg-love-pink hover:text-love-midnight active:translate-y-[2px]"
            title="Pause Game (ESC)"
          >
            <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
          </button>
        </div>
      </div>

      {/* Virtual Touch Pad (Bottom corners only, zero center HUD obstruction) */}
      <VirtualControls />
    </div>
  );
};
