"use client";
export const dynamic = "force-dynamic";
import { useState } from "react";
import AppShell from "@/components/layout/AppShell";
import { api } from "@/lib/api";
import { FileText, Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

const REPORTS = [
  {
    title: "Violations Report",
    desc: "Complete violation log with evidence images, plate numbers, speed data, and status for all recorded violations.",
    action: "violations",
  },
  {
    title: "Traffic Summary",
    desc: "Daily traffic volume, speed analytics, and violation counts aggregated over the last 30 days.",
    action: "traffic",
  },
  {
    title: "AI Performance",
    desc: "Model accuracy metrics, FPS statistics, detection confidence scores, and vehicle class distribution.",
    action: "ai",
  },
];

export default function ReportsPage() {
  const [loading, setLoading] = useState<string | null>(null);

  const handleDownload = async (type: string) => {
    setLoading(type);
    try {
      await api.reports.downloadPdf();
      toast.success("Report downloaded");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate report";
      if (msg.includes("Backend not reachable")) {
        toast.error("Backend not reachable. Start the FastAPI server on port 8000.");
      } else {
        toast.error("Failed to generate report. Check backend is running.");
      }
    } finally {
      setLoading(null);
    }
  };

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <FileText className="w-6 h-6 text-cyan-400" />
          <h1 className="text-2xl font-display font-bold text-white">Reports</h1>
        </div>

        <p className="text-sm text-slate-500 max-w-lg">
          Generate and download PDF reports for violations, traffic analytics, and AI performance metrics.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {REPORTS.map(r => (
            <div key={r.title} className="glass rounded-2xl border border-border p-5 flex flex-col">
              <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center mb-4">
                <FileText className="w-5 h-5 text-cyan-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">{r.title}</h3>
              <p className="text-xs text-slate-500 mb-4 flex-1">{r.desc}</p>
              <button
                onClick={() => handleDownload(r.action)}
                disabled={loading === r.action}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 text-xs hover:bg-cyan-500/20 transition-colors w-full justify-center disabled:opacity-50">
                {loading === r.action
                  ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating...</>
                  : <><Download className="w-3.5 h-3.5" /> Download PDF</>
                }
              </button>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
