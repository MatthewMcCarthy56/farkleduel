import type { Die, DiceFace, DiceTier, Rarity } from "@/types/game";
import type { CollectedDie } from "@/types/dice";
import { nanoid } from "nanoid";

// ─── Factories ────────────────────────────────────────────────────────────────

export function createDie(tier: DiceTier = "standard", level = 1, rarity: Rarity = "common"): Die {
  return {
    id: nanoid(),
    face: rollFace(tier, level),
    tier,
    level,
    rarity,
    isSelected: false,
    isLocked: false,
    isAnimating: false,
  };
}

export function createDieFromCollected(cd: CollectedDie): Die {
  return createDie(cd.tier, cd.level, cd.rarity);
}

// ─── Rolling ──────────────────────────────────────────────────────────────────

/**
 * Rolls all unlocked dice, applying each die's tier+level effect.
 * Pass overdrive=true to roll every non-standard die at level+1 (capped at 3).
 * Mirror and phantom dice are resolved in a second pass after all other dice land.
 * Returns a new array; never mutates.
 */
export function rollDice(dice: Die[], overdrive = false): Die[] {
  // Phase 1: roll all dice; mirror/phantom get a placeholder stdFace
  const phase1 = dice.map(die => {
    if (die.isLocked) return die;
    const effectiveLevel = overdrive && die.tier !== "standard"
      ? Math.min(die.level + 1, 3)
      : die.level;
    const isContextDie = die.tier === "mirror" || die.tier === "phantom";
    return {
      ...die,
      face: isContextDie ? stdFace() : rollFace(die.tier, effectiveLevel),
      wildFace: undefined,
      weightedRerollUsed: false,
      wildUsesLeft: die.tier === "wild" ? (die.wildUsesLeft ?? effectiveLevel) : undefined,
      isSelected: false,
      isAnimating: true,
    };
  });

  // Phase 2: resolve mirror/phantom based on what the other dice rolled
  const otherFaces: DiceFace[] = phase1
    .filter(d => !d.isLocked && d.tier !== "mirror" && d.tier !== "phantom")
    .map(d => d.face);

  return phase1.map(die => {
    if (die.isLocked || (die.tier !== "mirror" && die.tier !== "phantom")) return die;
    const effectiveLevel = overdrive ? Math.min(die.level + 1, 3) : die.level;
    const face = die.tier === "mirror"
      ? mirrorFace(otherFaces, effectiveLevel)
      : phantomFace(otherFaces, effectiveLevel);
    return { ...die, face };
  });
}

/** Reroll a single die (used by loaded_roll power-up). Returns updated die. */
export function rerollDie(die: Die): Die {
  return {
    ...die,
    face: rollFace(die.tier, die.level),
    wildFace: undefined,
    isAnimating: true,
  };
}

// ─── Per-tier face generation (level-aware) ───────────────────────────────────

function rollFace(tier: DiceTier, level: number): DiceFace {
  switch (tier) {
    case "lucky":        return luckyFace(level);
    case "weighted":     return weightedFace(level);
    case "exploding":    return explodingFace(level);
    case "odd_bias":     return oddBiasFace(level);
    case "even_bias":    return evenBiasFace(level);
    case "combo_hunter": return comboHunterFace(level);
    case "sniper":       return sniperFace(level);
    case "precision":    return precisionFace(level);
    case "cursed":       return cursedFace(level);
    case "frozen":       return frozenFace(level);
    case "dagger":       return daggerFace(level);
    case "trident":      return tridentFace(level);
    case "five_hunter":  return fiveHunterFace(level);
    // wild, healing, amplifier, leech, mirror, phantom: roll randomly; effects applied elsewhere
    default:             return stdFace();
  }
}

/** Standard d6 — equal 1/6 probability for each face. */
function stdFace(): DiceFace {
  return (Math.ceil(Math.random() * 6) as DiceFace);
}

/**
 * Lucky die — biased toward 1s and 5s.
 *   L1: each ~24.2%  (base + 7.5%)
 *   L2: each ~29.2%  (base + 12.5%)
 *   L3: each ~34.2%  (base + 17.5%)
 * Remaining probability split evenly among 2, 3, 4, 6.
 */
function luckyFace(level: number): DiceFace {
  const bonus = level === 1 ? 0.075 : level === 2 ? 0.125 : 0.175;
  const high = 1 / 6 + bonus;
  const low  = (1 - 2 * high) / 4;
  const r = Math.random();
  if (r < high)           return 1;
  if (r < 2 * high)       return 5;
  if (r < 2 * high + low)     return 2;
  if (r < 2 * high + 2 * low) return 3;
  if (r < 2 * high + 3 * low) return 4;
  return 6;
}

/**
 * Weighted die — non-scoring faces (2,3,4,6) get a second chance.
 *   L1: 40% reroll chance
 *   L2: 70% reroll chance
 *   L3: guaranteed reroll (always gets a second chance)
 */
function weightedFace(level: number): DiceFace {
  const face = stdFace();
  if (face !== 1 && face !== 5) {
    const rerollChance = level === 1 ? 0.40 : level === 2 ? 0.70 : 1.0;
    if (Math.random() < rerollChance) return stdFace();
  }
  return face;
}

/**
 * Exploding die — rolling a 6 grants a free re-roll.
 *   L1: 80% chance the 6 explodes
 *   L2: 100% — every 6 always re-rolls
 *   L3: 100% — if the re-roll is also a 6, it cascades once more
 */
function explodingFace(level: number): DiceFace {
  const face = stdFace();
  if (face === 6) {
    const explodeChance = level === 1 ? 0.8 : 1.0;
    if (Math.random() < explodeChance) {
      const second = stdFace();
      if (level >= 3 && second === 6) return stdFace(); // one cascade
      return second;
    }
  }
  return face;
}

/**
 * Odd-bias die — biased toward odd faces (1, 3, 5).
 *   L1: odd faces each ~22.2%  (+5.5% vs base 16.7%), even each ~11.1%
 *   L2: odd faces each ~26.7%  (+10%), even each ~6.7%
 *   L3: odd faces each ~30%    (+13.3%), even each ~3.3%
 */
function oddBiasFace(level: number): DiceFace {
  const bonus = level === 1 ? 0.055 : level === 2 ? 0.10 : 0.133;
  const high = 1 / 6 + bonus; // each of 1, 3, 5
  const low  = 1 / 6 - bonus; // each of 2, 4, 6
  const r = Math.random();
  if (r < high)           return 1;
  if (r < 2 * high)       return 3;
  if (r < 3 * high)       return 5;
  if (r < 3 * high + low) return 2;
  if (r < 3 * high + 2 * low) return 4;
  return 6;
}

/**
 * Even-bias die — specialised toward 6s for high-value three-of-a-kind building.
 * Three 6s = 600 pts base (highest non-1 three-of-a-kind), making this the premier
 * combo-damage die when stacked in sets of three or more.
 *   L1: 6 → 40%, others 12% each
 *   L2: 6 → 55%, others 9% each
 *   L3: 6 → 70%, others 6% each
 */
function evenBiasFace(level: number): DiceFace {
  const p6    = level === 1 ? 0.40 : level === 2 ? 0.55 : 0.70;
  const pRest = (1 - p6) / 5;
  const r = Math.random();
  if (r < pRest)               return 1;
  if (r < 2 * pRest)           return 2;
  if (r < 3 * pRest)           return 3;
  if (r < 4 * pRest)           return 4;
  if (r < 5 * pRest)           return 5;
  return 6;
}

/**
 * Combo-hunter die — biased toward 4s at all levels for reliable three-of-a-kind building.
 * Keeping the same face across levels means upgrading never breaks an existing combo setup.
 *   L1: 38% chance of 4  (three 4s = 400 pts)
 *   L2: 52% chance of 4
 *   L3: 65% chance of 4
 */
function comboHunterFace(level: number): DiceFace {
  const pTarget = level === 1 ? 0.38 : level === 2 ? 0.52 : 0.65;
  const pOther  = (1 - pTarget) / 5;
  const r = Math.random();
  if (r < pTarget)              return 4;
  if (r < pTarget + pOther)     return 1;
  if (r < pTarget + 2 * pOther) return 2;
  if (r < pTarget + 3 * pOther) return 3;
  if (r < pTarget + 4 * pOther) return 5;
  return 6;
}

/**
 * Sniper die — extreme bias toward 1s.
 *   L1: 1 → 40%, others 12% each
 *   L2: 1 → 55%, others 9% each
 *   L3: 1 → 70%, others 6% each
 */
function sniperFace(level: number): DiceFace {
  const p1    = level === 1 ? 0.40 : level === 2 ? 0.55 : 0.70;
  const pRest = (1 - p1) / 5;
  const r = Math.random();
  if (r < p1)              return 1;
  if (r < p1 + pRest)     return 2;
  if (r < p1 + 2 * pRest) return 3;
  if (r < p1 + 3 * pRest) return 4;
  if (r < p1 + 4 * pRest) return 5;
  return 6;
}

/**
 * Precision die — biased toward BOTH scoring faces (1s and 5s).
 * Unlike Sniper which specialises in 1s only, Precision reliably produces
 * any scoring single — a different risk/reward profile at the same rarity.
 *   L1: 1 & 5 each → 28%, others 11% each
 *   L2: 1 & 5 each → 35%, others 7.5% each
 *   L3: 1 & 5 each → 42%, others 4% each
 */
function precisionFace(level: number): DiceFace {
  const pScore = level === 1 ? 0.28 : level === 2 ? 0.35 : 0.42; // each of 1, 5
  const pOther = (1 - 2 * pScore) / 4;                            // each of 2, 3, 4, 6
  const r = Math.random();
  if (r < pScore)                   return 1;
  if (r < 2 * pScore)               return 5;
  if (r < 2 * pScore + pOther)      return 2;
  if (r < 2 * pScore + 2 * pOther)  return 3;
  if (r < 2 * pScore + 3 * pOther)  return 4;
  return 6;
}

/**
 * Cursed die — pact with darkness. Chance of forced non-scoring face,
 * but scoring combos this die joins score ×1.5 (L1) or ×2 (L2).
 * The face penalty:
 *   L1: 25% chance of a random non-scoring face (2, 3, 4, or 6)
 *   L2: 15% chance
 */
function cursedFace(level: number): DiceFace {
  const bustChance = level === 1 ? 0.25 : 0.15;
  if (Math.random() < bustChance) {
    const busters: DiceFace[] = [2, 3, 4, 6];
    return busters[Math.floor(Math.random() * busters.length)];
  }
  return stdFace();
}

/**
 * Frozen die — bias toward 1s and 5s (the two single-scoring faces).
 * The UI auto-selects this die when it shows 1 or 5 (handled in state.ts).
 *   L1: 1 and 5 each 20%, others 15% each  (small bias + auto-select)
 *   L2: 1 and 5 each 25%, others 12.5% each
 *   L3: 1 and 5 each 35%, others 7.5% each
 */
function frozenFace(level: number): DiceFace {
  const pHigh = level === 1 ? 0.20 : level === 2 ? 0.25 : 0.35; // each of 1, 5
  const pLow  = (1 - 2 * pHigh) / 4;                            // each of 2, 3, 4, 6
  const r = Math.random();
  if (r < pHigh)             return 1;
  if (r < 2 * pHigh)        return 5;
  if (r < 2 * pHigh + pLow) return 2;
  if (r < 2 * pHigh + 2 * pLow) return 3;
  if (r < 2 * pHigh + 3 * pLow) return 4;
  return 6;
}

/**
 * Dagger die — extreme bias toward 2s for three-of-a-kind building.
 *   L1: 38% chance of 2, others ~12.4% each
 *   L2: 52% chance of 2, others ~12% each
 *   L3: 65% chance of 2, others ~8.75% each
 */
function daggerFace(level: number): DiceFace {
  const pTarget = level === 1 ? 0.38 : level === 2 ? 0.52 : 0.65;
  const pOther  = (1 - pTarget) / 5;
  const r = Math.random();
  if (r < pTarget)              return 2;
  if (r < pTarget + pOther)     return 1;
  if (r < pTarget + 2 * pOther) return 3;
  if (r < pTarget + 3 * pOther) return 4;
  if (r < pTarget + 4 * pOther) return 5;
  return 6;
}

/**
 * Trident die — extreme bias toward 3s for three-of-a-kind building.
 *   L1: 38% chance of 3, others ~12.4% each
 *   L2: 52% chance of 3, others ~12% each
 *   L3: 65% chance of 3, others ~8.75% each
 */
function tridentFace(level: number): DiceFace {
  const pTarget = level === 1 ? 0.38 : level === 2 ? 0.52 : 0.65;
  const pOther  = (1 - pTarget) / 5;
  const r = Math.random();
  if (r < pTarget)              return 3;
  if (r < pTarget + pOther)     return 1;
  if (r < pTarget + 2 * pOther) return 2;
  if (r < pTarget + 3 * pOther) return 4;
  if (r < pTarget + 4 * pOther) return 5;
  return 6;
}

/**
 * Five-hunter die — strong bias toward 5s.
 * The 5-focused complement to the Sniper die (which hunts 1s).
 *   L1: 5 → 40%, others 12% each
 *   L2: 5 → 55%, others 9% each
 *   L3: 5 → 70%, others 6% each
 */
function fiveHunterFace(level: number): DiceFace {
  const p5    = level === 1 ? 0.40 : level === 2 ? 0.55 : 0.70;
  const pRest = (1 - p5) / 5;
  const r = Math.random();
  if (r < p5)              return 5;
  if (r < p5 + pRest)     return 1;
  if (r < p5 + 2 * pRest) return 2;
  if (r < p5 + 3 * pRest) return 3;
  if (r < p5 + 4 * pRest) return 4;
  return 6;
}

/**
 * Mirror die — after all other dice land, copies the most common face showing.
 * Tie-break: highest face value wins (6 > 5 > 4 > 3 > 2 > 1).
 *   L1: 70% activation chance (misses roll normally)
 *   L2: always activates
 */
function mirrorFace(otherFaces: DiceFace[], level: number): DiceFace {
  if (Math.random() >= (level >= 2 ? 1.0 : 0.70) || otherFaces.length === 0) return stdFace();
  const counts: Partial<Record<DiceFace, number>> = {};
  for (const f of otherFaces) counts[f] = (counts[f] ?? 0) + 1;
  let bestFace: DiceFace = 1;
  let bestCount = 0;
  for (let f = 6; f >= 1; f--) {
    const c = counts[f as DiceFace] ?? 0;
    if (c >= bestCount) { bestCount = c; bestFace = f as DiceFace; }
  }
  return bestFace;
}

/**
 * Phantom die — after all other dice land, becomes the face that best completes
 * the highest-value combo. Priority: 1 (1000 pts), 6, 5, 4, 3, 2.
 * Falls back to stdFace if no face appears more than once.
 *   L1: 70% activation chance
 *   L2: always activates
 */
function phantomFace(otherFaces: DiceFace[], level: number): DiceFace {
  if (Math.random() >= (level >= 2 ? 1.0 : 0.70) || otherFaces.length === 0) return stdFace();
  const counts: Partial<Record<DiceFace, number>> = {};
  for (const f of otherFaces) counts[f] = (counts[f] ?? 0) + 1;
  // Pick the face with the most occurrences; break ties by combo value
  const priority: DiceFace[] = [1, 6, 5, 4, 3, 2];
  let bestFace: DiceFace | null = null;
  let bestCount = 0;
  for (const f of priority) {
    const c = counts[f] ?? 0;
    if (c > bestCount) { bestCount = c; bestFace = f; }
  }
  return bestFace ?? stdFace();
}
