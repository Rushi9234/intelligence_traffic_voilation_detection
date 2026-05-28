"use client";
export const dynamic = "force-dynamic";
import { useEffect } from "react";
import AppShell from "@/components/layout/AppShell";
import StatCard from "@/components/dashboard/StatCard";
import AlertFeed from "@/components/dashboard/AlertFeed";
import ViolationTable from "@/components/dashboard/ViolationTable";
import AIMetricsPanel from "@/components/dashboard/AIMetricsPanel";
import { TrafficChart, ViolationChart } from "@/components/charts/TrafficCharts";
import { useStore } from "@/store";
import { useWebSocket } from "@/hooks/useWebSocket";
import { api } from "@/lib/api";
import { AlertTriangle, Camera, Car, Gauge, Shield, Activity } from "lucide-react";

export default function DashboardPage() {
  const { setViolations, setCameras, setAnalytics, violations, cameras, analytics } = useStore();
  useWebSocket();

  useEffect(() => {
    api.violations.list(50).then(setViolations).catch(() => {});
    api.cameras.list().then(setCameras).catch(() => {});
    api.analytics.get(7).then(setAnalytics).catch(() => {});
  }, []);

  const latest = analytics[0];
  const onlineCams = cameras.filter(c => c.status === "online").length;

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.5px", color: "#ffffff" }}>Command Center</h1>
            <p style={{ fontSize: 13, color: "#5a5a5a", marginTop: 2 }}>Realtime traffic intelligence dashboard</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md"
            style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
            <Activity className="w-3.5 h-3.5" style={{ color: "#faff69" }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: "#faff69" }}>SYSTEM ACTIVE</span>
          </div>
        </div>

        {/* Stat Cards — first one is yellow highlight */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="Active Violations" value={violations.length} icon={AlertTriangle} highlight delta="12%" trend="up" />
          <StatCard title="Vehicles Today"    value={latest?.traffic_count ?? 0} icon={Car} delta="8%" trend="up" />
          <StatCard title="Active Cameras"    value={`${onlineCams}/${cameras.length}`} icon={Camera} />
          <StatCard title="Avg Speed"         value={`${latest?.avg_speed?.toFixed(0) ?? 0} km/h`} icon={Gauge} />
          <StatCard title="AI Accuracy"       value="95.2%" icon={Shield} delta="0.3%" trend="up" />
          <StatCard title="Violations Today"  value={latest?.violation_count ?? 0} icon={AlertTriangle} />
        </div>

        {/* Charts + Side panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <TrafficChart />
            <ViolationChart />
          </div>
          <div className="space-y-4">
            <AIMetricsPanel />
            <AlertFeed />
          </div>
        </div>

        <ViolationTable />
      </div>
    </AppShell>
  );
}

