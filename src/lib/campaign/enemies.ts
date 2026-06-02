import type { Difficulty } from "@/types/campaign";

export interface EnemyDef {
  name: string;
  aiName: string;
  icon: string;
  flavor: string;
  difficulty: Difficulty;
  hp: number;
}

export const ENEMY_POOL: EnemyDef[] = [
  // ── Easy ────────────────────────────────────────────────────────────────────
  { name: "Goblin Camp",     aiName: "Gobble",    icon: "👺", difficulty: "easy", hp: 1_800,
    flavor: "A rowdy goblin who banks at the first opportunity." },
  { name: "Mudflat Hollow",  aiName: "Slimy",     icon: "🐸", difficulty: "easy", hp: 2_000,
    flavor: "Slow and slimy. Rarely takes risks." },
  { name: "Dusty Crossroads",aiName: "Tumbleweed",icon: "💨", difficulty: "easy", hp: 1_500,
    flavor: "Drifts through life. Doesn't think far ahead." },
  { name: "Overgrown Ruins", aiName: "Thornback", icon: "🌿", difficulty: "easy", hp: 2_200,
    flavor: "Stubborn, but not particularly clever." },
  { name: "Misty Hollow",    aiName: "Wisp",      icon: "🌫️", difficulty: "easy", hp: 1_800,
    flavor: "Hard to pin down. Easy to beat." },
  { name: "Broken Bridge",   aiName: "Stumbler",  icon: "🪵", difficulty: "easy", hp: 2_000,
    flavor: "Trips over its own feet. Luckily so do its rolls." },

  // ── Medium ──────────────────────────────────────────────────────────────────
  { name: "Mountain Pass",   aiName: "Stonehelm", icon: "⛰️", difficulty: "medium", hp: 2_800,
    flavor: "A grizzled dwarf gambler who knows every angle." },
  { name: "Bandit Cove",     aiName: "Slick",     icon: "🏴‍☠️", difficulty: "medium", hp: 3_000,
    flavor: "A reckless sea bandit who bets big every roll." },
  { name: "Forest Shrine",   aiName: "Fernwick",  icon: "🌲", difficulty: "medium", hp: 2_500,
    flavor: "An elven sage who plays with patience." },
  { name: "Clockwork Den",   aiName: "Grinda",    icon: "⚙️", difficulty: "medium", hp: 3_200,
    flavor: "Calculates every roll like a machine." },
  { name: "Sunken Port",     aiName: "Mire",      icon: "🌊", difficulty: "medium", hp: 2_800,
    flavor: "Unpredictable tides. Unpredictable strategy." },
  { name: "Abandoned Keep",  aiName: "Ashcroft",  icon: "🏚️", difficulty: "medium", hp: 3_000,
    flavor: "Old and weathered, but dangerous with dice." },
  { name: "Scorched Fields", aiName: "Ember",     icon: "🔥", difficulty: "medium", hp: 2_800,
    flavor: "Burns through turns fast — and so does its HP bar." },

  // ── Hard ────────────────────────────────────────────────────────────────────
  { name: "Jade Palace",     aiName: "Lady Auris",     icon: "🏯", difficulty: "hard", hp: 4_000,
    flavor: "The palace champion. She has never lost — until now?" },
  { name: "Iron Fortress",   aiName: "Commander Vex",  icon: "🏰", difficulty: "hard", hp: 4_200,
    flavor: "A cold tactician. Minimises risk. Maximises pain." },
  { name: "Witch's Tower",   aiName: "Hexis",          icon: "🔮", difficulty: "hard", hp: 3_800,
    flavor: "Studies the dice with unnerving focus." },
  { name: "Crimson Manor",   aiName: "Ravenna",        icon: "🦇", difficulty: "hard", hp: 4_500,
    flavor: "Moves in the dark. Strikes with precision." },
  { name: "Storm Citadel",   aiName: "Galeforce",      icon: "🌪️", difficulty: "hard", hp: 4_000,
    flavor: "Attacks in bursts. Relentless when on a streak." },

  // ── Extreme ─────────────────────────────────────────────────────────────────
  { name: "Dragon's Peak",   aiName: "Pyraxis",      icon: "🐉", difficulty: "extreme", hp: 5_500,
    flavor: "The ancient dragon has never met a worthy opponent." },
  { name: "Undead Citadel",  aiName: "Oblivion",     icon: "💀", difficulty: "extreme", hp: 5_200,
    flavor: "Death itself plays dice. And it cheats." },
  { name: "Stone of Ages",   aiName: "Titan",        icon: "🗿", difficulty: "extreme", hp: 6_000,
    flavor: "Ancient beyond reckoning. Slow, but unstoppable." },
  { name: "Shadow Throne",   aiName: "Shadow Lord",  icon: "👁️", difficulty: "extreme", hp: 5_800,
    flavor: "Sees every roll before you make it." },
];

export function getEnemyPool(difficulty: Difficulty): EnemyDef[] {
  return ENEMY_POOL.filter(e => e.difficulty === difficulty);
}
