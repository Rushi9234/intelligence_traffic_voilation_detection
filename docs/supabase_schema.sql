-- ============================================================
-- Smart Traffic AI — Supabase PostgreSQL Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Users (mirrors auth.users with extra profile data) ──────
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  role        TEXT NOT NULL DEFAULT 'operator'
                CHECK (role IN ('super_admin','traffic_authority','operator','analyst')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Vehicles ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.vehicles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plate_number    TEXT UNIQUE NOT NULL,
  vehicle_type    TEXT,
  owner_name      TEXT,
  owner_contact   TEXT,
  blacklist_status BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON public.vehicles(plate_number);

-- ── Cameras ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.cameras (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  camera_name  TEXT NOT NULL,
  stream_url   TEXT NOT NULL,
  status       TEXT DEFAULT 'offline' CHECK (status IN ('online','offline','maintenance')),
  location     TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Violations ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.violations (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id     UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  camera_id      UUID REFERENCES public.cameras(id) ON DELETE SET NULL,
  violation_type TEXT NOT NULL
                   CHECK (violation_type IN ('overspeed','illegal_parking','signal_jumping','wrong_side','helmet','triple_riding')),
  speed          NUMERIC(6,2),
  image_url      TEXT,
  location       TEXT,
  plate_number   TEXT,
  status         TEXT DEFAULT 'pending' CHECK (status IN ('pending','reviewed','resolved','dismissed')),
  timestamp      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_violations_timestamp ON public.violations(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_violations_plate     ON public.violations(plate_number);
CREATE INDEX IF NOT EXISTS idx_violations_type      ON public.violations(violation_type);

-- ── Notifications ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.notifications (
  id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message   TEXT NOT NULL,
  priority  TEXT DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  sent_at   TIMESTAMPTZ DEFAULT NOW(),
  read      BOOLEAN DEFAULT FALSE
);

-- ── Analytics (daily aggregates) ─────────────────────────────
CREATE TABLE IF NOT EXISTS public.analytics (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  traffic_count   INTEGER DEFAULT 0,
  violation_count INTEGER DEFAULT 0,
  avg_speed       NUMERIC(6,2) DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE public.users       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.violations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cameras     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics   ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read everything
CREATE POLICY "auth_read_users"       ON public.users       FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_read_vehicles"    ON public.vehicles    FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_read_violations"  ON public.violations  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_read_cameras"     ON public.cameras     FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_read_notifs"      ON public.notifications FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_read_analytics"   ON public.analytics   FOR SELECT USING (auth.role() = 'authenticated');

-- Service role can write everything (backend uses service role key)
CREATE POLICY "service_write_violations" ON public.violations FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "service_write_cameras"    ON public.cameras    FOR ALL   USING (TRUE);
CREATE POLICY "service_write_analytics"  ON public.analytics  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "service_write_notifs"     ON public.notifications FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "service_write_vehicles"   ON public.vehicles    FOR ALL   USING (TRUE);
CREATE POLICY "service_write_violations_update" ON public.violations FOR UPDATE USING (TRUE);

-- ============================================================
-- Supabase Storage Buckets
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('violations', 'violations', true)
ON CONFLICT DO NOTHING;

-- Allow authenticated uploads
CREATE POLICY "auth_upload_violations"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'violations' AND auth.role() = 'authenticated');

-- Public read
CREATE POLICY "public_read_violations"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'violations');

-- ============================================================
-- Realtime — enable for live dashboard updates
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.violations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.analytics;
