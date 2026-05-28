"use client";
export const dynamic = "force-dynamic";
import AppShell from "@/components/layout/AppShell";
import { useStore } from "@/store";
import { Bell, AlertTriangle, Zap, Info } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";

const priorityConfig = {
  high: { icon: AlertTriangle, color: "text-red-400 border-red-500/20 bg-red-500/5", label: "HIGH" },
  medium: { icon: Zap, color: "text-amber-400 border-amber-500/20 bg-amber-500/5", label: "MEDIUM" },
  low: { icon: Info, color: "text-blue-400 border-blue-500/20 bg-blue-500/5", label: "LOW" },
};

export default function NotificationsPage() {
  const { alerts } = useStore();

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Bell className="w-6 h-6 text-cyan-400" />
          <h1 className="text-2xl font-display font-bold text-white">Notifications</h1>
          <span className="px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
            {alerts.filter(a => a.priority === "high").length} critical
          </span>
        </div>

        <div className="space-y-3 max-w-2xl">
          {alerts.length === 0 && (
            <div className="text-center py-16 text-slate-600">No notifications</div>
          )}
          {alerts.map((alert, i) => {
            const cfg = priorityConfig[alert.priority];
            return (
              <motion.div key={alert.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                className={`flex items-start gap-3 p-4 rounded-xl border ${cfg.color}`}>
                <cfg.icon className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold opacity-60">{cfg.label}</span>
                    <span className="text-[10px] text-slate-600">
                      {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200">{alert.message}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

