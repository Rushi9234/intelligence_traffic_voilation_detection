"use client";
import { useEffect, useRef } from "react";
import { useStore } from "@/store";

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const { setLiveDetection, addAlert } = useStore();

  useEffect(() => {
    const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

    const connect = () => {
      const ws = new WebSocket(`${WS_URL}/ws/detections`);
      wsRef.current = ws;

      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);

          if (msg.type === "violation") {
            const d = msg.data;
            const vtype = (d.violation_type || "").replace(/_/g, " ").toUpperCase();
            const plate = d.plate || "Unknown plate";
            const fine = d.fine_amount ? ` · ₹${Number(d.fine_amount).toLocaleString("en-IN")}` : "";
            const owner = d.owner_name && d.owner_name !== "Unknown / Not Registered"
              ? ` · ${d.owner_name}` : "";

            addAlert(
              `${vtype} — ${plate}${owner}${fine}`,
              "high",
              d
            );
          } else if (msg.type === "ping") {
            // heartbeat — ignore
          } else {
            setLiveDetection(msg);
          }
        } catch { /* ignore parse errors */ }
      };

      ws.onclose = () => setTimeout(connect, 3000);
    };

    connect();
    return () => wsRef.current?.close();
  }, []);
}
