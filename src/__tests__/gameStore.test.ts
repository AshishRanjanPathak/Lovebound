import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../stores/useGameStore';

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetSession();
    useGameStore.getState().updateHeroine({
      hp: 100,
      maxHp: 100,
      magic: 80,
      maxMagic: 80,
      dominanceMeter: 20,
      isDominanceMode: false,
    });
    useGameStore.getState().updateBoss(null);
  });

  it('caps heroine damage at 0 and reports defeat', () => {
    const firstHit = useGameStore.getState().damageHeroine(40);
    expect(firstHit).toBe(false);
    expect(useGameStore.getState().heroine.hp).toBe(60);

    const lethalHit = useGameStore.getState().damageHeroine(999);
    expect(lethalHit).toBe(true);
    expect(useGameStore.getState().heroine.hp).toBe(0);
  });

  it('heals heroine without exceeding maxHp', () => {
    useGameStore.getState().damageHeroine(50);
    useGameStore.getState().healHeroine(100);
    expect(useGameStore.getState().heroine.hp).toBe(100);
  });

  it('tracks dominance meter and activates rage only at 100%', () => {
    expect(useGameStore.getState().consumeDominance()).toBe(false);
    useGameStore.getState().addDominance(80);
    expect(useGameStore.getState().heroine.dominanceMeter).toBe(100);
    expect(useGameStore.getState().consumeDominance()).toBe(true);
    expect(useGameStore.getState().heroine.isDominanceMode).toBe(true);
    expect(useGameStore.getState().heroine.dominanceMeter).toBe(0);
  });

  it('updates shards, coins, and boss status', () => {
    const startShards = useGameStore.getState().shards;
    const startCoins = useGameStore.getState().coins;
    useGameStore.getState().addShards(5);
    expect(useGameStore.getState().shards).toBe(startShards + 5);
    expect(useGameStore.getState().coins).toBe(startCoins + 50);

    useGameStore.getState().updateBoss({
      id: 'hata-mirage',
      name: 'HATA (Mirage)',
      title: 'Gremlin Trickster Prototype',
      hp: 260,
      maxHp: 260,
      active: true,
    });
    expect(useGameStore.getState().boss?.active).toBe(true);
    expect(useGameStore.getState().boss?.hp).toBe(260);
  });

  it('unlocks subsequent realms on boss defeat and travels between domains', () => {
    const store = useGameStore.getState();
    store.completeTerritoryStage('gremlin-woods');
    expect(useGameStore.getState().completedTerritories).toContain('gremlin-woods');
    expect(useGameStore.getState().unlockedTerritories).toContain('enchanted-district');
    expect(useGameStore.getState().lastDefeatedStage?.nextTerritoryId).toBe('enchanted-district');

    store.travelToTerritory('enchanted-district');
    expect(useGameStore.getState().currentTerritoryId).toBe('enchanted-district');
    expect(useGameStore.getState().currentTerritoryName).toBe('Enchanted District');

    store.completeTerritoryStage('enchanted-district');
    expect(useGameStore.getState().unlockedTerritories).toContain('greedlands');
    expect(useGameStore.getState().lastDefeatedStage?.nextTerritoryId).toBe('greedlands');

    store.completeTerritoryStage('greedlands');
    expect(useGameStore.getState().lastDefeatedStage?.nextTerritoryId).toBeNull();
  });
});
