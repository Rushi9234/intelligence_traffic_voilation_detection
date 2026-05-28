import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "SmartTraffic AI — Intelligent Traffic Surveillance Platform",
  description: "AI-powered smart city traffic violation detection and monitoring system",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-canvas text-slate-200 antialiased">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#0d1526",
              color: "#e2e8f0",
              border: "1px solid #1e2d45",
            },
          }}
        />
      </body>
    </html>
  );
}
