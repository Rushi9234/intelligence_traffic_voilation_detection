const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function apiFetch(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("sb-token") : null;
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Backend not reachable. Please start the FastAPI server on port 8000.");
  }
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function downloadBlob(url: string, filename: string): Promise<void> {
  const token = typeof window !== "undefined" ? localStorage.getItem("sb-token") : null;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error("Backend not reachable. Please start the FastAPI server on port 8000.");
  }
  if (!res.ok) {
    const text = await res.text().catch(() => `HTTP ${res.status}`);
    throw new Error(text || `Request failed with status ${res.status}`);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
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
      const token = typeof window !== "undefined" ? localStorage.getItem("sb-token") : null;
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
            try { resolve(JSON.parse(xhr.responseText)); }
            catch { reject(new Error("Invalid response from server")); }
          } else {
            reject(new Error(xhr.responseText || `Server error ${xhr.status}`));
          }
        };
        xhr.onerror = () => reject(new Error("Backend not reachable. Please start the FastAPI server on port 8000."));
        xhr.send(formData);
      });
    },
  },
  reports: {
    downloadPdf: () =>
      downloadBlob(`${API}/api/reports/violations/pdf`, "violations_report.pdf"),
    downloadChallan: (id: string, plate?: string) =>
      downloadBlob(`${API}/api/reports/violations/${id}/challan`, `challan_${plate || id}.pdf`),
  },
};
