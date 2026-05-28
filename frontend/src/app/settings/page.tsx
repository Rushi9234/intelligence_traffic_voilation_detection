"use client";
export const dynamic = "force-dynamic";
import { useState, useEffect } from "react";
import AppShell from "@/components/layout/AppShell";
import { Settings, Sliders, Bell, Save } from "lucide-react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const [speedLimit, setSpeedLimit] = useState(60);
  const [confidence, setConfidence] = useState(50);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.settings.get()
      .then((s: { speed_limit_kmh: number; confidence_threshold: number; email_alerts: boolean }) => {
        setSpeedLimit(s.speed_limit_kmh);
        setConfidence(Math.round(s.confidence_threshold * 100));
        setEmailAlerts(s.email_alerts);
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.settings.update({
        speed_limit_kmh: speedLimit,
        confidence_threshold: confidence / 100,
        email_alerts: emailAlerts,
      });
      toast.success("Settings saved successfully");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="p-6 space-y-6 max-w-2xl">
        <div className="flex items-center gap-3">
          <Settings className="w-6 h-6 text-cyan-400" />
          <h1 className="text-2xl font-display font-bold text-white">Settings</h1>
        </div>

        {/* AI Settings */}
        <div className="glass rounded-2xl border border-border p-5 space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">AI Configuration</h2>
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-2">
              <span>Speed Limit (km/h)</span>
              <span className="text-cyan-400 font-bold">{speedLimit} km/h</span>
            </div>
            <input type="range" min={20} max={120} value={speedLimit}
              onChange={e => setSpeedLimit(+e.target.value)}
              className="w-full accent-cyan-400" />
            <div className="flex justify-between text-[10px] text-slate-600 mt-1">
              <span>20 km/h</span><span>120 km/h</span>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-2">
              <span>Detection Confidence Threshold</span>
              <span className="text-cyan-400 font-bold">{confidence}%</span>
            </div>
            <input type="range" min={10} max={95} value={confidence}
              onChange={e => setConfidence(+e.target.value)}
              className="w-full accent-cyan-400" />
            <div className="flex justify-between text-[10px] text-slate-600 mt-1">
              <span>10% (more detections)</span><span>95% (fewer, precise)</span>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="glass rounded-2xl border border-border p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Bell className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Notifications</h2>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm text-slate-300">Email Alerts</span>
              <p className="text-xs text-slate-500 mt-0.5">Receive email for each new violation</p>
            </div>
            <button onClick={() => setEmailAlerts(p => !p)}
              className={`w-10 h-5 rounded-full transition-colors relative ${emailAlerts ? "bg-cyan-500" : "bg-slate-700"}`}>
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${emailAlerts ? "translate-x-5" : "translate-x-0.5"}`} />
            </button>
          </div>
        </div>

        <button onClick={handleSave} disabled={loading}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 text-black font-semibold text-sm hover:bg-cyan-400 transition-colors disabled:opacity-50">
          <Save className="w-4 h-4" />
          {loading ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </AppShell>
  );
}
