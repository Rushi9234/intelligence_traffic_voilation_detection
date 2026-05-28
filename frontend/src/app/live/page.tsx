"use client";
export const dynamic = "force-dynamic";
import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import { useStore } from "@/store";
import { useWebSocket } from "@/hooks/useWebSocket";
import { motion } from "framer-motion";
import { Radio, Maximize2, Pause, Play } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function LiveDetectionPage() {
  const { liveDetection } = useStore();
  const [paused, setPaused] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useWebSocket();

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <h1 className="text-2xl font-display font-bold text-white">Live Detection</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Demo source badge */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md text-xs"
              style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#5a5a5a" }}>
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
              Current source: Demo CCTV — <span className="font-mono ml-1">traffic.mp4</span>
            </div>
            <button onClick={() => setPaused(p => !p)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg glass border border-border text-sm text-slate-300 hover:text-white transition-colors">
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {paused ? "Resume" : "Pause"}
            </button>
            <button onClick={toggleFullscreen}
              className="p-2 rounded-lg glass border border-border text-slate-400 hover:text-white transition-colors">
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* MJPEG Feed */}
          <div ref={containerRef} className="lg:col-span-2 glass rounded-2xl border border-border overflow-hidden relative scan-line">
            <div className="absolute top-3 left-3 z-10 flex items-center gap-2 px-2 py-1 rounded-lg bg-black/60 backdrop-blur-sm">
              <Radio className="w-3 h-3 text-red-400" />
              <span className="text-[10px] text-red-400 font-medium">LIVE</span>
            </div>
            <div className="absolute top-3 right-3 z-10 px-2 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-[10px] text-cyan-400 font-mono">
              {liveDetection?.fps?.toFixed(1) ?? "0.0"} FPS
            </div>
            {!paused ? (
              <img
                src={`${API_URL}/api/detect/live-feed`}
                alt="Live CCTV Feed"
                className="w-full h-auto min-h-[400px] object-cover"
                style={{ imageRendering: "auto" }}
              />
            ) : (
              <div className="w-full min-h-[400px] flex items-center justify-center bg-surface">
                <div className="text-center">
                  <Pause className="w-12 h-12 text-slate-600 mx-auto mb-2" />
                  <p className="text-slate-500 text-sm">Feed paused</p>
                </div>
              </div>
            )}
          </div>

          {/* Detection Panel */}
          <div className="space-y-4">
            <div className="glass rounded-2xl border border-border p-4">
              <h3 className="text-sm font-semibold text-white mb-3">Active Detections</h3>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {liveDetection?.vehicles.length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-4">No vehicles detected</p>
                )}
                {liveDetection?.vehicles.map(v => (
                  <motion.div key={v.track_id} layout
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-surface border border-border">
                    <div className="w-8 h-8 rounded-lg bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-xs font-bold text-cyan-400">
                      #{v.track_id}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-white capitalize">{v.class_name}</div>
                      {v.plate_number && <div className="text-[10px] font-mono text-cyan-400">{v.plate_number}</div>}
                    </div>
                    {v.speed_kmh && (
                      <span className={`text-xs font-bold ${v.speed_kmh > 60 ? "text-red-400" : "text-green-400"}`}>
                        {v.speed_kmh.toFixed(0)} km/h
                      </span>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* OCR Panel */}
            <div className="glass rounded-2xl border border-cyan-400/20 p-4">
              <h3 className="text-sm font-semibold text-white mb-3">OCR Recognition</h3>
              <div className="space-y-2">
                {liveDetection?.vehicles.filter(v => v.plate_number).slice(0, 5).map(v => (
                  <div key={v.track_id} className="flex items-center justify-between p-2 rounded-lg bg-surface border border-border">
                    <span className="font-mono text-sm text-cyan-400">{v.plate_number}</span>
                    <span className="text-[10px] text-slate-500">
                      {((v.plate_confidence || 0) * 100).toFixed(0)}% conf
                    </span>
                  </div>
                ))}
                {!liveDetection?.vehicles.some(v => v.plate_number) && (
                  <p className="text-xs text-slate-600 text-center py-3">Scanning for plates...</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

