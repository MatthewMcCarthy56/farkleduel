import type { GameState, PlayerState } from "@/types/game";
import type { Difficulty } from "@/types/campaign";
import {
  findScoringCombinations,
  checkHotDice,
  getPlayer,
  getOpponent,
} from "@/lib/game-engine";

export interface AIDecision {
  scoringDieIds: string[];
  shouldBank: boolean;
}

/**
 * Decides which dice to keep and whether to bank, based on the current
 * game state and AI difficulty.
 */
export function makeAIDecision(
  game: GameState,
  aiPlayerId: string,
  difficulty: Difficulty
): AIDecision {
  const player   = getPlayer(game, aiPlayerId);
  const opponent = getOpponent(game, aiPlayerId);

  const rolled = player.dice.filter(d => !d.isLocked);
  const combos = findScoringCombinations(rolled);
  const scoringDieIds = combos.flatMap(c => c.diceIds);

  const additionalScore = combos.reduce((s, c) => s + c.points, 0);
  const projectedTurn   = player.turnScore + additionalScore;
  const projectedDamage = projectedTurn; // HP is 100×, damage = raw score
  const remainingCount  = rolled.filter(d => !scoringDieIds.includes(d.id)).length;

  // Hot dice: always continue
  if (checkHotDice(rolled)) return { scoringDieIds, shouldBank: false };

  // Kill shot: banking now would reduce opponent to 0 HP
  if (projectedDamage >= opponent.hp) return { scoringDieIds, shouldBank: true };

  const shouldBank = bankDecision({
    difficulty,
    projectedTurn,
    projectedDamage,
    remainingCount,
    playerHp:   player.hp,
    opponentHp: opponent.hp,
  });

  return { scoringDieIds, shouldBank };
}

interface BankDecisionInput {
  difficulty: Difficulty;
  projectedTurn: number;
  projectedDamage: number;
  remainingCount: number;
  playerHp: number;
  opponentHp: number;
}

function bankDecision({
  difficulty,
  projectedTurn,
  projectedDamage,
  remainingCount,
  playerHp,
  opponentHp,
}: BankDecisionInput): boolean {

  // Panic mode: low HP → be more aggressive
  const panicMode = playerHp <= 2000;

  switch (difficulty) {
    case "easy":
      if (remainingCount <= 1) return projectedTurn >= 150;
      return projectedTurn >= 250 + Math.random() * 200;

    case "medium":
      if (remainingCount <= 1) return projectedTurn >= 200;
      if (remainingCount === 2) return projectedTurn >= 350;
      return projectedTurn >= 500;

    case "hard":
      if (remainingCount <= 1) return projectedTurn >= 300;
      if (remainingCount === 2) return projectedTurn >= 450;
      if (panicMode && remainingCount >= 4) return false; // push hard when low HP
      return projectedTurn >= 700;

    case "extreme": {
      if (remainingCount <= 1) return projectedTurn >= 350;
      if (remainingCount === 2) return projectedTurn >= 550;
      const bustProb = BUST_PROB[remainingCount] ?? 0.3;
      if (panicMode && remainingCount >= 4) return false;
      return projectedTurn * (1 - bustProb) < projectedTurn * 0.6;
    }
  }
}

// Approximate P(bust) for N dice in standard Farkle
const BUST_PROB: Record<number, number> = {
  1: 0.667,
  2: 0.444,
  3: 0.278,
  4: 0.178,
  5: 0.077,
  6: 0.023,
};
