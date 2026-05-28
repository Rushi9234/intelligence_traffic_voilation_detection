"use client";
import { useState } from "react";
import { useStore } from "@/store";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import { ImageIcon, X, Download, Mail, Loader2 } from "lucide-react";

const typeColor: Record<string, { bg: string; color: string }> = {
  overspeed:       { bg: "rgba(239,68,68,0.1)",   color: "#ef4444" },
  illegal_parking: { bg: "rgba(250,255,105,0.08)", color: "#faff69" },
  signal_jumping:  { bg: "rgba(251,146,60,0.1)",  color: "#fb923c" },
  wrong_side:      { bg: "rgba(168,85,247,0.1)",  color: "#a855f7" },
  helmet:          { bg: "rgba(59,130,246,0.1)",  color: "#3b82f6" },
  triple_riding:   { bg: "rgba(236,72,153,0.1)",  color: "#ec4899" },
};

const statusStyle: Record<string, { bg: string; color: string }> = {
  pending:   { bg: "rgba(250,255,105,0.08)", color: "#faff69" },
  reviewed:  { bg: "rgba(59,130,246,0.1)",  color: "#3b82f6" },
  resolved:  { bg: "rgba(34,197,94,0.1)",   color: "#22c55e" },
  dismissed: { bg: "rgba(136,136,136,0.1)", color: "#888888" },
  paid:      { bg: "rgba(34,197,94,0.15)",  color: "#4ade80" },
  sent:      { bg: "rgba(168,85,247,0.1)",  color: "#a855f7" },
};

const statusOptions = ["pending", "reviewed", "resolved", "dismissed", "paid", "sent"] as const;

function fmtFine(amount?: number): string {
  if (!amount) return "—";
  return `Rs. ${Number(amount).toLocaleString("en-IN")}`;
}

function fmtPlate(plate?: string): string {
  if (!plate || plate === "Not Detected") return "Not Detected";
  return plate;
}

function fmtOwner(name?: string): string {
  if (!name || name === "Unknown / Not Registered" || name === "Unknown") return "Demo Owner Pending";
  return name;
}

export default function ViolationTable() {
  const { violations, setViolations } = useStore();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [challanId, setChallanId] = useState<string | null>(null);

  const handleStatusChange = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      await api.violations.updateStatus(id, status);
      setViolations(violations.map(v => v.id === id ? { ...v, status } : v));
      toast.success(`Marked as ${status}`);
    } catch {
      toast.error("Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSendNotice = async (id: string) => {
    setSendingId(id);
    try {
      const res = await api.violations.sendNotice(id) as { email: string };
      setViolations(violations.map(v => v.id === id ? { ...v, status: "sent", notification_sent: true } : v));
      toast.success(`Notice sent to ${res.email}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to send notice";
      if (msg.includes("SMTP not configured")) {
        toast.error("SMTP not configured — add SMTP settings to backend .env");
      } else if (msg.includes("No owner email")) {
        toast.error("No email on record for this vehicle owner");
      } else if (msg.includes("Backend not reachable")) {
        toast.error("Backend not reachable. Start the FastAPI server.");
      } else {
        toast.error(msg.slice(0, 120));
      }
    } finally {
      setSendingId(null);
    }
  };

  const handleChallan = async (id: string, plate?: string) => {
    setChallanId(id);
    try {
      await api.reports.downloadChallan(id, plate);
      toast.success("Challan downloaded");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate challan";
      if (msg.includes("Backend not reachable")) {
        toast.error("Backend not reachable. Start the FastAPI server.");
      } else {
        toast.error("Failed to generate challan");
      }
    } finally {
      setChallanId(null);
    }
  };

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: "1px solid #2a2a2a" }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#ffffff", letterSpacing: "0.5px" }}>
            RECENT VIOLATIONS
          </span>
          <span style={{ fontSize: 12, color: "#5a5a5a" }}>{violations.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" style={{ fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #2a2a2a" }}>
                {["Proof", "Plate", "Type", "Owner", "Fine", "Speed", "Location", "Time", "Status", "Actions"].map(h => (
                  <th key={h} className="px-4 py-3 text-left"
                    style={{ color: "#5a5a5a", fontWeight: 600, fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {violations.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-5 py-10 text-center" style={{ color: "#5a5a5a" }}>
                    No violations recorded
                  </td>
                </tr>
              )}
              {violations.slice(0, 20).map((v, i) => {
                const tc = typeColor[v.violation_type] || { bg: "rgba(136,136,136,0.1)", color: "#888888" };
                const sc = statusStyle[v.status] || statusStyle.pending;
                const plate = fmtPlate(v.plate_number);
                const owner = fmtOwner(v.owner_name);
                return (
                  <motion.tr key={v.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    style={{ borderBottom: "1px solid #1a1a1a" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#1a1a1a"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}>

                    {/* Proof image */}
                    <td className="px-4 py-3">
                      {(v.proof_image_url || v.image_url) ? (
                        <button onClick={() => setPreviewUrl(v.proof_image_url || v.image_url!)}
                          className="w-10 h-8 rounded overflow-hidden border border-border hover:border-cyan-400/40 transition-colors">
                          <img src={v.proof_image_url || v.image_url} alt="proof" className="w-full h-full object-cover" />
                        </button>
                      ) : (
                        <div className="w-10 h-8 rounded border border-border flex items-center justify-center">
                          <ImageIcon className="w-3 h-3" style={{ color: "#3a3a3a" }} />
                        </div>
                      )}
                    </td>

                    {/* Plate */}
                    <td className="px-4 py-3" style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>
                      <div style={{ color: plate === "Not Detected" ? "#5a5a5a" : "#faff69" }}>
                        {plate}
                      </div>
                      {v.is_demo_data && (
                        <div style={{ fontSize: 9, color: "#fb923c", marginTop: 1 }}>Demo mapped</div>
                      )}
                    </td>

                    {/* Type */}
                    <td className="px-4 py-3">
                      <span style={{ ...tc, padding: "2px 7px", borderRadius: 4, fontSize: 10, fontWeight: 600, whiteSpace: "nowrap" }}>
                        {v.violation_type.replace(/_/g, " ").toUpperCase()}
                      </span>
                    </td>

                    {/* Owner */}
                    <td className="px-4 py-3" style={{ maxWidth: 130 }}>
                      <div className="truncate" style={{ color: owner === "Demo Owner Pending" ? "#5a5a5a" : "#cccccc", fontSize: 11 }}>
                        {owner}
                      </div>
                      {v.owner_phone && (
                        <div className="text-[10px] truncate" style={{ color: "#5a5a5a" }}>{v.owner_phone}</div>
                      )}
                    </td>

                    {/* Fine */}
                    <td className="px-4 py-3 font-bold" style={{ color: "#faff69", whiteSpace: "nowrap" }}>
                      {fmtFine(v.fine_amount)}
                    </td>

                    {/* Speed */}
                    <td className="px-4 py-3" style={{ color: "#cccccc" }}>
                      {v.speed ? `${Number(v.speed).toFixed(0)} km/h` : "—"}
                    </td>

                    {/* Location */}
                    <td className="px-4 py-3" style={{ color: "#888888", maxWidth: 100 }}>
                      <div className="truncate">{v.location || "—"}</div>
                    </td>

                    {/* Time */}
                    <td className="px-4 py-3" style={{ color: "#5a5a5a", fontFamily: "JetBrains Mono, monospace", fontSize: 10, whiteSpace: "nowrap" }}>
                      {new Date(v.timestamp).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                    </td>

                    {/* Status dropdown */}
                    <td className="px-4 py-3">
                      <select
                        value={v.status}
                        disabled={updatingId === v.id}
                        onChange={e => handleStatusChange(v.id, e.target.value)}
                        style={{
                          ...sc, padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 600,
                          border: "none", outline: "none", cursor: "pointer", appearance: "none",
                        }}>
                        {statusOptions.map(s => (
                          <option key={s} value={s} style={{ background: "#1a1a1a", color: "#cccccc" }}>{s}</option>
                        ))}
                      </select>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleChallan(v.id, v.plate_number)}
                          disabled={challanId === v.id}
                          title="Download Challan"
                          className="p-1.5 rounded-md transition-colors hover:bg-cyan-400/10"
                          style={{ color: "#22d3ee" }}>
                          {challanId === v.id
                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            : <Download className="w-3.5 h-3.5" />
                          }
                        </button>
                        <button
                          onClick={() => handleSendNotice(v.id)}
                          disabled={sendingId === v.id || v.notification_sent}
                          title={v.notification_sent ? "Notice already sent" : "Send Email Notice"}
                          className="p-1.5 rounded-md transition-colors hover:bg-purple-400/10 disabled:opacity-40"
                          style={{ color: v.notification_sent ? "#888" : "#a855f7" }}>
                          {sendingId === v.id
                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            : <Mail className="w-3.5 h-3.5" />
                          }
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Proof image modal */}
      <AnimatePresence>
        {previewUrl && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.85)" }}
            onClick={() => setPreviewUrl(null)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="relative max-w-2xl w-full rounded-2xl overflow-hidden border border-border"
              onClick={e => e.stopPropagation()}>
              <button onClick={() => setPreviewUrl(null)}
                className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-black/60 text-white hover:bg-black/80 transition-colors">
                <X className="w-4 h-4" />
              </button>
              <img src={previewUrl} alt="Violation evidence" className="w-full h-auto" />
              <div className="p-3 text-xs text-slate-500 text-center" style={{ background: "#0a0a0a" }}>
                Violation Evidence — Click outside to close
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
