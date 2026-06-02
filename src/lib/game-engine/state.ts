import type { GameState, PlayerState, Die, DiceFace, PowerUpId, ScoringUpgrades, GameModifiers } from "@/types/game";
import type { CollectedDie } from "@/types/dice";
import { nanoid } from "nanoid";
import { createDie, createDieFromCollected, rollDice, rerollDie } from "./roller";
import { scoreDice, isBust, canDieScore, checkHotDice } from "./scorer";

// ─── Factories ────────────────────────────────────────────────────────────────

export function createGameState(
  player1Id: string,
  player1Name: string,
  player2Id: string,
  player2Name: string,
  playerMaxHp = 10_000,
  enemyMaxHp  = 10_000,
  player1Loadout?: CollectedDie[],
  player1PowerUps: PowerUpId[] = [],
  player2PowerUp?: PowerUpId,
  player1ScoringUpgrades: ScoringUpgrades = {},
  player2ScoringUpgrades: ScoringUpgrades = {},
  playerCurrentHp?: number,
  player2Loadout?: CollectedDie[],
  modifiers?: GameModifiers,
): GameState {
  return {
    id: nanoid(),
    status: "in_progress",
    currentPlayerId: player1Id,
    player1: createPlayerState(player1Id, player1Name, playerMaxHp, player1Loadout, player1PowerUps, player1ScoringUpgrades, playerCurrentHp),
    player2: createPlayerState(player2Id, player2Name, enemyMaxHp, player2Loadout, player2PowerUp ? [player2PowerUp] : [], player2ScoringUpgrades),
    modifiers,
  };
}

function createPlayerState(
  id: string,
  name: string,
  maxHp: number,
  loadout?: CollectedDie[],
  powerUps: PowerUpId[] = [],
  scoringUpgrades: ScoringUpgrades = {},
  currentHp?: number,
): PlayerState {
  return {
    id,
    name,
    totalScore: 0,
    turnScore: 0,
    hp: currentHp !== undefined ? Math.min(currentHp, maxHp) : maxHp,
    maxHp,
    dice: loadout
      ? loadout.map(createDieFromCollected)
      : Array.from({ length: 6 }, () => createDie()),
    turnPhase: "rolling",
    powerUps,
    hotStreakActive:   false,
    sabotageIncoming:  false,
    scoringUpgrades,
    // Momentum stacks initialised to 0 if the player has momentum in their loadout
    momentumStacks: powerUps.includes("momentum") ? 0 : undefined,
    // Barrier activates immediately
    barrierHp: powerUps.includes("barrier") ? 1500 : undefined,
  };
}

// ─── Actions ──────────────────────────────────────────────────────────────────

/**
 * Roll action. Handles two cases:
 *
 * 1. Phase "rolling" — rolls all unlocked dice.
 * 2. Phase "selecting" — locks the selected dice (scoring them into turnScore),
 *    then rolls remaining unlocked dice. If all 6 become locked (hot dice),
 *    resets all 6 and rolls fresh.
 */
export function applyRoll(state: GameState, playerId: string): GameState {
  if (state.currentPlayerId !== playerId) return state;

  const player = getPlayer(state, playerId);
  if (player.turnPhase !== "rolling" && player.turnPhase !== "selecting") return state;

  let updated = { ...player };

  if (player.turnPhase === "selecting") {
    const selected = updated.dice.filter(d => d.isSelected);
    if (selected.length === 0) return state;

    // Overdrive: score selected dice at effective level+1 for amplifier/cursed
    const scoringDice = updated.overdriveActive
      ? selected.map(d => d.tier !== "standard" ? { ...d, level: Math.min(d.level + 1, 3) } : d)
      : selected;
    const { score, combinations } = scoreDice(scoringDice, updated.scoringUpgrades);

    // Jackpot triggers on straight/three-pairs during a lock
    const jackpotTrigger = updated.powerUps.includes("jackpot") &&
      combinations.some(c => c.label.startsWith("Straight") || c.label.startsWith("Three Pairs"));
    const lockScore = jackpotTrigger ? score * 2 : score;

    // Healing dice recover HP when they contribute to a lock
    const healHp = selected
      .filter(d => d.tier === "healing")
      .reduce((sum, d) => sum + (d.level >= 2 ? 100 : 50), 0);

    updated = {
      ...updated,
      turnScore: updated.turnScore + lockScore,
      hp: healHp > 0 ? Math.min(updated.maxHp, updated.hp + healHp) : updated.hp,
      powerUps: jackpotTrigger ? updated.powerUps.filter(p => p !== "jackpot") : updated.powerUps,
      dice: updated.dice.map(d =>
        d.isSelected ? { ...d, isLocked: true, isSelected: false } : d
      ),
    };
  }

  // Hot dice — all 6 locked, reset for fresh roll
  if (updated.dice.every(d => d.isLocked)) {
    updated = {
      ...updated,
      dice: updated.dice.map(d => ({ ...d, isLocked: false, isAnimating: false })),
    };
  }

  // Save rewind snapshot before rolling
  updated = {
    ...updated,
    rewindDice: updated.dice,
    rewindTurnScore: updated.turnScore,
  };

  // Roll (pass overdrive flag so tier effects are boosted)
  updated = { ...updated, dice: rollDice(updated.dice, updated.overdriveActive) };
  // Overdrive is consumed after the first roll it powers
  updated = { ...updated, overdriveActive: false };

  // Sabotage: secretly reroll one die
  if (updated.sabotageIncoming) {
    const rollable = updated.dice.filter(d => !d.isLocked);
    if (rollable.length > 0) {
      const target = rollable[Math.floor(Math.random() * rollable.length)];
      const newFace = (Math.ceil(Math.random() * 6)) as DiceFace;
      updated = {
        ...updated,
        dice: updated.dice.map(d => d.id === target.id ? { ...d, face: newFace } : d),
        sabotageIncoming: false,
      };
    }
  }

  // Hex: force one unlocked die to a non-scoring face
  if (updated.hexIncoming) {
    const rollable = updated.dice.filter(d => !d.isLocked);
    if (rollable.length > 0) {
      const target = rollable[Math.floor(Math.random() * rollable.length)];
      const busters: DiceFace[] = [2, 3, 4, 6];
      const hexFace = busters[Math.floor(Math.random() * busters.length)];
      updated = {
        ...updated,
        dice: updated.dice.map(d => d.id === target.id ? { ...d, face: hexFace } : d),
        hexIncoming: false,
      };
    }
  }

  // Frozen auto-select: frozen dice showing 1 or 5 select themselves
  updated = {
    ...updated,
    dice: updated.dice.map(d =>
      !d.isLocked && d.tier === "frozen" && (d.face === 1 || d.face === 5)
        ? { ...d, isSelected: true }
        : d
    ),
  };

  const rolledDice = updated.dice.filter(d => !d.isLocked);

  if (isBust(rolledDice)) {
    // ── Second Chance: give a free reroll ──────────────────────────────────
    if (updated.powerUps.includes("second_chance")) {
      const scPlayer: PlayerState = {
        ...updated,
        powerUps: updated.powerUps.filter(p => p !== "second_chance"),
        turnPhase: "rolling",
      };
      return setPlayer(state, scPlayer);
    }

    // ── Resilience: bank half turn score on bust ───────────────────────────
    if (updated.powerUps.includes("resilience") && updated.turnScore > 0) {
      const halfScore = Math.floor(updated.turnScore / 2);
      const resilPlayer = resetForNextTurn({
        ...updated,
        powerUps: updated.powerUps.filter(p => p !== "resilience"),
        totalScore: updated.totalScore + halfScore,
        momentumStacks: updated.powerUps.includes("momentum") ? 0 : updated.momentumStacks,
        turnScore: 0,
        turnPhase: "busted",
      });
      let st = setPlayer(state, resilPlayer);
      const opp = getOpponent(st, playerId);
      const barrier = opp.barrierHp ?? 0;
      const absorbed = Math.min(barrier, halfScore);
      const actualDmg = halfScore - absorbed;
      const newOppHp = Math.max(0, opp.hp - actualDmg);
      st = setPlayer(st, { ...opp, hp: newOppHp, barrierHp: barrier - absorbed > 0 ? barrier - absorbed : undefined });
      if (newOppHp <= 0) return { ...st, status: "completed", currentPlayerId: playerId };
      return switchTurn(st);
    }

    // ── Insurance: auto-bank accumulated score ─────────────────────────────
    if (updated.powerUps.includes("insurance") && updated.turnScore > 0) {
      const savedScore = updated.turnScore;
      const insurancePlayer = resetForNextTurn({
        ...updated,
        powerUps: updated.powerUps.filter(p => p !== "insurance"),
        totalScore: updated.totalScore + savedScore,
        momentumStacks: updated.powerUps.includes("momentum") ? 0 : updated.momentumStacks,
        turnScore: 0,
        turnPhase: "busted",
      });
      let st = setPlayer(state, insurancePlayer);
      const opp = getOpponent(st, playerId);
      const barrier = opp.barrierHp ?? 0;
      const absorbed = Math.min(barrier, savedScore);
      const actualDmg = savedScore - absorbed;
      const newHp = Math.max(0, opp.hp - actualDmg);
      st = setPlayer(st, { ...opp, hp: newHp, barrierHp: barrier - absorbed > 0 ? barrier - absorbed : undefined });
      if (newHp <= 0) return { ...st, status: "completed", currentPlayerId: playerId };
      return switchTurn(st);
    }

    // ── Exploit: non-busting player had exploit active → bonus damage ──────
    const exploiter = getOpponent(state, playerId);
    let bustState = state;
    if (exploiter.exploitActive) {
      const exploitDmg = 800;
      updated = { ...updated, hp: Math.max(0, updated.hp - exploitDmg) };
      bustState = setPlayer(state, { ...exploiter, exploitActive: false });
    }

    // ── Normal bust ────────────────────────────────────────────────────────
    // Apply modifier bust-damage before resetting
    const bustPenalty = state.modifiers?.bustDamage ?? 0;
    if (bustPenalty > 0) {
      updated = { ...updated, hp: Math.max(0, updated.hp - bustPenalty) };
    }

    updated = resetForNextTurn({
      ...updated,
      momentumStacks: updated.powerUps.includes("momentum") ? 0 : updated.momentumStacks,
      turnScore: 0,
      turnPhase: "busted",
    });
    if (updated.hp <= 0) {
      return { ...setPlayer(bustState, updated), status: "completed", currentPlayerId: playerId };
    }
    return switchTurn(setPlayer(bustState, updated));
  }

  return setPlayer(state, { ...updated, turnPhase: "selecting" });
}

/**
 * Reroll a single die (loaded_roll power-up).
 */
export function applyLoadedRoll(state: GameState, playerId: string, dieId: string): GameState {
  if (state.currentPlayerId !== playerId) return state;
  const player = getPlayer(state, playerId);
  if (!player.loadedRollActive) return state;
  if (player.turnPhase !== "selecting") return state;

  const target = player.dice.find(d => d.id === dieId && !d.isLocked);
  if (!target) return state;

  return setPlayer(state, {
    ...player,
    loadedRollActive: false,
    powerUps: player.powerUps.filter(p => p !== "loaded_roll"),
    dice: player.dice.map(d => d.id === dieId ? rerollDie(d) : d),
  });
}

/**
 * Toggle selection of a die. Only valid in "selecting" phase.
 * Non-scoring dice cannot be selected.
 */
export function applySelect(state: GameState, playerId: string, dieId: string): GameState {
  if (state.currentPlayerId !== playerId) return state;

  const player = getPlayer(state, playerId);
  if (player.turnPhase !== "selecting") return state;

  const rolledDice = player.dice.filter(d => !d.isLocked);
  const target = player.dice.find(d => d.id === dieId);
  if (!target || target.isLocked) return state;
  if (!target.isSelected && !canDieScore(target, rolledDice)) return state;

  return setPlayer(state, {
    ...player,
    dice: player.dice.map(d => d.id === dieId ? { ...d, isSelected: !d.isSelected } : d),
  });
}

/**
 * Bank action. Scores the selected dice, deals HP damage to the opponent
 * equal to the raw turn score. Game ends immediately when opponent HP reaches 0.
 *
 * Applies: hot_streak, momentum, chain_lightning, gambler, jackpot, barrier, healing.
 */
export function applyBank(state: GameState, playerId: string): GameState {
  if (state.currentPlayerId !== playerId) return state;

  const player = getPlayer(state, playerId);
  if (player.turnPhase !== "selecting") return state;

  const selected = player.dice.filter(d => d.isSelected);
  if (selected.length === 0) return state;

  // Overdrive: score at level+1 for amplifier/cursed
  const scoringDice = player.overdriveActive
    ? selected.map(d => d.tier !== "standard" ? { ...d, level: Math.min(d.level + 1, 3) } : d)
    : selected;
  const { score, combinations } = scoreDice(scoringDice, player.scoringUpgrades);
  const rawTurnScore = player.turnScore + score;

  // Jackpot: double if straight/three-pairs in this bank
  const jackpotTrigger = player.powerUps.includes("jackpot") &&
    combinations.some(c => c.label.startsWith("Straight") || c.label.startsWith("Three Pairs"));
  const postJackpot = jackpotTrigger ? rawTurnScore * 2 : rawTurnScore;

  // Hot Streak: double damage
  const multiplier = player.hotStreakActive ? 2 : 1;

  // Momentum: each consecutive bank adds +5% (max ×2.5)
  const newStacks = player.powerUps.includes("momentum") ? (player.momentumStacks ?? 0) + 1 : undefined;
  const momentumMult = player.powerUps.includes("momentum") ? 1 + ((player.momentumStacks ?? 0) * 0.05) : 1;

  // Gambler: coin flip
  const gamblerResult = player.gamblerActive ? (Math.random() < 0.5 ? 2 : 0) : 1;

  const newTurnScore = postJackpot * multiplier * momentumMult * gamblerResult;

  // Chain Lightning: +15% of opponent's missing HP
  const opponent = getOpponent(state, playerId);
  const chainBonus = player.chainLightningActive
    ? Math.round((opponent.maxHp - opponent.hp) * 0.15)
    : 0;
  const damage = Math.round(newTurnScore) + chainBonus;

  // Healing dice recover HP on bank
  const bankHealHp = selected
    .filter(d => d.tier === "healing")
    .reduce((sum, d) => sum + (d.level >= 2 ? 100 : 50), 0);

  // Leech dice drain opponent HP directly on bank (bypasses barrier)
  const leechDrain = selected
    .filter(d => d.tier === "leech")
    .reduce((sum, d) => sum + (d.level >= 2 ? 100 : 50), 0);

  const updatedPlayer = resetForNextTurn({
    ...player,
    totalScore: player.totalScore + Math.round(newTurnScore),
    hp: bankHealHp > 0 ? Math.min(player.maxHp, player.hp + bankHealHp) : player.hp,
    turnScore: 0,
    turnPhase: "banked",
    hotStreakActive: false,
    chainLightningActive: false,
    gamblerActive: false,
    overdriveActive: false,
    momentumStacks: newStacks,
    powerUps: jackpotTrigger ? player.powerUps.filter(p => p !== "jackpot") : player.powerUps,
  });

  let updatedState = setPlayer(state, updatedPlayer);

  // Apply barrier before dealing HP damage
  const opp = getOpponent(updatedState, playerId);
  const barrier = opp.barrierHp ?? 0;
  const absorbed = Math.min(barrier, damage);
  const actualDamage = damage - absorbed;
  const newBarrierHp = barrier - absorbed > 0 ? barrier - absorbed : undefined;
  const afterDamageHp = Math.max(0, opp.hp - actualDamage);
  // Leech drain bypasses barrier — applied on top of regular damage
  const finalOpponentHp = leechDrain > 0 ? Math.max(0, afterDamageHp - leechDrain) : afterDamageHp;
  updatedState = setPlayer(updatedState, { ...opp, hp: finalOpponentHp, barrierHp: newBarrierHp });

  if (finalOpponentHp <= 0) {
    return { ...updatedState, status: "completed", currentPlayerId: playerId };
  }

  return switchTurn(updatedState);
}

/**
 * Activate or consume a power-up.
 *
 * Active power-ups are consumed (removed from powerUps) when used.
 * Passive power-ups (insurance, second_chance, resilience, momentum, jackpot, barrier)
 * cannot be manually activated — they auto-trigger.
 */
export function applyUsePowerUp(
  state: GameState,
  playerId: string,
  powerUpId: PowerUpId
): GameState {
  const player   = getPlayer(state, playerId);
  const opponent = getOpponent(state, playerId);

  if (!player.powerUps.includes(powerUpId)) return state;

  const consume = (p: PlayerState): PlayerState => ({
    ...p,
    powerUps: p.powerUps.filter(id => id !== powerUpId),
  });

  switch (powerUpId) {
    // ── Existing active power-ups ──────────────────────────────────────────
    case "hot_streak":
      return setPlayer(state, { ...consume(player), hotStreakActive: true });

    case "sabotage":
      return setPlayer(
        setPlayer(state, consume(player)),
        { ...opponent, sabotageIncoming: true }
      );

    // ── Passive power-ups — cannot be manually activated ──────────────────
    case "insurance":
    case "second_chance":
    case "resilience":
    case "momentum":
    case "jackpot":
    case "barrier":
      return state;

    // ── New offensive ──────────────────────────────────────────────────────
    case "hex":
      return setPlayer(
        setPlayer(state, consume(player)),
        { ...opponent, hexIncoming: true }
      );

    case "chain_lightning":
      return setPlayer(state, { ...consume(player), chainLightningActive: true });

    case "exploit":
      return setPlayer(state, { ...consume(player), exploitActive: true });

    case "freeze":
      return setPlayer(
        setPlayer(state, consume(player)),
        { ...opponent, frozenTurn: true }
      );

    // ── New defensive ──────────────────────────────────────────────────────
    // (barrier, resilience, momentum are passive — handled above)

    // ── New turn manipulation ──────────────────────────────────────────────
    case "rewind": {
      if (!player.rewindDice) return state;
      return setPlayer(state, {
        ...consume(player),
        dice: player.rewindDice,
        turnScore: player.rewindTurnScore ?? 0,
        turnPhase: "selecting",
        rewindDice: undefined,
        rewindTurnScore: undefined,
      });
    }

    case "loaded_roll":
      return setPlayer(state, { ...consume(player), loadedRollActive: true });

    // ── New dice/score manipulation ────────────────────────────────────────
    case "converter":
      return setPlayer(state, {
        ...consume(player),
        dice: player.dice.map(d =>
          !d.isLocked && (d.face === 2 || d.face === 3 || d.face === 4)
            ? { ...d, face: 5 as DiceFace }
            : d
        ),
      });

    case "gambler":
      return setPlayer(state, { ...consume(player), gamblerActive: true });

    // ── New utility ────────────────────────────────────────────────────────
    case "overdrive":
      return setPlayer(state, { ...consume(player), overdriveActive: true });

    case "swap": {
      const myUnlocked   = player.dice.filter(d => !d.isLocked);
      const theirUnlocked = opponent.dice.filter(d => !d.isLocked);
      if (myUnlocked.length === 0 || theirUnlocked.length === 0) return state;

      const myDie    = myUnlocked[Math.floor(Math.random() * myUnlocked.length)];
      const theirDie = theirUnlocked[Math.floor(Math.random() * theirUnlocked.length)];

      // Swap tier/level/rarity/face between chosen dice (IDs stay in place)
      const newPlayerDice   = player.dice.map(d =>
        d.id === myDie.id
          ? { ...d, tier: theirDie.tier, level: theirDie.level, rarity: theirDie.rarity, face: theirDie.face }
          : d
      );
      const newOpponentDice = opponent.dice.map(d =>
        d.id === theirDie.id
          ? { ...d, tier: myDie.tier, level: myDie.level, rarity: myDie.rarity, face: myDie.face }
          : d
      );

      return setPlayer(
        setPlayer(state, consume({ ...player, dice: newPlayerDice })),
        { ...opponent, dice: newOpponentDice }
      );
    }

    default:
      return state;
  }
}

/** Set the declared face on a wild die. */
export function applySetWildFace(
  state: GameState,
  playerId: string,
  dieId: string,
  face: DiceFace
): GameState {
  if (state.currentPlayerId !== playerId) return state;

  const player = getPlayer(state, playerId);
  if (player.turnPhase !== "selecting") return state;

  const target = player.dice.find(d => d.id === dieId);
  if (!target || target.tier !== "wild" || target.isLocked) return state;
  if (target.wildUsesLeft !== undefined && target.wildUsesLeft <= 0) return state;

  return setPlayer(state, {
    ...player,
    dice: player.dice.map(d =>
      d.id === dieId
        ? {
            ...d,
            wildFace: face,
            wildUsesLeft: d.wildUsesLeft !== undefined ? d.wildUsesLeft - 1 : undefined,
          }
        : d
    ),
  });
}

// ─── Read-only helpers ────────────────────────────────────────────────────────

export function getPlayer(state: GameState, playerId: string): PlayerState {
  if (state.player1.id === playerId) return state.player1;
  if (state.player2.id === playerId) return state.player2;
  throw new Error(`Player ${playerId} not in game ${state.id}`);
}

export function getOpponent(state: GameState, playerId: string): PlayerState {
  if (state.player1.id === playerId) return state.player2;
  if (state.player2.id === playerId) return state.player1;
  throw new Error(`Player ${playerId} not in game ${state.id}`);
}

export function getRolledDice(player: PlayerState): Die[] {
  return player.dice.filter(d => !d.isLocked);
}

export function isHotDiceRoll(player: PlayerState): boolean {
  return checkHotDice(getRolledDice(player));
}

// ─── Private helpers ──────────────────────────────────────────────────────────

function setPlayer(state: GameState, player: PlayerState): GameState {
  return state.player1.id === player.id
    ? { ...state, player1: player }
    : { ...state, player2: player };
}

function switchTurn(state: GameState): GameState {
  const nextId = state.currentPlayerId === state.player1.id
    ? state.player2.id : state.player1.id;

  const next = getPlayer(state, nextId);

  // Freeze: skip the frozen player's turn entirely
  if (next.frozenTurn) {
    const unfrozenNext = setPlayer(state, { ...next, frozenTurn: undefined });
    const current = getPlayer(unfrozenNext, state.currentPlayerId);
    // Current player keeps rolling — preserve their wildUsesLeft for this turn
    return {
      ...setPlayer(unfrozenNext, {
        ...current,
        turnPhase: "rolling",
        turnScore: 0,
        dice: current.dice.map(d => ({
          ...d, isLocked: false, isSelected: false, isAnimating: false,
          wildFace: undefined, weightedRerollUsed: false,
        })),
      }),
      currentPlayerId: state.currentPlayerId,
      lastSkippedPlayerId: nextId,
    };
  }

  return {
    ...setPlayer(state, {
      ...next,
      turnPhase: "rolling",
      turnScore: 0,
      dice: next.dice.map(d => ({
        ...d, isLocked: false, isSelected: false, isAnimating: false,
        wildFace: undefined, weightedRerollUsed: false,
        wildUsesLeft: d.tier === "wild" ? d.level : undefined,
      })),
    }),
    currentPlayerId: nextId,
    lastSkippedPlayerId: undefined,
  };
}

function resetForNextTurn(player: PlayerState): PlayerState {
  return {
    ...player,
    // Clear per-turn active flags
    overdriveActive: false,
    gamblerActive: false,
    loadedRollActive: false,
    rewindDice: undefined,
    rewindTurnScore: undefined,
    dice: player.dice.map(d => ({
      ...d, isLocked: false, isSelected: false, isAnimating: false,
      wildFace: undefined, weightedRerollUsed: false,
    })),
  };
}
