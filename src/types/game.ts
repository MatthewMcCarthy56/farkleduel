export type DiceFace = 1 | 2 | 3 | 4 | 5 | 6;

export type DiceTier =
  | "standard"
  | "lucky"
  | "weighted"
  | "exploding"
  | "wild"
  | "odd_bias"
  | "even_bias"
  | "combo_hunter"
  | "sniper"
  | "precision"
  | "healing"
  | "amplifier"
  | "cursed"
  | "frozen"
  | "dagger"
  | "trident"
  | "five_hunter"
  | "leech"
  | "mirror"
  | "phantom";

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export const RARITY_COLOR: Record<Rarity, string> = {
  common:    "#9ca3af",
  uncommon:  "#22c55e",
  rare:      "#3b82f6",
  epic:      "#a855f7",
  legendary: "#f59e0b",
};

export const RARITY_LABEL: Record<Rarity, string> = {
  common:    "Common",
  uncommon:  "Uncommon",
  rare:      "Rare",
  epic:      "Epic",
  legendary: "Legendary",
};

export interface Die {
  id: string;
  face: DiceFace;
  tier: DiceTier;
  level: number;           // 1–3; determines effect potency
  rarity: Rarity;
  isSelected: boolean;
  isLocked: boolean;       // locked from a previous mini-roll this turn
  isAnimating: boolean;
  wildFace?: DiceFace;     // wild tier: player-declared face overrides rolled face
  weightedRerollUsed?: boolean; // weighted tier: free reroll used this turn
  wildUsesLeft?: number;   // wild tier: declarations remaining this turn
}

export type TurnPhase = "rolling" | "selecting" | "banked" | "busted";

export type GameStatus = "waiting" | "in_progress" | "completed" | "abandoned";

export interface PlayerState {
  id: string;
  name: string;
  totalScore: number;        // cumulative banked score (stats display)
  turnScore: number;         // accumulated from locked dice this turn
  hp: number;
  maxHp: number;
  dice: Die[];
  turnPhase: TurnPhase;
  powerUps: PowerUpId[];
  // existing active flags
  hotStreakActive: boolean;  // next bank deals 2× damage
  sabotageIncoming: boolean; // opponent queued sabotage; forces a reroll on next roll
  scoringUpgrades: ScoringUpgrades;
  // new per-turn flags (cleared at turn end)
  overdriveActive?: boolean;    // overdrive: tier effects boosted for this roll
  gamblerActive?: boolean;      // gambler: next bank is a coin flip
  loadedRollActive?: boolean;   // loaded_roll: next die click rerolls instead of selects
  // new persistent flags
  barrierHp?: number;           // barrier: absorbs this many HP of incoming damage
  momentumStacks?: number;      // momentum: consecutive bank count (×1.05 per stack)
  exploitActive?: boolean;      // exploit: deal 800 bonus damage if opponent busts
  chainLightningActive?: boolean; // chain_lightning: next bank also saps missing-HP %
  // incoming flags (set by opponent)
  hexIncoming?: boolean;        // hex: one die is forced non-scoring this roll
  frozenTurn?: boolean;         // freeze: this player's next turn is skipped
  // rewind snapshot (saved before each roll, cleared after use)
  rewindDice?: Die[];
  rewindTurnScore?: number;
}

export interface ScoringUpgrades {
  single1?: number;      // pts per single 1 (default 100)
  single5?: number;      // pts per single 5 (default 50)
  threeOfAKind?: number; // multiplier on all three-of-a-kind base (default 1)
  fourOfAKind?: number;  // multiplier on four-of-a-kind (applied to three-base, default 2)
  fiveOfAKind?: number;  // multiplier on five-of-a-kind (applied to three-base, default 4)
  sixOfAKind?: number;   // multiplier on six-of-a-kind (applied to three-base, default 8)
  straight?: number;     // pts for straight 1-6 (default 1500)
  threePairs?: number;   // pts for three pairs (default 1500)
}

export const SCORE_UPGRADE_TIERS: Record<keyof ScoringUpgrades, {
  base: number;
  label: string;
  desc: string;
  tiers: Array<{ value: number; cost: number; display: string }>;
}> = {
  single1:      { base: 100,  label: "Single 1",        desc: "Pts per single 1",                    tiers: [{ value: 150, cost: 200,  display: "150 pts" }, { value: 200,  cost: 500,  display: "200 pts" }] },
  single5:      { base: 50,   label: "Single 5",        desc: "Pts per single 5",                    tiers: [{ value: 75,  cost: 150,  display: "75 pts"  }, { value: 100,  cost: 350,  display: "100 pts" }] },
  threeOfAKind: { base: 1,    label: "Three of a Kind", desc: "Multiplier on three-of-a-kind base",  tiers: [{ value: 1.5, cost: 400,  display: "×1.5"   }, { value: 2,    cost: 900,  display: "×2"      }] },
  fourOfAKind:  { base: 2,    label: "Four of a Kind",  desc: "Multiplier on four-of-a-kind base",   tiers: [{ value: 3,   cost: 300,  display: "×3"     }, { value: 4,    cost: 700,  display: "×4"      }] },
  fiveOfAKind:  { base: 4,    label: "Five of a Kind",  desc: "Multiplier on five-of-a-kind base",   tiers: [{ value: 6,   cost: 450,  display: "×6"     }, { value: 8,    cost: 1000, display: "×8"      }] },
  sixOfAKind:   { base: 8,    label: "Six of a Kind",   desc: "Multiplier on six-of-a-kind base",    tiers: [{ value: 12,  cost: 600,  display: "×12"    }, { value: 16,   cost: 1400, display: "×16"     }] },
  straight:     { base: 1500, label: "Straight",        desc: "Pts for 1-2-3-4-5-6",                tiers: [{ value: 2000, cost: 350, display: "2,000"  }, { value: 2500, cost: 800,  display: "2,500"   }] },
  threePairs:   { base: 1500, label: "Three Pairs",     desc: "Pts for three pairs",                 tiers: [{ value: 2000, cost: 350, display: "2,000"  }, { value: 2500, cost: 800,  display: "2,500"   }] },
};

export type PowerUpId =
  | "insurance"
  | "hot_streak"
  | "sabotage"
  | "second_chance"
  // Offensive
  | "hex"
  | "chain_lightning"
  | "exploit"
  | "freeze"
  // Defensive
  | "barrier"
  | "resilience"
  | "momentum"
  // Turn manipulation
  | "rewind"
  | "loaded_roll"
  // Dice/score manipulation
  | "converter"
  | "jackpot"
  | "gambler"
  // Utility
  | "overdrive"
  | "swap";

export interface PowerUp {
  id: PowerUpId;
  name: string;
  description: string;
  type: "active" | "passive";
  cost: number;
}

export interface GameModifiers {
  bustDamage?: number;  // extra self-HP damage the rolling player takes on each bust
}

export interface GameState {
  id: string;
  status: GameStatus;
  currentPlayerId: string;
  player1: PlayerState;
  player2: PlayerState;
  lastSkippedPlayerId?: string; // set when freeze causes a turn to be skipped
  modifiers?: GameModifiers;
}

export interface ScoreResult {
  score: number;
  combinations: ScoringCombination[];
  isValid: boolean;
}

export interface ScoringCombination {
  label: string;
  diceIds: string[];
  points: number;
}

// Socket event payloads
export interface RollPayload {
  gameId: string;
  playerId: string;
}

export interface SelectDiePayload {
  gameId: string;
  playerId: string;
  dieId: string;
}

export interface BankPayload {
  gameId: string;
  playerId: string;
}

export interface PowerUpPayload {
  gameId: string;
  playerId: string;
  powerUpId: PowerUpId;
  targetId?: string;
}
