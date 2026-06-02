"use client";

import { motion } from "framer-motion";
import type { MapNode as MapNodeType, NodeStatus } from "@/types/campaign";
import { DIFFICULTY_COLOR, nodeColor } from "@/types/campaign";

interface Props {
  node: MapNodeType;
  status: NodeStatus;
  onClick: () => void;
  onHover: (id: string | null) => void;
}

export default function MapNode({ node, status, onClick, onHover }: Props) {
  const isLocked    = status === "locked";
  const isAvailable = status === "available";
  const isCompleted = status === "completed";

  const color = isCompleted || isLocked
    ? (node.kind === "battle" ? DIFFICULTY_COLOR[node.difficulty] : nodeColor(node))
    : nodeColor(node);

  const isSpecial = node.kind === "shop" || node.kind === "upgrade";

  return (
    <motion.div
      style={{
        position: "absolute",
        left: `${node.position.x}%`,
        top:  `${node.position.y}%`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        zIndex: 2,
        cursor: isAvailable ? "pointer" : "default",
        userSelect: "none",
      }}
      transformTemplate={(_, generated) => `translate(-50%, -50%) ${generated}`}
      onMouseEnter={() => isAvailable && onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onClick={isAvailable ? onClick : undefined}
      whileHover={isAvailable ? { scale: 1.12 } : undefined}
      whileTap={isAvailable ? { scale: 0.93 } : undefined}
      initial={false}
    >
      {/* Pulse ring for available nodes */}
      {isAvailable && (
        <motion.div
          animate={{ scale: [1, 1.6, 1], opacity: [0.55, 0, 0.55] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          style={{
            position: "absolute",
            width: 50, height: 50,
            borderRadius: isSpecial ? 10 : "50%",
            border: `2px solid ${color}`,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Node shape — circle for battles, rounded-square for specials */}
      <div style={{
        width: 46, height: 46,
        borderRadius: isSpecial ? 12 : "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 20,
        background: isCompleted
          ? `radial-gradient(circle, ${color}30, ${color}50)`
          : isSpecial
          ? `linear-gradient(135deg, ${color}25, ${color}10)`
          : `radial-gradient(circle, ${color}18, ${color}08)`,
        border: `2.5px solid ${color}`,
        boxShadow: isLocked
          ? `0 0 6px ${color}22, 0 2px 6px rgba(0,0,0,0.4)`
          : `0 0 14px ${color}44, 0 3px 10px rgba(0,0,0,0.5)`,
        opacity: isLocked ? 0.4 : 1,
      }}>
        {isCompleted ? "✅" : node.icon}
      </div>

      {/* Label below — shown for all nodes so the full map is readable */}
      {(
        <div style={{ textAlign: "center" }}>
          <div style={{
            fontSize: 9, fontWeight: 700,
            color: isLocked ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.8)",
            whiteSpace: "nowrap",
            textShadow: "0 1px 3px rgba(0,0,0,0.9)",
          }}>
            {node.name}
          </div>
          <div style={{
            fontSize: 8, fontWeight: 600,
            color: isCompleted ? "#22c55e" : isLocked ? `${color}88` : color,
            textShadow: "0 1px 3px rgba(0,0,0,0.9)",
          }}>
            {isCompleted
              ? (node.kind === "battle" ? "Defeated" : "Visited")
              : node.kind === "shop"
              ? "Shop"
              : node.kind === "upgrade"
              ? "Forge"
              : `❤️ ${node.hp}`}
          {node.challenge && !isCompleted && (
            <div style={{
              fontSize: 8, fontWeight: 700, marginTop: 1,
              color: "#fb923c",
              textShadow: "0 1px 3px rgba(0,0,0,0.9)",
            }}>
              {node.challenge.icon} Challenge
            </div>
          )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
