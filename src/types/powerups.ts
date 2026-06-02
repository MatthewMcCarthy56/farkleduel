import type { PowerUpId, Rarity } from "./game";

export interface PowerUpDef {
  id: PowerUpId;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  type: "active" | "passive";
  color: string;
  rarity: Rarity;
}

export const POWER_UP_DEFS: PowerUpDef[] = [
  {
    id: "insurance",
    name: "Insurance",
    tagline: "Keep your score on a bust",
    description: "When you bust, your accumulated turn score is automatically banked instead of lost. Triggers once, then consumed.",
    icon: "🛡️",
    type: "passive",
    color: "#22c55e",
    rarity: "uncommon",
  },
  {
    id: "hot_streak",
    name: "Hot Streak",
    tagline: "Double damage on next bank",
    description: "Activate before banking. Your turn score deals DOUBLE damage this turn.",
    icon: "🔥",
    type: "active",
    color: "#f59e0b",
    rarity: "common",
  },
  {
    id: "sabotage",
    name: "Sabotage",
    tagline: "Force opponent to reroll one die",
    description: "Activate during your turn. On their very next roll, one of your opponent's dice is secretly rerolled.",
    icon: "💣",
    type: "active",
    color: "#ef4444",
    rarity: "uncommon",
  },
  {
    id: "second_chance",
    name: "Second Chance",
    tagline: "Free reroll after a bust",
    description: "When you bust, you get one free reroll of all 6 dice. Your accumulated turn score is preserved. Triggers once.",
    icon: "⏪",
    type: "passive",
    color: "#3b82f6",
    rarity: "uncommon",
  },
  // ── Offensive ──────────────────────────────────────────────────────────────
  {
    id: "hex",
    name: "Hex",
    tagline: "Force opponent's next roll to waste a die",
    description: "Activate on your turn. On their very next roll, one of the opponent's dice is silently forced to a non-scoring face.",
    icon: "🧿",
    type: "active",
    color: "#7c3aed",
    rarity: "uncommon",
  },
  {
    id: "chain_lightning",
    name: "Chain Lightning",
    tagline: "Next bank saps 15% of opponent's missing HP",
    description: "Activate before banking. Your next bank also drains 15% of the HP your opponent is MISSING — the more damage they've taken, the stronger this hits.",
    icon: "⚡",
    type: "active",
    color: "#0ea5e9",
    rarity: "rare",
  },
  {
    id: "exploit",
    name: "Exploit",
    tagline: "Deal 800 bonus damage if opponent busts next turn",
    description: "Activate on your turn. If your opponent busts on their very next turn, they take an extra 800 damage on top of their bust.",
    icon: "💀",
    type: "active",
    color: "#dc2626",
    rarity: "uncommon",
  },
  {
    id: "freeze",
    name: "Freeze",
    tagline: "Opponent skips their next turn entirely",
    description: "Activate on your turn. Your opponent's next turn is frozen and skipped — they get nothing from it.",
    icon: "🧊",
    type: "active",
    color: "#38bdf8",
    rarity: "epic",
  },
  // ── Defensive ──────────────────────────────────────────────────────────────
  {
    id: "barrier",
    name: "Barrier",
    tagline: "Absorb the next 1,500 HP of incoming damage",
    description: "Passive. Whenever your opponent banks, a shield absorbs the first 1,500 HP of damage before it reaches you. Consumed once depleted.",
    icon: "🛡️",
    type: "passive",
    color: "#10b981",
    rarity: "rare",
  },
  {
    id: "resilience",
    name: "Resilience",
    tagline: "Keep half your turn score on a bust",
    description: "Passive. When you bust, instead of losing everything, half your accumulated turn score is automatically banked. Triggers once.",
    icon: "🌿",
    type: "passive",
    color: "#86efac",
    rarity: "common",
  },
  {
    id: "momentum",
    name: "Momentum",
    tagline: "Each consecutive bank deals +5% more damage",
    description: "Passive. Every bank without busting stacks +5% bonus damage (up to ×2.5). Stacks reset if you bust. Never consumed — builds all match.",
    icon: "📈",
    type: "passive",
    color: "#f97316",
    rarity: "rare",
  },
  // ── Turn manipulation ──────────────────────────────────────────────────────
  {
    id: "rewind",
    name: "Rewind",
    tagline: "Undo your last roll and try again",
    description: "Activate after rolling. Your dice snap back to the state they were in before your last roll. Use it to escape a bad turn.",
    icon: "⏮️",
    type: "active",
    color: "#818cf8",
    rarity: "uncommon",
  },
  {
    id: "loaded_roll",
    name: "Loaded Roll",
    tagline: "Reroll any one die after rolling",
    description: "Activate during your selecting phase. Click any non-locked die to reroll just that one. Perfect for turning a 3 into a 1.",
    icon: "🎯",
    type: "active",
    color: "#fb923c",
    rarity: "common",
  },
  // ── Dice / score manipulation ──────────────────────────────────────────────
  {
    id: "converter",
    name: "Converter",
    tagline: "Turn all 2s, 3s and 4s into 5s right now",
    description: "Activate during your selecting phase. Every unlocked die showing 2, 3, or 4 instantly becomes a 5. Select them and watch the points flow.",
    icon: "🔄",
    type: "active",
    color: "#34d399",
    rarity: "uncommon",
  },
  {
    id: "jackpot",
    name: "Jackpot",
    tagline: "Double score if you hit a straight or three pairs",
    description: "Passive. If any scoring lock or bank includes a Straight or Three Pairs, that combo scores double. Triggers once, then consumed.",
    icon: "🎰",
    type: "passive",
    color: "#fbbf24",
    rarity: "uncommon",
  },
  {
    id: "gambler",
    name: "Gambler",
    tagline: "Coin flip your turn score — double or nothing",
    description: "Activate before banking. Flip a coin: 50% chance your turn score doubles, 50% chance you walk away with zero. High risk, high reward.",
    icon: "🃏",
    type: "active",
    color: "#f43f5e",
    rarity: "common",
  },
  // ── Utility ────────────────────────────────────────────────────────────────
  {
    id: "overdrive",
    name: "Overdrive",
    tagline: "All special dice roll at one level higher this roll",
    description: "Activate before rolling. Every non-standard die in your loadout rolls as if it were one level higher — lucky becomes luckier, cursed becomes more cursed.",
    icon: "🔥",
    type: "active",
    color: "#e11d48",
    rarity: "rare",
  },
  {
    id: "swap",
    name: "Swap",
    tagline: "Trade a random die with your opponent",
    description: "Activate on your turn. One random die from your loadout swaps with one random die from your opponent's — tier, level and all. Pray it works out.",
    icon: "🔀",
    type: "active",
    color: "#a78bfa",
    rarity: "rare",
  },
];

export function getPowerUpDef(id: PowerUpId): PowerUpDef {
  return POWER_UP_DEFS.find(p => p.id === id) ?? POWER_UP_DEFS[0];
}

/** Generate N random, unique power-up options. */
export function randomPowerUpOptions(count = 3): PowerUpId[] {
  const ids: PowerUpId[] = POWER_UP_DEFS.map(p => p.id);
  return ids.sort(() => Math.random() - 0.5).slice(0, count);
}
