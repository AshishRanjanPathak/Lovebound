import { TerritoryId, TerritoryInfo } from '../types/game';

export const TERRITORIES_DATA: TerritoryInfo[] = [
  {
    id: 'gremlin-woods',
    name: 'Gremlin Woods',
    subtitle: 'Canopy of Whispers',
    description:
      'A shadowy enchanted forest veiled in bioluminescent mist. Deceptive tricksters lurk in the hollow boughs, weaving rumors to turn loved ones against each other.',
    bossName: 'HATA',
    bossTitle: 'Manipulative Gremlin Kingpin',
    status: 'current',
    recommendedLevel: 1,
  },
  {
    id: 'enchanted-district',
    name: 'Enchanted District',
    subtitle: 'The Gilded Labyrinth',
    description:
      'A luxurious court of illusions and intoxicating perfumes where vanity reigns. Enchantresses ensnare wanderers into unending masquerades.',
    bossName: 'BUNNY',
    bossTitle: 'Deceptive Enchantress',
    status: 'locked',
    recommendedLevel: 5,
  },
  {
    id: 'greedlands',
    name: 'Greedlands',
    subtitle: 'Crag of the Golden Spires',
    description:
      'A volcanic mountain quarry filled with colossal ancient decrees carved in stone. Ruthless tyrants hoard treasures and demand tributes in blood.',
    bossName: 'RISHI',
    bossTitle: 'Boar of the Colossal Tablet',
    status: 'locked',
    recommendedLevel: 10,
  },
];

export interface TerritoryStageConfig {
  id: TerritoryId;
  name: string;
  chapterTitle: string;
  objective: string;
  bossObjective: string;
  bgTexture: string;
  skyTop: number;
  skyBottom: number;
  veilTint: number;
  groundTint: number;
  deepTint: number;
  platformTint: number;
  lanternBloomColor: number;
  fireflyTints: number[];
  impTint: number;
  impHp: number;
  impSpeed: number;
  shrineName: string;
  boss: {
    id: 'hata' | 'bunny' | 'rishi';
    name: string;
    title: string;
    sheetKey: string;
    animKey: string;
    orbKey: string;
    portraitAssetId: string;
    accentColor: 'emerald' | 'fuchsia' | 'amber';
    accentHex: string;
    glowColor: number;
    maxHp: number;
    bodyWidth: number;
    bodyHeight: number;
    bodyOffsetX: number;
    bodyOffsetY: number;
    rewards: string[];
    nextTerritoryId: TerritoryId | null;
  };
}

export const TERRITORY_STAGE_CONFIGS: Record<TerritoryId, TerritoryStageConfig> = {
  'gremlin-woods': {
    id: 'gremlin-woods',
    name: 'Gremlin Woods',
    chapterTitle: 'ACT I: Gremlin Woods',
    objective: 'Traverse Gremlin Woods & confront HATA',
    bossObjective: 'Defeat HATA in the Whispering Clearing!',
    bgTexture: 'gremlin-woods-bg',
    skyTop: 0x0c0f1d,
    skyBottom: 0x241638,
    veilTint: 0x15112a,
    groundTint: 0xffffff,
    deepTint: 0xffffff,
    platformTint: 0xffffff,
    lanternBloomColor: 0xe9c77b,
    fireflyTints: [0xff79b7, 0xe9c77b, 0x8b5cf6],
    impTint: 0xffffff,
    impHp: 60,
    impSpeed: 62,
    shrineName: 'Whispering Grove Sanctuary Shrine',
    boss: {
      id: 'hata',
      name: 'HATA',
      title: 'Manipulative Gremlin Kingpin',
      sheetKey: 'hata-boss-sheet',
      animKey: 'hata-boss-hover',
      orbKey: 'gremlin-orb',
      portraitAssetId: 'boss-hata-portrait',
      accentColor: 'emerald',
      accentHex: '#34D399',
      glowColor: 0x34d399,
      maxHp: 260,
      bodyWidth: 52,
      bodyHeight: 68,
      bodyOffsetX: 22,
      bodyOffsetY: 14,
      rewards: ['25 Star Shards', '250 Gold Coins', 'Enchanted District Seal Broken'],
      nextTerritoryId: 'enchanted-district',
    },
  },
  'enchanted-district': {
    id: 'enchanted-district',
    name: 'Enchanted District',
    chapterTitle: 'ACT II: Enchanted District',
    objective: 'Navigate the Gilded Masquerade & break BUNNY’s spell',
    bossObjective: 'Defeat BUNNY inside the Roseglass Court!',
    bgTexture: 'enchanted-district-bg',
    skyTop: 0x170b2b,
    skyBottom: 0x3d1459,
    veilTint: 0x2a0f44,
    groundTint: 0xd8b4fe,
    deepTint: 0xc084fc,
    platformTint: 0xf9a8d4,
    lanternBloomColor: 0xff79b7,
    fireflyTints: [0xff79b7, 0xf472b6, 0xc084fc],
    impTint: 0xf472b6,
    impHp: 85,
    impSpeed: 82,
    shrineName: 'Roseglass Courtyard Sanctuary',
    boss: {
      id: 'bunny',
      name: 'BUNNY',
      title: 'Deceptive Enchantress',
      sheetKey: 'bunny-boss-sheet',
      animKey: 'bunny-boss-hover',
      orbKey: 'enchanted-orb',
      portraitAssetId: 'boss-bunny-portrait',
      accentColor: 'fuchsia',
      accentHex: '#F472B6',
      glowColor: 0xec4899,
      maxHp: 340,
      bodyWidth: 52,
      bodyHeight: 72,
      bodyOffsetX: 22,
      bodyOffsetY: 14,
      rewards: ['40 Star Shards', '400 Gold Coins', 'Greedlands Gate Unlocked'],
      nextTerritoryId: 'greedlands',
    },
  },
  greedlands: {
    id: 'greedlands',
    name: 'Greedlands',
    chapterTitle: 'ACT III: The Greedlands',
    objective: 'Storm the Obsidian Quarry & confront RISHI',
    bossObjective: 'Topple RISHI and his Colossal Tablet!',
    bgTexture: 'greedlands-bg',
    skyTop: 0x160a09,
    skyBottom: 0x451a11,
    veilTint: 0x2b120c,
    groundTint: 0xa8a29e,
    deepTint: 0x78716c,
    platformTint: 0xfbbf24,
    lanternBloomColor: 0xf97316,
    fireflyTints: [0xe9c77b, 0xf97316, 0xef4444],
    impTint: 0xf59e0b,
    impHp: 110,
    impSpeed: 76,
    shrineName: 'Gilded Vault Waypoint Shrine',
    boss: {
      id: 'rishi',
      name: 'RISHI',
      title: 'Boar of the Colossal Tablet',
      sheetKey: 'rishi-boss-sheet',
      animKey: 'rishi-boss-hover',
      orbKey: 'rishi-shard',
      portraitAssetId: 'boss-rishi-portrait',
      accentColor: 'amber',
      accentHex: '#E9C77B',
      glowColor: 0xe9c77b,
      maxHp: 440,
      bodyWidth: 70,
      bodyHeight: 82,
      bodyOffsetX: 20,
      bodyOffsetY: 16,
      rewards: ['75 Star Shards', '750 Gold Coins', 'Kingdom Restored & Campaign Clear!'],
      nextTerritoryId: null,
    },
  },
};
