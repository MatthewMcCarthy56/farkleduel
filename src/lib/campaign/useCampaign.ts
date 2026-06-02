"use client";

import { useState, useCallback, useEffect } from "react";
import type { CampaignState, MapNode } from "@/types/campaign";
import type { CollectedDie } from "@/types/dice";
import { getDieDef } from "@/types/dice";
import type { PowerUpId, ScoringUpgrades } from "@/types/game";
import { generateMap } from "./mapGenerator";

const SAVE_KEY = "farkle-campaign-v7";

const PLAYER_MAX_HP = 10_000;

interface CampaignSave {
  completed: string[];
  currentNodeId: string | null;  // last node the player completed — defines the active path
  collection: CollectedDie[];
  loadout: string[];
  map: MapNode[];
  powerUpCollection: PowerUpId[];
  coins: number;
  scoringUpgrades: ScoringUpgrades;
  playerHp: number;
  runModifierId: string | null;
  startingDraftDone: boolean;
}

const INITIAL_COLLECTION: CollectedDie[] = Array.from({ length: 6 }, (_, i) => ({
  uid: `std-${i}`,
  tier: "standard" as const,
  level: 1,
  rarity: "common" as const,
}));

function defaultSave(): CampaignSave {
  return {
    completed:        [],
    currentNodeId:    null,
    collection:       INITIAL_COLLECTION,
    loadout:          INITIAL_COLLECTION.map(d => d.uid),
    map:              generateMap(),
    powerUpCollection: [],
    coins:            0,
    scoringUpgrades:  {},
    playerHp:         PLAYER_MAX_HP,
    runModifierId:    null,
    startingDraftDone: false,
  };
}

function load(): CampaignSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<CampaignSave>;
    if (!parsed.map || parsed.map.length === 0) {
      return { ...defaultSave(), ...parsed, map: generateMap() };
    }
    return { coins: 0, scoringUpgrades: {}, currentNodeId: null, playerHp: PLAYER_MAX_HP, powerUpCollection: [], runModifierId: null, startingDraftDone: false, ...parsed } as CampaignSave;
  } catch {
    return defaultSave();
  }
}

function persist(save: CampaignSave) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch { /* ignore */ }
}

// Returns the nodes the player can visit next.
// Once a path is chosen, only the connections of the last completed node
// are offered — the player cannot backtrack or jump to a different branch.
function computeAvailable(currentNodeId: string | null, completed: string[], map: MapNode[]): string[] {
  if (currentNodeId === null) {
    // Start of campaign: offer all layer-0 nodes (nodes with no incoming)
    const hasIncoming = new Set(map.flatMap(n => n.connections));
    return map.filter(n => !hasIncoming.has(n.id)).map(n => n.id);
  }
  const current = map.find(n => n.id === currentNodeId);
  if (!current) return [];
  return current.connections.filter(id => !completed.includes(id));
}

export function useCampaign() {
  const [save, setSave] = useState<CampaignSave>(defaultSave);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSave(load());
    setHydrated(true);
  }, []);

  const updateSave = useCallback((fn: (prev: CampaignSave) => CampaignSave) => {
    setSave(prev => {
      const next = fn(prev);
      persist(next);
      return next;
    });
  }, []);

  const completeNode = useCallback((nodeId: string) => {
    updateSave(prev => {
      if (prev.completed.includes(nodeId)) return prev;
      return { ...prev, completed: [...prev.completed, nodeId], currentNodeId: nodeId };
    });
  }, [updateSave]);

  const addToCollection = useCallback((die: CollectedDie) => {
    updateSave(prev => ({ ...prev, collection: [...prev.collection, die] }));
  }, [updateSave]);

  const setLoadout = useCallback((uids: string[]) => {
    updateSave(prev => ({ ...prev, loadout: uids }));
  }, [updateSave]);

  const setPowerUpCollection = useCallback((ids: PowerUpId[]) => {
    updateSave(prev => ({ ...prev, powerUpCollection: ids }));
  }, [updateSave]);

  const addPowerUp = useCallback((id: PowerUpId) => {
    updateSave(prev => ({
      ...prev,
      powerUpCollection: prev.powerUpCollection.includes(id)
        ? prev.powerUpCollection
        : [...prev.powerUpCollection, id],
    }));
  }, [updateSave]);

  const earnCoins = useCallback((amount: number) => {
    updateSave(prev => ({ ...prev, coins: prev.coins + amount }));
  }, [updateSave]);

  const spendCoins = useCallback((amount: number) => {
    updateSave(prev => ({ ...prev, coins: Math.max(0, prev.coins - amount) }));
  }, [updateSave]);

  const upgradeScore = useCallback((key: keyof ScoringUpgrades, newValue: number) => {
    updateSave(prev => ({
      ...prev,
      scoringUpgrades: { ...prev.scoringUpgrades, [key]: newValue },
    }));
  }, [updateSave]);

  const setPlayerHp = useCallback((hp: number) => {
    updateSave(prev => ({ ...prev, playerHp: Math.max(0, Math.min(hp, PLAYER_MAX_HP)) }));
  }, [updateSave]);

  const upgradeDie = useCallback((uid: string) => {
    updateSave(prev => ({
      ...prev,
      collection: prev.collection.map(d => {
        if (d.uid !== uid || d.tier === "standard" || d.level >= 3) return d;
        const def = getDieDef(d.tier, d.level + 1);
        return { ...d, level: d.level + 1, rarity: def.rarity };
      }),
    }));
  }, [updateSave]);

  const setRunModifier = useCallback((id: string | null) => {
    updateSave(prev => ({ ...prev, runModifierId: id }));
  }, [updateSave]);

  const setStartingDraftDone = useCallback(() => {
    updateSave(prev => ({ ...prev, startingDraftDone: true }));
  }, [updateSave]);

  const resetCampaign = useCallback(() => {
    const fresh = defaultSave();
    setSave(fresh);
    persist(fresh);
  }, []);

  const resolvedLoadout: CollectedDie[] = (() => {
    const result = save.loadout
      .map(uid => save.collection.find(d => d.uid === uid))
      .filter((d): d is CollectedDie => d !== undefined)
      .slice(0, 6);
    while (result.length < 6) {
      const fallback = save.collection.find(d => !result.includes(d));
      if (fallback) result.push(fallback);
      else break;
    }
    return result;
  })();

  const campaignState: CampaignState = {
    completed: save.completed,
    available: hydrated ? computeAvailable(save.currentNodeId, save.completed, save.map) : [],
    map:       save.map,
  };

  return {
    state: campaignState,
    collection: save.collection,
    loadout: resolvedLoadout,
    powerUpCollection: save.powerUpCollection,
    coins: save.coins,
    scoringUpgrades: save.scoringUpgrades,
    playerHp: save.playerHp,
    playerMaxHp: PLAYER_MAX_HP,
    runModifierId: save.runModifierId,
    startingDraftDone: save.startingDraftDone,
    completeNode,
    addToCollection,
    setLoadout,
    setPowerUpCollection,
    addPowerUp,
    earnCoins,
    spendCoins,
    setPlayerHp,
    upgradeDie,
    upgradeScore,
    setRunModifier,
    setStartingDraftDone,
    resetCampaign,
    hydrated,
  };
}
