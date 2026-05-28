"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import { useStore } from "@/store";
import { api } from "@/lib/api";
import { Camera, Plus, Wifi, WifiOff } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

export default function CamerasPage() {
  const { cameras, setCameras } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ camera_name: "", stream_url: "", location: "" });

  useEffect(() => {
    api.cameras.list().then(setCameras).catch(() => {});
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.cameras.create(form);
      toast.success("Camera added");
      setShowAdd(false);
      api.cameras.list().then(setCameras);
    } catch {
      toast.error("Failed to add camera");
    }
  };

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Camera className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-display font-bold text-white">Cameras</h1>
          </div>
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-black font-semibold text-sm hover:bg-cyan-400 transition-colors">
            <Plus className="w-4 h-4" /> Add Camera
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cameras.map((cam, i) => (
            <motion.div key={cam.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="glass rounded-2xl border border-border p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                  <Camera className="w-5 h-5 text-cyan-400" />
                </div>
                <div className="flex items-center gap-1.5">
                  {cam.status === "online"
                    ? <><Wifi className="w-3.5 h-3.5 text-green-400" /><span className="text-xs text-green-400">Online</span></>
                    : <><WifiOff className="w-3.5 h-3.5 text-red-400" /><span className="text-xs text-red-400">Offline</span></>
                  }
                </div>
              </div>
              <h3 className="font-semibold text-white text-sm">{cam.camera_name}</h3>
              <p className="text-xs text-slate-500 mt-1">{cam.location}</p>
              <p className="text-[10px] font-mono text-slate-600 mt-2 truncate">{cam.stream_url}</p>
            </motion.div>
          ))}
          {cameras.length === 0 && (
            <div className="col-span-3 text-center py-16 text-slate-600">No cameras configured</div>
          )}
        </div>

        {/* Add Camera Modal */}
        {showAdd && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="glass rounded-2xl border border-border p-6 w-full max-w-md">
              <h2 className="text-lg font-semibold text-white mb-4">Add Camera</h2>
              <form onSubmit={handleAdd} className="space-y-3">
                {[
                  { label: "Camera Name", key: "camera_name", placeholder: "Junction-01" },
                  { label: "Stream URL", key: "stream_url", placeholder: "rtsp://..." },
                  { label: "Location", key: "location", placeholder: "MG Road, Bangalore" },
                ].map(f => (
                  <div key={f.key}>
                    <label className="text-xs text-slate-400 mb-1 block">{f.label}</label>
                    <input value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                      required placeholder={f.placeholder}
                      className="w-full bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400/60" />
                  </div>
                ))}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowAdd(false)}
                    className="flex-1 py-2.5 rounded-lg border border-border text-slate-400 text-sm hover:text-white transition-colors">
                    Cancel
                  </button>
                  <button type="submit"
                    className="flex-1 py-2.5 rounded-lg bg-cyan-500 text-black font-semibold text-sm hover:bg-cyan-400 transition-colors">
                    Add Camera
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

