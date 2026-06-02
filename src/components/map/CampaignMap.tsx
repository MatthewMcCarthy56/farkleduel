"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CampaignState, MapNode, NodeStatus } from "@/types/campaign";
import { DIFFICULTY_COLOR, DIFFICULTY_LABEL, nodeColor } from "@/types/campaign";
import MapNodeComponent from "./MapNode";
import ReferenceGuide from "@/components/ReferenceGuide";
import InventoryModal from "@/components/InventoryModal";
import SettingsModal from "@/components/SettingsModal";
import type { CollectedDie } from "@/types/dice";
import type { PowerUpId, ScoringUpgrades } from "@/types/game";
import { getPowerUpDef } from "@/types/powerups";

interface Props {
  campaign: CampaignState;
  coins: number;
  collection: CollectedDie[];
  loadout: CollectedDie[];
  powerUpCollection: PowerUpId[];
  scoringUpgrades: ScoringUpgrades;
  playerHp: number;
  playerMaxHp: number;
  onSelectNode: (nodeId: string) => void;
  onReset: () => void;
}

function getStatus(nodeId: string, campaign: CampaignState): NodeStatus {
  if (campaign.completed.includes(nodeId)) return "completed";
  if (campaign.available.includes(nodeId))  return "available";
  return "locked";
}

// Deterministic jitter from two node ids so paths don't flicker on re-render
function seedFrom(a: string, b: string): number {
  let h = 0;
  for (const ch of a + b) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0;
  return (h >>> 0) / 0xffffffff;
}

function curvePath(x1: number, y1: number, x2: number, y2: number, seed: number): string {
  const cx    = (x1 + x2) / 2;
  const jitter = (seed - 0.5) * 8;
  return `M ${x1} ${y1} C ${cx} ${y1 + jitter}, ${cx} ${y2 - jitter}, ${x2} ${y2}`;
}

interface Edge { from: MapNode; to: MapNode; d: string }

function buildEdges(nodes: MapNode[]): Edge[] {
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const edges: Edge[] = [];
  for (const node of nodes) {
    for (const toId of node.connections) {
      const to = nodeMap.get(toId);
      if (to) {
        const seed = seedFrom(node.id, toId);
        edges.push({
          from: node, to,
          d: curvePath(node.position.x, node.position.y, to.position.x, to.position.y, seed),
        });
      }
    }
  }
  return edges;
}

export default function CampaignMap({
  campaign, coins,
  collection, loadout, powerUpCollection, scoringUpgrades, playerHp, playerMaxHp,
  onSelectNode, onReset,
}: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nodes = campaign.map;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const saved = sessionStorage.getItem("farkle-map-scroll");
    if (saved) el.scrollLeft = Number(saved);
  }, []);

  function handleScroll(e: React.UIEvent<HTMLDivElement>) {
    sessionStorage.setItem("farkle-map-scroll", String(e.currentTarget.scrollLeft));
  }

  const edges = useMemo(() => buildEdges(nodes), [nodes]);

  const hoveredNode     = hovered ? nodes.find(n => n.id === hovered) ?? null : null;
  const completedCount  = campaign.completed.length;
  const totalNodes      = nodes.length;
  const isAllDone       = completedCount === totalNodes;

  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center",
      gap: 16, width: "100%", maxWidth: 1200,
      margin: "0 auto", padding: "20px 12px",
    }}>

      {/* Header */}
      <div className="campaign-map-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: "#fff", margin: 0, letterSpacing: "-0.03em" }}>
            🗺️ Campaign Map
          </h1>
          <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: "3px 0 0" }}>
            {completedCount}/{totalNodes} nodes cleared
            {isAllDone && " — 🏆 Campaign complete!"}
          </p>
        </div>
        <div className="campaign-header-right" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <InventoryModal
            collection={collection}
            loadout={loadout}
            playerPowerUp={powerUpCollection.find(id => getPowerUpDef(id).type === "passive")}
            coins={coins}
            scoringUpgrades={scoringUpgrades}
            playerHp={playerHp}
            playerMaxHp={playerMaxHp}
          />
          <ReferenceGuide />
          <SettingsModal />
          <div className="campaign-coins" style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.35)",
            borderRadius: 12, padding: "8px 14px",
          }}>
            <span style={{ fontSize: 18 }}>🪙</span>
            <span className="campaign-coins-amount" style={{ fontSize: 18, fontWeight: 900, color: "#f59e0b" }}>
              {coins.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Overall progress bar */}
      <div style={{ width: "100%", height: 5, background: "rgba(255,255,255,0.07)", borderRadius: 999, overflow: "hidden" }}>
        <motion.div
          animate={{ width: `${(completedCount / totalNodes) * 100}%` }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          style={{ height: "100%", background: "linear-gradient(90deg, #7c3aed, #06b6d4)", borderRadius: 999 }}
        />
      </div>

      {/* Map scroll container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={{
          width: "100%",
          overflowX: "auto",
          overflowY: "hidden",
          borderRadius: 18,
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        {/* Canvas — 2800 × 520px for the larger map */}
        <div style={{
          position: "relative",
          width: 2800,
          height: 520,
          minWidth: 2800,
          background: "radial-gradient(ellipse at 50% 55%, #1a1040 0%, #0b0920 60%, #050510 100%)",
          flexShrink: 0,
        }}>

          {/* Star field */}
          {Array.from({ length: 90 }).map((_, i) => {
            const seed = seedFrom(String(i), "star");
            const x    = (seed * 99.9).toFixed(2);
            const y    = (seedFrom(String(i + 1000), "star") * 99.9).toFixed(2);
            const big  = seed < 0.15;
            return (
              <div key={i} style={{
                position: "absolute",
                left: `${x}%`, top: `${y}%`,
                width: big ? 2 : 1, height: big ? 2 : 1,
                borderRadius: "50%",
                background: "rgba(255,255,255,0.35)",
                pointerEvents: "none",
              }} />
            );
          })}

          {/* SVG paths — all paths visible, completed ones glow */}
          <svg
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="0.4" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            {edges.map(({ from, to, d }) => {
              const fromDone      = campaign.completed.includes(from.id);
              const fromAvailable = campaign.available.includes(from.id);
              const isActive      = fromDone;
              const isReachable   = fromAvailable && !fromDone;

              // All paths visible from the start:
              // completed → colored + bright
              // reachable (from available node) → white, medium opacity
              // future/locked → white, dim
              const color   = isActive ? nodeColor(to) : "rgba(255,255,255,0.5)";
              const opacity = isActive ? 0.7 : isReachable ? 0.3 : 0.13;
              const width   = isActive ? 0.55 : 0.3;
              const dashed  = !isActive;

              return (
                <path
                  key={`${from.id}-${to.id}`}
                  d={d}
                  stroke={color}
                  strokeWidth={width}
                  strokeDasharray={dashed ? "1.0 1.6" : "none"}
                  fill="none"
                  opacity={opacity}
                  filter={isActive ? "url(#glow)" : undefined}
                />
              );
            })}
          </svg>

          {/* Nodes */}
          {nodes.map(node => (
            <MapNodeComponent
              key={node.id}
              node={node}
              status={getStatus(node.id, campaign)}
              onClick={() => { setHovered(null); onSelectNode(node.id); }}
              onHover={id => setHovered(id)}
            />
          ))}
        </div>
      </div>

      {/* Hover preview card */}
      <AnimatePresence mode="wait">
        {hoveredNode && getStatus(hoveredNode.id, campaign) !== "locked" && (
          <motion.div
            key={hoveredNode.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
            style={{
              width: "100%",
              background: "rgba(255,255,255,0.035)",
              border: `1px solid ${nodeColor(hoveredNode)}44`,
              borderRadius: 14,
              padding: "12px 16px",
              display: "flex", alignItems: "center", gap: 12,
            }}
          >
            <div style={{ fontSize: 34 }}>{hoveredNode.icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>{hoveredNode.name}</span>
                {hoveredNode.kind === "battle" && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 99,
                    background: `${DIFFICULTY_COLOR[hoveredNode.difficulty]}22`,
                    color: DIFFICULTY_COLOR[hoveredNode.difficulty],
                    border: `1px solid ${DIFFICULTY_COLOR[hoveredNode.difficulty]}44`,
                  }}>
                    {DIFFICULTY_LABEL[hoveredNode.difficulty]}
                  </span>
                )}
                {hoveredNode.kind === "shop" && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 99,
                    background: "rgba(245,158,11,0.15)", color: "#f59e0b",
                    border: "1px solid rgba(245,158,11,0.35)",
                  }}>Shop</span>
                )}
                {hoveredNode.kind === "upgrade" && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 99,
                    background: "rgba(6,182,212,0.15)", color: "#06b6d4",
                    border: "1px solid rgba(6,182,212,0.35)",
                  }}>Forge</span>
                )}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", marginBottom: 4 }}>
                {hoveredNode.flavor}
              </div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.25)" }}>
                {hoveredNode.kind === "battle"
                  ? `vs ${hoveredNode.aiName} · ❤️ ${hoveredNode.hp.toLocaleString()} HP · +${hoveredNode.reward} 🪙`
                  : hoveredNode.kind === "shop"
                  ? "Spend coins on dice and power-ups"
                  : "Upgrade one die for free"}
              </div>
            </div>
            {campaign.completed.includes(hoveredNode.id) ? (
              <span style={{ fontSize: 20 }}>✅</span>
            ) : (
              <button
                onClick={() => onSelectNode(hoveredNode.id)}
                style={{
                  padding: "8px 18px",
                  background: nodeColor(hoveredNode),
                  color: "#fff", border: "none", borderRadius: 10,
                  fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap",
                }}
              >
                {hoveredNode.kind === "shop"
                  ? "Enter Shop →"
                  : hoveredNode.kind === "upgrade"
                  ? "Enter Forge →"
                  : "Fight →"}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legend + reset */}
      <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {(["easy", "medium", "hard", "extreme"] as const).map(d => (
            <div key={d} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: DIFFICULTY_COLOR[d] }} />
              <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>{DIFFICULTY_LABEL[d]}</span>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 7, height: 7, borderRadius: 2, background: "#3b82f6" }} />
            <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>Shop</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 7, height: 7, borderRadius: 2, background: "#a855f7" }} />
            <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>Forge</span>
          </div>
        </div>
        <button
          onClick={onReset}
          style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", background: "none", border: "none", cursor: "pointer" }}
        >
          New Campaign
        </button>
      </div>
    </div>
  );
}
