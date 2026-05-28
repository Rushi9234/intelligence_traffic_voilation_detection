"use client";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  delta?: string;
  icon: LucideIcon;
  highlight?: boolean;
  trend?: "up" | "down";
}

export default function StatCard({ title, value, delta, icon: Icon, highlight, trend }: StatCardProps) {
  return (
    <motion.div whileHover={{ scale: 1.01 }} transition={{ type: "spring", stiffness: 400 }}
      className="card p-6"
      style={highlight ? { background: "#faff69", border: "1px solid #faff69" } : {}}>
      <div className="flex items-start justify-between mb-4">
        <div className="w-8 h-8 rounded-md flex items-center justify-center"
          style={{ background: highlight ? "rgba(0,0,0,0.1)" : "#242424", border: highlight ? "none" : "1px solid #3a3a3a" }}>
          <Icon className="w-4 h-4" style={{ color: highlight ? "#0a0a0a" : "#faff69" }} />
        </div>
        {delta && (
          <span style={{
            fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 9999,
            background: trend === "up" ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
            color: trend === "up" ? "#22c55e" : "#ef4444",
          }}>
            {trend === "up" ? "↑" : "↓"} {delta}
          </span>
        )}
      </div>
      <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-1px", color: highlight ? "#0a0a0a" : "#faff69", lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: 13, color: highlight ? "rgba(0,0,0,0.6)" : "#888888", marginTop: 6 }}>{title}</div>
    </motion.div>
  );
}
