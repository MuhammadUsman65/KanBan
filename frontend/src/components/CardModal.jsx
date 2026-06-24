/* eslint-disable no-unused-vars */
import { useState, useEffect } from "react";
import { X, Trash2, AlignLeft } from "lucide-react";
import socket from "../lib/socket";
import useStore from "../store";

export default function CardModal({ card, onClose, onUpdate }) {
  const removeCard = useStore((s) => s.removeCard);
  const allCards = useStore((s) => s.cards);

  // Always use the freshest version of the card from the store
  const liveCard =
    Object.values(allCards)
      .flat()
      .find((c) => c._id === card._id) || card;

  const [title, setTitle] = useState(liveCard.title);
  const [desc, setDesc] = useState(liveCard.description || "");
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function saveTitle() {
    const t = title.trim();
    if (!t || t === liveCard.title) {
      setTitle(liveCard.title);
      setEditingTitle(false);
      return;
    }
    socket.emit("card:update", { cardId: card._id, title: t });
    setEditingTitle(false);
  }

  function saveDesc() {
    if (desc === liveCard.description) {
      setEditingDesc(false);
      return;
    }
    socket.emit("card:update", { cardId: card._id, description: desc });
    setEditingDesc(false);
  }

  function deleteCard() {
    if (!window.confirm("Delete this card?")) return;
    socket.emit("card:delete", { cardId: card._id, boardId: liveCard.boardId });
    onClose();
  }

  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        {/* Title */}
        <div
          style={{
            padding: "24px 24px 16px",
            borderBottom: "1px solid #DFE1E6",
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              {editingTitle ? (
                <textarea
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={saveTitle}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      saveTitle();
                    }
                    if (e.key === "Escape") {
                      setTitle(liveCard.title);
                      setEditingTitle(false);
                    }
                  }}
                  maxLength={200}
                  rows={2}
                  style={{
                    width: "100%",
                    resize: "none",
                    padding: "6px 10px",
                    border: "2px solid #6366F1",
                    borderRadius: 6,
                    outline: "none",
                    fontSize: 18,
                    fontWeight: 700,
                    lineHeight: 1.4,
                    fontFamily: "inherit",
                  }}
                />
              ) : (
                <h2
                  onClick={() => setEditingTitle(true)}
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    lineHeight: 1.4,
                    cursor: "pointer",
                    padding: "4px 6px",
                    borderRadius: 4,
                    color: "#172B4D",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "#F4F5F7")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "none")
                  }
                >
                  {liveCard.title}
                </h2>
              )}
            </div>
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#97A0AF",
                padding: 6,
                borderRadius: 6,
                flexShrink: 0,
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Description */}
        <div style={{ padding: "20px 24px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 10,
            }}
          >
            <AlignLeft size={15} color="#5E6C84" />
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#5E6C84",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
              }}
            >
              Description
            </span>
          </div>

          {editingDesc ? (
            <div>
              <textarea
                autoFocus
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                maxLength={5000}
                rows={5}
                placeholder="Add a more detailed description..."
                style={{
                  width: "100%",
                  resize: "vertical",
                  padding: "10px 12px",
                  border: "2px solid #6366F1",
                  borderRadius: 6,
                  outline: "none",
                  fontSize: 14,
                  lineHeight: 1.6,
                  fontFamily: "inherit",
                  color: "#172B4D",
                  background: "#FFFFFF",
                }}
              />
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button
                  onClick={saveDesc}
                  className="btn btn-primary"
                  style={{ fontSize: 13 }}
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setDesc(liveCard.description || "");
                    setEditingDesc(false);
                  }}
                  className="btn btn-ghost"
                  style={{ fontSize: 13 }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => setEditingDesc(true)}
              style={{
                minHeight: 56,
                padding: "10px 12px",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 14,
                lineHeight: 1.6,
                color: liveCard.description ? "#172B4D" : "#97A0AF",
                background: "#F4F5F7",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "#EBECF0")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "#F4F5F7")
              }
            >
              {liveCard.description || "Add a description..."}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "12px 24px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #DFE1E6",
          }}
        >
          <span style={{ fontSize: 11, color: "#97A0AF" }}>
            Created{" "}
            {new Date(liveCard.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          <button
            onClick={deleteCard}
            className="btn"
            style={{
              background: "none",
              color: "#F43F5E",
              border: "1px solid #F43F5E",
              fontSize: 12.5,
              gap: 5,
            }}
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}
