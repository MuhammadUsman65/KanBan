import { useState, useRef } from "react";
import {
  useSortable,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { MoreHorizontal, X, Plus } from "lucide-react";
import BoardCard from "./BoardCard";
import socket from "../lib/socket";
import useStore from "../store";

export default function BoardList({
  list,
  boardId,
  onCardClick,
  isDragOverlay = false,
}) {
  const cards = useStore((s) => s.cards[list._id] || []);
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(list.title);
  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const titleRef = useRef(null);

  // Make list itself sortable (for reordering lists)
  const {
    attributes,
    listeners,
    setNodeRef: setSortableRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: list._id,
    data: { type: "list" },
  });

  // Make the cards container droppable for cross-list drops
  const { setNodeRef: setDropRef } = useDroppable({ id: list._id });

  const cardIds = cards.map((c) => c._id);

  function saveTitle() {
    const t = title.trim();
    if (!t || t === list.title) {
      setTitle(list.title);
      setEditingTitle(false);
      return;
    }
    socket.emit("list:update", { listId: list._id, title: t });
    setEditingTitle(false);
  }

  function addCard() {
    const t = newCardTitle.trim();
    if (!t) return;
    socket.emit("card:create", { listId: list._id, boardId, title: t });
    setNewCardTitle("");
    setAddingCard(false);
  }

  function deleteList() {
    if (!window.confirm(`Delete list "${list.title}" and all its cards?`))
      return;
    socket.emit("list:delete", { listId: list._id, boardId });
    setShowMenu(false);
  }

  return (
    <div
      ref={setSortableRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging && !isDragOverlay ? 0.4 : 1,
        flexShrink: 0,
        width: 272,
        userSelect: "none",
      }}
    >
      <div
        style={{
          background: "#EBECF0",
          borderRadius: 10,
          display: "flex",
          flexDirection: "column",
          maxHeight: "calc(100vh - 96px)",
          boxShadow: isDragOverlay ? "0 12px 32px rgba(9,30,66,0.2)" : "none",
        }}
      >
        {/* List header */}
        <div
          style={{
            padding: "10px 8px 8px",
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
          {...attributes}
          {...listeners}
        >
          {editingTitle ? (
            <input
              ref={titleRef}
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveTitle();
                if (e.key === "Escape") {
                  setTitle(list.title);
                  setEditingTitle(false);
                }
              }}
              style={{
                flex: 1,
                padding: "4px 8px",
                borderRadius: 4,
                border: "2px solid #6366F1",
                outline: "none",
                fontWeight: 700,
                fontSize: 13.5,
                background: "#FFFFFF",
              }}
              maxLength={100}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <button
              onClick={() => setEditingTitle(true)}
              style={{
                flex: 1,
                textAlign: "left",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px 8px",
                borderRadius: 4,
                fontWeight: 700,
                fontSize: 13.5,
                color: "#172B4D",
              }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {list.title}
              <span
                style={{
                  marginLeft: 6,
                  fontSize: 11,
                  color: "#97A0AF",
                  fontWeight: 400,
                }}
              >
                {cards.length}
              </span>
            </button>
          )}

          <div style={{ position: "relative", flexShrink: 0 }}>
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu((m) => !m);
              }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px 6px",
                borderRadius: 4,
                color: "#97A0AF",
                display: "flex",
              }}
            >
              <MoreHorizontal size={16} />
            </button>
            {showMenu && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "100%",
                  zIndex: 30,
                  background: "#FFFFFF",
                  border: "1px solid #DFE1E6",
                  borderRadius: 8,
                  boxShadow: "0 4px 12px rgba(9,30,66,0.15)",
                  padding: 4,
                  minWidth: 160,
                }}
              >
                <button
                  onClick={deleteList}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "8px 12px",
                    borderRadius: 4,
                    fontSize: 13,
                    color: "#F43F5E",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "#FFF1F2")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "none")
                  }
                >
                  <X size={13} /> Delete list
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Cards */}
        <div
          ref={setDropRef}
          style={{ padding: "0 8px", overflowY: "auto", flex: 1, minHeight: 4 }}
        >
          <SortableContext
            items={cardIds}
            strategy={verticalListSortingStrategy}
          >
            {cards.map((card) => (
              <BoardCard key={card._id} card={card} onClick={onCardClick} />
            ))}
          </SortableContext>
        </div>

        {/* Add card */}
        <div style={{ padding: "6px 8px 8px" }}>
          {addingCard ? (
            <div
              style={{
                background: "#FFFFFF",
                borderRadius: 6,
                padding: 8,
                border: "1px solid #DFE1E6",
              }}
            >
              <textarea
                autoFocus
                value={newCardTitle}
                onChange={(e) => setNewCardTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    addCard();
                  }
                  if (e.key === "Escape") {
                    setAddingCard(false);
                    setNewCardTitle("");
                  }
                }}
                placeholder="Card title..."
                maxLength={200}
                rows={2}
                style={{
                  width: "100%",
                  resize: "none",
                  border: "none",
                  outline: "none",
                  fontSize: 13.5,
                  lineHeight: 1.5,
                  color: "#172B4D",
                  fontFamily: "inherit",
                }}
              />
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <button
                  onClick={addCard}
                  className="btn btn-primary"
                  style={{ fontSize: 12, padding: "5px 12px" }}
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setAddingCard(false);
                    setNewCardTitle("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#97A0AF",
                    padding: "5px 8px",
                    borderRadius: 4,
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingCard(true)}
              style={{
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "6px 8px",
                borderRadius: 6,
                color: "#5E6C84",
                fontSize: 13,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(0,0,0,0.06)")
              }
              onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
            >
              <Plus size={15} /> Add a card
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
