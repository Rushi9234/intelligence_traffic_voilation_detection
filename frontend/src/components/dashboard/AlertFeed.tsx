"use client";
import { useStore } from "@/store";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Zap, Info, IndianRupee } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const cfg = {
  high:   { icon: AlertTriangle, color: "#ef4444", bg: "rgba(239,68,68,0.08)",   border: "rgba(239,68,68,0.2)",   label: "HIGH" },
  medium: { icon: Zap,           color: "#faff69", bg: "rgba(250,255,105,0.06)", border: "rgba(250,255,105,0.2)", label: "MED" },
  low:    { icon: Info,          color: "#3b82f6", bg: "rgba(59,130,246,0.08)",  border: "rgba(59,130,246,0.2)",  label: "LOW" },
};

export default function AlertFeed() {
  const { alerts } = useStore();

  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <span style={{ fontSize: 13, fontWeight: 600, color: "#ffffff", letterSpacing: "0.5px" }}>LIVE ALERTS</span>
        <span className="dot-red animate-pulse" />
      </div>
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
        <AnimatePresence initial={false}>
          {alerts.length === 0 && (
            <p style={{ fontSize: 13, color: "#5a5a5a", textAlign: "center", paddingTop: 32 }}>No alerts</p>
          )}
          {alerts.map(alert => {
            const c = cfg[alert.priority];
            const d = (alert as any).data;
            return (
              <motion.div key={alert.id}
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                className="p-3 rounded-md"
                style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                <div className="flex items-start gap-2">
                  <c.icon className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: c.color }} />
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: 12, color: "#cccccc", lineHeight: 1.5, fontWeight: 600 }}>
                      {alert.message}
                    </p>
                    {/* Rich violation data if present */}
                    {d && (
                      <div className="mt-1.5 space-y-0.5">
                        {d.plate && (
                          <div className="flex items-center gap-1.5">
                            <span style={{ fontSize: 10, color: "#5a5a5a" }}>Plate:</span>
                            <span style={{ fontSize: 10, fontFamily: "monospace", color: "#faff69" }}>{d.plate}</span>
                          </div>
                        )}
                        {d.owner_name && d.owner_name !== "Unknown / Not Registered" && (
                          <div className="flex items-center gap-1.5">
                            <span style={{ fontSize: 10, color: "#5a5a5a" }}>Owner:</span>
                            <span style={{ fontSize: 10, color: "#cccccc" }}>{d.owner_name}</span>
                          </div>
                        )}
                        {d.vehicle_type && (
                          <div className="flex items-center gap-1.5">
                            <span style={{ fontSize: 10, color: "#5a5a5a" }}>Vehicle:</span>
                            <span style={{ fontSize: 10, color: "#cccccc", textTransform: "capitalize" }}>{d.vehicle_type}</span>
                          </div>
                        )}
                        {d.fine_amount && (
                          <div className="flex items-center gap-1">
                            <IndianRupee className="w-2.5 h-2.5" style={{ color: "#faff69" }} />
                            <span style={{ fontSize: 11, fontWeight: 700, color: "#faff69" }}>
                              {Number(d.fine_amount).toLocaleString("en-IN")}
                            </span>
                          </div>
                        )}
                        {d.location && (
                          <div className="flex items-center gap-1.5">
                            <span style={{ fontSize: 10, color: "#5a5a5a" }}>Camera:</span>
                            <span style={{ fontSize: 10, color: "#888" }}>{d.location}</span>
                          </div>
                        )}
                        {d.proof_image_url && (
                          <a href={d.proof_image_url} target="_blank" rel="noreferrer"
                            style={{ fontSize: 10, color: "#22d3ee", display: "block", marginTop: 2 }}>
                            View proof →
                          </a>
                        )}
                      </div>
                    )}
                    <p style={{ fontSize: 10, color: "#5a5a5a", marginTop: 4 }}>
                      {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
