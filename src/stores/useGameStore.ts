import { create } from 'zustand';
import { HeroineState, CompanionState, TerritoryId, CheckpointInfo, BossStatus } from '../types/game';
import { SaveData } from '../types/save';
import { saveService } from '../services/saveService';
import { gameEventBus } from '../events/gameEventBus';

interface GameStoreState {
  activeSlotId: number | null;
  activeSave: SaveData | null;
  currentTerritoryId: TerritoryId;
  currentTerritoryName: string;
  currentCheckpointId: string;
  currentCheckpointName: string;
  chapterName: string;
  objectiveText: string;
  playtimeSeconds: number;
  coins: number;
  shards: number;
  isPaused: boolean;

  heroine: HeroineState;
  companion: CompanionState;
  boss: BossStatus | null;

  // Actions
  initializeSession: (slotId: number, save: SaveData) => void;
  setPaused: (paused: boolean) => void;
  setObjectiveText: (text: string) => void;
  updateHeroine: (partial: Partial<HeroineState>) => void;
  damageHeroine: (amount: number) => boolean; // returns true if HP hits 0
  healHeroine: (amount: number) => void;
  updateCompanion: (partial: Partial<CompanionState>) => void;
  updateBoss: (boss: BossStatus | null) => void;
  addShards: (amount: number) => void;
  addDominance: (amount: number) => void;
  consumeDominance: () => boolean;
  reachCheckpoint: (checkpoint: CheckpointInfo) => void;
  incrementPlaytime: () => void;
  saveCurrentProgress: () => Promise<void>;
  resetSession: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  activeSlotId: null,
  activeSave: null,
  currentTerritoryId: 'gremlin-woods',
  currentTerritoryName: 'Gremlin Woods',
  currentCheckpointId: 'whispering-grove',
  currentCheckpointName: 'Whispering Grove Shrine',
  chapterName: 'ACT I: Gremlin Woods (16-Bit Prototype)',
  objectiveText: 'Traverse Gremlin Woods & break HATA’s Mirage',
  playtimeSeconds: 0,
  coins: 150,
  shards: 12,
  isPaused: false,

  heroine: {
    name: 'Astraea',
    title: 'Maiden of the Staff of Love',
    level: 1,
    hp: 100,
    maxHp: 100,
    magic: 80,
    maxMagic: 80,
    dominanceMeter: 20,
    isDominanceMode: false,
    isAttacking: false,
    isDodging: false,
    facing: 'right',
    x: 64,
    y: 210,
  },

  companion: {
    name: 'Princess Elinore',
    title: 'Beloved Star of the Kingdom',
    affinity: 85,
    abilityReady: true,
    abilityCooldown: 0,
    maxAbilityCooldown: 12,
    statusText: 'Following beside you',
    x: 40,
    y: 196,
  },

  boss: null,

  initializeSession: (slotId, save) => {
    set({
      activeSlotId: slotId,
      activeSave: save,
      currentTerritoryId: save.territoryId,
      currentTerritoryName: save.territoryName,
      currentCheckpointId: save.checkpointId,
      currentCheckpointName: save.checkpointName,
      chapterName: save.chapter,
      objectiveText: 'Traverse Gremlin Woods & break HATA’s Mirage',
      playtimeSeconds: save.playtimeSeconds,
      coins: save.coins ?? 150,
      shards: save.shards ?? 12,
      isPaused: false,
      boss: null,
      heroine: {
        name: save.heroineName,
        title: 'Maiden of the Staff of Love',
        level: save.heroineLevel,
        hp: save.currentHp,
        maxHp: save.maxHp,
        magic: save.currentMagic,
        maxMagic: save.maxMagic,
        dominanceMeter: save.dominanceMeter,
        isDominanceMode: false,
        isAttacking: false,
        isDodging: false,
        facing: 'right',
        x: 64,
        y: 210,
      },
    });
  },

  setPaused: (paused) => {
    set({ isPaused: paused });
    if (paused) {
      gameEventBus.emit('UI:PAUSE_GAME', undefined);
    } else {
      gameEventBus.emit('UI:RESUME_GAME', undefined);
    }
  },

  setObjectiveText: (text) => set({ objectiveText: text }),

  updateHeroine: (partial) => {
    set(state => ({
      heroine: { ...state.heroine, ...partial },
    }));
  },

  damageHeroine: (amount) => {
    const currentHp = get().heroine.hp;
    const nextHp = Math.max(0, currentHp - Math.max(0, amount));
    set(state => ({
      heroine: { ...state.heroine, hp: nextHp },
    }));
    return nextHp === 0;
  },

  healHeroine: (amount) => {
    set(state => ({
      heroine: {
        ...state.heroine,
        hp: Math.min(state.heroine.maxHp, state.heroine.hp + Math.max(0, amount)),
        magic: Math.min(state.heroine.maxMagic, state.heroine.magic + Math.floor(amount * 0.5)),
      },
    }));
  },

  updateCompanion: (partial) => {
    set(state => ({
      companion: { ...state.companion, ...partial },
    }));
  },

  updateBoss: (boss) => set({ boss }),

  addShards: (amount) => {
    set(state => ({
      shards: state.shards + amount,
      coins: state.coins + amount * 10,
    }));
  },

  addDominance: (amount) => {
    set(state => {
      const next = Math.min(100, Math.max(0, state.heroine.dominanceMeter + amount));
      return {
        heroine: { ...state.heroine, dominanceMeter: next },
      };
    });
  },

  consumeDominance: () => {
    const current = get().heroine.dominanceMeter;
    if (current >= 100) {
      set(state => ({
        heroine: {
          ...state.heroine,
          dominanceMeter: 0,
          isDominanceMode: true,
        },
      }));
      // Dominance lasts for 10 seconds
      setTimeout(() => {
        set(state => ({
          heroine: { ...state.heroine, isDominanceMode: false },
        }));
      }, 10000);
      return true;
    }
    return false;
  },

  reachCheckpoint: (checkpoint) => {
    set({
      currentCheckpointId: checkpoint.id,
      currentCheckpointName: checkpoint.name,
      currentTerritoryId: checkpoint.territoryId,
    });
    get().saveCurrentProgress();
  },

  incrementPlaytime: () => {
    if (!get().isPaused) {
      set(state => ({ playtimeSeconds: state.playtimeSeconds + 1 }));
    }
  },

  saveCurrentProgress: async () => {
    const {
      activeSlotId,
      heroine,
      currentTerritoryId,
      currentTerritoryName,
      currentCheckpointId,
      currentCheckpointName,
      chapterName,
      playtimeSeconds,
      coins,
      shards,
    } = get();
    if (activeSlotId === null) return;

    await saveService.updateSave(activeSlotId, {
      heroineLevel: heroine.level,
      currentHp: heroine.hp,
      maxHp: heroine.maxHp,
      currentMagic: heroine.magic,
      maxMagic: heroine.maxMagic,
      dominanceMeter: heroine.dominanceMeter,
      territoryId: currentTerritoryId,
      territoryName: currentTerritoryName,
      checkpointId: currentCheckpointId,
      checkpointName: currentCheckpointName,
      chapter: chapterName,
      playtimeSeconds,
      coins,
      shards,
    });
  },

  resetSession: () => {
    set({
      activeSlotId: null,
      activeSave: null,
      boss: null,
      isPaused: false,
    });
  },
}));
