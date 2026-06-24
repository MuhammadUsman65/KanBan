/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable no-unused-vars */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createBoard } from "../lib/api";

const BOARD_COLORS = [
  "#6366F1",
  "#8B5CF6",
  "#EC4899",
  "#F43F5E",
  "#F59E0B",
  "#10B981",
  "#06B6D4",
  "#3B82F6",
];

const STORAGE_KEY = "nexboard_recent";

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}
function addRecent(board) {
  const prev = getRecent().filter((b) => b.shareId !== board.shareId);
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([board, ...prev].slice(0, 6)),
  );
}

export default function Home() {
  const nav = useNavigate();
  const [title, setTitle] = useState("");
  const [color, setColor] = useState(BOARD_COLORS[0]);
  const [creating, setCreating] = useState(false);
  const [joinId, setJoinId] = useState("");
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    setRecent(getRecent());
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      const board = await createBoard(title.trim(), color);
      addRecent({
        title: board.title,
        color: board.color,
        shareId: board.shareId,
      });
      nav(`/board/${board.shareId}`);
    } catch (err) {
      alert("Failed to create board. Is the backend running?");
    } finally {
      setCreating(false);
    }
  }

  function handleJoin(e) {
    e.preventDefault();
    const val = joinId.trim();
    if (!val) return;
    // Accept either a full URL or just the shareId
    const shareId = val.includes("/board/") ? val.split("/board/")[1] : val;
    nav(`/board/${shareId}`);
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0F172A 0%, #1E1B4B 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      {/* Brand */}
      <div style={{ marginBottom: 48, textAlign: "center" }}>
        <div
          style={{
            fontFamily: "var(--font)",
            fontSize: 32,
            fontWeight: 800,
            color: "#FFFFFF",
            letterSpacing: "-0.04em",
            marginBottom: 8,
          }}
        >
          nex<span style={{ color: "#818CF8" }}>board</span>
        </div>
        <p style={{ color: "#94A3B8", fontSize: 14 }}>
          Real-time collaborative Kanban. No account needed.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 16,
          width: "100%",
          maxWidth: 680,
        }}
      >
        {/* Create */}
        <div
          style={{
            background: "rgba(255,255,255,0.05)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 16,
            padding: 28,
          }}
        >
          <h2
            style={{
              color: "#FFFFFF",
              fontSize: 15,
              fontWeight: 700,
              marginBottom: 20,
            }}
          >
            Create a board
          </h2>
          <form
            onSubmit={handleCreate}
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "#94A3B8",
                  marginBottom: 6,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                }}
              >
                Board name
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sprint Planning"
                maxLength={100}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  background: "rgba(255,255,255,0.08)",
                  border: "1.5px solid rgba(255,255,255,0.12)",
                  borderRadius: 8,
                  color: "#FFFFFF",
                  fontSize: 14,
                  outline: "none",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#818CF8")}
                onBlur={(e) =>
                  (e.target.style.borderColor = "rgba(255,255,255,0.12)")
                }
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "#94A3B8",
                  marginBottom: 8,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                }}
              >
                Color
              </label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {BOARD_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      border: "none",
                      background: c,
                      cursor: "pointer",
                      outline:
                        color === c
                          ? `3px solid #FFFFFF`
                          : "3px solid transparent",
                      outlineOffset: 2,
                      transition: "outline 0.1s",
                    }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating || !title.trim()}
              style={{
                marginTop: 4,
                padding: "10px",
                border: "none",
                borderRadius: 8,
                background: "#6366F1",
                color: "#FFFFFF",
                fontSize: 14,
                fontWeight: 600,
                cursor: creating ? "not-allowed" : "pointer",
                opacity: creating || !title.trim() ? 0.6 : 1,
              }}
            >
              {creating ? "Creating..." : "Create board →"}
            </button>
          </form>
        </div>

        {/* Join + Recent */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 16,
              padding: 28,
            }}
          >
            <h2
              style={{
                color: "#FFFFFF",
                fontSize: 15,
                fontWeight: 700,
                marginBottom: 20,
              }}
            >
              Open a board
            </h2>
            <form
              onSubmit={handleJoin}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <input
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                placeholder="Paste board link or ID"
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  background: "rgba(255,255,255,0.08)",
                  border: "1.5px solid rgba(255,255,255,0.12)",
                  borderRadius: 8,
                  color: "#FFFFFF",
                  fontSize: 13,
                  outline: "none",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#818CF8")}
                onBlur={(e) =>
                  (e.target.style.borderColor = "rgba(255,255,255,0.12)")
                }
              />
              <button
                type="submit"
                disabled={!joinId.trim()}
                style={{
                  padding: "10px",
                  border: "1.5px solid rgba(255,255,255,0.2)",
                  borderRadius: 8,
                  background: "transparent",
                  color: "#FFFFFF",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: !joinId.trim() ? "not-allowed" : "pointer",
                  opacity: !joinId.trim() ? 0.5 : 1,
                }}
              >
                Open →
              </button>
            </form>
          </div>

          {recent.length > 0 && (
            <div
              style={{
                background: "rgba(255,255,255,0.05)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 16,
                padding: 20,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#64748B",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                Recent
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {recent.map((b) => (
                  <button
                    key={b.shareId}
                    onClick={() => nav(`/board/${b.shareId}`)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: "6px 8px",
                      borderRadius: 7,
                      textAlign: "left",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background =
                        "rgba(255,255,255,0.06)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "transparent")
                    }
                  >
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: b.color,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ color: "#CBD5E1", fontSize: 13 }}>
                      {b.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
