/* eslint-disable no-unused-vars */
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import useStore from "../store";
import { loadBoard } from "../lib/api";
import socket from "../lib/socket";
import Board from "../components/Board.jsx";
import ActivityLog from "../components/ActivityLog";
import { Copy, Activity, ArrowLeft } from "lucide-react";

export default function BoardPage() {
  const { shareId } = useParams();
  const nav = useNavigate();
  const store = useStore();
  const [showActivity, setShowActivity] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    store.setLoading(true);
    store.setError(null);

    // 1. Load initial data via REST
    loadBoard(shareId)
      .then((data) => {
        store.setInitialData(data);
        store.setLoading(false);

        // 2. Connect socket and join room
        socket.connect();
        socket.emit("board:join", shareId, (res) => {
          if (res?.error) store.setError(res.error);
        });
      })
      .catch(() => {
        store.setError("Board not found. Check the URL and try again.");
        store.setLoading(false);
      });

    // 3. Register all socket event listeners
    socket.on("list:created", store.addList);
    socket.on("list:updated", store.updateList);
    socket.on("list:deleted", ({ listId }) => store.removeList(listId));
    socket.on("lists:reordered", store.reorderLists);
    socket.on("card:created", store.addCard);
    socket.on("card:updated", store.updateCard);
    socket.on("card:deleted", ({ cardId, listId }) =>
      store.removeCard(cardId, listId),
    );
    socket.on("card:moved", store.applyCardMove);
    socket.on("activity:new", store.addActivity);

    return () => {
      socket.off("list:created");
      socket.off("list:updated");
      socket.off("list:deleted");
      socket.off("lists:reordered");
      socket.off("card:created");
      socket.off("card:updated");
      socket.off("card:deleted");
      socket.off("card:moved");
      socket.off("activity:new");
      socket.disconnect();
    };
  }, [shareId]);

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const { board, loading, error } = store;

  if (loading)
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F172A",
        }}
      >
        <div style={{ color: "#94A3B8", fontSize: 14 }}>Loading board...</div>
      </div>
    );

  if (error)
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F172A",
          gap: 16,
        }}
      >
        <div style={{ color: "#F43F5E", fontSize: 14 }}>{error}</div>
        <button
          onClick={() => nav("/")}
          className="btn btn-ghost"
          style={{ color: "#94A3B8", borderColor: "#334155" }}
        >
          Go home
        </button>
      </div>
    );

  if (!board) return null;

  const headerBg = `linear-gradient(135deg, ${board.color}CC 0%, ${board.color}99 100%)`;

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: `linear-gradient(160deg, ${board.color}22 0%, #F0F2F5 40%)`,
      }}
    >
      {/* Header */}
      <header
        style={{
          height: 52,
          flexShrink: 0,
          background: board.color,
          backdropFilter: "blur(12px)",
          display: "flex",
          alignItems: "center",
          padding: "0 16px",
          gap: 12,
        }}
      >
        <button
          onClick={() => nav("/")}
          style={{
            background: "rgba(255,255,255,0.15)",
            border: "none",
            borderRadius: 6,
            padding: "5px 8px",
            color: "#fff",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
          }}
        >
          <ArrowLeft size={15} />
        </button>

        <h1
          style={{
            color: "#FFFFFF",
            fontSize: 15,
            fontWeight: 700,
            flex: 1,
            letterSpacing: "-0.01em",
          }}
        >
          {board.title}
        </h1>

        <button
          onClick={copyLink}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            background: "rgba(255,255,255,0.18)",
            border: "none",
            borderRadius: 6,
            padding: "6px 12px",
            color: "#FFFFFF",
            fontSize: 12.5,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <Copy size={13} />
          {copied ? "Copied!" : "Share"}
        </button>

        <button
          onClick={() => setShowActivity((a) => !a)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            background: showActivity
              ? "rgba(255,255,255,0.3)"
              : "rgba(255,255,255,0.18)",
            border: "none",
            borderRadius: 6,
            padding: "6px 12px",
            color: "#FFFFFF",
            fontSize: 12.5,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <Activity size={13} />
          Activity
        </button>
      </header>

      {/* Body */}
      <div
        style={{
          flex: 1,
          display: "flex",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <Board shareId={shareId} boardId={board._id} />
        {showActivity && <ActivityLog onClose={() => setShowActivity(false)} />}
      </div>
    </div>
  );
}
