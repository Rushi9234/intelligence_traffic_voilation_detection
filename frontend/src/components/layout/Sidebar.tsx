"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Radio, BarChart3, AlertTriangle,
  Camera, FileText, Bell, Car, Settings, LogOut, Activity, Upload
} from "lucide-react";
import { useStore } from "@/store";

const NAV = [
  { href: "/dashboard",      icon: LayoutDashboard, label: "Overview" },
  { href: "/live",           icon: Radio,           label: "Live Detection" },
  { href: "/upload",         icon: Upload,          label: "Upload Video" },
  { href: "/analytics",      icon: BarChart3,       label: "Analytics" },
  { href: "/violations",     icon: AlertTriangle,   label: "Violations" },
  { href: "/cameras",        icon: Camera,          label: "Cameras" },
  { href: "/reports",        icon: FileText,        label: "Reports" },
  { href: "/notifications",  icon: Bell,            label: "Notifications" },
  { href: "/vehicles",       icon: Car,             label: "Vehicles" },
  { href: "/settings",       icon: Settings,        label: "Settings" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { logout } = useStore();

  return (
    <aside className="fixed left-0 top-0 h-full z-40 flex flex-col overflow-hidden transition-all duration-300"
      style={{ width: 56, background: "#0a0a0a", borderRight: "1px solid #2a2a2a" }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.width = "220px"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.width = "56px"; }}>

      {/* Logo */}
      <div className="h-16 flex items-center px-3.5 shrink-0" style={{ borderBottom: "1px solid #2a2a2a" }}>
        <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
          style={{ background: "#faff69" }}>
          <Activity className="w-4 h-4" style={{ color: "#0a0a0a" }} />
        </div>
        <span className="ml-3 font-bold text-white whitespace-nowrap overflow-hidden"
          style={{ fontSize: 14, letterSpacing: "-0.3px", opacity: 0, transition: "opacity 0.2s" }}
          ref={el => {
            if (!el) return;
            const parent = el.closest("aside");
            if (!parent) return;
            const obs = new ResizeObserver(() => {
              el.style.opacity = parent.offsetWidth > 100 ? "1" : "0";
            });
            obs.observe(parent);
          }}>
          SmartTraffic<span style={{ color: "#faff69" }}>AI</span>
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-hidden">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href}
              className="flex items-center gap-3 px-2 py-2.5 rounded-md transition-all whitespace-nowrap overflow-hidden"
              style={{
                background: active ? "#1a1a1a" : "transparent",
                color: active ? "#faff69" : "#888888",
                borderLeft: active ? "2px solid #faff69" : "2px solid transparent",
                fontSize: 14, fontWeight: active ? 600 : 500,
              }}
              onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = "#ffffff"; }}
              onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = "#888888"; }}>
              <Icon className="w-4 h-4 shrink-0" />
              <span style={{ opacity: 0, transition: "opacity 0.2s" }}
                ref={el => {
                  if (!el) return;
                  const parent = el.closest("aside");
                  if (!parent) return;
                  const obs = new ResizeObserver(() => {
                    el.style.opacity = parent.offsetWidth > 100 ? "1" : "0";
                  });
                  obs.observe(parent);
                }}>
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-2" style={{ borderTop: "1px solid #2a2a2a" }}>
        <button onClick={logout}
          className="flex items-center gap-3 px-2 py-2.5 rounded-md w-full whitespace-nowrap overflow-hidden transition-colors"
          style={{ color: "#888888", fontSize: 14, fontWeight: 500, background: "transparent" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#ef4444"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#888888"; }}>
          <LogOut className="w-4 h-4 shrink-0" />
          <span style={{ opacity: 0, transition: "opacity 0.2s" }}
            ref={el => {
              if (!el) return;
              const parent = el.closest("aside");
              if (!parent) return;
              const obs = new ResizeObserver(() => {
                el.style.opacity = parent.offsetWidth > 100 ? "1" : "0";
              });
              obs.observe(parent);
            }}>
            Logout
          </span>
        </button>
      </div>
    </aside>
  );
}
