"use client";
export const dynamic = "force-dynamic";
import { useState, useEffect } from "react";
import AppShell from "@/components/layout/AppShell";
import { useStore } from "@/store";
import { api } from "@/lib/api";
import { Car, Search } from "lucide-react";

interface Vehicle {
  id: string;
  plate_number: string;
  vehicle_type: string;
  owner_name: string;
  owner_contact: string;
  blacklist_status: boolean;
}

export default function VehiclesPage() {
  const [search, setSearch] = useState("");
  const [vehiclesList, setVehiclesList] = useState<Vehicle[]>([]);
  const { violations, setViolations } = useStore();

  useEffect(() => {
    // Load real vehicles from Supabase API
    api.vehicles.list()
      .then(setVehiclesList)
      .catch((err) => console.error("Failed to fetch vehicles:", err));
      
    // Load violations so we can count them for each vehicle
    if (violations.length === 0) {
      api.violations.list(200)
        .then(setViolations)
        .catch(() => {});
    }
  }, []);

  const getViolationCount = (plate: string) => {
    return violations.filter(v => v.plate_number === plate).length;
  };

  const filtered = vehiclesList.filter(v =>
    v.plate_number.toLowerCase().includes(search.toLowerCase()) ||
    v.owner_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell>
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Car className="w-6 h-6 text-cyan-400" />
          <h1 className="text-2xl font-display font-bold text-white">Vehicle Database</h1>
        </div>

        <div className="flex items-center gap-2 glass border border-border rounded-xl px-4 py-2.5 max-w-sm">
          <Search className="w-4 h-4 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search plate or owner..."
            className="bg-transparent text-sm text-slate-300 placeholder-slate-600 outline-none flex-1" />
        </div>

        <div className="glass rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                {["Plate", "Type", "Owner", "Contact", "Violations", "Status"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-slate-500 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No vehicles registered in the database.
                  </td>
                </tr>
              )}
              {filtered.map(v => (
                <tr key={v.plate_number} className="border-b border-border/50 hover:bg-white/2 transition-colors">
                  <td className="px-4 py-3 font-mono text-cyan-400">{v.plate_number}</td>
                  <td className="px-4 py-3 text-slate-300 capitalize">{v.vehicle_type}</td>
                  <td className="px-4 py-3 text-slate-300">{v.owner_name}</td>
                  <td className="px-4 py-3 text-slate-400">{v.owner_contact}</td>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${getViolationCount(v.plate_number) > 5 ? "text-red-400" : "text-amber-400"}`}>
                      {getViolationCount(v.plate_number)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${v.blacklist_status ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-green-500/10 text-green-400 border border-green-500/20"}`}>
                      {v.blacklist_status ? "Blacklisted" : "Clear"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

