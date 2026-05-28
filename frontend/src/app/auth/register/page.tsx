"use client";
export const dynamic = "force-dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { Activity } from "lucide-react";
import toast from "react-hot-toast";

const ROLES = ["traffic_authority", "operator", "analyst"] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "operator" });
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: form.email, password: form.password,
      options: { data: { name: form.name, role: form.role } },
    });
    if (error) toast.error(error.message);
    else { toast.success("Account created! Check your email."); router.push("/auth/login"); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#0a0a0a" }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: "#faff69" }}>
            <Activity className="w-4 h-4" style={{ color: "#0a0a0a" }} />
          </div>
          <span style={{ fontWeight: 700, color: "#ffffff", fontSize: 15 }}>SmartTraffic<span style={{ color: "#faff69" }}>AI</span></span>
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-1px", color: "#ffffff", marginBottom: 6 }}>Register Authority</h1>
        <p style={{ fontSize: 14, color: "#888888", marginBottom: 32 }}>Create your traffic authority account</p>

        <form onSubmit={handleRegister} className="space-y-4">
          {[
            { label: "FULL NAME", key: "name",     type: "text",     placeholder: "Inspector Sharma" },
            { label: "EMAIL",     key: "email",    type: "email",    placeholder: "officer@traffic.gov.in" },
            { label: "PASSWORD",  key: "password", type: "password", placeholder: "••••••••" },
          ].map(f => (
            <div key={f.key}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#888888", display: "block", marginBottom: 6, letterSpacing: "0.5px" }}>{f.label}</label>
              <input type={f.type} value={(form as any)[f.key]}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} required
                className="input" placeholder={f.placeholder} />
            </div>
          ))}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#888888", display: "block", marginBottom: 6, letterSpacing: "0.5px" }}>ROLE</label>
            <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
              className="input" style={{ cursor: "pointer" }}>
              {ROLES.map(r => <option key={r} value={r}>{r.replace("_", " ").toUpperCase()}</option>)}
            </select>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full justify-center" style={{ height: 44, fontSize: 14 }}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>
        <p style={{ textAlign: "center", fontSize: 13, color: "#5a5a5a", marginTop: 24 }}>
          Already registered? <Link href="/auth/login" style={{ color: "#faff69" }}>Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}

