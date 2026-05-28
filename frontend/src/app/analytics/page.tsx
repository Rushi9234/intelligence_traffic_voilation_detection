"use client";
export const dynamic = "force-dynamic";
import { useEffect } from "react";
import AppShell from "@/components/layout/AppShell";
import { useStore } from "@/store";
import { api } from "@/lib/api";
import { TrafficChart, ViolationChart } from "@/components/charts/TrafficCharts";
import { BarChart3 } from "lucide-react";

export default function AnalyticsPage() {
  const { setAnalytics, analytics } = useStore();

  useEffect(() => {
    api.analytics.get(30).then(setAnalytics).catch(() => {});
  }, []);

  const totalVehicles = analytics.reduce((s, a) => s + a.traffic_count, 0);
  const totalViolations = analytics.reduce((s, a) => s + a.violation_count, 0);
  const avgSpeed = analytics.length ? analytics.reduce((s, a) => s + a.avg_speed, 0) / analytics.length : 0;

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-cyan-400" />
          <h1 className="text-2xl font-display font-bold text-white">Analytics</h1>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Vehicles (30d)", value: totalVehicles.toLocaleString(), color: "text-cyan-400" },
            { label: "Total Violations (30d)", value: totalViolations.toLocaleString(), color: "text-red-400" },
            { label: "Avg Speed (30d)", value: `${avgSpeed.toFixed(1)} km/h`, color: "text-blue-400" },
          ].map(s => (
            <div key={s.label} className="glass rounded-2xl border border-border p-5 text-center">
              <div className={`text-3xl font-display font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TrafficChart />
          <ViolationChart />
        </div>
      </div>
    </AppShell>
  );
}

