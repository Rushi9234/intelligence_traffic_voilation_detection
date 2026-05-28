"use client";
export const dynamic = "force-dynamic";
import { useState, useRef, useCallback } from "react";
import AppShell from "@/components/layout/AppShell";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, FileVideo, CheckCircle, AlertTriangle,
  Download, Eye, X, Loader2, Car, Gauge
} from "lucide-react";
import toast from "react-hot-toast";
import type { VideoProcessResult, Violation } from "@/types";

const typeColor: Record<string, string> = {
  overspeed: "#ef4444",
  illegal_parking: "#faff69",
  signal_jumping: "#fb923c",
  wrong_side: "#a855f7",
  helmet: "#3b82f6",
  triple_riding: "#ec4899",
};

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<VideoProcessResult | null>(null);
  const [previewViolation, setPreviewViolation] = useState<Violation | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  }, []);

  const handleProcess = async () => {
    if (!file) return;
    setUploading(true);
    setUploadPct(0);
    setResult(null);

    try {
      setProcessing(true);
      const res = await api.detect.uploadVideo(file, (pct) => {
        setUploadPct(pct);
        if (pct === 100) setUploading(false);
      }) as VideoProcessResult;
      setResult(res);
      toast.success(`Processing complete — ${res.total_violations} violations detected`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Processing failed");
    } finally {
      setUploading(false);
      setProcessing(false);
    }
  };

  const formatBytes = (b: number) =>
    b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${(b / 1024).toFixed(0)} KB`;

  return (
    <AppShell>
      <div className="p-6 space-y-6 max-w-5xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <FileVideo className="w-6 h-6 text-cyan-400" />
          <h1 className="text-2xl font-bold text-white">Video Upload Detection</h1>
        </div>
        <p className="text-sm text-slate-500">
          Upload a traffic video to run AI detection offline. Violations are automatically detected,
          proof images captured, and records saved to the database.
        </p>

        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className="rounded-2xl border-2 border-dashed cursor-pointer transition-all p-10 text-center"
          style={{
            borderColor: dragOver ? "#22d3ee" : file ? "#faff69" : "#3a3a3a",
            background: dragOver ? "rgba(34,211,238,0.05)" : file ? "rgba(250,255,105,0.04)" : "#1a1a1a",
          }}>
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/avi,video/mov,video/mkv,video/webm"
            className="hidden"
            onChange={e => e.target.files?.[0] && setFile(e.target.files[0])}
          />
          {file ? (
            <div className="space-y-2">
              <CheckCircle className="w-10 h-10 text-yellow-300 mx-auto" />
              <p className="text-white font-semibold">{file.name}</p>
              <p className="text-slate-500 text-sm">{formatBytes(file.size)}</p>
              <button
                onClick={e => { e.stopPropagation(); setFile(null); setResult(null); }}
                className="text-xs text-slate-500 hover:text-red-400 transition-colors flex items-center gap-1 mx-auto">
                <X className="w-3 h-3" /> Remove
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <Upload className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-slate-400 font-medium">Drop video here or click to browse</p>
              <p className="text-slate-600 text-xs">Supports MP4, AVI, MOV, MKV, WebM</p>
            </div>
          )}
        </div>

        {/* Process button */}
        {file && !result && (
          <button
            onClick={handleProcess}
            disabled={processing}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all disabled:opacity-50"
            style={{ background: "#faff69", color: "#0a0a0a" }}>
            {processing
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
              : <><FileVideo className="w-4 h-4" /> Process Video</>
            }
          </button>
        )}

        {/* Upload progress */}
        {(uploading || processing) && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>{uploading ? "Uploading..." : "Processing frames with AI..."}</span>
              {uploading && <span>{uploadPct}%</span>}
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: "#2a2a2a" }}>
              {uploading ? (
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadPct}%`, background: "#faff69" }}
                />
              ) : (
                <div className="h-full rounded-full animate-pulse" style={{ background: "#22d3ee", width: "100%" }} />
              )}
            </div>
            {processing && !uploading && (
              <p className="text-xs text-slate-500">
                Running YOLOv8 + DeepSORT + EasyOCR on every frame. This may take a few minutes for long videos...
              </p>
            )}
          </div>
        )}

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

              {/* Summary cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Frames Processed", value: result.total_frames.toLocaleString(), icon: FileVideo, color: "#22d3ee" },
                  { label: "Vehicles Detected", value: result.total_vehicles, icon: Car, color: "#faff69" },
                  { label: "Violations Found", value: result.total_violations, icon: AlertTriangle, color: "#ef4444" },
                  { label: "Status", value: "Completed", icon: CheckCircle, color: "#22c55e" },
                ].map(s => (
                  <div key={s.label} className="rounded-xl p-4 text-center"
                    style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
                    <s.icon className="w-5 h-5 mx-auto mb-2" style={{ color: s.color }} />
                    <div className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</div>
                    <div className="text-xs text-slate-500 mt-1">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Output video */}
              {result.output_video_url && (
                <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #2a2a2a" }}>
                  <div className="px-4 py-3 flex items-center justify-between"
                    style={{ background: "#1a1a1a", borderBottom: "1px solid #2a2a2a" }}>
                    <span className="text-sm font-semibold text-white">Annotated Output Video</span>
                    <a href={result.output_video_url} download
                      className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 transition-colors">
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                  </div>
                  <video
                    src={result.output_video_url}
                    controls
                    className="w-full"
                    style={{ maxHeight: 400, background: "#000" }}
                  />
                </div>
              )}

              {/* Violations table */}
              {result.violations.length > 0 && (
                <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #2a2a2a" }}>
                  <div className="px-4 py-3 flex items-center justify-between"
                    style={{ background: "#1a1a1a", borderBottom: "1px solid #2a2a2a" }}>
                    <span className="text-sm font-semibold text-white">
                      Detected Violations ({result.violations.length})
                    </span>
                    <button onClick={api.reports.downloadPdf}
                      className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 transition-colors">
                      <Download className="w-3.5 h-3.5" /> Export PDF
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ borderBottom: "1px solid #2a2a2a" }}>
                          {["Proof", "Type", "Plate", "Owner", "Vehicle", "Speed", "Fine"].map(h => (
                            <th key={h} className="px-4 py-3 text-left"
                              style={{ color: "#5a5a5a", fontWeight: 600, fontSize: 10, letterSpacing: "1px", textTransform: "uppercase" }}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.violations.map((v, i) => (
                          <tr key={i} style={{ borderBottom: "1px solid #1a1a1a" }}
                            onMouseEnter={e => (e.currentTarget.style.background = "#1a1a1a")}
                            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                            <td className="px-4 py-3">
                              {v.proof_image_url ? (
                                <button onClick={() => setPreviewViolation(v)}
                                  className="w-10 h-8 rounded overflow-hidden border border-border hover:border-cyan-400/40 transition-colors">
                                  <img src={v.proof_image_url} alt="proof" className="w-full h-full object-cover" />
                                </button>
                              ) : <span className="text-slate-600">—</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold"
                                style={{
                                  background: `${typeColor[v.violation_type] || "#888"}22`,
                                  color: typeColor[v.violation_type] || "#888"
                                }}>
                                {v.violation_type?.replace(/_/g, " ").toUpperCase()}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono" style={{ color: "#faff69" }}>
                              {v.plate_number || "—"}
                            </td>
                            <td className="px-4 py-3 text-slate-300">{v.owner_name || "Unknown"}</td>
                            <td className="px-4 py-3 text-slate-400 capitalize">{v.vehicle_type || "—"}</td>
                            <td className="px-4 py-3 text-slate-300">
                              {v.speed ? `${(v.speed as number).toFixed(0)} km/h` : "—"}
                            </td>
                            <td className="px-4 py-3 font-bold" style={{ color: "#faff69" }}>
                              {v.fine_amount ? `₹${(v.fine_amount as number).toLocaleString()}` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {result.violations.length === 0 && (
                <div className="rounded-2xl p-8 text-center" style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}>
                  <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
                  <p className="text-white font-semibold">No violations detected</p>
                  <p className="text-slate-500 text-sm mt-1">All vehicles in this video were compliant.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Proof image modal */}
      <AnimatePresence>
        {previewViolation && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.9)" }}
            onClick={() => setPreviewViolation(null)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="relative max-w-lg w-full rounded-2xl overflow-hidden"
              style={{ border: "1px solid #2a2a2a" }}
              onClick={e => e.stopPropagation()}>
              <button onClick={() => setPreviewViolation(null)}
                className="absolute top-3 right-3 z-10 p-1.5 rounded-lg text-white"
                style={{ background: "rgba(0,0,0,0.6)" }}>
                <X className="w-4 h-4" />
              </button>
              {previewViolation.proof_image_url && (
                <img src={previewViolation.proof_image_url} alt="Proof" className="w-full h-auto" />
              )}
              <div className="p-4 space-y-1" style={{ background: "#0a0a0a" }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold"
                    style={{ color: typeColor[previewViolation.violation_type] || "#888" }}>
                    {previewViolation.violation_type?.replace(/_/g, " ").toUpperCase()}
                  </span>
                  {previewViolation.fine_amount && (
                    <span className="text-sm font-bold" style={{ color: "#faff69" }}>
                      ₹{(previewViolation.fine_amount as number).toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  Plate: <span className="font-mono text-cyan-400">{previewViolation.plate_number || "N/A"}</span>
                  {" · "}Owner: {previewViolation.owner_name || "Unknown"}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
