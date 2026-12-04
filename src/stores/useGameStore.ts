import { create } from 'zustand';
import { HeroineState, CompanionState, TerritoryId, CheckpointInfo, BossStatus } from '../types/game';
import { SaveData } from '../types/save';
import { saveService } from '../services/saveService';
import { gameEventBus } from '../events/gameEventBus';
import { TERRITORY_STAGE_CONFIGS } from '../data/territories';
import { useUIStore } from './useUIStore';

export interface DefeatedStageSummary {
  territoryId: TerritoryId;
  bossName: string;
  bossPortraitId: string;
  rewards: string[];
  nextTerritoryId: TerritoryId | null;
}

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
  unlockedTerritories: TerritoryId[];
  completedTerritories: TerritoryId[];
  storyFlags: Record<string, boolean>;
  lastDefeatedStage: DefeatedStageSummary | null;

  heroine: HeroineState;
  companion: CompanionState;
  boss: BossStatus | null;

  initializeSession: (slotId: number, save: SaveData) => void;
  setPaused: (paused: boolean) => void;
  setObjectiveText: (text: string) => void;
  updateHeroine: (partial: Partial<HeroineState>) => void;
  damageHeroine: (amount: number) => boolean;
  healHeroine: (amount: number) => void;
  updateCompanion: (partial: Partial<CompanionState>) => void;
  updateBoss: (boss: BossStatus | null) => void;
  addShards: (amount: number) => void;
  addDominance: (amount: number) => void;
  consumeDominance: () => boolean;
  reachCheckpoint: (checkpoint: CheckpointInfo) => void;
  setStoryFlag: (flag: string, value?: boolean) => void;
  completeTerritoryStage: (territoryId: TerritoryId) => void;
  travelToTerritory: (territoryId: TerritoryId) => void;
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
  chapterName: 'ACT I: Gremlin Woods',
  objectiveText: TERRITORY_STAGE_CONFIGS['gremlin-woods'].objective,
  playtimeSeconds: 0,
  coins: 150,
  shards: 12,
  isPaused: false,
  unlockedTerritories: ['gremlin-woods'],
  completedTerritories: [],
  storyFlags: {},
  lastDefeatedStage: null,

  heroine: {
    name: 'Rayvee',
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
    x: 110,
    y: 252,
  },

  companion: {
    name: 'Princess Moira',
    title: 'Beloved Star of the Kingdom',
    affinity: 85,
    abilityReady: true,
    abilityCooldown: 0,
    maxAbilityCooldown: 12,
    statusText: 'Following beside you',
    x: 64,
    y: 236,
  },

  boss: null,

  initializeSession: (slotId, save) => {
    const terrId = save.territoryId || 'gremlin-woods';
    const stageCfg = TERRITORY_STAGE_CONFIGS[terrId];
    const unlocked = save.unlockedTerritories?.length ? save.unlockedTerritories : (['gremlin-woods'] as TerritoryId[]);
    const completed = Object.entries(save.storyFlags ?? {})
      .filter(([k, v]) => k.startsWith('cleared_') && v)
      .map(([k]) => k.replace('cleared_', '') as TerritoryId);

    set({
      activeSlotId: slotId,
      activeSave: save,
      currentTerritoryId: terrId,
      currentTerritoryName: stageCfg.name,
      currentCheckpointId: save.checkpointId,
      currentCheckpointName: save.checkpointName,
      chapterName: stageCfg.chapterTitle,
      objectiveText: stageCfg.objective,
      playtimeSeconds: save.playtimeSeconds,
      coins: save.coins ?? 150,
      shards: save.shards ?? 12,
      unlockedTerritories: unlocked,
      completedTerritories: completed,
      storyFlags: save.storyFlags ?? {},
      lastDefeatedStage: null,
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
        x: 110,
        y: 252,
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
    set((state) => ({
      heroine: { ...state.heroine, ...partial },
    }));
  },

  damageHeroine: (amount) => {
    const currentHp = get().heroine.hp;
    const nextHp = Math.max(0, currentHp - Math.max(0, amount));
    set((state) => ({
      heroine: { ...state.heroine, hp: nextHp },
    }));
    return nextHp === 0;
  },

  healHeroine: (amount) => {
    set((state) => ({
      heroine: {
        ...state.heroine,
        hp: Math.min(state.heroine.maxHp, state.heroine.hp + Math.max(0, amount)),
        magic: Math.min(state.heroine.maxMagic, state.heroine.magic + Math.floor(amount * 0.5)),
      },
    }));
  },

  updateCompanion: (partial) => {
    set((state) => ({
      companion: { ...state.companion, ...partial },
    }));
  },

  updateBoss: (boss) => set({ boss }),

  addShards: (amount) => {
    set((state) => ({
      shards: state.shards + amount,
      coins: state.coins + amount * 10,
    }));
  },

  addDominance: (amount) => {
    set((state) => {
      const next = Math.min(100, Math.max(0, state.heroine.dominanceMeter + amount));
      return {
        heroine: { ...state.heroine, dominanceMeter: next },
      };
    });
  },

  consumeDominance: () => {
    const current = get().heroine.dominanceMeter;
    if (current >= 100) {
      set((state) => ({
        heroine: {
          ...state.heroine,
          dominanceMeter: 0,
          isDominanceMode: true,
        },
      }));
      setTimeout(() => {
        set((state) => ({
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

  setStoryFlag: (flag, value = true) => {
    set((state) => ({
      storyFlags: { ...state.storyFlags, [flag]: value },
    }));
  },

  completeTerritoryStage: (territoryId) => {
    const cfg = TERRITORY_STAGE_CONFIGS[territoryId];
    const nextId = cfg.boss.nextTerritoryId;

    set((state) => {
      const unlocked =
        nextId && !state.unlockedTerritories.includes(nextId)
          ? [...state.unlockedTerritories, nextId]
          : state.unlockedTerritories;
      const completed = state.completedTerritories.includes(territoryId)
        ? state.completedTerritories
        : [...state.completedTerritories, territoryId];

      return {
        unlockedTerritories: unlocked,
        completedTerritories: completed,
        storyFlags: { ...state.storyFlags, [`cleared_${territoryId}`]: true },
        lastDefeatedStage: {
          territoryId,
          bossName: `${cfg.boss.name} (${cfg.boss.title})`,
          bossPortraitId: cfg.boss.portraitAssetId,
          rewards: cfg.boss.rewards,
          nextTerritoryId: nextId,
        },
      };
    });
    get().saveCurrentProgress();
  },

  travelToTerritory: (territoryId) => {
    const cfg = TERRITORY_STAGE_CONFIGS[territoryId];
    useUIStore.getState().closeAllOverlays();
    set((state) => ({
      currentTerritoryId: territoryId,
      currentTerritoryName: cfg.name,
      currentCheckpointId: `${territoryId}-start`,
      currentCheckpointName: cfg.shrineName,
      chapterName: cfg.chapterTitle,
      objectiveText: cfg.objective,
      boss: null,
      isPaused: false,
      lastDefeatedStage: null,
      unlockedTerritories: state.unlockedTerritories.includes(territoryId)
        ? state.unlockedTerritories
        : [...state.unlockedTerritories, territoryId],
      heroine: {
        ...state.heroine,
        hp: state.heroine.maxHp,
        magic: state.heroine.maxMagic,
      },
    }));
    get().saveCurrentProgress();
    gameEventBus.emit('UI:CHANGE_TERRITORY', { territoryId });
  },

  incrementPlaytime: () => {
    if (!get().isPaused) {
      set((state) => ({ playtimeSeconds: state.playtimeSeconds + 1 }));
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
      unlockedTerritories,
      completedTerritories,
      storyFlags,
    } = get();
    if (activeSlotId === null) return;

    const completionPercentage = Math.min(100, Math.max(5, Math.round((completedTerritories.length / 3) * 100) || 5));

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
      unlockedTerritories,
      storyFlags,
      completionPercentage,
    });
  },

  resetSession: () => {
    set({
      activeSlotId: null,
      activeSave: null,
      boss: null,
      isPaused: false,
      lastDefeatedStage: null,
    });
  },
}));
