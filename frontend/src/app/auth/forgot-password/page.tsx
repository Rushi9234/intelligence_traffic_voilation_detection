"use client";
export const dynamic = "force-dynamic";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { Activity } from "lucide-react";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/login`,
    });
    if (error) toast.error(error.message);
    else setSent(true);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-canvas bg-grid flex items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl p-8 w-full max-w-md border border-border">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-white">SmartTraffic<span className="text-cyan-400">AI</span></span>
        </div>
        {sent ? (
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center mx-auto mb-4">
              <span className="text-green-400 text-xl">✓</span>
            </div>
            <h2 className="text-white font-semibold mb-2">Reset link sent</h2>
            <p className="text-sm text-slate-400 mb-6">Check your email for the password reset link.</p>
            <Link href="/auth/login" className="text-cyan-400 text-sm hover:text-cyan-300">Back to login</Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-display font-bold text-white mb-1">Reset Password</h1>
            <p className="text-sm text-slate-400 mb-8">Enter your email to receive a reset link</p>
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400/60 transition-colors"
                  placeholder="officer@traffic.gov.in" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold text-sm hover:shadow-glow transition-all disabled:opacity-50">
                {loading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
            <p className="text-center text-xs text-slate-500 mt-6">
              <Link href="/auth/login" className="text-cyan-400 hover:text-cyan-300">Back to login</Link>
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}

