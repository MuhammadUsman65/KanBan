import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export default function BoardCard({ card, onClick, isDragOverlay = false }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card._id,
    data: { type: "card", listId: card.listId },
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging && !isDragOverlay ? 0.35 : 1,
      }}
      {...attributes}
      {...listeners}
      onClick={() => onClick?.(card)}
    >
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #DFE1E6",
          borderRadius: 4,
          padding: "10px 12px",
          cursor: isDragOverlay ? "grabbing" : "grab",
          boxShadow: isDragOverlay
            ? "0 8px 24px rgba(9,30,66,0.2)"
            : "0 1px 2px rgba(9,30,66,0.1)",
          transform: isDragOverlay ? "rotate(1.5deg) scale(1.02)" : "none",
          userSelect: "none",
          marginBottom: 6,
        }}
      >
        <p
          style={{
            fontSize: 13.5,
            lineHeight: 1.5,
            color: "#172B4D",
            wordBreak: "break-word",
          }}
        >
          {card.title}
        </p>
        {card.description && (
          <p
            style={{
              marginTop: 6,
              fontSize: 12,
              color: "#97A0AF",
              lineHeight: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {card.description}
          </p>
        )}
      </div>
    </div>
  );
}
