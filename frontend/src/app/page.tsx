"use client";
export const dynamic = "force-dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import { Shield, Zap, Eye, BarChart3, Bell, Camera, ChevronRight, Activity, ArrowRight } from "lucide-react";

const features = [
  { icon: Eye,      title: "Realtime Detection",   desc: "YOLOv8-powered vehicle detection on Indian roads — cars, bikes, autos, trucks, buses." },
  { icon: Shield,   title: "OCR Recognition",      desc: "EasyOCR extracts Indian number plates in real-time from live CCTV feeds." },
  { icon: BarChart3,title: "Smart Analytics",      desc: "Traffic heatmaps, violation trends, and predictive AI insights across all cameras." },
  { icon: Zap,      title: "Speed Estimation",     desc: "DeepSORT tracking with per-vehicle speed calculation and overspeed violation firing." },
  { icon: Bell,     title: "Instant Alerts",       desc: "Realtime WebSocket notifications for violations, accidents, and camera failures." },
  { icon: Camera,   title: "Multi-Camera",         desc: "Monitor unlimited CCTV feeds simultaneously from one command center." },
];

const stats = [
  { value: "95.2%", label: "AI Accuracy" },
  { value: "< 50ms", label: "Inference Latency" },
  { value: "24 / 7", label: "Monitoring" },
  { value: "6+", label: "Violation Types" },
];

const pipeline = [
  "CCTV Cameras", "YOLOv8 Detection", "DeepSORT Tracking",
  "Speed Estimation", "EasyOCR", "Violation Engine", "Supabase DB", "Realtime Dashboard",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: "#0a0a0a" }}>

      {/* ── Navbar ── */}
      <nav style={{ background: "#0a0a0a", borderBottom: "1px solid #2a2a2a" }}
        className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center px-8">
        <div className="max-w-content mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: "#faff69" }}>
              <Activity className="w-4 h-4" style={{ color: "#0a0a0a" }} />
            </div>
            <span className="font-bold text-white" style={{ fontSize: 16, letterSpacing: "-0.3px" }}>
              SmartTraffic<span style={{ color: "#faff69" }}>AI</span>
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            {["Features", "Architecture", "Analytics"].map(l => (
              <a key={l} href={`#${l.toLowerCase()}`}
                className="transition-colors" style={{ fontSize: 14, fontWeight: 500, color: "#888888" }}
                onMouseEnter={e => (e.currentTarget.style.color = "#ffffff")}
                onMouseLeave={e => (e.currentTarget.style.color = "#888888")}>
                {l}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/auth/login"
              style={{ fontSize: 14, fontWeight: 500, color: "#888888" }}
              className="hover:text-white transition-colors">Sign in</Link>
            <Link href="/dashboard" className="btn-primary">
              Get Started <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="section pt-40 pb-24 px-8">
        <div className="max-w-content mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left 7 cols */}
            <div className="lg:col-span-7">
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <span className="badge-yellow mb-6 inline-flex">AI-POWERED · INDIAN ROADS · REALTIME</span>
                <h1 className="heading-xl mb-6">
                  Intelligent Traffic<br />
                  <span style={{ color: "#faff69" }}>Surveillance AI</span>
                </h1>
                <p style={{ fontSize: 18, color: "#cccccc", lineHeight: 1.6, maxWidth: 520 }} className="mb-8">
                  Government-grade smart city platform for realtime vehicle detection, violation enforcement, and traffic intelligence — built for Indian roads.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/dashboard" className="btn-primary" style={{ fontSize: 15, padding: "14px 24px", height: "auto" }}>
                    Launch Dashboard <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link href="/live" className="btn-secondary" style={{ fontSize: 15, padding: "14px 24px", height: "auto" }}>
                    <span className="dot-red animate-pulse" />
                    Live Detection
                  </Link>
                </div>
              </motion.div>
            </div>

            {/* Right 5 cols — code window */}
            <div className="lg:col-span-5">
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
                className="code-block">
                <div className="flex items-center gap-1.5 mb-4">
                  <span className="w-3 h-3 rounded-full" style={{ background: "#ef4444" }} />
                  <span className="w-3 h-3 rounded-full" style={{ background: "#faff69" }} />
                  <span className="w-3 h-3 rounded-full" style={{ background: "#22c55e" }} />
                  <span style={{ color: "#5a5a5a", fontSize: 12, marginLeft: 8 }}>detection_engine.py</span>
                </div>
                <pre style={{ color: "#cccccc", fontSize: 13, lineHeight: 1.7 }}>{`<span style="color:#888">## YOLOv8 + DeepSORT + EasyOCR</span>
engine = TrafficDetectionEngine()
engine.load()  <span style="color:#888"># loads best.pt</span>

result = engine.process_frame(frame)
<span style="color:#888"># → DetectionResult</span>
<span style="color:#888">#   vehicles: 12 detected</span>
<span style="color:#888">#   fps: 28.4</span>
<span style="color:#888">#   violations: 2 fired</span>

<span style="color:#faff69">await</span> evaluate_violations(result, frame)
<span style="color:#888"># → uploaded to Supabase</span>
<span style="color:#888"># → broadcast via WebSocket</span>`}
                </pre>
              </motion.div>
            </div>
          </div>

          {/* Stats row */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 pt-12"
            style={{ borderTop: "1px solid #2a2a2a" }}>
            {stats.map(s => (
              <div key={s.label}>
                <div className="stat-number">{s.value}</div>
                <div style={{ color: "#888888", fontSize: 14, marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="section px-8" style={{ background: "#0a0a0a" }}>
        <div className="max-w-content mx-auto">
          <div className="mb-16">
            <span className="badge mb-4 inline-flex">CAPABILITIES</span>
            <h2 className="heading-md">AI-Powered Traffic Intelligence</h2>
            <p style={{ color: "#888888", fontSize: 16, marginTop: 12, maxWidth: 480 }}>
              Every feature engineered for real-world Indian traffic conditions.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }} viewport={{ once: true }}
                className="card p-8">
                <div className="w-9 h-9 rounded-md flex items-center justify-center mb-5"
                  style={{ background: "#242424", border: "1px solid #3a3a3a" }}>
                  <f.icon className="w-4 h-4" style={{ color: "#faff69" }} />
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: "#ffffff", marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 14, color: "#888888", lineHeight: 1.6 }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Architecture ── */}
      <section id="architecture" className="section px-8" style={{ background: "#121212" }}>
        <div className="max-w-content mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="badge mb-4 inline-flex">ARCHITECTURE</span>
              <h2 className="heading-md mb-6">End-to-end AI Pipeline</h2>
              <p style={{ color: "#888888", fontSize: 16, lineHeight: 1.7 }}>
                From raw CCTV feed to violation record in under 50ms. Every component is async, containerized, and production-ready.
              </p>
              <div className="mt-8 flex flex-col gap-0">
                {pipeline.map((step, i) => (
                  <div key={step} className="flex flex-col items-start">
                    <div className="flex items-center gap-3 py-2.5">
                      <div className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold"
                        style={{ background: i === 0 || i === pipeline.length - 1 ? "#faff69" : "#242424",
                          color: i === 0 || i === pipeline.length - 1 ? "#0a0a0a" : "#888888",
                          border: "1px solid #3a3a3a", minWidth: 24 }}>
                        {i + 1}
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 500, color: "#cccccc" }}>{step}</span>
                    </div>
                    {i < pipeline.length - 1 && (
                      <div style={{ width: 1, height: 8, background: "#3a3a3a", marginLeft: 11 }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
            {/* Yellow CTA card */}
            <div className="cta-band">
              <h3 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-1px", color: "#0a0a0a", marginBottom: 16 }}>
                Ready to deploy?
              </h3>
              <p style={{ fontSize: 16, color: "#0a0a0a", opacity: 0.7, marginBottom: 32, lineHeight: 1.6 }}>
                Run the entire platform with a single command. Docker Compose handles everything.
              </p>
              <div className="code-block" style={{ background: "#0a0a0a", marginBottom: 24 }}>
                <code style={{ color: "#faff69", fontSize: 13 }}>docker-compose up --build</code>
              </div>
              <Link href="/dashboard"
                style={{ background: "#0a0a0a", color: "#faff69", fontSize: 14, fontWeight: 600,
                  padding: "12px 20px", borderRadius: 8, display: "inline-flex", alignItems: "center", gap: 6 }}>
                Launch Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="px-8 py-16" style={{ background: "#0a0a0a", borderTop: "1px solid #2a2a2a" }}>
        <div className="max-w-content mx-auto flex flex-col md:flex-row items-start justify-between gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "#faff69" }}>
                <Activity className="w-3.5 h-3.5" style={{ color: "#0a0a0a" }} />
              </div>
              <span style={{ fontWeight: 700, color: "#ffffff", fontSize: 14 }}>SmartTrafficAI</span>
            </div>
            <p style={{ fontSize: 13, color: "#5a5a5a", maxWidth: 280 }}>
              AI-powered traffic violation detection for smart cities and government traffic departments.
            </p>
          </div>
          <div className="flex gap-12">
            {[
              { label: "Platform", links: [{ name: "Dashboard", href: "/dashboard" }, { name: "Live Detection", href: "/live" }, { name: "Analytics", href: "/analytics" }] },
              { label: "Account", links: [{ name: "Sign In", href: "/auth/login" }, { name: "Register", href: "/auth/register" }] },
            ].map(col => (
              <div key={col.label}>
                <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: "1.5px", color: "#5a5a5a", textTransform: "uppercase", marginBottom: 12 }}>{col.label}</div>
                {col.links.map(l => (
                  <Link key={l.name} href={l.href}
                    style={{ display: "block", fontSize: 14, color: "#888888", marginBottom: 8 }}
                    className="hover:text-white transition-colors">{l.name}</Link>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="max-w-content mx-auto mt-12 pt-8" style={{ borderTop: "1px solid #2a2a2a" }}>
          <p style={{ fontSize: 13, color: "#5a5a5a" }}>© 2024 SmartTraffic AI. Built for Smart Cities & Government Traffic Departments.</p>
        </div>
      </footer>
    </div>
  );
}

