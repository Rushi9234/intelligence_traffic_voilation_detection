"use client";
import { useStore } from "@/store";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

const Tip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1a1a1a", border: "1px solid #3a3a3a", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
      <p style={{ color: "#888888", marginBottom: 4 }}>{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export function TrafficChart() {
  const { analytics } = useStore();
  const data = analytics.slice().reverse().map(a => ({
    date: new Date(a.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    vehicles: a.traffic_count,
  }));
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-5">
        <span style={{ fontSize: 13, fontWeight: 600, color: "#ffffff", letterSpacing: "0.5px" }}>TRAFFIC VOLUME</span>
        <span style={{ fontSize: 11, color: "#5a5a5a" }}>Last 7 days</span>
      </div>
      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#faff69" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#faff69" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tick={{ fill: "#5a5a5a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#5a5a5a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip content={<Tip />} />
          <Area type="monotone" dataKey="vehicles" stroke="#faff69" fill="url(#vg)" strokeWidth={1.5} name="Vehicles" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ViolationChart() {
  const { analytics } = useStore();
  const data = analytics.slice().reverse().map(a => ({
    date: new Date(a.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    violations: a.violation_count,
  }));
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-5">
        <span style={{ fontSize: 13, fontWeight: 600, color: "#ffffff", letterSpacing: "0.5px" }}>VIOLATIONS / DAY</span>
        <span style={{ fontSize: 11, color: "#5a5a5a" }}>Last 7 days</span>
      </div>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data}>
          <XAxis dataKey="date" tick={{ fill: "#5a5a5a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#5a5a5a", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip content={<Tip />} />
          <Bar dataKey="violations" fill="#ef4444" radius={[3, 3, 0, 0]} name="Violations" opacity={0.85} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
