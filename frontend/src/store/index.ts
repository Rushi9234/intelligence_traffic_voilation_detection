import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import type { AppUser, Violation, Camera, AnalyticsData, DetectionResult } from "@/types";

interface Alert {
  id: string;
  message: string;
  priority: "low" | "medium" | "high";
  timestamp: string;
  data?: Record<string, unknown>;
}

interface AppState {
  user: AppUser | null;
  violations: Violation[];
  cameras: Camera[];
  analytics: AnalyticsData[];
  liveDetection: DetectionResult | null;
  alerts: Alert[];
  setUser: (u: AppUser | null) => void;
  setViolations: (v: Violation[]) => void;
  setCameras: (c: Camera[]) => void;
  setAnalytics: (a: AnalyticsData[]) => void;
  setLiveDetection: (d: DetectionResult) => void;
  addAlert: (msg: string, priority?: "low" | "medium" | "high", data?: Record<string, unknown>) => void;
  logout: () => Promise<void>;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  violations: [],
  cameras: [],
  analytics: [],
  liveDetection: null,
  alerts: [],
  setUser: (user) => set({ user }),
  setViolations: (violations) => set({ violations }),
  setCameras: (cameras) => set({ cameras }),
  setAnalytics: (analytics) => set({ analytics }),
  setLiveDetection: (liveDetection) => set({ liveDetection }),
  addAlert: (message, priority = "medium", data) =>
    set((s) => ({
      alerts: [
        { id: crypto.randomUUID(), message, priority, timestamp: new Date().toISOString(), data },
        ...s.alerts.slice(0, 49),
      ],
    })),
  logout: async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("sb-token");
    document.cookie = "sb-token=; path=/; max-age=0";
    set({ user: null });
  },
}));
