export type Difficulty = "easy" | "medium" | "hard" | "extreme";

export type NodeKind = "battle" | "shop" | "upgrade";

import type { ScoringUpgrades } from "./game";

export interface ChallengeConstraint {
  id: string;
  name: string;
  description: string;
  icon: string;
  maxDice?: number;
  minRollsBeforeBank?: number;
  bustDamage?: number;
  scoringOverride?: Partial<ScoringUpgrades>;
  rewardMultiplier?: number;
}

export interface MapNode {
  id: string;
  kind: NodeKind;
  name: string;
  aiName: string;
  icon: string;
  flavor: string;
  difficulty: Difficulty;
  hp: number;
  reward: number;       // coins earned on battle win; 0 for shop/upgrade
  position: { x: number; y: number };
  connections: string[];
  layer: number;
  challenge?: ChallengeConstraint;
}

export type NodeStatus = "locked" | "available" | "completed";

export interface CampaignState {
  completed: string[];
  available: string[];
  map: MapNode[];
}

export const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  easy:    "#22c55e",
  medium:  "#eab308",
  hard:    "#f97316",
  extreme: "#ef4444",
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy:    "Easy",
  medium:  "Medium",
  hard:    "Hard",
  extreme: "Extreme",
};

export const NODE_KIND_COLOR: Record<NodeKind, string> = {
  battle:  "", // uses difficulty color
  shop:    "#f59e0b",
  upgrade: "#06b6d4",
};

export function nodeColor(node: MapNode): string {
  if (node.kind === "shop")    return "#3b82f6";
  if (node.kind === "upgrade") return "#a855f7";
  return DIFFICULTY_COLOR[node.difficulty];
}
