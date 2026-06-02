import { nanoid } from "nanoid";
import type { Difficulty } from "@/types/campaign";
import type { Rarity } from "@/types/game";
import type { CollectedDie } from "@/types/dice";
import { DIE_CATALOG } from "@/types/dice";

// Rarity drop-rate table per difficulty
const WEIGHTS: Record<Difficulty, Record<Rarity, number>> = {
  easy:    { common: 0, uncommon: 65, rare: 28, epic: 7,  legendary: 0  },
  medium:  { common: 0, uncommon: 40, rare: 38, epic: 18, legendary: 4  },
  hard:    { common: 0, uncommon: 18, rare: 38, epic: 30, legendary: 14 },
  extreme: { common: 0, uncommon: 5,  rare: 25, epic: 40, legendary: 30 },
};

// Which catalog entries are available at each rarity
const BY_RARITY: Record<Rarity, typeof DIE_CATALOG> = {
  common:    [],
  uncommon:  DIE_CATALOG.filter(d => d.rarity === "uncommon"),
  rare:      DIE_CATALOG.filter(d => d.rarity === "rare"),
  epic:      DIE_CATALOG.filter(d => d.rarity === "epic"),
  legendary: DIE_CATALOG.filter(d => d.rarity === "legendary"),
};

function rollRarity(difficulty: Difficulty): Rarity {
  const w = WEIGHTS[difficulty];
  let r = Math.random() * 100;
  for (const [rarity, weight] of Object.entries(w) as [Rarity, number][]) {
    r -= weight;
    if (r <= 0) return rarity;
  }
  return "uncommon";
}

function pickFromRarity(rarity: Rarity): CollectedDie | null {
  let pool = BY_RARITY[rarity];
  if (!pool || pool.length === 0) {
    // Fallback up the rarity chain
    const order: Rarity[] = ["uncommon", "rare", "epic", "legendary"];
    for (const r of order) {
      if (BY_RARITY[r].length > 0) { pool = BY_RARITY[r]; break; }
    }
  }
  if (!pool || pool.length === 0) return null;
  const def = pool[Math.floor(Math.random() * pool.length)];
  return { uid: nanoid(), tier: def.tier, level: def.level, rarity: def.rarity };
}

/**
 * Generates 3 distinct (tier+level) draft options for the given difficulty.
 */
export function generateDraft(difficulty: Difficulty): CollectedDie[] {
  const results: CollectedDie[] = [];
  const seen = new Set<string>();
  let attempts = 0;

  while (results.length < 3 && attempts < 30) {
    attempts++;
    const rarity = rollRarity(difficulty);
    const die = pickFromRarity(rarity);
    if (!die) continue;
    const key = `${die.tier}-${die.level}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(die);
  }

  return results;
}
