"use client";
import { Bell, Search, Wifi } from "lucide-react";
import { useStore } from "@/store";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function TopNav() {
  const { alerts, user } = useStore();
  const [time, setTime] = useState("");
  const router = useRouter();
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("en-IN", { hour12: false }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const unread = alerts.filter(a => a.priority === "high").length;

  return (
    <header className="fixed top-0 left-14 right-0 h-16 z-30 flex items-center px-6 gap-4"
      style={{ background: "#0a0a0a", borderBottom: "1px solid #2a2a2a" }}>

      {/* Search */}
      <div className="flex items-center gap-2 flex-1 max-w-xs" style={{ background: "#1a1a1a", border: "1px solid #3a3a3a", borderRadius: 8, padding: "0 12px", height: 36 }}>
        <Search className="w-3.5 h-3.5" style={{ color: "#5a5a5a" }} />
        <input placeholder="Search plates, violations..."
          className="bg-transparent outline-none flex-1"
          style={{ fontSize: 13, color: "#cccccc" }} />
      </div>

      <div className="flex-1" />

      {/* AI Status */}
      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md"
        style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
        <span className="dot-green animate-pulse" />
        <span style={{ fontSize: 12, fontWeight: 600, color: "#22c55e" }}>AI ONLINE</span>
      </div>

      {/* Clock */}
      <div className="hidden md:flex items-center gap-1.5" style={{ fontSize: 12, color: "#5a5a5a", fontFamily: "JetBrains Mono, monospace" }}>
        <Wifi className="w-3 h-3" style={{ color: "#faff69" }} />
        {time}
      </div>

      {/* Notifications */}
      <button onClick={() => router.push("/notifications")}
        className="relative p-2 rounded-md transition-colors"
        style={{ background: "transparent" }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#1a1a1a"; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
        <Bell className="w-4 h-4" style={{ color: "#888888" }} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center text-black font-bold"
            style={{ background: "#faff69", fontSize: 10 }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {/* User */}
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-md flex items-center justify-center font-bold text-xs"
          style={{ background: "#faff69", color: "#0a0a0a" }}>
          {user?.name?.[0]?.toUpperCase() || "U"}
        </div>
        <div className="hidden md:block">
          <div style={{ fontSize: 13, fontWeight: 600, color: "#ffffff" }}>{user?.name || "Officer"}</div>
          <div style={{ fontSize: 11, color: "#5a5a5a", textTransform: "capitalize" }}>
            {user?.role?.replace("_", " ") || "Operator"}
          </div>
        </div>
      </div>
    </header>
  );
}
