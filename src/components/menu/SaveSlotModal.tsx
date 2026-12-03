import React, { useState, useEffect } from 'react';
import { ModalWrapper } from '../common/ModalWrapper';
import { FantasyButton } from '../common/FantasyButton';
import { SaveSlotMetadata } from '../../types/save';
import { saveService } from '../../services/saveService';
import { useGameStore } from '../../stores/useGameStore';
import { useUIStore } from '../../stores/useUIStore';
import { Clock, Trophy, MapPin, Trash2, Play, PlusCircle, AlertTriangle } from 'lucide-react';

interface SaveSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'select' | 'new-game';
}

export const SaveSlotModal: React.FC<SaveSlotModalProps> = ({
  isOpen,
  onClose,
  mode = 'select',
}) => {
  const [slots, setSlots] = useState<SaveSlotMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);
  const [confirmOverwriteSlot, setConfirmOverwriteSlot] = useState<number | null>(null);

  const { initializeSession } = useGameStore();
  const { setView } = useUIStore();

  const loadSlots = async () => {
    setIsLoading(true);
    try {
      const data = await saveService.getSlotMetadataList();
      setSlots(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setConfirmDeleteSlot(null);
      setConfirmOverwriteSlot(null);
      loadSlots();
    }
  }, [isOpen]);

  const formatPlaytime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectSlot = async (slot: SaveSlotMetadata) => {
    if (!slot.exists) {
      await startNewGame(slot.slotId);
    } else if (mode === 'new-game') {
      setConfirmOverwriteSlot(slot.slotId);
    } else {
      const fullSave = await saveService.getSave(slot.slotId);
      if (fullSave) {
        initializeSession(slot.slotId, fullSave);
        onClose();
        setView('gameplay');
      }
    }
  };

  const startNewGame = async (slotId: number) => {
    const newSave = await saveService.createNewGame(slotId);
    initializeSession(slotId, newSave);
    onClose();
    setView('gameplay');
  };

  const handleDelete = async (slotId: number) => {
    await saveService.deleteSave(slotId);
    setConfirmDeleteSlot(null);
    await loadSlots();
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'new-game' ? 'SELECT MEMORY SLOT' : 'LOAD MEMORY ARCHIVE'}
      subtitle="3 Battery-Backed 16-Bit Save Slots (IndexedDB)"
      maxWidth="max-w-4xl"
    >
      {confirmOverwriteSlot !== null && (
        <div className="p-4 mb-4 bg-red-950 border-2 border-red-400 text-red-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-300 shrink-0" />
            <div>
              <p className="font-pixel-display text-xs">OVERWRITE SLOT {confirmOverwriteSlot}?</p>
              <p className="text-xs text-red-200 mt-1">Existing save data in this slot will be erased.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <FantasyButton size="sm" variant="secondary" onClick={() => setConfirmOverwriteSlot(null)}>
              Cancel
            </FantasyButton>
            <FantasyButton
              size="sm"
              variant="danger"
              onClick={() => {
                const id = confirmOverwriteSlot;
                setConfirmOverwriteSlot(null);
                startNewGame(id);
              }}
            >
              Overwrite
            </FantasyButton>
          </div>
        </div>
      )}

      {confirmDeleteSlot !== null && (
        <div className="p-4 mb-4 bg-red-950 border-2 border-red-400 text-red-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trash2 className="w-5 h-5 text-red-300 shrink-0" />
            <div>
              <p className="font-pixel-display text-xs">DELETE SLOT {confirmDeleteSlot}?</p>
              <p className="text-xs text-red-200 mt-1">All progress in this slot will be permanently lost.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <FantasyButton size="sm" variant="secondary" onClick={() => setConfirmDeleteSlot(null)}>
              Cancel
            </FantasyButton>
            <FantasyButton size="sm" variant="danger" onClick={() => handleDelete(confirmDeleteSlot)}>
              Delete
            </FantasyButton>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 text-center">
          <p className="font-pixel-display text-xs text-love-pink animate-pulse">READING SAVE SRAM...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {slots.map((slot) => (
            <div
              key={slot.slotId}
              className={`relative flex flex-col justify-between p-4 transition-all ${
                slot.exists ? 'pixel-box-pink' : 'pixel-box opacity-85'
              }`}
            >
              <div className="flex items-center justify-between pb-2.5 border-b-2 border-love-secondaryPurple/60">
                <span className="font-pixel-display text-[11px] text-love-gold">
                  SLOT 0{slot.slotId}
                </span>
                <span
                  className={`text-[9px] font-pixel-ui px-2 py-0.5 border ${
                    slot.exists
                      ? 'bg-love-pink text-love-midnight border-love-pink font-bold'
                      : 'bg-love-midnight text-love-cream/60 border-love-secondaryPurple'
                  }`}
                >
                  {slot.exists ? 'SAVED' : 'EMPTY'}
                </span>
              </div>

              {slot.exists ? (
                <div className="py-4 space-y-2.5 text-xs">
                  <div>
                    <h3 className="font-pixel-display text-xs text-love-cream truncate">
                      {slot.heroineName} LV.{slot.heroineLevel}
                    </h3>
                    <p className="text-[10px] text-love-gold truncate mt-1">
                      {slot.chapter}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-love-cream/90">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-love-pink shrink-0" />
                      <span className="truncate">{slot.checkpointName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-love-softPink shrink-0" />
                      <span>{formatPlaytime(slot.playtimeSeconds)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Trophy className="w-3.5 h-3.5 text-love-gold shrink-0" />
                      <span>{slot.completionPercentage}% CLEAR</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 flex flex-col items-center justify-center text-center">
                  <PlusCircle className="w-9 h-9 text-love-softPink/40 mb-2" />
                  <p className="font-pixel-display text-[10px] text-love-cream/70">NO DATA</p>
                  <p className="text-[10px] text-love-softPink/50 mt-1">Start a 16-bit quest</p>
                </div>
              )}

              <div className="pt-3 border-t-2 border-love-secondaryPurple/60 flex items-center gap-2">
                {slot.exists ? (
                  <>
                    <FantasyButton
                      size="sm"
                      variant={mode === 'new-game' ? 'gold' : 'primary'}
                      fullWidth
                      icon={<Play className="w-3 h-3 fill-current" />}
                      onClick={() => handleSelectSlot(slot)}
                    >
                      {mode === 'new-game' ? 'New Here' : 'Load'}
                    </FantasyButton>
                    <button
                      onClick={() => setConfirmDeleteSlot(slot.slotId)}
                      className="p-2 bg-love-midnight border-2 border-red-400/60 text-red-300 hover:bg-red-500 hover:text-love-midnight transition-colors"
                      title="Delete Save"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <FantasyButton
                    size="sm"
                    variant="gold"
                    fullWidth
                    icon={<PlusCircle className="w-3 h-3" />}
                    onClick={() => handleSelectSlot(slot)}
                  >
                    New Game
                  </FantasyButton>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalWrapper>
  );
};
