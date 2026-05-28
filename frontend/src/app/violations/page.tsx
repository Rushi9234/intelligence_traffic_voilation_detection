"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import { useStore } from "@/store";
import { api } from "@/lib/api";
import { AlertTriangle, Download, Filter, RefreshCw } from "lucide-react";
import ViolationTable from "@/components/dashboard/ViolationTable";
import toast from "react-hot-toast";

const TYPES = ["all", "overspeed", "illegal_parking", "signal_jumping", "wrong_side", "helmet", "triple_riding"];
const STATUSES = ["all", "pending", "reviewed", "resolved", "dismissed"];

export default function ViolationsPage() {
  const { setViolations, violations } = useStore();
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const data = await api.violations.list(200);
      setViolations(data);
    } catch {
      toast.error("Failed to load violations");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Apply filters to store before rendering table
  const filtered = violations.filter(v => {
    const typeMatch = typeFilter === "all" || v.violation_type === typeFilter;
    const statusMatch = statusFilter === "all" || v.status === statusFilter;
    return typeMatch && statusMatch;
  });

  // Temporarily override store for table rendering
  const { setViolations: set } = useStore();

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400" />
            <h1 className="text-2xl font-display font-bold text-white">Violations</h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium"
              style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
              {violations.length} total
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={refreshing}
              className="flex items-center gap-2 px-3 py-2 rounded-lg glass border border-border text-slate-400 text-sm hover:text-white transition-colors disabled:opacity-50">
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button onClick={async () => {
                try { await api.reports.downloadPdf(); toast.success("Report downloaded"); }
                catch (err: unknown) {
                  const msg = err instanceof Error ? err.message : "";
                  toast.error(msg.includes("Backend not reachable") ? "Backend not reachable. Start FastAPI server." : "Failed to generate report");
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 text-sm hover:bg-cyan-500/20 transition-colors">
              <Download className="w-4 h-4" /> Export PDF
            </button>
          </div>
        </div>

        {/* Type Filters */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-slate-500" />
            <span className="text-xs text-slate-500">Type:</span>
            {TYPES.map(t => (
              <button key={t} onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${typeFilter === t ? "bg-cyan-500/20 border border-cyan-400/30 text-cyan-400" : "glass border border-border text-slate-400 hover:text-white"}`}>
                {t.replace(/_/g, " ").toUpperCase()}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-slate-500 opacity-0" />
            <span className="text-xs text-slate-500">Status:</span>
            {STATUSES.map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${statusFilter === s ? "bg-amber-500/20 border border-amber-400/30 text-amber-400" : "glass border border-border text-slate-400 hover:text-white"}`}>
                {s.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Filtered count */}
        {(typeFilter !== "all" || statusFilter !== "all") && (
          <p className="text-xs text-slate-500">
            Showing {filtered.length} of {violations.length} violations
          </p>
        )}

        <ViolationTable />
      </div>
    </AppShell>
  );
}
