"use client";
import { useEffect } from "react";
import Sidebar from "@/components/layout/Sidebar";
import TopNav from "@/components/layout/TopNav";
import { useStore } from "@/store";
import { supabase } from "@/lib/supabase";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { setUser } = useStore();

  useEffect(() => {
    // Load current session user into store
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) {
        setUser({
          id: u.id,
          email: u.email || "",
          name: u.user_metadata?.name || u.email?.split("@")[0] || "Officer",
          role: u.user_metadata?.role || "operator",
        });
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar />
      <TopNav />
      <main className="ml-16 pt-16 min-h-screen">
        {children}
      </main>
    </div>
  );
}
