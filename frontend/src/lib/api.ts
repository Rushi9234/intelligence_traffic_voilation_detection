const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function apiFetch(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("sb-token") : null;
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  violations: {
    list: (limit = 50) => apiFetch(`/api/violations?limit=${limit}`),
    create: (data: unknown) => apiFetch("/api/violations", { method: "POST", body: JSON.stringify(data) }),
    get: (id: string) => apiFetch(`/api/violations/${id}`),
    updateStatus: (id: string, status: string) =>
      apiFetch(`/api/violations/${id}/status?status=${status}`, { method: "PATCH" }),
    sendNotice: (id: string) =>
      apiFetch(`/api/violations/${id}/send-notice`, { method: "POST" }),
  },
  cameras: {
    list: () => apiFetch("/api/cameras"),
    create: (data: unknown) => apiFetch("/api/cameras", { method: "POST", body: JSON.stringify(data) }),
    updateStatus: (id: string, status: string) =>
      apiFetch(`/api/cameras/${id}/status?status=${status}`, { method: "PATCH" }),
  },
  analytics: {
    get: (days = 7) => apiFetch(`/api/analytics?days=${days}`),
  },
  vehicles: {
    list: () => apiFetch("/api/vehicles"),
  },
  settings: {
    get: () => apiFetch("/api/settings"),
    update: (data: { speed_limit_kmh?: number; confidence_threshold?: number; email_alerts?: boolean }) =>
      apiFetch("/api/settings", { method: "PATCH", body: JSON.stringify(data) }),
  },
  detect: {
    uploadVideo: async (file: File, onProgress?: (pct: number) => void): Promise<unknown> => {
      const token = localStorage.getItem("sb-token");
      const formData = new FormData();
      formData.append("file", file);

      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${API}/api/detect/video`);
        if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && onProgress) {
            onProgress(Math.round((e.loaded / e.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            reject(new Error(xhr.responseText));
          }
        };
        xhr.onerror = () => reject(new Error("Network error"));
        xhr.send(formData);
      });
    },
  },
  reports: {
    downloadPdf: async () => {
      const token = localStorage.getItem("sb-token");
      const res = await fetch(`${API}/api/reports/violations/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "violations_report.pdf"; a.click();
    },
    downloadChallan: async (id: string, plate?: string) => {
      const token = localStorage.getItem("sb-token");
      const res = await fetch(`${API}/api/reports/violations/${id}/challan`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `challan_${plate || id}.pdf`;
      a.click();
    },
  },
};
