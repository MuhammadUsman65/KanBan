import { useState, useRef } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { Plus, X } from "lucide-react";
import useStore from "../store";
import socket from "../lib/socket";
import BoardList from "./BoardList";
import BoardCard from "./BoardCard";
import CardModal from "./CardModal";

export default function Board({ boardId }) {
  const lists = useStore((s) => s.lists);
  const allCards = useStore((s) => s.cards);
  const store = useStore();

  const [activeId, setActiveId] = useState(null);
  const [activeType, setActiveType] = useState(null);
  const [activeItem, setActiveItem] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [selectedCard, setSelectedCard] = useState(null);
  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");

  const dragFromListId = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function findCardListId(cardId) {
    for (const [lid, cards] of Object.entries(allCards)) {
      if (cards.find((c) => c._id === cardId)) return lid;
    }
    return null;
  }

  function findCard(cardId) {
    for (const cards of Object.values(allCards)) {
      const c = cards.find((c) => c._id === cardId);
      if (c) return c;
    }
    return null;
  }

  function onDragStart({ active }) {
    const type = active.data.current?.type;
    setActiveId(active.id);
    setActiveType(type);

    if (type === "card") {
      dragFromListId.current =
        active.data.current?.listId || findCardListId(active.id);
      setActiveItem(findCard(active.id));
    } else {
      setActiveItem(lists.find((l) => l._id === active.id));
    }

    // Snapshot for rollback
    setSnapshot({
      lists: [...lists],
      cards: Object.fromEntries(
        Object.entries(allCards).map(([k, v]) => [k, [...v]]),
      ),
    });
  }

  function onDragOver({ active, over }) {
    if (!over || active.id === over.id) return;
    if (active.data.current?.type !== "card") return;

    const cardId = active.id;
    const currentListId = findCardListId(cardId);

    // Determine target list
    let targetListId;
    if (over.data.current?.type === "card") {
      targetListId = findCardListId(over.id) || over.data.current?.listId;
    } else if (over.data.current?.type === "list") {
      return; // handled by onDragEnd for list reorder
    } else {
      // Dropped over a list's droppable area (list ID)
      targetListId = over.id;
    }

    if (!targetListId || currentListId === targetListId) return;

    // Build new order: insert card at the position of the card we're over
    const destCards = (allCards[targetListId] || []).filter(
      (c) => c._id !== cardId,
    );
    const overIndex = destCards.findIndex((c) => c._id === over.id);
    const newOrder = destCards.map((c) => c._id);
    newOrder.splice(overIndex >= 0 ? overIndex : newOrder.length, 0, cardId);

    store.optimisticCardMove(cardId, currentListId, targetListId, newOrder);
  }

  function onDragEnd({ active, over }) {
    setActiveId(null);
    setActiveType(null);
    setActiveItem(null);

    if (!over) {
      // Dropped outside — rollback
      if (snapshot) store.restoreSnapshot(snapshot);
      return;
    }

    if (active.data.current?.type === "list") {
      // Reorder lists
      const oldIdx = lists.findIndex((l) => l._id === active.id);
      const newIdx = lists.findIndex((l) => l._id === over.id);
      if (oldIdx === newIdx) return;

      const newLists = arrayMove(lists, oldIdx, newIdx);
      const orderedIds = newLists.map((l) => l._id);
      store.setListOrder(orderedIds);

      socket.emit("lists:reorder", { boardId, orderedIds }, (res) => {
        if (res?.error && snapshot) store.restoreSnapshot(snapshot);
      });
    } else {
      // Card dropped — commit current optimistic state to server
      const cardId = active.id;
      const originalListId = dragFromListId.current;
      const currentListId = findCardListId(cardId);
      if (!currentListId) return;

      // Handle within-list reorder (onDragOver didn't run for same-list)
      if (
        originalListId === currentListId &&
        over.data.current?.type === "card"
      ) {
        const listCards = allCards[currentListId] || [];
        const oldIdx = listCards.findIndex((c) => c._id === cardId);
        const newIdx = listCards.findIndex((c) => c._id === over.id);
        if (oldIdx !== newIdx) {
          const reordered = arrayMove(listCards, oldIdx, newIdx);
          const orderedIds = reordered.map((c) => c._id);
          store.optimisticCardMove(
            cardId,
            currentListId,
            currentListId,
            orderedIds,
          );
          socket.emit(
            "card:move",
            {
              cardId,
              fromListId: currentListId,
              toListId: currentListId,
              boardId,
              orderedIds,
            },
            (res) => {
              if (res?.error && snapshot) store.restoreSnapshot(snapshot);
            },
          );
          return;
        }
      }

      const orderedIds = (allCards[currentListId] || []).map((c) => c._id);
      socket.emit(
        "card:move",
        {
          cardId,
          fromListId: originalListId,
          toListId: currentListId,
          boardId,
          orderedIds,
        },
        (res) => {
          if (res?.error && snapshot) store.restoreSnapshot(snapshot);
        },
      );
    }
  }

  function addList() {
    const t = newListTitle.trim();
    if (!t) return;
    socket.emit("list:create", { boardId, title: t });
    setNewListTitle("");
    setAddingList(false);
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
            padding: "20px 20px",
            overflowX: "auto",
            height: "100%",
          }}
        >
          <SortableContext
            items={lists.map((l) => l._id)}
            strategy={horizontalListSortingStrategy}
          >
            {lists.map((list) => (
              <BoardList
                key={list._id}
                list={list}
                boardId={boardId}
                onCardClick={setSelectedCard}
              />
            ))}
          </SortableContext>

          {/* Add list */}
          <div style={{ flexShrink: 0, width: 272 }}>
            {addingList ? (
              <div
                style={{ background: "#EBECF0", borderRadius: 10, padding: 10 }}
              >
                <input
                  autoFocus
                  value={newListTitle}
                  onChange={(e) => setNewListTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addList();
                    if (e.key === "Escape") {
                      setAddingList(false);
                      setNewListTitle("");
                    }
                  }}
                  placeholder="List name..."
                  maxLength={100}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "2px solid #6366F1",
                    outline: "none",
                    fontSize: 13.5,
                    fontWeight: 600,
                    fontFamily: "inherit",
                    marginBottom: 8,
                  }}
                />
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={addList}
                    className="btn btn-primary"
                    style={{ fontSize: 12.5, padding: "6px 14px" }}
                  >
                    Add list
                  </button>
                  <button
                    onClick={() => {
                      setAddingList(false);
                      setNewListTitle("");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#97A0AF",
                      padding: "6px 8px",
                      borderRadius: 4,
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAddingList(true)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "rgba(255,255,255,0.35)",
                  border: "1.5px dashed rgba(0,0,0,0.12)",
                  cursor: "pointer",
                  color: "#5E6C84",
                  fontSize: 13.5,
                  fontWeight: 500,
                  backdropFilter: "blur(4px)",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "rgba(255,255,255,0.55)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "rgba(255,255,255,0.35)")
                }
              >
                <Plus size={16} /> Add a list
              </button>
            )}
          </div>

          {/* DragOverlay: shows a "ghost" copy of the dragged item */}
          <DragOverlay dropAnimation={{ duration: 180, easing: "ease" }}>
            {activeId && activeType === "card" && activeItem && (
              <BoardCard card={activeItem} isDragOverlay />
            )}
            {activeId && activeType === "list" && activeItem && (
              <BoardList list={activeItem} boardId={boardId} isDragOverlay />
            )}
          </DragOverlay>
        </div>
      </DndContext>

      {selectedCard && (
        <CardModal
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
          onUpdate={(updated) => setSelectedCard(updated)}
        />
      )}
    </>
  );
}
