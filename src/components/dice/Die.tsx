"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Die as DieType, DiceFace, Rarity } from "@/types/game";
import { RARITY_COLOR } from "@/types/game";
import DiceFaceDisplay from "./DiceFace";

interface Props {
  die: DieType;
  canSelect: boolean;
  isBusting: boolean;
  rollDelay?: number; // ms stagger offset
  onClick: () => void;
  onWildFacePick?: (face: DiceFace) => void;
  highlightScoring?: boolean;
}

const TIER_BG: Record<DieType["tier"], string> = {
  standard:      "linear-gradient(135deg, #ffffff 0%, #f1eeff 100%)",
  lucky:         "linear-gradient(135deg, #fffef0 0%, #fef3c7 100%)",
  weighted:      "linear-gradient(135deg, #f0f8ff 0%, #dbeafe 100%)",
  exploding:     "linear-gradient(135deg, #fff5f5 0%, #fee2e2 100%)",
  wild:          "linear-gradient(135deg, #f0fff8 0%, #d1fae5 100%)",
  odd_bias:      "linear-gradient(135deg, #fdf4ff 0%, #d8b4fe 100%)",
  even_bias:     "linear-gradient(135deg, #f0fdfa 0%, #5eead4 100%)",
  combo_hunter:  "linear-gradient(135deg, #fff1f2 0%, #fda4af 100%)",
  sniper:        "linear-gradient(135deg, #fff1f2 0%, #f43f5e 100%)",
  precision:     "linear-gradient(135deg, #fff7ed 0%, #fb923c 100%)",
  healing:       "linear-gradient(135deg, #f0fdf4 0%, #4ade80 100%)",
  amplifier:     "linear-gradient(135deg, #fefce8 0%, #fbbf24 100%)",
  cursed:        "linear-gradient(135deg, #1e1b2e 0%, #4c1d95 100%)",
  frozen:        "linear-gradient(135deg, #e0f7ff 0%, #38bdf8 100%)",
  dagger:        "linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)",
  trident:       "linear-gradient(135deg, #f0fdfa 0%, #99f6e4 100%)",
  five_hunter:   "linear-gradient(135deg, #fffbeb 0%, #fde68a 100%)",
  leech:         "linear-gradient(135deg, #2d0a0a 0%, #7f1d1d 100%)",
  mirror:        "linear-gradient(135deg, #f8fafc 0%, #cbd5e1 100%)",
  phantom:       "linear-gradient(135deg, #0f0f1a 0%, #1e1b4b 100%)",
};

const TIER_BADGE: Record<DieType["tier"], string> = {
  standard:     "",
  lucky:        "★",
  weighted:     "⚖",
  exploding:    "💥",
  wild:         "✦",
  odd_bias:     "♣",
  even_bias:    "♦",
  combo_hunter: "⊞",
  sniper:       "⊕",
  precision:    "✧",
  healing:      "♥",
  amplifier:    "✕",
  cursed:       "☠",
  frozen:       "❄",
  dagger:       "⚔",
  trident:      "🔱",
  five_hunter:  "⑤",
  leech:        "⊗",
  mirror:       "◈",
  phantom:      "◐",
};

// Pip dot colors for each tier (used on light-background dice)
const TIER_DOT_COLOR: Partial<Record<DieType["tier"], string>> = {
  lucky:         "#92400e",
  weighted:      "#1e40af",
  exploding:     "#991b1b",
  wild:          "#5b21b6",
  odd_bias:      "#6b21a8",
  even_bias:     "#0f766e",
  combo_hunter:  "#9d174d",
  sniper:        "#881337",
  precision:     "#9a3412",
  healing:       "#14532d",
  amplifier:     "#78350f",
  frozen:        "#0c4a6e",
  dagger:        "#14532d",
  trident:       "#134e4a",
  five_hunter:   "#78350f",
  mirror:        "#334155",
};

const DIE_SIZE = 80;
const FACE_SIZE = 58;

// ── Tier-specific roll animations ─────────────────────────────────────────────

function getTierRollAnimate(tier: DieType["tier"], dir: number) {
  switch (tier) {
    case "lucky":
      return {
        scale: [1, 1.22, 0.88, 1.14, 0.97, 1],
        rotate: [0, dir * 18, dir * -12, dir * 6, 0],
        y: [0, -10, 2, -5, 0],
      };
    case "weighted":
      return {
        scale: [1, 0.92, 1.08, 0.95, 1.02, 1],
        rotate: [0, dir * 42, dir * -35, dir * 20, dir * -10, dir * 4, 0],
        y: [0, 8, -2, 5, -1, 0],
      };
    case "exploding":
      return {
        scale: [1, 0.12, 2.1, 0.65, 1.18, 0.94, 1],
        rotate: [0, 0, dir * 28, dir * -18, dir * 8, 0],
      };
    case "wild":
      return {
        scale: [1, 1.08, 0.88, 1.12, 0.95, 1],
        rotate: [0, dir * 130, dir * 250, dir * 335, dir * 360],
      };
    case "odd_bias":
      return {
        scale: [1, 1.08, 0.96, 1.10, 0.97, 1],
        rotate: [0, dir * 14, dir * -28, dir * 12, dir * -6, 0],
        x: [0, -6, 6, -4, 2, 0],
      };
    case "even_bias":
      return {
        scale: [1, 1.12, 0.92, 1.06, 0.98, 1],
        rotate: [0, dir * 10, dir * -10, dir * 6, dir * -3, 0],
        y: [0, -4, 4, -2, 1, 0],
      };
    case "combo_hunter":
      return {
        scale: [1, 0.82, 1.32, 0.88, 1.08, 1],
        rotate: [0, dir * -22, dir * 28, dir * -14, dir * 6, 0],
        x: [0, 8, -6, 4, 0],
      };
    case "sniper":
      // Held, then a sudden precise snap
      return {
        scale: [1, 0.72, 0.72, 0.72, 1.28, 1],
        rotate: [0, 0, 0, 0, dir * 10, 0],
        y: [0, 0, 0, 0, -4, 0],
      };
    case "precision":
      return {
        scale: [1, 0.88, 0.94, 0.90, 1.18, 1],
        rotate: [0, dir * 6, dir * 12, dir * 18, dir * 8, 0],
      };
    case "healing":
      return {
        scale: [1, 1.20, 0.94, 1.14, 0.98, 1],
        rotate: [0, dir * 6, dir * -4, dir * 3, dir * -1, 0],
        y: [0, -9, -2, -6, 0],
      };
    case "amplifier":
      return {
        scale: [1, 0.25, 2.5, 0.75, 1.18, 0.96, 1],
        rotate: [0, 0, dir * 18, dir * -12, dir * 6, 0],
      };
    case "cursed":
      return {
        scale: [1, 1.06, 0.80, 1.20, 0.86, 1.06, 1],
        rotate: [0, dir * 10, dir * -38, dir * 28, dir * -18, dir * 8, 0],
        x: [0, 5, -9, 7, -4, 0],
      };
    case "frozen":
      return {
        scale: [1, 1.16, 1.06, 1.14, 1.03, 1],
        rotate: [0, dir * 55, dir * 110, dir * 155, dir * 180, dir * 180],
      };
    case "dagger":
      return {
        scale: [1, 0.85, 1.15, 0.92, 1],
        rotate: [0, dir * 35, dir * -25, dir * 10, 0],
        x: [0, dir * 8, dir * -5, 0],
      };
    case "trident":
      return {
        scale: [1, 1.12, 0.94, 1.08, 0.97, 1],
        rotate: [0, dir * 12, dir * -8, dir * 5, 0],
        y: [0, -8, 2, -4, 0],
      };
    case "five_hunter":
      return {
        scale: [1, 0.90, 1.22, 0.88, 1.12, 0.97, 1],
        rotate: [0, dir * 8, dir * 14, dir * 20, dir * 10, 0],
      };
    case "leech":
      return {
        scale: [1, 1.08, 0.88, 1.12, 0.94, 1],
        rotate: [0, dir * 5, dir * -22, dir * 15, dir * -8, dir * 3, 0],
        x: [0, -6, 8, -5, 0],
      };
    case "mirror":
      return {
        scale: [1, 0.95, 1.05, 0.98, 1.02, 1],
        rotate: [0, dir * 15, dir * -15, dir * 8, dir * -8, 0],
      };
    case "phantom":
      return {
        scale: [1, 0.7, 0.85, 0.75, 1.05, 1],
        rotate: [0, dir * 20, dir * -30, dir * 15, 0],
        opacity: [1, 0.25, 0.55, 0.35, 1],
      };
    default:
      return {
        scale: [1, 0.52, 1.28, 0.87, 1],
        rotate: [0, dir * 22, dir * -16, dir * 6, 0],
      };
  }
}

function getTierRollTransition(tier: DieType["tier"], delay: number) {
  const d = delay / 1000;
  switch (tier) {
    case "lucky":
      return { duration: 0.52, delay: d, ease: [0.34, 1.56, 0.64, 1] as [number, number, number, number] };
    case "weighted":
      return { duration: 0.68, delay: d, ease: "easeInOut" as const };
    case "exploding":
      return { duration: 0.36, delay: d, ease: [0, 0, 0.2, 1] as [number, number, number, number] };
    case "wild":
      return { duration: 0.52, delay: d, ease: "linear" as const };
    case "odd_bias":
      return { duration: 0.50, delay: d, ease: [0.34, 1.56, 0.64, 1] as [number, number, number, number] };
    case "even_bias":
      return { duration: 0.56, delay: d, ease: "easeInOut" as const };
    case "combo_hunter":
      return { duration: 0.40, delay: d, ease: [0.22, 1.1, 0.36, 1] as [number, number, number, number] };
    case "sniper":
      return { duration: 0.62, delay: d, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] };
    case "precision":
      return { duration: 0.60, delay: d, ease: "easeInOut" as const };
    case "healing":
      return { duration: 0.54, delay: d, ease: [0.34, 1.56, 0.64, 1] as [number, number, number, number] };
    case "amplifier":
      return { duration: 0.30, delay: d, ease: [0, 0, 0.2, 1] as [number, number, number, number] };
    case "cursed":
      return { duration: 0.46, delay: d, ease: "easeInOut" as const };
    case "frozen":
      return { duration: 0.72, delay: d, ease: [0.4, 0, 0, 1] as [number, number, number, number] };
    case "dagger":
      return { duration: 0.32, delay: d, ease: [0.22, 1.1, 0.36, 1] as [number, number, number, number] };
    case "trident":
      return { duration: 0.52, delay: d, ease: [0.34, 1.56, 0.64, 1] as [number, number, number, number] };
    case "five_hunter":
      return { duration: 0.58, delay: d, ease: "easeInOut" as const };
    case "leech":
      return { duration: 0.50, delay: d, ease: "easeInOut" as const };
    case "mirror":
      return { duration: 0.46, delay: d, ease: "easeInOut" as const };
    case "phantom":
      return { duration: 0.65, delay: d, ease: [0.4, 0, 0.6, 1] as [number, number, number, number] };
    default:
      return { duration: 0.44, delay: d, ease: "easeInOut" as const };
  }
}

// ── Tier overlay effects (rendered around the die during animation) ────────────

interface OverlayProps {
  tier: DieType["tier"];
  animKey: number;
  rollDelay: number;
}

function TierOverlay({ tier, animKey, rollDelay }: OverlayProps) {
  const d = rollDelay / 1000;

  if (tier === "exploding") {
    return (
      <>
        {/* Orange flash */}
        <motion.div
          key={`exp-flash-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.85, 0] }}
          transition={{ duration: 0.22, delay: d + 0.02 }}
          style={{
            position: "absolute",
            inset: -6,
            borderRadius: 22,
            background: "radial-gradient(circle, rgba(251,146,60,0.9) 0%, rgba(239,68,68,0.4) 50%, transparent 75%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        {/* Expanding ring */}
        <motion.div
          key={`exp-ring-${animKey}`}
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: 3.4, opacity: 0 }}
          transition={{ duration: 0.38, delay: d + 0.03, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 18,
            border: "3px solid #f97316",
            pointerEvents: "none",
            zIndex: 11,
          }}
        />
        {/* Second ring for depth */}
        <motion.div
          key={`exp-ring2-${animKey}`}
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.28, delay: d + 0.06, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 18,
            border: "2px solid #fbbf24",
            pointerEvents: "none",
            zIndex: 11,
          }}
        />
      </>
    );
  }

  if (tier === "lucky") {
    return (
      <>
        {/* Golden radial glow */}
        <motion.div
          key={`lucky-glow-${animKey}`}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: [0, 0.75, 0.4, 0.65, 0], scale: [0.85, 1.35, 1.15, 1.28, 1] }}
          transition={{ duration: 0.52, delay: d }}
          style={{
            position: "absolute",
            inset: -8,
            borderRadius: 24,
            background: "radial-gradient(circle, rgba(251,191,36,0.7) 0%, rgba(251,191,36,0.2) 55%, transparent 80%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        {/* Star sparkle ring */}
        <motion.div
          key={`lucky-ring-${animKey}`}
          initial={{ scale: 1, opacity: 0.8, rotate: 0 }}
          animate={{ scale: 1.6, opacity: 0, rotate: 45 }}
          transition={{ duration: 0.5, delay: d + 0.05, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: -2,
            borderRadius: 18,
            border: "2px dashed rgba(251,191,36,0.9)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      </>
    );
  }

  if (tier === "wild") {
    return (
      <>
        {/* Rainbow conic gradient border behind the die */}
        <motion.div
          key={`wild-rainbow-${animKey}`}
          initial={{ opacity: 0, rotate: 0 }}
          animate={{ opacity: [0, 1, 0.8, 0], rotate: 360 }}
          transition={{ duration: 0.52, delay: d, ease: "linear" }}
          style={{
            position: "absolute",
            inset: -5,
            borderRadius: 21,
            background:
              "conic-gradient(from 0deg, #ff0080, #7c00ff, #0080ff, #00ff80, #ffff00, #ff8000, #ff0080)",
            pointerEvents: "none",
            zIndex: 9,
          }}
        />
        {/* Semi-transparent overlay on top so face is still readable */}
        <motion.div
          key={`wild-overlay-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.35, 0.25, 0] }}
          transition={{ duration: 0.52, delay: d }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            background:
              "conic-gradient(from 0deg, rgba(255,0,128,0.4), rgba(124,0,255,0.4), rgba(0,128,255,0.4), rgba(0,255,128,0.4), rgba(255,255,0,0.4), rgba(255,128,0,0.4), rgba(255,0,128,0.4))",
            pointerEvents: "none",
            zIndex: 12,
          }}
        />
      </>
    );
  }

  if (tier === "weighted") {
    return (
      <>
        <motion.div
          key={`wt-ring1-${animKey}`}
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 2.1, opacity: 0 }}
          transition={{ duration: 0.65, delay: d, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #60a5fa",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`wt-ring2-${animKey}`}
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 1.65, opacity: 0 }}
          transition={{ duration: 0.65, delay: d + 0.15, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #93c5fd",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        {/* Gravity shimmer */}
        <motion.div
          key={`wt-glow-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.5, 0] }}
          transition={{ duration: 0.68, delay: d }}
          style={{
            position: "absolute",
            inset: -4,
            borderRadius: 20,
            background: "radial-gradient(circle at 50% 80%, rgba(96,165,250,0.5) 0%, transparent 65%)",
            pointerEvents: "none",
            zIndex: 9,
          }}
        />
      </>
    );
  }

  if (tier === "odd_bias") {
    return (
      <>
        {/* Alternating left-right purple shimmer */}
        <motion.div
          key={`odd-left-${animKey}`}
          initial={{ opacity: 0, scaleX: 0.5 }}
          animate={{ opacity: [0, 0.65, 0], scaleX: [0.5, 1.4, 0.5] }}
          transition={{ duration: 0.50, delay: d }}
          style={{
            position: "absolute",
            inset: -4,
            borderRadius: 20,
            background: "radial-gradient(ellipse at 20% 50%, rgba(168,85,247,0.7) 0%, transparent 65%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`odd-ring-${animKey}`}
          initial={{ scale: 1, opacity: 0.8, rotate: 0 }}
          animate={{ scale: 1.8, opacity: 0, rotate: 30 }}
          transition={{ duration: 0.50, delay: d + 0.05, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: -2,
            borderRadius: 18,
            border: "2px solid rgba(192,132,252,0.9)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      </>
    );
  }

  if (tier === "even_bias") {
    return (
      <>
        {/* Symmetric teal rings */}
        <motion.div
          key={`even-ring1-${animKey}`}
          initial={{ scale: 1, opacity: 0.75 }}
          animate={{ scale: 2.0, opacity: 0 }}
          transition={{ duration: 0.56, delay: d, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #2dd4bf",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`even-ring2-${animKey}`}
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 0.56, delay: d + 0.12, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #5eead4",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`even-glow-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.55, 0] }}
          transition={{ duration: 0.56, delay: d }}
          style={{
            position: "absolute",
            inset: -5,
            borderRadius: 21,
            background: "radial-gradient(circle, rgba(45,212,191,0.45) 0%, transparent 70%)",
            pointerEvents: "none",
            zIndex: 9,
          }}
        />
      </>
    );
  }

  if (tier === "combo_hunter") {
    return (
      <>
        {/* Fast rose targeting rings */}
        <motion.div
          key={`combo-ring1-${animKey}`}
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.40, delay: d, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #fb7185",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`combo-ring2-${animKey}`}
          initial={{ scale: 1.1, opacity: 0.6 }}
          animate={{ scale: 1.8, opacity: 0 }}
          transition={{ duration: 0.32, delay: d + 0.08, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "1.5px solid #fda4af",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`combo-flash-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.5, 0] }}
          transition={{ duration: 0.28, delay: d }}
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: 19,
            background: "radial-gradient(circle, rgba(244,63,94,0.5) 0%, transparent 65%)",
            pointerEvents: "none",
            zIndex: 9,
          }}
        />
      </>
    );
  }

  if (tier === "sniper") {
    return (
      <>
        {/* Crosshair — holds then snaps */}
        <motion.div
          key={`sniper-glow-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 0, 0.9, 0] }}
          transition={{ duration: 0.62, delay: d }}
          style={{
            position: "absolute",
            inset: -6,
            borderRadius: 22,
            background: "radial-gradient(circle, rgba(244,63,94,0.75) 0%, rgba(239,68,68,0.25) 50%, transparent 75%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`sniper-ring-${animKey}`}
          initial={{ scale: 1.6, opacity: 0 }}
          animate={{ scale: [1.6, 1.6, 1.6, 1.0, 0.4], opacity: [0, 0, 0.8, 0.9, 0] }}
          transition={{ duration: 0.62, delay: d, ease: "easeIn" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #f43f5e",
            pointerEvents: "none",
            zIndex: 11,
          }}
        />
      </>
    );
  }

  if (tier === "precision") {
    return (
      <>
        {/* Amber precision pulse */}
        <motion.div
          key={`prec-glow-${animKey}`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: [0, 0.7, 0.3, 0.6, 0], scale: [0.9, 1.3, 1.1, 1.25, 1] }}
          transition={{ duration: 0.60, delay: d }}
          style={{
            position: "absolute",
            inset: -6,
            borderRadius: 22,
            background: "radial-gradient(circle, rgba(251,146,60,0.7) 0%, rgba(251,146,60,0.2) 55%, transparent 80%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`prec-ring-${animKey}`}
          initial={{ scale: 1, opacity: 0.85 }}
          animate={{ scale: 1.7, opacity: 0 }}
          transition={{ duration: 0.55, delay: d + 0.06, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: -1,
            borderRadius: 17,
            border: "2px solid #fb923c",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      </>
    );
  }

  if (tier === "healing") {
    return (
      <>
        {/* Rising green glow */}
        <motion.div
          key={`heal-glow-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.70, 0.45, 0.65, 0] }}
          transition={{ duration: 0.54, delay: d }}
          style={{
            position: "absolute",
            inset: -7,
            borderRadius: 23,
            background: "radial-gradient(circle at 50% 60%, rgba(74,222,128,0.65) 0%, rgba(74,222,128,0.2) 55%, transparent 80%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`heal-ring-${animKey}`}
          initial={{ scale: 1, opacity: 0.8, y: 0 }}
          animate={{ scale: 1.7, opacity: 0, y: -6 }}
          transition={{ duration: 0.52, delay: d + 0.04, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: -1,
            borderRadius: 17,
            border: "2px solid #4ade80",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      </>
    );
  }

  if (tier === "amplifier") {
    return (
      <>
        {/* Dramatic gold shockwave — bigger than exploding */}
        <motion.div
          key={`amp-flash-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 0.18, delay: d + 0.02 }}
          style={{
            position: "absolute",
            inset: -8,
            borderRadius: 24,
            background: "radial-gradient(circle, rgba(251,191,36,0.95) 0%, rgba(251,191,36,0.4) 45%, transparent 75%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`amp-ring1-${animKey}`}
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: 4.0, opacity: 0 }}
          transition={{ duration: 0.45, delay: d + 0.02, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 18,
            border: "3px solid #fbbf24",
            pointerEvents: "none",
            zIndex: 11,
          }}
        />
        <motion.div
          key={`amp-ring2-${animKey}`}
          initial={{ scale: 1, opacity: 0.8 }}
          animate={{ scale: 2.8, opacity: 0 }}
          transition={{ duration: 0.32, delay: d + 0.05, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 18,
            border: "2px solid #fde68a",
            pointerEvents: "none",
            zIndex: 11,
          }}
        />
      </>
    );
  }

  if (tier === "cursed") {
    return (
      <>
        {/* Dark crack + crimson flash */}
        <motion.div
          key={`curse-dark-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.75, 0.4, 0.65, 0] }}
          transition={{ duration: 0.46, delay: d }}
          style={{
            position: "absolute",
            inset: -6,
            borderRadius: 22,
            background: "radial-gradient(circle, rgba(109,40,217,0.6) 0%, rgba(15,0,30,0.8) 55%, transparent 80%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`curse-red-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 0.9, 0] }}
          transition={{ duration: 0.28, delay: d + 0.15 }}
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: 19,
            background: "radial-gradient(circle, rgba(239,68,68,0.6) 0%, transparent 65%)",
            pointerEvents: "none",
            zIndex: 11,
          }}
        />
        <motion.div
          key={`curse-ring-${animKey}`}
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 0.42, delay: d + 0.03, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid rgba(167,139,250,0.8)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      </>
    );
  }

  if (tier === "frozen") {
    return (
      <>
        {/* Ice crystal expansion — crystalline rings */}
        <motion.div
          key={`ice-glow-${animKey}`}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.80, 0.55, 0.70, 0], scale: [0.8, 1.3, 1.15, 1.25, 1] }}
          transition={{ duration: 0.72, delay: d }}
          style={{
            position: "absolute",
            inset: -8,
            borderRadius: 24,
            background: "radial-gradient(circle, rgba(56,189,248,0.65) 0%, rgba(56,189,248,0.2) 55%, transparent 80%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`ice-ring1-${animKey}`}
          initial={{ scale: 1, opacity: 0.85 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.70, delay: d, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #38bdf8",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`ice-ring2-${animKey}`}
          initial={{ scale: 1, opacity: 0.5, rotate: 45 }}
          animate={{ scale: 1.5, opacity: 0, rotate: 90 }}
          transition={{ duration: 0.68, delay: d + 0.1, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: -2,
            borderRadius: 18,
            border: "1.5px dashed #7dd3fc",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      </>
    );
  }

  if (tier === "dagger") {
    return (
      <motion.div
        key={`dagger-slash-${animKey}`}
        initial={{ opacity: 0, scaleX: 0.2 }}
        animate={{ opacity: [0, 0.75, 0], scaleX: [0.2, 1.5, 1.5] }}
        transition={{ duration: 0.28, delay: d, ease: "easeOut" }}
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 16,
          background: "linear-gradient(135deg, transparent 20%, rgba(74,222,128,0.65) 50%, transparent 80%)",
          pointerEvents: "none",
          zIndex: 10,
        }}
      />
    );
  }

  if (tier === "trident") {
    return (
      <>
        {[0, 0.10, 0.20].map((offset, i) => (
          <motion.div
            key={`trident-ring-${animKey}-${i}`}
            initial={{ scale: 1, opacity: 0.65 }}
            animate={{ scale: 1.9 + i * 0.3, opacity: 0 }}
            transition={{ duration: 0.52, delay: d + offset, ease: "easeOut" }}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 16,
              border: "2px solid #2dd4bf",
              pointerEvents: "none",
              zIndex: 10,
            }}
          />
        ))}
      </>
    );
  }

  if (tier === "five_hunter") {
    return (
      <motion.div
        key={`five-glow-${animKey}`}
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: [0, 0.8, 0.4, 0.7, 0], scale: [0.88, 1.28, 1.1, 1.22, 1] }}
        transition={{ duration: 0.50, delay: d }}
        style={{
          position: "absolute",
          inset: -6,
          borderRadius: 22,
          background: "radial-gradient(circle, rgba(251,191,36,0.75) 0%, rgba(245,158,11,0.3) 55%, transparent 78%)",
          pointerEvents: "none",
          zIndex: 10,
        }}
      />
    );
  }

  if (tier === "leech") {
    return (
      <>
        <motion.div
          key={`leech-glow-${animKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.85, 0] }}
          transition={{ duration: 0.44, delay: d }}
          style={{
            position: "absolute",
            inset: -4,
            borderRadius: 20,
            background: "radial-gradient(circle, rgba(220,38,38,0.65) 0%, rgba(127,29,29,0.3) 60%, transparent 80%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`leech-ring-${animKey}`}
          initial={{ scale: 1, opacity: 0.8 }}
          animate={{ scale: 2.1, opacity: 0 }}
          transition={{ duration: 0.52, delay: d + 0.05, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "2px solid #ef4444",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      </>
    );
  }

  if (tier === "mirror") {
    return (
      <motion.div
        key={`mirror-shimmer-${animKey}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.72, 0.45, 0.68, 0] }}
        transition={{ duration: 0.48, delay: d }}
        style={{
          position: "absolute",
          inset: -3,
          borderRadius: 19,
          background: "linear-gradient(135deg, rgba(226,232,240,0.85) 0%, rgba(148,163,184,0.5) 50%, rgba(226,232,240,0.85) 100%)",
          pointerEvents: "none",
          zIndex: 10,
        }}
      />
    );
  }

  if (tier === "phantom") {
    return (
      <>
        <motion.div
          key={`phantom-fade-${animKey}`}
          initial={{ opacity: 0.75, scale: 1.0 }}
          animate={{ opacity: 0, scale: 1.7 }}
          transition={{ duration: 0.55, delay: d, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            background: "radial-gradient(circle, rgba(129,140,248,0.55) 0%, rgba(79,70,229,0.2) 60%, transparent 80%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <motion.div
          key={`phantom-ring-${animKey}`}
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 0.62, delay: d + 0.08, ease: "easeOut" }}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            border: "1.5px dashed rgba(129,140,248,0.85)",
            pointerEvents: "none",
            zIndex: 11,
          }}
        />
      </>
    );
  }

  return null;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Die({ die, canSelect, isBusting, rollDelay = 0, onClick, onWildFacePick, highlightScoring }: Props) {
  const [displayFace, setDisplayFace] = useState<DiceFace>(die.wildFace ?? die.face);
  const [animKey, setAnimKey] = useState(0);
  const dirRef = useRef(1);

  const [isHovered, setIsHovered] = useState(false);

  const hasWildCharges = die.tier === "wild" && !die.isLocked &&
    (die.wildUsesLeft === undefined || die.wildUsesLeft > 0);
  const showWildPicker = hasWildCharges && !!onWildFacePick && isHovered;

  // Face cycling: rapid random faces → settle on final (respects wildFace when set)
  useEffect(() => {
    if (!die.isAnimating) {
      setDisplayFace(die.wildFace ?? die.face);
      return;
    }
    dirRef.current = Math.random() > 0.5 ? 1 : -1;
    setAnimKey(k => k + 1);

    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < 6; i++) {
      timers.push(
        setTimeout(
          () => setDisplayFace(Math.ceil(Math.random() * 6) as DiceFace),
          rollDelay + i * 60
        )
      );
    }
    timers.push(
      setTimeout(() => setDisplayFace(die.wildFace ?? die.face), rollDelay + 6 * 60)
    );
    return () => timers.forEach(clearTimeout);
  }, [die.isAnimating, die.face, die.wildFace, rollDelay]);

  const isClickable = !die.isLocked && canSelect;
  const isLocked = die.isLocked;
  const isSelected = die.isSelected;
  const isDim = !!highlightScoring && !isLocked && !isSelected && !canSelect && !hasWildCharges;
  const isRolling = die.isAnimating && !isBusting;
  // These tiers have dark backgrounds — use light dots even when unselected
  const hasDarkBg = die.tier === "cursed" || die.tier === "leech" || die.tier === "phantom";

  const bg = isLocked
    ? "linear-gradient(135deg, #4c1d95, #3b0764)"
    : isSelected
    ? "linear-gradient(135deg, #7c3aed, #6d28d9)"
    : TIER_BG[die.tier];

  const rarityColor = RARITY_COLOR[die.rarity ?? "common"];
  const isSpecial = die.rarity !== "common";

  const shadow = isSelected
    ? `0 0 0 3px #c4b5fd, 0 0 24px rgba(167,139,250,0.55), 0 6px 16px rgba(0,0,0,0.45)`
    : isLocked
    ? "0 0 0 2px #7c3aed, 0 4px 10px rgba(0,0,0,0.5)"
    : isSpecial
    ? `0 0 0 2px ${rarityColor}88, 0 0 14px ${rarityColor}44, 0 6px 14px rgba(0,0,0,0.4), inset 0 1px 2px rgba(255,255,255,0.85)`
    : "0 6px 14px rgba(0,0,0,0.4), 0 2px 5px rgba(0,0,0,0.25), inset 0 1px 2px rgba(255,255,255,0.85), inset 0 -1px 2px rgba(0,0,0,0.08)";

  const bustVariants = {
    shake: {
      x: [0, -10, 10, -8, 8, -4, 4, 0],
      backgroundColor: ["rgba(239,68,68,0)", "rgba(239,68,68,0.35)", "rgba(239,68,68,0)"],
      transition: { duration: 0.5, delay: rollDelay / 1000 },
    },
  };

  return (
    <motion.div
      key={`bust-${isBusting}`}
      variants={bustVariants}
      animate={isBusting && die.isAnimating ? "shake" : undefined}
      style={{ position: "relative", borderRadius: 16 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Persistent rainbow border while wild charges remain */}
      {hasWildCharges && !isRolling && (
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: 19,
            background: "conic-gradient(from 0deg, #ff0080, #7c00ff, #0080ff, #00ff80, #ffff00, #ff8000, #ff0080)",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      )}

      {/* Scoring highlight ring */}
      {highlightScoring && canSelect && !isSelected && !isLocked && !isRolling && (
        <motion.div
          animate={{ opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: 19,
            border: "2px solid #10b981",
            boxShadow: "0 0 8px rgba(16,185,129,0.45)",
            pointerEvents: "none",
            zIndex: 2,
          }}
        />
      )}

      {/* Wild face picker — overlays die on hover */}
      {showWildPicker && !isRolling && (
        <div style={{
          position: "absolute",
          bottom: "100%",
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
          pointerEvents: "none",
        }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.12 }}
            style={{
              display: "flex",
              gap: 3,
              background: "rgba(10,5,30,0.92)",
              border: "1px solid rgba(167,139,250,0.45)",
              borderRadius: 8,
              padding: "4px 5px",
              whiteSpace: "nowrap",
              pointerEvents: "auto",
            }}
          >
            {([1, 2, 3, 4, 5, 6] as DiceFace[]).map(f => (
              <button
                key={f}
                onClick={(e) => { e.stopPropagation(); onWildFacePick!(f); }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  border: die.wildFace === f
                    ? "2px solid #c4b5fd"
                    : "1px solid rgba(167,139,250,0.35)",
                  background: die.wildFace === f
                    ? "#7c3aed"
                    : "rgba(124,58,237,0.15)",
                  color: die.wildFace === f ? "#fff" : "rgba(200,180,255,0.85)",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  lineHeight: 1,
                }}
              >
                {f}
              </button>
            ))}
            {die.wildUsesLeft !== undefined && die.wildUsesLeft > 0 && (
              <span style={{
                fontSize: 9,
                color: "rgba(167,139,250,0.7)",
                alignSelf: "center",
                marginLeft: 2,
                fontWeight: 600,
              }}>
                ×{die.wildUsesLeft}
              </span>
            )}
          </motion.div>
        </div>
      )}

      {/* Tier overlay effects — rendered as siblings so they can overflow the button */}
      {isRolling && (
        <TierOverlay tier={die.tier} animKey={animKey} rollDelay={rollDelay} />
      )}

      <motion.button
        key={animKey}
        onClick={isClickable ? onClick : undefined}
        disabled={!isClickable}
        style={{
          width: DIE_SIZE,
          height: DIE_SIZE,
          borderRadius: 16,
          background: bg,
          boxShadow: shadow,
          border: "none",
          cursor: isClickable ? "pointer" : "default",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: isDim ? 0.35 : 1,
          outline: "none",
          zIndex: 1,
        }}
        animate={
          isRolling
            ? getTierRollAnimate(die.tier, dirRef.current)
            : isSelected
            ? { scale: 1.1 }
            : { scale: 1 }
        }
        transition={
          isRolling
            ? getTierRollTransition(die.tier, rollDelay)
            : { type: "spring", stiffness: 380, damping: 20 }
        }
        whileHover={isClickable ? { scale: isSelected ? 1.13 : 1.07 } : undefined}
        whileTap={isClickable ? { scale: 0.93 } : undefined}
        aria-label={`Die showing ${die.wildFace ?? displayFace}${isSelected ? ", selected" : ""}${isLocked ? ", locked" : ""}`}
      >
        <DiceFaceDisplay
          face={displayFace}
          size={FACE_SIZE}
          light={isLocked || isSelected || hasDarkBg}
          dotColor={!isLocked && !isSelected && !hasDarkBg ? TIER_DOT_COLOR[die.tier] : undefined}
        />

        {/* Selected checkmark */}
        {isSelected && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{
              position: "absolute",
              top: -8,
              right: -8,
              width: 20,
              height: 20,
              borderRadius: "50%",
              background: "#7c3aed",
              border: "2px solid #c4b5fd",
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontWeight: 700,
            }}
          >
            ✓
          </motion.span>
        )}

        {/* Locked icon */}
        {isLocked && (
          <span
            style={{
              position: "absolute",
              top: -8,
              right: -8,
              fontSize: 13,
              lineHeight: 1,
            }}
          >
            🔒
          </span>
        )}

        {/* Level badge (non-standard, non-locked) */}
        {die.level > 1 && !isLocked && (
          <span
            style={{
              position: "absolute",
              top: -8,
              left: -8,
              background: rarityColor,
              color: "#000",
              fontSize: 8,
              fontWeight: 900,
              padding: "1px 4px",
              borderRadius: 5,
              letterSpacing: "0.04em",
            }}
          >
            L{die.level}
          </span>
        )}

        {/* Tier badge */}
        {TIER_BADGE[die.tier] && !isLocked && (
          <span
            style={{
              position: "absolute",
              bottom: -2,
              right: -2,
              fontSize: 11,
              lineHeight: 1,
              filter: `drop-shadow(0 0 3px ${rarityColor})`,
            }}
          >
            {TIER_BADGE[die.tier]}
          </span>
        )}
      </motion.button>
    </motion.div>
  );
}
