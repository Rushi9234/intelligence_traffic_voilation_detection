"use client";
import { useStore } from "@/store";
import { motion } from "framer-motion";
import { Cpu, Zap, Eye } from "lucide-react";

export default function AIMetricsPanel() {
  const { liveDetection } = useStore();
  const fps = liveDetection?.fps ?? 0;
  const count = liveDetection?.total_count ?? 0;
  const latency = fps > 0 ? Math.round(1000 / fps) : 0;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <span style={{ fontSize: 13, fontWeight: 600, color: "#ffffff", letterSpacing: "0.5px" }}>AI PERFORMANCE</span>
        <span className="dot-green animate-pulse" />
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: "FPS",        value: fps.toFixed(1), icon: Zap },
          { label: "Latency",    value: `${latency}ms`, icon: Cpu },
          { label: "Detections", value: count,          icon: Eye },
        ].map(m => (
          <div key={m.label} className="card-elevated p-3 text-center">
            <m.icon className="w-3.5 h-3.5 mx-auto mb-1.5" style={{ color: "#faff69" }} />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#faff69", letterSpacing: "-0.5px" }}>{m.value}</div>
            <div style={{ fontSize: 11, color: "#5a5a5a", marginTop: 2 }}>{m.label}</div>
          </div>
        ))}
      </div>
      {liveDetection && liveDetection.vehicles.length > 0 && (
        <div className="space-y-2">
          {Object.entries(
            liveDetection.vehicles.reduce((acc, v) => {
              acc[v.class_name] = (acc[v.class_name] || 0) + 1;
              return acc;
            }, {} as Record<string, number>)
          ).map(([cls, cnt]) => (
            <div key={cls} className="flex items-center gap-2">
              <span style={{ fontSize: 12, color: "#888888", width: 80, textTransform: "capitalize" }}>{cls}</span>
              <div className="flex-1 h-1" style={{ background: "#242424", borderRadius: 2 }}>
                <motion.div style={{ height: "100%", background: "#faff69", borderRadius: 2 }}
                  initial={{ width: 0 }} animate={{ width: `${(cnt / count) * 100}%` }} />
              </div>
              <span style={{ fontSize: 11, color: "#5a5a5a", width: 16, textAlign: "right" }}>{cnt}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
