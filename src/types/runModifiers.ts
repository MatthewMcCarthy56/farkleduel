import type { ScoringUpgrades } from "./game";

export interface RunModifier {
  id: string;
  name: string;
  icon: string;
  flavor: string;
  description: string;
  color: string;
  // Effects
  scoringOverride?: Partial<ScoringUpgrades>;
  maxHpMultiplier?: number;   // multiplies PLAYER_MAX_HP (default 1)
  bustDamage?: number;        // extra self-HP damage per bust
  coinMultiplier?: number;    // multiplies all coins earned (default 1)
  startingDieTier?: string;   // bonus die added to collection at run start (level 2)
  startingDieRarity?: string;
}

export const MODIFIER_POOL: RunModifier[] = [
  {
    id: "glass_jaw",
    name: "Glass Jaw",
    icon: "💀",
    flavor: "High risk, high reward.",
    description: "Player max HP reduced to 6,000. All coin rewards doubled.",
    color: "#ef4444",
    maxHpMultiplier: 0.6,
    coinMultiplier: 2,
  },
  {
    id: "iron_wall",
    name: "Iron Wall",
    icon: "🛡️",
    flavor: "Slow and steady wins the war.",
    description: "Player max HP increased to 14,000. Coin rewards reduced by 30%.",
    color: "#3b82f6",
    maxHpMultiplier: 1.4,
    coinMultiplier: 0.7,
  },
  {
    id: "bust_tax",
    name: "Bust Tax",
    icon: "💸",
    flavor: "Every mistake has a price.",
    description: "Each bust deals 600 self-damage on top of losing your turn score.",
    color: "#f97316",
    bustDamage: 600,
  },
  {
    id: "high_ones",
    name: "High Ones",
    icon: "🎯",
    flavor: "Lone wolves thrive.",
    description: "Single 1s worth 200 pts, single 5s worth 100 pts — all run long.",
    color: "#a855f7",
    scoringOverride: { single1: 200, single5: 100 },
  },
  {
    id: "coin_shower",
    name: "Coin Shower",
    icon: "💰",
    flavor: "The house always pays out.",
    description: "All battle coin rewards increased by 75%.",
    color: "#f59e0b",
    coinMultiplier: 1.75,
  },
  {
    id: "lucky_break",
    name: "Lucky Break",
    icon: "🍀",
    flavor: "Fortune favors the prepared.",
    description: "Begin the run with a Lucky L2 die added to your collection.",
    color: "#22c55e",
    startingDieTier: "lucky",
    startingDieRarity: "rare",
  },
  {
    id: "high_stakes",
    name: "High Stakes",
    icon: "🎰",
    flavor: "All or nothing.",
    description: "Max HP cut to 5,000 but three-of-a-kind combinations score ×2.",
    color: "#ec4899",
    maxHpMultiplier: 0.5,
    scoringOverride: { threeOfAKind: 2 },
  },
  {
    id: "straight_shooter",
    name: "Straight Shooter",
    icon: "🎳",
    flavor: "The full set always pays off.",
    description: "Straights and Three Pairs are worth 2,500 pts all run long.",
    color: "#06b6d4",
    scoringOverride: { straight: 2500, threePairs: 2500 },
  },
];

export function getModifierDef(id: string): RunModifier {
  return MODIFIER_POOL.find(m => m.id === id) ?? MODIFIER_POOL[0];
}
