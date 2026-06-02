"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { soundEngine } from "@/lib/sound";
import { musicEngine } from "@/lib/music";

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      style={{
        width: 44, height: 24, borderRadius: 12, flexShrink: 0,
        background: on ? "#10b981" : "rgba(255,255,255,0.15)",
        border: "none", cursor: "pointer", position: "relative",
        transition: "background 0.2s",
      }}
    >
      <span style={{
        position: "absolute", top: 4,
        left: on ? 24 : 4,
        width: 16, height: 16, borderRadius: "50%",
        background: "#fff", transition: "left 0.2s", display: "block",
      }} />
    </button>
  );
}

function SettingRow({ label, description, on, onToggle }: {
  label: string;
  description: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      gap: 24, padding: "14px 0",
      borderBottom: "1px solid rgba(255,255,255,0.06)",
    }}>
      <div>
        <div style={{ fontSize: 14, color: "#fff", fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 3 }}>{description}</div>
      </div>
      <Toggle on={on} onToggle={onToggle} />
    </div>
  );
}

export default function SettingsModal({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);

  const [highlightScoring, setHighlightScoring] = useState(() => {
    try { return localStorage.getItem("farkle-highlight-scoring") !== "false"; }
    catch { return true; }
  });

  const [muted, setMuted] = useState(() => soundEngine.muted);

  useEffect(() => {
    try { localStorage.setItem("farkle-highlight-scoring", String(highlightScoring)); }
    catch {}
  }, [highlightScoring]);

  function toggleMute() {
    const soundOn = soundEngine.toggleMute();
    musicEngine.setMuted(!soundOn);
    setMuted(!soundOn);
  }

  return (
    <>
      {compact ? (
        <button
          onClick={() => setOpen(true)}
          title="Settings"
          style={{
            background: "rgba(255,255,255,0.07)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 8,
            color: "rgba(255,255,255,0.7)",
            fontSize: 16, width: 32, height: 32,
            cursor: "pointer", display: "flex",
            alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}
        >
          ⚙️
        </button>
      ) : (
        <button
          onClick={() => setOpen(true)}
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.14)",
            borderRadius: 10,
            color: "rgba(255,255,255,0.75)",
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 600,
            padding: "7px 13px",
            display: "flex",
            alignItems: "center",
            gap: 6,
            transition: "background 0.15s, border-color 0.15s",
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.1)";
            (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.25)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
            (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.14)";
          }}
        >
          ⚙️ Settings
        </button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setOpen(false)}
            style={{
              position: "fixed", inset: 0, zIndex: 9000,
              background: "rgba(0,0,0,0.72)",
              backdropFilter: "blur(6px)",
              display: "flex", alignItems: "center", justifyContent: "center",
              padding: "16px",
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              onClick={e => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 440,
                background: "#0f0d1a",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 20,
                overflow: "hidden",
                boxShadow: "0 24px 80px rgba(0,0,0,0.8)",
              }}
            >
              {/* Header */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "18px 22px",
                borderBottom: "1px solid rgba(255,255,255,0.08)",
              }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#fff" }}>Settings</h2>
                  <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.35)" }}>
                    Preferences are saved automatically
                  </p>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  style={{
                    background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 8, color: "rgba(255,255,255,0.6)", cursor: "pointer",
                    fontSize: 16, width: 32, height: 32, display: "flex",
                    alignItems: "center", justifyContent: "center",
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <div style={{ padding: "4px 22px 20px" }}>
                <div style={{
                  fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.3)",
                  letterSpacing: "0.1em", textTransform: "uppercase",
                  padding: "16px 0 4px",
                }}>
                  Gameplay
                </div>

                <SettingRow
                  label="Highlight Scoring Dice"
                  description="Outline dice that can contribute to a score this roll"
                  on={highlightScoring}
                  onToggle={() => setHighlightScoring(v => !v)}
                />

                <div style={{
                  fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.3)",
                  letterSpacing: "0.1em", textTransform: "uppercase",
                  padding: "16px 0 4px",
                }}>
                  Audio
                </div>

                <SettingRow
                  label="Mute Sound"
                  description="Silence all sound effects and music"
                  on={muted}
                  onToggle={toggleMute}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
