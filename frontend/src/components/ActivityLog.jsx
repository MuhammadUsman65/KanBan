import { X, Activity } from "lucide-react";
import useStore from "../store";

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function ActivityLog({ onClose }) {
  const activities = useStore((s) => s.activities);

  return (
    <div
      style={{
        width: 300,
        flexShrink: 0,
        height: "100%",
        background: "#FFFFFF",
        borderLeft: "1px solid #DFE1E6",
        display: "flex",
        flexDirection: "column",
        boxShadow: "-4px 0 12px rgba(9,30,66,0.08)",
      }}
    >
      <div
        style={{
          padding: "16px 16px 12px",
          borderBottom: "1px solid #DFE1E6",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={15} color="#5E6C84" />
          <span style={{ fontWeight: 700, fontSize: 13, color: "#172B4D" }}>
            Activity
          </span>
        </div>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "#97A0AF",
            padding: 4,
            borderRadius: 4,
            display: "flex",
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
        {activities.length === 0 ? (
          <div
            style={{
              padding: "32px 20px",
              textAlign: "center",
              color: "#97A0AF",
              fontSize: 13,
            }}
          >
            No activity yet. Create a list to get started.
          </div>
        ) : (
          activities.map((a, i) => (
            <div
              key={a._id || i}
              style={{
                padding: "10px 16px",
                borderBottom:
                  i < activities.length - 1 ? "1px solid #F4F5F7" : "none",
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background: "#EEF2FF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 8,
                }}
              >
                <Activity size={13} color="#6366F1" />
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.5, color: "#172B4D" }}>
                {a.text}
              </p>
              <p style={{ fontSize: 11, color: "#97A0AF", marginTop: 3 }}>
                {timeAgo(a.createdAt)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
