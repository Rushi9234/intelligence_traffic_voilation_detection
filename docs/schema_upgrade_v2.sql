-- ============================================================
-- Smart Traffic AI — Schema Upgrade v2
-- Run this in Supabase SQL Editor AFTER the base schema
-- ============================================================

-- ── 1. vehicle_owners table ──────────────────────────────────
CREATE TABLE IF NOT EXISTS public.vehicle_owners (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plate_number  TEXT UNIQUE NOT NULL,
  owner_name    TEXT NOT NULL,
  phone         TEXT,
  email         TEXT,
  address       TEXT,
  vehicle_type  TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_owners_plate ON public.vehicle_owners(plate_number);

-- ── 2. fine_rules table ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.fine_rules (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  violation_type TEXT UNIQUE NOT NULL,
  fine_amount    NUMERIC(10,2) NOT NULL,
  description    TEXT
);

-- ── 3. Extend violations table ───────────────────────────────
ALTER TABLE public.violations
  ADD COLUMN IF NOT EXISTS owner_name         TEXT,
  ADD COLUMN IF NOT EXISTS owner_email        TEXT,
  ADD COLUMN IF NOT EXISTS owner_phone        TEXT,
  ADD COLUMN IF NOT EXISTS vehicle_type       TEXT,
  ADD COLUMN IF NOT EXISTS fine_amount        NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS proof_image_url    TEXT,
  ADD COLUMN IF NOT EXISTS output_video_url   TEXT,
  ADD COLUMN IF NOT EXISTS notification_sent  BOOLEAN DEFAULT FALSE;

-- Update status check to include 'paid' and 'sent'
ALTER TABLE public.violations
  DROP CONSTRAINT IF EXISTS violations_status_check;
ALTER TABLE public.violations
  ADD CONSTRAINT violations_status_check
  CHECK (status IN ('pending','reviewed','resolved','dismissed','paid','sent'));

-- ── 4. RLS for new tables ────────────────────────────────────
ALTER TABLE public.vehicle_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fine_rules     ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth_read_owners"     ON public.vehicle_owners FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "auth_read_fine_rules" ON public.fine_rules     FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "service_write_owners" ON public.vehicle_owners FOR ALL USING (TRUE);
CREATE POLICY "service_write_fines"  ON public.fine_rules     FOR ALL USING (TRUE);

-- ── 5. Seed fine_rules ───────────────────────────────────────
INSERT INTO public.fine_rules (violation_type, fine_amount, description) VALUES
  ('overspeed',       2000, 'Exceeding speed limit'),
  ('illegal_parking',  500, 'Parking in no-parking zone'),
  ('helmet',          1000, 'Riding without helmet'),
  ('signal_jumping',  5000, 'Jumping red light signal'),
  ('wrong_side',      2000, 'Driving on wrong side of road'),
  ('triple_riding',   1000, 'Three persons on two-wheeler')
ON CONFLICT (violation_type) DO NOTHING;

-- ── 6. Seed vehicle_owners (demo data) ───────────────────────
INSERT INTO public.vehicle_owners (plate_number, owner_name, phone, email, address, vehicle_type) VALUES
  ('MH12AB1234', 'Rahul Patil',    '+91-9876543210', 'rahul.patil@example.com',   'Flat 4B, Shivaji Nagar, Pune 411005',       'motorcycle'),
  ('MH14CD5678', 'Priya Sharma',   '+91-9823456789', 'priya.sharma@example.com',  '12, MG Road, Deccan, Pune 411004',          'car'),
  ('MH12XY9999', 'Amit Jadhav',    '+91-9765432109', 'amit.jadhav@example.com',   'Plot 7, MIDC, Hadapsar, Pune 411028',       'truck'),
  ('MH04EF3456', 'Sneha Kulkarni', '+91-9654321098', 'sneha.k@example.com',       '23, Baner Road, Baner, Pune 411045',        'car'),
  ('MH20GH7890', 'Vikram Desai',   '+91-9543210987', 'vikram.desai@example.com',  'House 9, Kothrud, Pune 411038',             'motorcycle'),
  ('MH11IJ2345', 'Anita Joshi',    '+91-9432109876', 'anita.joshi@example.com',   '56, Aundh Road, Aundh, Pune 411007',        'car'),
  ('MH15KL6789', 'Suresh Nair',    '+91-9321098765', 'suresh.nair@example.com',   'Flat 2A, Wakad, Pune 411057',               'bus'),
  ('MH09MN0123', 'Deepa Reddy',    '+91-9210987654', 'deepa.reddy@example.com',   '78, Koregaon Park, Pune 411001',            'car'),
  ('MH06OP4567', 'Ravi Kumar',     '+91-9109876543', 'ravi.kumar@example.com',    'Shop 3, Chinchwad, Pune 411033',            'auto_rickshaw'),
  ('MH18QR8901', 'Meena Singh',    '+91-9098765432', 'meena.singh@example.com',   '34, Viman Nagar, Pune 411014',              'car')
ON CONFLICT (plate_number) DO NOTHING;

-- ── 7. Storage bucket for processed videos ───────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('processed-videos', 'processed-videos', true)
ON CONFLICT DO NOTHING;

CREATE POLICY "public_read_videos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'processed-videos');

CREATE POLICY "service_upload_videos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'processed-videos');
