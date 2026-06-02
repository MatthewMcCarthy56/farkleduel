import { describe, it, expect, vi, beforeEach } from "vitest";
import { createGameState, applyRoll, applySelect, applyBank, getPlayer } from "./state";
import * as roller from "./roller";
import type { Die, DiceFace, GameState } from "@/types/game";

// ─── Helpers ──────────────────────────────────────────────────────────────────

let idCounter = 0;
function mockDie(face: DiceFace): Die {
  return {
    id: `d${++idCounter}`,
    face,
    tier: "standard",
    level: 1,
    rarity: "common",
    isSelected: false,
    isLocked: false,
    isAnimating: false,
  };
}

function setDice(state: GameState, playerId: string, faces: DiceFace[]): GameState {
  const player = getPlayer(state, playerId);
  const dice = faces.map(f => mockDie(f));
  const updated = { ...player, dice };
  if (state.player1.id === playerId) return { ...state, player1: updated };
  return { ...state, player2: updated };
}

// Stub rollDice so we control what faces come up
function stubRoll(faces: DiceFace[]) {
  let call = 0;
  vi.spyOn(roller, "rollDice").mockImplementation((dice) =>
    dice.map(d => {
      if (d.isLocked) return d;
      const face = faces[call++ % faces.length];
      return { ...d, face, isAnimating: true, isSelected: false };
    })
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  idCounter = 0;
});

// ─── createGameState ──────────────────────────────────────────────────────────

describe("createGameState", () => {
  it("creates a fresh game with two players", () => {
    const state = createGameState("p1", "Alice", "p2", "Bob");
    expect(state.player1.id).toBe("p1");
    expect(state.player2.id).toBe("p2");
    expect(state.currentPlayerId).toBe("p1");
    expect(state.status).toBe("in_progress");
    expect(state.player1.dice).toHaveLength(6);
    expect(state.player2.totalScore).toBe(0);
  });
});

// ─── applyRoll ────────────────────────────────────────────────────────────────

describe("applyRoll", () => {
  it("does nothing if it is not this player's turn", () => {
    const state = createGameState("p1", "Alice", "p2", "Bob");
    stubRoll([1, 1, 1, 5, 5, 5]);
    const after = applyRoll(state, "p2");
    expect(after).toBe(state); // reference equality: unchanged
  });

  it("transitions phase to 'selecting' when roll is not a bust", () => {
    const state = createGameState("p1", "Alice", "p2", "Bob");
    stubRoll([1, 2, 3, 4, 5, 6]); // straight — all score
    const after = applyRoll(state, "p1");
    expect(getPlayer(after, "p1").turnPhase).toBe("selecting");
  });

  it("detects a bust and switches turns", () => {
    const state = createGameState("p1", "Alice", "p2", "Bob");
    stubRoll([2, 3, 4, 6, 2, 3]); // no scoring dice
    const after = applyRoll(state, "p1");
    expect(getPlayer(after, "p1").turnPhase).toBe("busted");
    expect(after.currentPlayerId).toBe("p2");
  });

  it("bust resets turn score to 0", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");

    // First roll: score some dice
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");
    // Select the three 1s
    const p1After = getPlayer(state, "p1");
    const ones = p1After.dice.filter(d => d.face === 1);
    for (const d of ones) state = applySelect(state, "p1", d.id);

    // Second roll: bust
    stubRoll([2, 3, 4, 6, 2, 3]);
    state = applyRoll(state, "p1");

    expect(getPlayer(state, "p1").turnScore).toBe(0);
    expect(getPlayer(state, "p1").totalScore).toBe(0);
  });

  it("locking selected dice and re-rolling remaining works correctly", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");

    // First roll gives 1,1,1,2,3,4
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");

    // Select the three 1s (1000 pts)
    const ones = getPlayer(state, "p1").dice.filter(d => d.face === 1);
    for (const d of ones) state = applySelect(state, "p1", d.id);

    // Continue rolling — remaining dice (2,3,4) should roll
    stubRoll([5, 5, 5]); // three 5s on the re-roll
    state = applyRoll(state, "p1");

    const p1 = getPlayer(state, "p1");
    expect(p1.turnScore).toBe(1000); // three 1s locked
    expect(p1.dice.filter(d => d.isLocked)).toHaveLength(3);
    expect(p1.turnPhase).toBe("selecting");
  });

  it("hot dice: selecting all 6 resets for a fresh roll of 6", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");

    // Roll a straight (all 6 score)
    stubRoll([1, 2, 3, 4, 5, 6]);
    state = applyRoll(state, "p1");

    // Select all 6 dice
    for (const d of getPlayer(state, "p1").dice) {
      state = applySelect(state, "p1", d.id);
    }

    // Re-roll: all dice locked → hot dice → resets and rolls 6 fresh
    stubRoll([1, 5, 1, 5, 1, 5]); // the fresh 6-die roll
    state = applyRoll(state, "p1");

    const p1 = getPlayer(state, "p1");
    expect(p1.turnScore).toBe(1500); // the straight score was locked in
    expect(p1.dice.filter(d => d.isLocked)).toHaveLength(0); // fresh roll
    expect(p1.turnPhase).toBe("selecting");
  });
});

// ─── applySelect ─────────────────────────────────────────────────────────────

describe("applySelect", () => {
  it("toggles selection on a scoring die", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");
    stubRoll([1, 2, 3, 4, 5, 6]);
    state = applyRoll(state, "p1");

    const oneId = getPlayer(state, "p1").dice.find(d => d.face === 1)!.id;
    state = applySelect(state, "p1", oneId);
    expect(getPlayer(state, "p1").dice.find(d => d.id === oneId)!.isSelected).toBe(true);

    state = applySelect(state, "p1", oneId);
    expect(getPlayer(state, "p1").dice.find(d => d.id === oneId)!.isSelected).toBe(false);
  });

  it("cannot select a non-scoring die", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");
    // Roll [1, 2, 3, 4, 6, 6] — the 2 doesn't score alone
    stubRoll([1, 2, 3, 4, 6, 6]);
    state = applyRoll(state, "p1");

    const twoId = getPlayer(state, "p1").dice.find(d => d.face === 2)!.id;
    state = applySelect(state, "p1", twoId);
    expect(getPlayer(state, "p1").dice.find(d => d.id === twoId)!.isSelected).toBe(false);
  });

  it("cannot select a locked die", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");
    const ones = getPlayer(state, "p1").dice.filter(d => d.face === 1);
    for (const d of ones) state = applySelect(state, "p1", d.id);

    stubRoll([5, 5, 5]);
    state = applyRoll(state, "p1"); // locks the ones

    const lockedOne = getPlayer(state, "p1").dice.find(d => d.isLocked)!;
    state = applySelect(state, "p1", lockedOne.id);
    expect(getPlayer(state, "p1").dice.find(d => d.id === lockedOne.id)!.isSelected).toBe(false);
  });
});

// ─── applyBank ───────────────────────────────────────────────────────────────

describe("applyBank", () => {
  it("adds scored dice to totalScore and switches turns", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");

    const ones = getPlayer(state, "p1").dice.filter(d => d.face === 1);
    for (const d of ones) state = applySelect(state, "p1", d.id);

    state = applyBank(state, "p1");

    expect(getPlayer(state, "p1").totalScore).toBe(1000);
    expect(getPlayer(state, "p1").turnScore).toBe(0);
    expect(state.currentPlayerId).toBe("p2");
  });

  it("does nothing if no dice are selected", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");
    stubRoll([1, 5, 2, 3, 4, 6]);
    state = applyRoll(state, "p1");

    const before = state;
    state = applyBank(state, "p1");
    expect(state).toBe(before); // unchanged
  });

  it("accumulated turnScore from multiple mini-rolls is included in bank", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob");

    // Roll 1: lock three 1s (1000)
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");
    const ones = getPlayer(state, "p1").dice.filter(d => d.face === 1);
    for (const d of ones) state = applySelect(state, "p1", d.id);

    // Roll 2: the remaining 3 dice score — select a 5
    stubRoll([5, 2, 3]);
    state = applyRoll(state, "p1"); // locks three 1s (turnScore += 1000)

    const five = getPlayer(state, "p1").dice.find(d => d.face === 5 && !d.isLocked)!;
    state = applySelect(state, "p1", five.id);

    state = applyBank(state, "p1"); // banks 1000 + 50 = 1050

    expect(getPlayer(state, "p1").totalScore).toBe(1050);
    expect(state.currentPlayerId).toBe("p2");
  });
});

// ─── HP damage & win condition ───────────────────────────────────────────────

describe("HP damage system", () => {
  it("banking 1000 pts deals 1000 HP damage to opponent", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob", 10_000, 10_000);
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");
    const ones = getPlayer(state, "p1").dice.filter(d => d.face === 1);
    for (const d of ones) state = applySelect(state, "p1", d.id);
    state = applyBank(state, "p1");

    expect(getPlayer(state, "p2").hp).toBe(9_000); // 10000 - 1000
    expect(state.currentPlayerId).toBe("p2");
    expect(state.status).toBe("in_progress");
  });

  it("reducing opponent HP to 0 ends the game immediately", () => {
    // p2 starts with 1000 HP; banking 1000 pts kills them
    let state = createGameState("p1", "Alice", "p2", "Bob", 10_000, 1_000);
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");
    const ones = getPlayer(state, "p1").dice.filter(d => d.face === 1);
    for (const d of ones) state = applySelect(state, "p1", d.id);
    state = applyBank(state, "p1");

    expect(getPlayer(state, "p2").hp).toBe(0);
    expect(state.status).toBe("completed");
    expect(state.currentPlayerId).toBe("p1");
  });

  it("game continues while both players have HP > 0", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob", 10_000, 10_000);

    // p1 banks 1000 pts = 1000 damage
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");
    for (const d of getPlayer(state, "p1").dice.filter(d => d.face === 1))
      state = applySelect(state, "p1", d.id);
    state = applyBank(state, "p1");

    expect(getPlayer(state, "p2").hp).toBe(9_000);
    expect(state.status).toBe("in_progress");

    // p2 banks 500 pts = 500 damage
    stubRoll([5, 5, 5, 2, 3, 4]);
    state = applyRoll(state, "p2");
    for (const d of getPlayer(state, "p2").dice.filter(d => d.face === 5))
      state = applySelect(state, "p2", d.id);
    state = applyBank(state, "p2");

    expect(getPlayer(state, "p1").hp).toBe(9_500);
    expect(state.status).toBe("in_progress");
  });

  it("totalScore accumulates for stats even in HP mode", () => {
    let state = createGameState("p1", "Alice", "p2", "Bob", 10_000, 10_000);
    stubRoll([1, 1, 1, 2, 3, 4]);
    state = applyRoll(state, "p1");
    for (const d of getPlayer(state, "p1").dice.filter(d => d.face === 1))
      state = applySelect(state, "p1", d.id);
    state = applyBank(state, "p1");

    expect(getPlayer(state, "p1").totalScore).toBe(1000);
  });
});
