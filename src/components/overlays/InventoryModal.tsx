import React, { useState } from 'react';
import { ModalWrapper } from '../common/ModalWrapper';
import { FantasyButton } from '../common/FantasyButton';
import { INITIAL_INVENTORY_ITEMS } from '../../data/inventory';
import { InventoryItem, ItemCategory } from '../../types/inventory';
import { Sword, Sparkles, Heart, Shield } from 'lucide-react';
import { audioService } from '../../services/audioService';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({ isOpen, onClose }) => {
  const [items, setItems] = useState<InventoryItem[]>(INITIAL_INVENTORY_ITEMS);
  const [activeCategory, setActiveCategory] = useState<ItemCategory | 'all'>('all');
  const [selectedItem, setSelectedItem] = useState<InventoryItem>(items[0]);

  const filteredItems = activeCategory === 'all'
    ? items
    : items.filter(i => i.category === activeCategory);

  const handleEquip = (item: InventoryItem) => {
    if (item.category !== 'weapon') return;
    audioService.playSound('button-click');
    setItems(prev => prev.map(i => {
      if (i.category === 'weapon') {
        return { ...i, isEquipped: i.id === item.id };
      }
      return i;
    }));
    setSelectedItem(prev => ({ ...prev, isEquipped: !prev.isEquipped }));
  };

  const getRarityBadge = (rarity: string) => {
    switch (rarity) {
      case 'legendary':
        return 'text-amber-300 border-amber-400 bg-amber-950';
      case 'epic':
        return 'text-love-violet border-love-violet bg-purple-950';
      case 'rare':
        return 'text-love-pink border-love-pink bg-pink-950';
      default:
        return 'text-love-cream/80 border-love-cream/40 bg-love-midnight';
    }
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="EQUIPMENT &amp; RELICS"
      subtitle="Staffs, Potions &amp; Keepsakes"
      maxWidth="max-w-4xl"
    >
      <div className="flex flex-wrap items-center gap-2 pb-4 mb-5 border-b-2 border-love-secondaryPurple/60">
        {[
          { id: 'all', label: 'All' },
          { id: 'weapon', label: 'Staffs' },
          { id: 'potion', label: 'Elixirs' },
          { id: 'collectible', label: 'Relics' },
          { id: 'upgrade', label: 'Shards' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveCategory(tab.id as ItemCategory | 'all')}
            className={`px-3 py-1.5 font-pixel-display text-[10px] uppercase border-2 ${
              activeCategory === tab.id
                ? 'bg-love-pink text-love-midnight border-love-cream'
                : 'bg-love-darkPurple text-love-softPink border-love-secondaryPurple hover:border-love-pink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
        <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
          {filteredItems.map((item) => {
            const isSelected = selectedItem.id === item.id;
            return (
              <div
                key={item.id}
                onClick={() => {
                  audioService.playSound('button-hover');
                  setSelectedItem(item);
                }}
                className={`relative p-3 flex flex-col justify-between cursor-pointer ${
                  isSelected ? 'pixel-box-pink' : 'pixel-box hover:border-love-softPink'
                }`}
              >
                {item.isEquipped && (
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 text-[8px] font-pixel-display bg-love-pink text-love-midnight">
                    EQP
                  </span>
                )}

                <div className="w-9 h-9 bg-love-midnight border-2 border-love-secondaryPurple flex items-center justify-center mb-2">
                  {item.category === 'weapon' && <Sword className="w-4 h-4 text-love-pink" />}
                  {item.category === 'potion' && <Heart className="w-4 h-4 text-red-400" />}
                  {item.category === 'collectible' && <Sparkles className="w-4 h-4 text-love-gold" />}
                  {item.category === 'upgrade' && <Shield className="w-4 h-4 text-love-violet" />}
                </div>

                <div>
                  <p className="font-pixel-display text-[9px] text-love-cream truncate">{item.name}</p>
                  <span className={`inline-block text-[8px] uppercase font-pixel-ui px-1 py-0.5 mt-1 border ${getRarityBadge(item.rarity)}`}>
                    {item.rarity}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="md:col-span-2 p-4 pixel-box-gold flex flex-col justify-between">
          <div className="space-y-3">
            <div>
              <h3 className="font-pixel-display text-xs text-love-cream">{selectedItem.name}</h3>
              <span className={`inline-block text-[9px] uppercase font-pixel-ui px-2 py-0.5 mt-1.5 border ${getRarityBadge(selectedItem.rarity)}`}>
                {selectedItem.rarity} {selectedItem.category}
              </span>
            </div>

            <p className="text-xs text-love-cream/90 leading-relaxed">{selectedItem.description}</p>

            {selectedItem.stats && (
              <div className="p-3 bg-love-midnight border-2 border-love-secondaryPurple space-y-1 text-xs">
                {selectedItem.stats.attackBonus && (
                  <div className="flex justify-between text-love-softPink">
                    <span>ATK BONUS</span>
                    <span className="font-bold">+{selectedItem.stats.attackBonus}</span>
                  </div>
                )}
                {selectedItem.stats.magicBonus && (
                  <div className="flex justify-between text-love-pink">
                    <span>LOVE MAG</span>
                    <span className="font-bold">+{selectedItem.stats.magicBonus}</span>
                  </div>
                )}
                {selectedItem.stats.dominanceChargeBonus && (
                  <div className="flex justify-between text-love-violet">
                    <span>RAGE RATE</span>
                    <span className="font-bold">+{selectedItem.stats.dominanceChargeBonus}%</span>
                  </div>
                )}
                {selectedItem.stats.hpRestore && (
                  <div className="flex justify-between text-green-300">
                    <span>HEAL HP</span>
                    <span className="font-bold">+{selectedItem.stats.hpRestore}</span>
                  </div>
                )}
              </div>
            )}

            <div className="p-2.5 bg-love-midnight border-l-4 border-love-gold text-[11px] text-love-softPink/80">
              "{selectedItem.lore}"
            </div>
          </div>

          <div className="pt-4 mt-4 border-t-2 border-love-secondaryPurple/60">
            {selectedItem.category === 'weapon' && (
              <FantasyButton
                size="sm"
                variant={selectedItem.isEquipped ? 'secondary' : 'primary'}
                fullWidth
                onClick={() => handleEquip(selectedItem)}
              >
                {selectedItem.isEquipped ? 'UNEQUIP' : 'EQUIP STAFF'}
              </FantasyButton>
            )}
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
};
