import { nanoid } from "nanoid";
import type { Difficulty, ChallengeConstraint } from "@/types/campaign";
import type { MapNode } from "@/types/campaign";
import { ENEMY_POOL, type EnemyDef } from "./enemies";

// ─── Challenge pool ───────────────────────────────────────────────────────────
const CHALLENGE_POOL: ChallengeConstraint[] = [
  {
    id: "limited_dice_4",
    name: "Four Dice Only",
    description: "Fight with only 4 dice.",
    icon: "✋",
    maxDice: 4,
    rewardMultiplier: 1.3,
  },
  {
    id: "limited_dice_5",
    name: "Five Dice Only",
    description: "Fight with only 5 dice.",
    icon: "🖐️",
    maxDice: 5,
    rewardMultiplier: 1.15,
  },
  {
    id: "triple_roll",
    name: "Triple Threat",
    description: "Must roll at least 3 times before banking.",
    icon: "🎲",
    minRollsBeforeBank: 3,
    rewardMultiplier: 1.25,
  },
  {
    id: "bust_hurts",
    name: "Live by the Dice",
    description: "Each bust costs you 800 HP.",
    icon: "💀",
    bustDamage: 800,
    rewardMultiplier: 1.4,
  },
  {
    id: "no_singles",
    name: "All or Nothing",
    description: "Single 1s and 5s score nothing. Combos only.",
    icon: "🚫",
    scoringOverride: { single1: 0, single5: 0 },
    rewardMultiplier: 1.35,
  },
  {
    id: "double_combos",
    name: "Combo King",
    description: "Three-of-a-kind combinations score ×2 this battle.",
    icon: "👑",
    scoringOverride: { threeOfAKind: 2 },
    rewardMultiplier: 1.1,
  },
];

// ─── Battle layer blueprint ───────────────────────────────────────────────────
// Shops and forges are NOT in this list — they're scattered randomly below.
const BATTLE_LAYERS: Difficulty[][] = [
  ["easy"],
  ["easy", "easy"],
  ["easy", "medium"],
  ["easy", "medium", "easy"],
  ["medium", "medium"],
  ["medium", "medium", "medium"],
  ["medium", "hard"],
  ["hard", "medium", "hard"],
  ["hard", "hard"],
  ["hard", "hard", "medium"],
  ["hard", "extreme"],
  ["extreme", "hard", "hard"],
  ["extreme", "extreme"],
  ["extreme", "extreme", "hard"],
  ["extreme", "extreme", "extreme"],
];

const DIFFICULTY_REWARD: Record<Difficulty, number> = {
  easy:    100,
  medium:  175,
  hard:    275,
  extreme: 400,
};

const TOTAL_LAYERS = BATTLE_LAYERS.length + 1; // +1 for boss

// Layer X positions spread 3%–97% of the canvas
const LAYER_X = Array.from({ length: TOTAL_LAYERS }, (_, i) =>
  Math.round((3 + (i / (TOTAL_LAYERS - 1)) * 94) * 10) / 10
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function layerYPositions(count: number): number[] {
  if (count === 1) return [50];
  if (count === 2) return [28, 72];
  if (count === 3) return [18, 50, 82];
  if (count === 4) return [12, 37, 63, 88];
  return Array.from({ length: count }, (_, i) =>
    Math.round(12 + (i / (count - 1)) * 76)
  );
}

function pickEnemies(difficulty: Difficulty, count: number, used: Set<string>): EnemyDef[] {
  const pool = ENEMY_POOL.filter(e => e.difficulty === difficulty && !used.has(e.aiName));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, count);
  if (picked.length < count) {
    // Reuse from full pool when exhausted
    const extras = ENEMY_POOL.filter(e => e.difficulty === difficulty)
      .sort(() => Math.random() - 0.5)
      .slice(0, count - picked.length);
    picked.push(...extras);
  }
  return picked;
}

// Pick `count` distinct layer indices from [start, end] avoiding `avoid`.
function pickLayers(count: number, start: number, end: number, avoid: Set<number>): Set<number> {
  const candidates = Array.from({ length: end - start + 1 }, (_, i) => i + start)
    .filter(i => !avoid.has(i));
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  return new Set(shuffled.slice(0, count));
}

// ─── Connection builder ───────────────────────────────────────────────────────
// Produces non-crossing connections using a band formula.
//
// Both layers are sorted by Y. Node i (of m) may only connect to next-layer
// nodes in the range [lo_i, hi_i] where:
//   lo_i = floor(i * k / m)
//   hi_i = min(k-1, floor((i+1) * k / m))
//
// Because bands are monotone (lo and hi never decrease as i increases), no
// two edges can cross. Every next-layer node is guaranteed at least one
// incoming via a matching fallback that respects the same bands.
function buildConnections(layers: MapNode[][]): void {
  for (let li = 0; li < layers.length - 1; li++) {
    const sortedCurr = [...layers[li]].sort((a, b) => a.position.y - b.position.y);
    const sortedNext = [...layers[li + 1]].sort((a, b) => a.position.y - b.position.y);
    const m = sortedCurr.length;
    const k = sortedNext.length;
    const nextHasIncoming = new Set<string>();

    for (let i = 0; i < m; i++) {
      const node = sortedCurr[i];
      const lo   = Math.floor(i * k / m);
      const hi   = Math.min(k - 1, Math.floor((i + 1) * k / m));

      const candidates = sortedNext.slice(lo, hi + 1);
      const maxConn    = Math.min(3, candidates.length);

      // Weighted: 1 path ~50%, 2 paths ~35%, 3 paths ~15%
      const roll = Math.random();
      const connectCount = roll < 0.50 ? 1
        : roll < 0.85 ? Math.min(2, maxConn)
        : maxConn;

      const shuffled = [...candidates].sort(() => Math.random() - 0.5);
      for (let c = 0; c < connectCount; c++) {
        node.connections.push(shuffled[c].id);
        nextHasIncoming.add(shuffled[c].id);
      }
    }

    // Fallback: ensure every next-layer node has at least 1 incoming.
    // We find the band that covers index j and pick any donor from it.
    for (let j = 0; j < k; j++) {
      const nNode = sortedNext[j];
      if (nextHasIncoming.has(nNode.id)) continue;
      for (let i = 0; i < m; i++) {
        const lo = Math.floor(i * k / m);
        const hi = Math.min(k - 1, Math.floor((i + 1) * k / m));
        if (j >= lo && j <= hi) {
          const donor = sortedCurr[i];
          if (!donor.connections.includes(nNode.id)) {
            donor.connections.push(nNode.id);
            nextHasIncoming.add(nNode.id);
          }
          break;
        }
      }
    }
  }
}

function pickChallenge(): ChallengeConstraint {
  return CHALLENGE_POOL[Math.floor(Math.random() * CHALLENGE_POOL.length)];
}

// ─── Main generator ───────────────────────────────────────────────────────────
export function generateMap(): MapNode[] {
  const usedEnemies = new Set<string>();

  // Randomly scatter shops and forges across battle layers 1–13
  // (not the very first layer or the last battle layer before the boss)
  const shopLayers  = pickLayers(5, 1, BATTLE_LAYERS.length - 2, new Set());
  const forgeLayers = pickLayers(4, 1, BATTLE_LAYERS.length - 2, shopLayers);

  const allLayerNodes: MapNode[][] = [];

  for (let li = 0; li < BATTLE_LAYERS.length; li++) {
    const difficulties  = BATTLE_LAYERS[li];
    const hasShop  = shopLayers.has(li);
    const hasForge = forgeLayers.has(li);

    const battleCount  = difficulties.length;
    const specialCount = (hasShop ? 1 : 0) + (hasForge ? 1 : 0);
    const totalInLayer = battleCount + specialCount;

    const baseX   = LAYER_X[li];
    const jitterX = (Math.random() - 0.5) * 2;
    const x       = Math.round((baseX + jitterX) * 10) / 10;

    const yPositions = layerYPositions(totalInLayer);

    // Gather enemies for this layer
    const byDiff = new Map<Difficulty, number>();
    for (const d of difficulties) byDiff.set(d, (byDiff.get(d) ?? 0) + 1);

    const enemiesByDiff = new Map<Difficulty, EnemyDef[]>();
    for (const [d, c] of byDiff) {
      const enemies = pickEnemies(d, c, usedEnemies);
      enemies.forEach(e => usedEnemies.add(e.aiName));
      enemiesByDiff.set(d, enemies);
    }

    const diffCounters = new Map<Difficulty, number>();
    const layerNodes: MapNode[] = [];

    // Build node descriptors in order, then shuffle Y slots so special nodes
    // don't always land at the bottom.
    type NodeSpec = { kind: "battle"; diffIdx: number } | { kind: "shop" } | { kind: "upgrade" };
    const specs: NodeSpec[] = [];
    for (let ni = 0; ni < battleCount; ni++) specs.push({ kind: "battle", diffIdx: ni });
    if (hasShop)  specs.push({ kind: "shop" });
    if (hasForge) specs.push({ kind: "upgrade" });

    // Shuffle Y positions so special nodes appear anywhere in the layer.
    const shuffledY = [...yPositions].sort(() => Math.random() - 0.5);

    for (let ni = 0; ni < specs.length; ni++) {
      const spec    = specs[ni];
      const baseY   = shuffledY[ni];

      if (spec.kind === "battle") {
        const diff      = difficulties[spec.diffIdx];
        const idx       = diffCounters.get(diff) ?? 0;
        diffCounters.set(diff, idx + 1);

        const enemyPool = enemiesByDiff.get(diff) ?? [];
        const enemy     = enemyPool[idx] ?? enemyPool[0] ?? ENEMY_POOL[0];
        const jitterY   = (Math.random() - 0.5) * 4;

        const challenge = li >= 3 && Math.random() < 0.25 ? pickChallenge() : undefined;
        const rewardMult = challenge?.rewardMultiplier ?? 1;
        layerNodes.push({
          id: nanoid(8), kind: "battle",
          name:       enemy.name,
          aiName:     enemy.aiName,
          icon:       enemy.icon,
          flavor:     enemy.flavor,
          difficulty: enemy.difficulty,
          hp:         enemy.hp,
          reward:     Math.round(DIFFICULTY_REWARD[enemy.difficulty] * rewardMult),
          position:   { x, y: Math.round((baseY + jitterY) * 10) / 10 },
          layer: li, connections: [],
          challenge,
        });
      } else if (spec.kind === "shop") {
        const jitterY = (Math.random() - 0.5) * 3;
        layerNodes.push({
          id: nanoid(8), kind: "shop",
          name: "The Merchant", aiName: "", icon: "🏪",
          flavor: "A travelling merchant with rare wares for sale.",
          difficulty: "easy", hp: 0, reward: 0,
          position: { x, y: Math.round((baseY + jitterY) * 10) / 10 },
          layer: li, connections: [],
        });
      } else {
        const jitterY = (Math.random() - 0.5) * 3;
        layerNodes.push({
          id: nanoid(8), kind: "upgrade",
          name: "The Forge", aiName: "", icon: "⚒️",
          flavor: "A master craftsman who can improve your dice.",
          difficulty: "easy", hp: 0, reward: 0,
          position: { x, y: Math.round((baseY + jitterY) * 10) / 10 },
          layer: li, connections: [],
        });
      }
    }

    allLayerNodes.push(layerNodes);
  }

  // ── Boss layer ────────────────────────────────────────────────────────────
  const bossLayerIdx = BATTLE_LAYERS.length;
  const bossPool = pickEnemies("extreme", 1, usedEnemies);
  const boss     = bossPool[0] ?? ENEMY_POOL.find(e => e.difficulty === "extreme")!;
  allLayerNodes.push([{
    id: nanoid(8), kind: "battle",
    name:       boss.name,
    aiName:     boss.aiName,
    icon:       boss.icon,
    flavor:     boss.flavor,
    difficulty: "extreme",
    hp:         boss.hp + 2_000,
    reward:     600,
    position:   { x: LAYER_X[bossLayerIdx], y: 50 },
    layer:      bossLayerIdx,
    connections: [],
  }]);

  buildConnections(allLayerNodes);
  return allLayerNodes.flat();
}
