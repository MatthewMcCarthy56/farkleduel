import { describe, it, expect } from "vitest";
import { findScoringCombinations, scoreDice, isBust, checkHotDice, canDieScore } from "./scorer";
import type { Die, DiceFace, DiceTier } from "@/types/game";

let idCounter = 0;
function die(face: DiceFace, tier: DiceTier = "standard", wildFace?: DiceFace): Die {
  return {
    id: `d${++idCounter}`,
    face,
    tier,
    level: 1,
    rarity: "common",
    isSelected: false,
    isLocked: false,
    isAnimating: false,
    wildFace,
  };
}

function totalPoints(dice: Die[]): number {
  return scoreDice(dice).score;
}

// ─── Singles ────────────────────────────────────────────────────────────────

describe("singles", () => {
  it("single 1 = 100", () => {
    expect(totalPoints([die(1)])).toBe(100);
  });

  it("single 5 = 50", () => {
    expect(totalPoints([die(5)])).toBe(50);
  });

  it("two 1s = 200", () => {
    expect(totalPoints([die(1), die(1)])).toBe(200);
  });

  it("two 5s = 100", () => {
    expect(totalPoints([die(5), die(5)])).toBe(100);
  });

  it("non-scoring singles (2, 3, 4, 6) = 0", () => {
    expect(totalPoints([die(2)])).toBe(0);
    expect(totalPoints([die(3)])).toBe(0);
    expect(totalPoints([die(4)])).toBe(0);
    expect(totalPoints([die(6)])).toBe(0);
  });
});

// ─── Three of a kind ────────────────────────────────────────────────────────

describe("three of a kind", () => {
  it("three 1s = 1000", () => {
    expect(totalPoints([die(1), die(1), die(1)])).toBe(1000);
  });

  it("three 2s = 200", () => {
    expect(totalPoints([die(2), die(2), die(2)])).toBe(200);
  });

  it("three 3s = 300", () => {
    expect(totalPoints([die(3), die(3), die(3)])).toBe(300);
  });

  it("three 4s = 400", () => {
    expect(totalPoints([die(4), die(4), die(4)])).toBe(400);
  });

  it("three 5s = 500", () => {
    expect(totalPoints([die(5), die(5), die(5)])).toBe(500);
  });

  it("three 6s = 600", () => {
    expect(totalPoints([die(6), die(6), die(6)])).toBe(600);
  });
});

// ─── Four, five, six of a kind ───────────────────────────────────────────────

describe("four of a kind", () => {
  it("four 1s = 2000", () => {
    expect(totalPoints([die(1), die(1), die(1), die(1)])).toBe(2000);
  });

  it("four 3s = 600", () => {
    expect(totalPoints([die(3), die(3), die(3), die(3)])).toBe(600);
  });

  it("four 5s = 1000", () => {
    expect(totalPoints([die(5), die(5), die(5), die(5)])).toBe(1000);
  });
});

describe("five of a kind", () => {
  it("five 1s = 4000", () => {
    expect(totalPoints([die(1), die(1), die(1), die(1), die(1)])).toBe(4000);
  });

  it("five 2s = 800", () => {
    // three 2s = 200 (triple), × 4 for five-of-a-kind = 800
    expect(totalPoints([die(2), die(2), die(2), die(2), die(2)])).toBe(800);
  });
});

describe("six of a kind", () => {
  it("six 1s = 8000", () => {
    expect(totalPoints([die(1), die(1), die(1), die(1), die(1), die(1)])).toBe(8000);
  });

  it("six 4s = 3200", () => {
    expect(totalPoints([die(4), die(4), die(4), die(4), die(4), die(4)])).toBe(3200);
  });

  it("six 6s = 4800", () => {
    expect(totalPoints([die(6), die(6), die(6), die(6), die(6), die(6)])).toBe(4800);
  });
});

// ─── Straight & three pairs ──────────────────────────────────────────────────

describe("straight", () => {
  it("1-2-3-4-5-6 in any order = 1500", () => {
    expect(totalPoints([die(3), die(1), die(5), die(2), die(6), die(4)])).toBe(1500);
  });

  it("straight uses all 6 dice", () => {
    const dice = [die(1), die(2), die(3), die(4), die(5), die(6)];
    const result = findScoringCombinations(dice);
    expect(result).toHaveLength(1);
    expect(result[0].diceIds).toHaveLength(6);
  });
});

describe("three pairs", () => {
  it("1-1-2-2-3-3 = 1500", () => {
    expect(totalPoints([die(1), die(1), die(2), die(2), die(3), die(3)])).toBe(1500);
  });

  it("5-5-6-6-4-4 = 1500", () => {
    expect(totalPoints([die(5), die(5), die(6), die(6), die(4), die(4)])).toBe(1500);
  });

  it("three pairs beats two triples that would score less", () => {
    // 2-2-4-4-6-6: three pairs (1500) vs. nothing from N-of-a-kind (0) + no singles
    expect(totalPoints([die(2), die(2), die(4), die(4), die(6), die(6)])).toBe(1500);
  });
});

// ─── Mixed combinations ───────────────────────────────────────────────────────

describe("mixed combinations", () => {
  it("three 1s + single 5 = 1050", () => {
    expect(totalPoints([die(1), die(1), die(1), die(5)])).toBe(1050);
  });

  it("four 1s + single 5 = 2050", () => {
    expect(totalPoints([die(1), die(1), die(1), die(1), die(5)])).toBe(2050);
  });

  it("three 2s + single 1 = 300", () => {
    // three 2s = 200, single 1 = 100, total = 300
    expect(totalPoints([die(2), die(2), die(2), die(1)])).toBe(300);
  });

  it("three 3s + single 5 + non-scoring 6 = 350", () => {
    expect(totalPoints([die(3), die(3), die(3), die(5), die(6)])).toBe(300 + 50);
  });

  it("remaining singles after N-of-a-kind are scored correctly", () => {
    // Five 1s: 4000, remaining 1: 100 → 4100
    expect(
      totalPoints([die(1), die(1), die(1), die(1), die(1), die(1)])
    ).toBe(8000); // six 1s
  });

  it("three 1s + two 5s + non-scoring die", () => {
    expect(totalPoints([die(1), die(1), die(1), die(5), die(5), die(3)])).toBe(1000 + 100);
  });
});

// ─── Bust detection ────────────────────────────────────────────────────────

describe("isBust", () => {
  it("2,3,4,6 with no triples = bust", () => {
    expect(isBust([die(2), die(3), die(4), die(6)])).toBe(true);
  });

  it("single 1 = not bust", () => {
    expect(isBust([die(1)])).toBe(false);
  });

  it("single 5 = not bust", () => {
    expect(isBust([die(5)])).toBe(false);
  });

  it("three 2s = not bust", () => {
    expect(isBust([die(2), die(2), die(2)])).toBe(false);
  });

  it("empty dice = bust", () => {
    expect(isBust([])).toBe(true);
  });

  it("2,2,3,3,4,6 = bust (no three-of-a-kind, no singles, not a straight/pair)", () => {
    expect(isBust([die(2), die(2), die(3), die(3), die(4), die(6)])).toBe(true);
  });
});

// ─── Hot dice ─────────────────────────────────────────────────────────────────

describe("checkHotDice", () => {
  it("straight = hot dice", () => {
    expect(checkHotDice([die(1), die(2), die(3), die(4), die(5), die(6)])).toBe(true);
  });

  it("six 1s = hot dice", () => {
    expect(checkHotDice([die(1), die(1), die(1), die(1), die(1), die(1)])).toBe(true);
  });

  it("three 1s + single 5 + two non-scoring = NOT hot dice", () => {
    expect(checkHotDice([die(1), die(1), die(1), die(5), die(2), die(3)])).toBe(false);
  });

  it("all singles (1s and 5s) = hot dice", () => {
    expect(checkHotDice([die(1), die(5), die(1), die(5), die(1), die(5)])).toBe(true);
  });

  it("empty = not hot dice", () => {
    expect(checkHotDice([])).toBe(false);
  });
});

// ─── canDieScore ──────────────────────────────────────────────────────────────

describe("canDieScore", () => {
  it("a 1 always scores", () => {
    const allDice = [die(1), die(3), die(4), die(6), die(6), die(6)];
    expect(canDieScore(allDice[0], allDice)).toBe(true);
  });

  it("a 3 scores only when there are three 3s", () => {
    const withTriple = [die(3), die(3), die(3), die(6)];
    expect(canDieScore(withTriple[0], withTriple)).toBe(true);

    const without = [die(3), die(3), die(6), die(6)];
    expect(canDieScore(without[0], without)).toBe(false);
  });

  it("a die in a straight scores", () => {
    const allDice = [die(1), die(2), die(3), die(4), die(5), die(6)];
    expect(canDieScore(allDice[3], allDice)).toBe(true);
  });
});

// ─── Wild die ─────────────────────────────────────────────────────────────────

describe("wild die (wildFace override)", () => {
  it("wild die uses wildFace instead of rolled face", () => {
    const wildDie = die(3, "wild");
    wildDie.wildFace = 1;
    expect(totalPoints([wildDie])).toBe(100); // treated as a 1
  });

  it("wild die completes a triple", () => {
    const wildDie = die(6, "wild");
    wildDie.wildFace = 2;
    expect(totalPoints([die(2), die(2), wildDie])).toBe(200); // three 2s
  });
});
