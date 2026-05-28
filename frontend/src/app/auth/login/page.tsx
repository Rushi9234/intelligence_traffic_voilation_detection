"use client";
export const dynamic = "force-dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { Activity, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { toast.error(error.message); }
    else {
      const token = data.session?.access_token || "";
      localStorage.setItem("sb-token", token);
      // Also set cookie so Next.js middleware can read it
      document.cookie = `sb-token=${token}; path=/; max-age=3600; SameSite=Lax`;
      toast.success("Welcome back!");
      const params = new URLSearchParams(window.location.search);
      router.push(params.get("redirect") || "/dashboard");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#0a0a0a" }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex items-center gap-2 mb-10">
          <div className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: "#faff69" }}>
            <Activity className="w-4 h-4" style={{ color: "#0a0a0a" }} />
          </div>
          <span style={{ fontWeight: 700, color: "#ffffff", fontSize: 15, letterSpacing: "-0.3px" }}>
            SmartTraffic<span style={{ color: "#faff69" }}>AI</span>
          </span>
        </div>

        <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-1px", color: "#ffffff", marginBottom: 6 }}>Sign in</h1>
        <p style={{ fontSize: 14, color: "#888888", marginBottom: 32 }}>Access the traffic intelligence platform</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#888888", display: "block", marginBottom: 6, letterSpacing: "0.5px" }}>EMAIL</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="input" placeholder="officer@traffic.gov.in" />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#888888", display: "block", marginBottom: 6, letterSpacing: "0.5px" }}>PASSWORD</label>
            <div className="relative">
              <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required
                className="input" placeholder="••••••••" style={{ paddingRight: 40 }} />
              <button type="button" onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: "#5a5a5a", background: "none", border: "none", cursor: "pointer" }}>
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end">
            <Link href="/auth/forgot-password" style={{ fontSize: 13, color: "#faff69" }}>Forgot password?</Link>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full justify-center" style={{ height: 44, fontSize: 14 }}>
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "#5a5a5a", marginTop: 24 }}>
          No account?{" "}
          <Link href="/auth/register" style={{ color: "#faff69" }}>Register authority</Link>
        </p>
      </motion.div>
    </div>
  );
}

