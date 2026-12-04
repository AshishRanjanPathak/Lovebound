import React, { useState, useEffect } from 'react';
import { ModalWrapper } from '../common/ModalWrapper';
import { MissingAssetPlaceholder } from '../common/MissingAssetPlaceholder';
import { FantasyButton } from '../common/FantasyButton';
import { TERRITORIES_DATA } from '../../data/territories';
import { useGameStore } from '../../stores/useGameStore';
import { TerritoryInfo } from '../../types/game';
import { MapPin, Lock, Skull, CheckCircle2, Compass, ArrowRight } from 'lucide-react';
import { audioService } from '../../services/audioService';

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MapModal: React.FC<MapModalProps> = ({ isOpen, onClose }) => {
  const { currentTerritoryId, unlockedTerritories, completedTerritories, travelToTerritory } = useGameStore();
  const [selectedTerritory, setSelectedTerritory] = useState<TerritoryInfo>(TERRITORIES_DATA[0]);

  useEffect(() => {
    const active = TERRITORIES_DATA.find((t) => t.id === currentTerritoryId);
    if (active) setSelectedTerritory(active);
  }, [currentTerritoryId, isOpen]);

  const bossPortraitId = (bossName: string) => {
    switch (bossName) {
      case 'HATA':
        return 'boss-hata-portrait';
      case 'BUNNY':
        return 'boss-bunny-portrait';
      default:
        return 'boss-rishi-portrait';
    }
  };

  const territoryBgId = (id: string) => `env-${id}-bg`;

  const selectedUnlocked = unlockedTerritories.includes(selectedTerritory.id) || selectedTerritory.id === 'gremlin-woods';

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="WORLD MAP"
      subtitle="The Three Realms of LOVEBOUND"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TERRITORIES_DATA.map((terr) => {
            const isSelected = selectedTerritory.id === terr.id;
            const isCurrent = terr.id === currentTerritoryId;
            const isCompleted = completedTerritories.includes(terr.id);
            const isUnlocked = unlockedTerritories.includes(terr.id) || terr.id === 'gremlin-woods';
            const statusText = isCurrent ? 'ACTIVE' : isCompleted ? 'CLEARED' : isUnlocked ? 'OPEN' : 'SEALED';

            return (
              <div
                key={terr.id}
                onClick={() => {
                  audioService.playSound('button-hover');
                  setSelectedTerritory(terr);
                }}
                className={`relative p-3 flex flex-col justify-between cursor-pointer ${
                  isSelected ? 'pixel-box-pink' : !isUnlocked ? 'pixel-box opacity-65' : 'pixel-box'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b-2 border-love-secondaryPurple/40">
                  <div className="flex items-center gap-1.5">
                    {isCurrent && <MapPin className="w-3.5 h-3.5 text-love-pink animate-bounce" />}
                    {!isCurrent && isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    {!isUnlocked && <Lock className="w-3.5 h-3.5 text-love-cream/50" />}
                    <span className="font-pixel-display text-[9px] text-love-cream">{statusText}</span>
                  </div>
                  <span className="text-[9px] font-pixel-display text-love-gold">
                    LV.{terr.recommendedLevel}+
                  </span>
                </div>

                {/* Territory 16-bit SNES Panorama Preview */}
                <div className="my-2.5 w-full aspect-video border border-love-cream/40 overflow-hidden bg-love-midnight">
                  <MissingAssetPlaceholder
                    assetId={territoryBgId(terr.id)}
                    type="background"
                    className="w-full h-full"
                  />
                </div>

                <div className="pb-2.5 space-y-1">
                  <h3 className="font-pixel-display text-xs text-love-cream">{terr.name}</h3>
                  <p className="font-pixel-ui text-[11px] text-love-gold">{terr.subtitle}</p>
                </div>

                <div className="pt-2 border-t-2 border-love-secondaryPurple/40 flex items-center justify-between text-[10px]">
                  <span className="text-love-softPink flex items-center gap-1">
                    <Skull className="w-3.5 h-3.5 text-love-violet" />
                    <span>BOSS: {terr.bossName}</span>
                  </span>
                  {isCurrent && <span className="w-2 h-2 bg-love-pink animate-pulse" />}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 pixel-box-gold flex flex-col sm:flex-row gap-4 items-start">
          <div className="w-20 h-20 shrink-0">
            <MissingAssetPlaceholder
              assetId={bossPortraitId(selectedTerritory.bossName)}
              type="boss"
              className="w-full h-full"
            />
          </div>

          <div className="flex-1 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-love-secondaryPurple/50 pb-2">
              <div>
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-love-gold" />
                  <h3 className="font-pixel-display text-xs text-love-cream">
                    {selectedTerritory.name.toUpperCase()}
                  </h3>
                </div>
                <p className="text-xs text-love-softPink mt-1">
                  Guardian: <strong className="text-love-gold">{selectedTerritory.bossName}</strong> &bull; {selectedTerritory.bossTitle}
                </p>
              </div>

              {selectedTerritory.id !== currentTerritoryId && (
                <FantasyButton
                  variant={selectedUnlocked ? 'gold' : 'secondary'}
                  size="sm"
                  disabled={!selectedUnlocked}
                  icon={selectedUnlocked ? <ArrowRight className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  onClick={() => {
                    if (selectedUnlocked) {
                      audioService.playSound('button-click');
                      travelToTerritory(selectedTerritory.id);
                    }
                  }}
                >
                  {selectedUnlocked ? 'TRAVEL HERE' : 'DEFEAT PREVIOUS BOSS'}
                </FantasyButton>
              )}
            </div>

            <p className="text-xs text-love-cream/90 leading-relaxed">{selectedTerritory.description}</p>
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
};
