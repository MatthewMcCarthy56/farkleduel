import type { Die, DiceFace, ScoreResult, ScoringCombination, ScoringUpgrades } from "@/types/game";

// --- Public API ---

export function scoreDice(dice: Die[], upgrades: ScoringUpgrades = {}): ScoreResult {
  const combinations = findScoringCombinations(dice, upgrades);
  const score = combinations.reduce((sum, c) => sum + c.points, 0);
  return { score, combinations, isValid: combinations.length > 0 };
}

/**
 * Returns the optimal (highest-scoring) set of combinations present in dice.
 * Order: straight → three-pairs → N-of-a-kind (highest N first) → singles (1s, 5s).
 * Amplifier and cursed dice multiply the points of every combo they're in.
 */
export function findScoringCombinations(dice: Die[], upgrades: ScoringUpgrades = {}): ScoringCombination[] {
  if (dice.length === 0) return [];

  const faces = dice.map(effectiveFace);
  const counts = countFaces(faces);
  let result: ScoringCombination[] = [];

  // Special whole-hand combos (require exactly 6 dice)
  if (dice.length === 6) {
    if (isStraight(faces)) {
      result = [{ label: "Straight (1–6)", diceIds: dice.map(d => d.id), points: upgrades.straight ?? 1500 }];
      return applyDieMultipliers(result, dice);
    }
    if (isThreePairs(counts)) {
      result = [{ label: "Three Pairs", diceIds: dice.map(d => d.id), points: upgrades.threePairs ?? 1500 }];
      return applyDieMultipliers(result, dice);
    }
  }

  const usedIds = new Set<string>();
  const toakMult = upgrades.threeOfAKind ?? 1;
  const fourMult = upgrades.fourOfAKind  ?? 2;
  const fiveMult = upgrades.fiveOfAKind  ?? 4;
  const sixMult  = upgrades.sixOfAKind   ?? 8;

  // N-of-a-kind for each face value (highest N wins for each face)
  for (let f = 1; f <= 6; f++) {
    const face = f as DiceFace;
    const count = counts[face] ?? 0;
    if (count < 3) continue;

    const available = dice.filter(d => effectiveFace(d) === face && !usedIds.has(d.id));
    const threeBase = Math.round((face === 1 ? 1000 : face * 100) * toakMult);

    let n: number, label: string, points: number;
    if (count >= 6)      { n = 6; label = `Six ${face}s`;   points = threeBase * sixMult;  }
    else if (count >= 5) { n = 5; label = `Five ${face}s`;  points = threeBase * fiveMult; }
    else if (count >= 4) { n = 4; label = `Four ${face}s`;  points = threeBase * fourMult; }
    else                 { n = 3; label = `Three ${face}s`; points = threeBase; }

    const chosen = available.slice(0, n);
    chosen.forEach(d => usedIds.add(d.id));
    result.push({ label, diceIds: chosen.map(d => d.id), points });
  }

  // Singles: 1s and 5s not consumed by N-of-a-kind
  for (const die of dice) {
    if (usedIds.has(die.id)) continue;
    const f = effectiveFace(die);
    if (f === 1) {
      result.push({ label: "1", diceIds: [die.id], points: upgrades.single1 ?? 100 });
      usedIds.add(die.id);
    } else if (f === 5) {
      result.push({ label: "5", diceIds: [die.id], points: upgrades.single5 ?? 50 });
      usedIds.add(die.id);
    }
  }

  return applyDieMultipliers(result, dice);
}

/**
 * Applies per-die score multipliers for amplifier (×1.5/×2) and cursed (×1.5/×2) dice.
 * Each combo is boosted by the highest multiplier among its member dice.
 */
function applyDieMultipliers(combos: ScoringCombination[], dice: Die[]): ScoringCombination[] {
  const boosts = new Map<string, number>();
  for (const die of dice) {
    if (die.tier === "amplifier") boosts.set(die.id, die.level >= 2 ? 2 : 1.5);
    if (die.tier === "cursed")    boosts.set(die.id, die.level >= 2 ? 2 : 1.5);
  }
  if (boosts.size === 0) return combos;
  return combos.map(combo => {
    const boost = combo.diceIds
      .filter(id => boosts.has(id))
      .reduce((max, id) => Math.max(max, boosts.get(id)!), 1);
    if (boost <= 1) return combo;
    const label = boost === 2 ? `${combo.label} ×2` : `${combo.label} ×1.5`;
    return { ...combo, points: Math.round(combo.points * boost), label };
  });
}

/** True if no scoring combination exists in dice (player loses their turn score). */
export function isBust(dice: Die[]): boolean {
  return findScoringCombinations(dice).length === 0;
}

/**
 * True if every die in dice is covered by a scoring combination.
 * When this is true and the player locks them all, they trigger "hot dice"
 * and may roll all 6 again.
 */
export function checkHotDice(dice: Die[]): boolean {
  if (dice.length === 0) return false;
  const combos = findScoringCombinations(dice);
  const scoredIds = new Set(combos.flatMap(c => c.diceIds));
  return dice.every(d => scoredIds.has(d.id));
}

/**
 * Returns true if the given die is part of any scoring combination
 * within the full set of rolled (unlocked) dice. Used by the UI to
 * decide whether a die is selectable.
 */
export function canDieScore(die: Die, allRolledDice: Die[]): boolean {
  const combos = findScoringCombinations(allRolledDice);
  return combos.some(c => c.diceIds.includes(die.id));
}

// --- Private helpers ---

function effectiveFace(die: Die): DiceFace {
  return die.wildFace ?? die.face;
}

function countFaces(faces: DiceFace[]): Partial<Record<DiceFace, number>> {
  const counts: Partial<Record<DiceFace, number>> = {};
  for (const f of faces) counts[f] = (counts[f] ?? 0) + 1;
  return counts;
}

function isStraight(faces: DiceFace[]): boolean {
  const sorted = [...faces].sort((a, b) => a - b);
  return sorted.every((f, i) => f === i + 1);
}

function isThreePairs(counts: Partial<Record<DiceFace, number>>): boolean {
  const vals = Object.values(counts).filter((v): v is number => v !== undefined);
  return vals.length === 3 && vals.every(v => v === 2);
}
