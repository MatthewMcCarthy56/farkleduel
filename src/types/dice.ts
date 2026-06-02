import type { DiceTier, Rarity } from "@/types/game";

export const TIER_RARITY: Record<DiceTier, Rarity> = {
  standard:     "common",
  even_bias:    "common",
  odd_bias:     "common",
  dagger:       "common",
  trident:      "common",
  lucky:        "uncommon",
  combo_hunter: "uncommon",
  frozen:       "uncommon",
  five_hunter:  "uncommon",
  weighted:     "rare",
  sniper:       "rare",
  precision:    "rare",
  healing:      "rare",
  exploding:    "rare",
  leech:        "rare",
  mirror:       "rare",
  amplifier:    "epic",
  cursed:       "epic",
  wild:         "legendary",
  phantom:      "legendary",
};

export interface CollectedDie {
  uid: string;
  tier: DiceTier;
  level: number;   // 1–3
  rarity: Rarity;
}

export interface DieDef {
  tier: DiceTier;
  level: number;
  rarity: Rarity;
  name: string;
  tagline: string;  // short effect summary shown in draft card
  description: string;
}

// Full catalog of every obtainable die (standard excluded from draft)
export const DIE_CATALOG: DieDef[] = [
  // ─── Lucky ────────────────────────────────────────────────────────────────
  {
    tier: "lucky", level: 1, rarity: "uncommon",
    name: "Lucky Die",
    tagline: "1s & 5s each appear 24% of the time",
    description: "Slightly weighted toward scoring faces. Beginner's luck never hurts.",
  },
  {
    tier: "lucky", level: 2, rarity: "uncommon",
    name: "Charmed Die",
    tagline: "1s & 5s each appear 29% of the time",
    description: "Fortune smiles on this die. It finds scoring faces like it was born to.",
  },
  {
    tier: "lucky", level: 3, rarity: "uncommon",
    name: "Fortune Die",
    tagline: "1s & 5s each appear 34% of the time",
    description: "Fate bends to your will. This die has seen too many lucky rolls to count.",
  },
  // ─── Weighted ─────────────────────────────────────────────────────────────
  {
    tier: "weighted", level: 1, rarity: "rare",
    name: "Weighted Die",
    tagline: "40% chance to reroll a non-scoring face",
    description: "If a 2, 3, 4, or 6 comes up it sometimes gets a second chance.",
  },
  {
    tier: "weighted", level: 2, rarity: "rare",
    name: "Heavy Die",
    tagline: "70% chance to reroll a non-scoring face",
    description: "Non-scoring faces are almost always rerolled. Waste less. Score more.",
  },
  {
    tier: "weighted", level: 3, rarity: "rare",
    name: "Loaded Die",
    tagline: "Non-scoring faces ALWAYS reroll",
    description: "Every roll is a scoring roll. Legends say it has never shown a 2 twice.",
  },
  // ─── Exploding ────────────────────────────────────────────────────────────
  {
    tier: "exploding", level: 1, rarity: "rare",
    name: "Volatile Die",
    tagline: "Rolling a 6 rerolls 80% of the time",
    description: "Occasionally unstable. When it rolls a 6 it usually ignites for a second try.",
  },
  {
    tier: "exploding", level: 2, rarity: "rare",
    name: "Explosive Die",
    tagline: "Rolling a 6 always rerolls",
    description: "A 6 is never wasted. It combusts and gives you another face every time.",
  },
  {
    tier: "exploding", level: 3, rarity: "rare",
    name: "Chain Die",
    tagline: "6s always reroll — if it hits 6 again, it keeps going",
    description: "True chain reaction. A cascade of 6s means a cascade of chances.",
  },
  // ─── Wild ─────────────────────────────────────────────────────────────────
  {
    tier: "wild", level: 1, rarity: "legendary",
    name: "Wild Die",
    tagline: "Declare any face after rolling",
    description: "After it lands, choose what face it shows. Power without consequence.",
  },
  {
    tier: "wild", level: 2, rarity: "legendary",
    name: "Chaos Die",
    tagline: "Declare any face — twice per turn",
    description: "Reality is optional. Two wild uses per turn means nothing is out of reach.",
  },
  // ─── Odd-Bias ─────────────────────────────────────────────────────────────
  {
    tier: "odd_bias", level: 1, rarity: "common",
    name: "Odd Seeker",
    tagline: "1s, 3s & 5s appear 32% more often",
    description: "Has a peculiar affinity for odd-numbered faces. Great for scoring 1s and building odd combos.",
  },
  {
    tier: "odd_bias", level: 2, rarity: "common",
    name: "Odd Instinct",
    tagline: "1s, 3s & 5s appear 60% more often",
    description: "Odd faces dominate every roll. Even the 3s and 5s start showing up for duty.",
  },
  {
    tier: "odd_bias", level: 3, rarity: "common",
    name: "Odds Defier",
    tagline: "1s, 3s & 5s appear 80% more often",
    description: "Even faces are practically gone. You're living in an odd world now.",
  },
  // ─── Even-Bias ────────────────────────────────────────────────────────────
  {
    tier: "even_bias", level: 1, rarity: "common",
    name: "Six Seeker",
    tagline: "6s appear 40% of the time",
    description: "Obsessed with the highest face. Stack three of these and three-of-a-kind 6s (600 pts) becomes a regular occurrence.",
  },
  {
    tier: "even_bias", level: 2, rarity: "common",
    name: "Six Chaser",
    tagline: "6s appear 55% of the time",
    description: "Over half its rolls land on 6. Pair with two others of this tier and watch four-of-a-kind 6s (1200 pts) appear with alarming frequency.",
  },
  {
    tier: "even_bias", level: 3, rarity: "common",
    name: "Six Lord",
    tagline: "6s appear 70% of the time",
    description: "Seven rolls in ten show a 6. Three of these together means a near-guaranteed three-of-a-kind every roll.",
  },
  // ─── Combo-Hunter ─────────────────────────────────────────────────────────
  {
    tier: "combo_hunter", level: 1, rarity: "uncommon",
    name: "Combo Hunter",
    tagline: "4s appear 38% of the time",
    description: "Relentlessly chases 4s. Bring three and three-of-a-kind 4s (400 pts) starts showing up every other roll.",
  },
  {
    tier: "combo_hunter", level: 2, rarity: "uncommon",
    name: "Combo Seeker",
    tagline: "4s appear 52% of the time",
    description: "Over half its rolls land on 4. Upgrading doesn't change what it hunts — just how hard it hunts.",
  },
  {
    tier: "combo_hunter", level: 3, rarity: "uncommon",
    name: "Combo Stalker",
    tagline: "4s appear 65% of the time",
    description: "Four 4s (800 pts) is no longer luck — it's a plan. Three of these and four-of-a-kind is a realistic target every turn.",
  },
  // ─── Sniper ───────────────────────────────────────────────────────────────
  {
    tier: "sniper", level: 1, rarity: "rare",
    name: "Sniper Die",
    tagline: "1s appear 40% of the time",
    description: "Locked on. Most rolls land a 1. Bread and butter for score stacking.",
  },
  {
    tier: "sniper", level: 2, rarity: "rare",
    name: "Marksman Die",
    tagline: "1s appear 55% of the time",
    description: "Over half its rolls are 1s. The other dice barely matter.",
  },
  {
    tier: "sniper", level: 3, rarity: "rare",
    name: "Deadeye Die",
    tagline: "1s appear 70% of the time",
    description: "It practically only knows one face. Three of these and you're looking at three 1s every roll.",
  },
  // ─── Precision ────────────────────────────────────────────────────────────
  {
    tier: "precision", level: 1, rarity: "rare",
    name: "Precision Die",
    tagline: "1s & 5s each appear 28% of the time",
    description: "Biased toward both scoring singles. Less explosive than Sniper but more consistent — almost every roll contributes something.",
  },
  {
    tier: "precision", level: 2, rarity: "rare",
    name: "Accurate Die",
    tagline: "1s & 5s each appear 35% of the time",
    description: "70% of rolls land on a scoring face. It won't stack 1s like Sniper, but it rarely wastes a roll.",
  },
  {
    tier: "precision", level: 3, rarity: "rare",
    name: "Perfect Balance",
    tagline: "1s & 5s each appear 42% of the time",
    description: "84% chance of a scoring face per roll. The most reliable die in the game for consistent damage, turn after turn.",
  },
  // ─── Healing ──────────────────────────────────────────────────────────────
  {
    tier: "healing", level: 1, rarity: "rare",
    name: "Mending Die",
    tagline: "Recover 50 HP each time it scores",
    description: "Every scoring combo it lands in restores your vitality. Small ticks, big difference over a long game.",
  },
  {
    tier: "healing", level: 2, rarity: "rare",
    name: "Vitality Die",
    tagline: "Recover 100 HP each time it scores",
    description: "Each scoring roll heals a significant chunk. The longer you roll, the more you recover.",
  },
  // ─── Amplifier ────────────────────────────────────────────────────────────
  {
    tier: "amplifier", level: 1, rarity: "epic",
    name: "Amplifier Die",
    tagline: "Scoring combos it joins score ×1.5",
    description: "Every combo this die is part of gets amplified. A single 1 becomes 150. A straight becomes 2,250.",
  },
  {
    tier: "amplifier", level: 2, rarity: "epic",
    name: "Resonance Die",
    tagline: "Scoring combos it joins score ×2",
    description: "Doubles the output of every combo it touches. Keep rolling, keep amplifying.",
  },
  // ─── Cursed ───────────────────────────────────────────────────────────────
  {
    tier: "cursed", level: 1, rarity: "epic",
    name: "Cursed Die",
    tagline: "25% chance to show a dead face — scoring combos ×1.5",
    description: "25% of the time this specific die shows a non-scoring face instead of rolling normally. But every combo it joins scores 1.5× — high risk, high multiplier.",
  },
  {
    tier: "cursed", level: 2, rarity: "epic",
    name: "Damned Die",
    tagline: "15% chance to show a dead face — scoring combos ×2",
    description: "The dark force is mostly tamed. Only 1-in-7 rolls waste this die — and when it scores, it doubles the entire combo it's part of.",
  },
  // ─── Frozen ───────────────────────────────────────────────────────────────
  {
    tier: "frozen", level: 1, rarity: "uncommon",
    name: "Crystal Die",
    tagline: "1s & 5s each appear 20% of the time — auto-selects them",
    description: "A small bias toward scoring faces that locks itself in automatically. Never misses a 1 or 5 — and finds them slightly more often than a plain die.",
  },
  {
    tier: "frozen", level: 2, rarity: "uncommon",
    name: "Permafrost Die",
    tagline: "1s & 5s each appear 25% of the time — auto-selects them",
    description: "Finds scoring faces more often and selects them automatically. You just need to decide when to bank.",
  },
  {
    tier: "frozen", level: 3, rarity: "uncommon",
    name: "Absolute Zero",
    tagline: "1s & 5s each appear 35% of the time — always auto-selects",
    description: "Practically always lands on 1 or 5 and locks itself in. An unstoppable scoring engine.",
  },
  // ─── Dagger ───────────────────────────────────────────────────────────────
  {
    tier: "dagger", level: 1, rarity: "common",
    name: "Dagger Die",
    tagline: "2s appear 38% of the time",
    description: "Pairs with other 2-bias dice to build three-of-a-kind 2s (200 pts base). Unimpressive alone, formidable in a set.",
  },
  {
    tier: "dagger", level: 2, rarity: "common",
    name: "Twin Blade",
    tagline: "2s appear 52% of the time",
    description: "More than half its rolls land on 2. Pair two of these and a three-of-a-kind is nearly guaranteed every roll.",
  },
  {
    tier: "dagger", level: 3, rarity: "common",
    name: "Cleaver",
    tagline: "2s appear 65% of the time",
    description: "Almost always lands on 2. Run three of these and four-of-a-kind 2s (400 pts) is a realistic target every turn.",
  },
  // ─── Trident ──────────────────────────────────────────────────────────────
  {
    tier: "trident", level: 1, rarity: "common",
    name: "Trident Die",
    tagline: "3s appear 38% of the time",
    description: "Chases the 3 relentlessly. Bring three and three-of-a-kind 3s (300 pts base) starts appearing every other roll.",
  },
  {
    tier: "trident", level: 2, rarity: "common",
    name: "Triple Die",
    tagline: "3s appear 52% of the time",
    description: "More than half its rolls show a 3. Four-of-a-kind 3s (600 pts) becomes a real threat with the right loadout.",
  },
  {
    tier: "trident", level: 3, rarity: "common",
    name: "Trinity Die",
    tagline: "3s appear 65% of the time",
    description: "Nearly synonymous with 3s. Running two of these together makes constant high-count combinations a near-certainty.",
  },
  // ─── Five Hunter ──────────────────────────────────────────────────────────
  {
    tier: "five_hunter", level: 1, rarity: "uncommon",
    name: "Five Seeker",
    tagline: "5s appear 40% of the time",
    description: "Hunts the 5 with dedication. At 40% probability you're almost always scoring 50 pts per roll. Stack three for three-of-a-kind 5s (500 pts).",
  },
  {
    tier: "five_hunter", level: 2, rarity: "uncommon",
    name: "Five Stalker",
    tagline: "5s appear 55% of the time",
    description: "Over half its rolls produce a 5. Pair three together and three-of-a-kind 5s becomes routine. The 5-focused mirror to Sniper.",
  },
  {
    tier: "five_hunter", level: 3, rarity: "uncommon",
    name: "Five Bane",
    tagline: "5s appear 70% of the time",
    description: "Seven rolls in ten land a 5. A relentless damage engine when paired with other 5-bias dice — four-of-a-kind 5s (1,000 pts) is no longer a dream.",
  },
  // ─── Leech ────────────────────────────────────────────────────────────────
  {
    tier: "leech", level: 1, rarity: "rare",
    name: "Leech Die",
    tagline: "Drains 50 HP from opponent each time it scores in a bank",
    description: "Every bank it's part of bleeds the enemy directly. Pairs well with longevity builds — the longer the fight, the more it drains.",
  },
  {
    tier: "leech", level: 2, rarity: "rare",
    name: "Vampire Die",
    tagline: "Drains 100 HP from opponent each time it scores in a bank",
    description: "An aggressive parasite. Bypasses barrier to drain HP directly from the enemy every time you bank with it scoring.",
  },
  // ─── Mirror ───────────────────────────────────────────────────────────────
  {
    tier: "mirror", level: 1, rarity: "rare",
    name: "Mirror Die",
    tagline: "70% chance to copy the most common face in the roll",
    description: "After rolling, it looks at the other dice and shifts to match. Great in combo-heavy builds where one die can make or break three-of-a-kind.",
  },
  {
    tier: "mirror", level: 2, rarity: "rare",
    name: "Echo Die",
    tagline: "Always copies the most common face in the roll",
    description: "Flawlessly mirrors what the other dice show. Wherever a combo is building, this die is there — never out of step.",
  },
  // ─── Phantom ──────────────────────────────────────────────────────────────
  {
    tier: "phantom", level: 1, rarity: "legendary",
    name: "Phantom Die",
    tagline: "70% chance to become the face that best completes a combo",
    description: "Slips into the gaps. One die short of a three-of-a-kind? Phantom has a 70% chance to become exactly that face.",
  },
  {
    tier: "phantom", level: 2, rarity: "legendary",
    name: "Specter Die",
    tagline: "Always becomes the face that best completes a combo",
    description: "A perfect combo enabler. It finds the missing piece automatically — always becoming the face your other dice need most.",
  },
];

export const STANDARD_DIE: DieDef = {
  tier: "standard", level: 1, rarity: "common",
  name: "Standard Die",
  tagline: "A plain d6",
  description: "Honest. Reliable. Boring.",
};

export function getDieDef(tier: DiceTier, level: number): DieDef {
  if (tier === "standard") return STANDARD_DIE;
  return (
    DIE_CATALOG.find(d => d.tier === tier && d.level === level) ?? STANDARD_DIE
  );
}
