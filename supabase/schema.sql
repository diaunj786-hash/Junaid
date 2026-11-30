-- PTCL KnockTrace: Database Schema, Indexes, RLS Policies and Functions
-- Designed for Supabase (PostgreSQL 15+)
-- Standardizing on Asia/Karachi display, UTC storage, and UUID primary keys

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. ENUMS
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('salesman', 'manager', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE account_status AS ENUM ('pending', 'active', 'deactivated', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE visit_outcome AS ENUM (
    'Interested', 
    'Not interested', 
    'Already has PTCL', 
    'Come back later', 
    'No answer'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE trust_level AS ENUM ('Green', 'Amber', 'Red');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE review_action_type AS ENUM (
    'approved', 
    'rejected', 
    'explanation_requested', 
    'false_alarm', 
    'confirmed_fraud'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE application_status AS ENUM (
    'Draft', 
    'Submitted', 
    'Received', 
    'Forwarded', 
    'Installed', 
    'Rejected', 
    'Correction Requested'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 3. TEAMS & ZONES
CREATE TABLE IF NOT EXISTS zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Islamabad',
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  radius_meters INTEGER NOT NULL DEFAULT 5000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  zone_id UUID REFERENCES zones(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. USER PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'salesman',
  status account_status NOT NULL DEFAULT 'pending',
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  deactivated_at TIMESTAMPTZ,
  deactivation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 5. SHIFTS (Clock-in / Clock-out)
CREATE TABLE IF NOT EXISTS shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  clock_in_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  clock_in_lat DOUBLE PRECISION NOT NULL,
  clock_in_lng DOUBLE PRECISION NOT NULL,
  clock_in_accuracy DOUBLE PRECISION,
  clock_out_at TIMESTAMPTZ,
  clock_out_lat DOUBLE PRECISION,
  clock_out_lng DOUBLE PRECISION,
  clock_out_accuracy DOUBLE PRECISION,
  is_active BOOLEAN NOT NULL DEFAULT true,
  distance_meters DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 6. LOCATION BREADCRUMBS
CREATE TABLE IF NOT EXISTS location_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID REFERENCES shifts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION NOT NULL,
  battery_level DOUBLE PRECISION,
  is_charging BOOLEAN DEFAULT false,
  is_mocked BOOLEAN NOT NULL DEFAULT false,
  speed DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 7. CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cnic TEXT,
  phone TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT,
  total_visits INTEGER NOT NULL DEFAULT 1,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 8. PTCL PACKAGES
CREATE TABLE IF NOT EXISTS packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  service_type TEXT NOT NULL DEFAULT 'Flash Fiber',
  speed_mbps INTEGER NOT NULL,
  price_pkr INTEGER NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 9. VISITS (With Client UUID to prevent double-submit and dHash)
CREATE TABLE IF NOT EXISTS visits (
  id UUID PRIMARY KEY, -- Client-generated UUID upfront
  reference_no TEXT UNIQUE NOT NULL,
  salesman_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  area TEXT NOT NULL,
  service_type TEXT NOT NULL DEFAULT 'Flash Fiber',
  outcome visit_outcome NOT NULL,
  notes TEXT,
  follow_up_date DATE,
  
  -- GPS & Telemetry
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION NOT NULL,
  is_mocked BOOLEAN NOT NULL DEFAULT false,
  battery_level DOUBLE PRECISION,
  
  -- Photo & dHash Verification
  photo_url TEXT,
  photo_hash TEXT NOT NULL, -- 64-bit hexadecimal dHash string
  
  -- Trust Engine outputs
  trust_score INTEGER NOT NULL DEFAULT 0, -- 0 to 100
  trust_label trust_level NOT NULL DEFAULT 'Green',
  fraud_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_hint TEXT,
  
  -- Review status
  status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected, explanation_requested
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  manager_comment TEXT,
  salesman_reply TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 10. VISIT REVIEWS & EXPLANATIONS AUDIT
CREATE TABLE IF NOT EXISTS visit_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id UUID NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  manager_id UUID NOT NULL REFERENCES profiles(id),
  action review_action_type NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 11. APPLICATIONS (Verification Form)
CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY, -- Client-generated UUID upfront
  reference_no TEXT UNIQUE NOT NULL,
  salesman_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  package_id UUID REFERENCES packages(id),
  
  -- Step 1: Customer Details
  customer_name TEXT NOT NULL,
  customer_father_name TEXT,
  customer_cnic TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  alt_phone TEXT,
  email TEXT,
  mother_maiden_name TEXT,
  installation_address TEXT NOT NULL,
  landmark TEXT,
  area TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Islamabad',
  
  -- Step 2: Documents
  cnic_front_url TEXT,
  cnic_back_url TEXT,
  utility_bill_url TEXT,
  ocr_extracted_data JSONB,
  is_ocr_confirmed BOOLEAN DEFAULT true,
  
  -- Step 3: Location
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION,
  
  -- Status
  status application_status NOT NULL DEFAULT 'Draft',
  notes TEXT,
  rejection_reason TEXT,
  correction_details TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 12. DIGITAL DIARY
CREATE TABLE IF NOT EXISTS diary_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salesman_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  bill_month TEXT NOT NULL, -- e.g. 'October 2026'
  amount_pkr INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  follow_up_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 13. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info', -- 'info', 'warning', 'action_required'
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 14. FRAUD ENGINE RULES & SETTINGS
CREATE TABLE IF NOT EXISTS fraud_rules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  weight_points INTEGER NOT NULL DEFAULT 20,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 15. AUDIT LOG (Immutable, Append-Only)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  ip_address TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Prevent UPDATE and DELETE on audit_logs
CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit log entries are immutable and cannot be updated or deleted.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_modification ON audit_logs;
CREATE TRIGGER trg_prevent_audit_log_modification
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_modification();

-- 16. INDEXES FOR HIGH-THROUGHPUT SEARCH & REALTIME
CREATE INDEX IF NOT EXISTS idx_visits_salesman ON visits(salesman_id);
CREATE INDEX IF NOT EXISTS idx_visits_team ON visits(team_id);
CREATE INDEX IF NOT EXISTS idx_visits_created ON visits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_photo_hash ON visits(photo_hash);
CREATE INDEX IF NOT EXISTS idx_location_points_shift ON location_points(shift_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_location_points_user ON location_points(user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_cnic ON customers(cnic);
CREATE INDEX IF NOT EXISTS idx_diary_salesman ON diary_entries(salesman_id, follow_up_date);
CREATE INDEX IF NOT EXISTS idx_applications_salesman ON applications(salesman_id);
CREATE INDEX IF NOT EXISTS idx_applications_team ON applications(team_id);

-- 17. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE diary_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user role
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Helper function to get current user team
CREATE OR REPLACE FUNCTION get_current_user_team()
RETURNS UUID AS $$
  SELECT team_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- PROFILES RLS
CREATE POLICY "Users can view own profile or admins see all"
ON profiles FOR SELECT USING (
  auth.uid() = id 
  OR get_current_user_role() = 'admin'
  OR (get_current_user_role() = 'manager' AND team_id = get_current_user_team())
);

CREATE POLICY "Admins can update profiles or users can update own basic info"
ON profiles FOR UPDATE USING (
  get_current_user_role() = 'admin' 
  OR (get_current_user_role() = 'manager' AND team_id = get_current_user_team())
  OR auth.uid() = id
);

-- VISITS RLS: Salesman sees only own visits; Manager sees own team; Admin sees all
CREATE POLICY "Visits select policy"
ON visits FOR SELECT USING (
  (get_current_user_role() = 'salesman' AND salesman_id = auth.uid())
  OR (get_current_user_role() = 'manager' AND team_id = get_current_user_team())
  OR get_current_user_role() = 'admin'
);

CREATE POLICY "Visits insert policy"
ON visits FOR INSERT WITH CHECK (
  auth.uid() = salesman_id
);

CREATE POLICY "Visits update policy"
ON visits FOR UPDATE USING (
  get_current_user_role() = 'admin'
  OR (get_current_user_role() = 'manager' AND team_id = get_current_user_team())
  OR (get_current_user_role() = 'salesman' AND salesman_id = auth.uid() AND status = 'explanation_requested')
);

-- LOCATION POINTS RLS
CREATE POLICY "Location points select policy"
ON location_points FOR SELECT USING (
  (get_current_user_role() = 'salesman' AND user_id = auth.uid())
  OR (get_current_user_role() = 'manager' AND team_id = get_current_user_team())
  OR get_current_user_role() = 'admin'
);

CREATE POLICY "Location points insert policy"
ON location_points FOR INSERT WITH CHECK (
  auth.uid() = user_id
);

-- APPLICATIONS RLS
CREATE POLICY "Applications select policy"
ON applications FOR SELECT USING (
  (get_current_user_role() = 'salesman' AND salesman_id = auth.uid())
  OR (get_current_user_role() = 'manager' AND team_id = get_current_user_team())
  OR get_current_user_role() = 'admin'
);

CREATE POLICY "Applications insert policy"
ON applications FOR INSERT WITH CHECK (
  auth.uid() = salesman_id
);

CREATE POLICY "Applications update policy"
ON applications FOR UPDATE USING (
  (get_current_user_role() = 'salesman' AND salesman_id = auth.uid())
  OR (get_current_user_role() = 'manager' AND team_id = get_current_user_team())
  OR get_current_user_role() = 'admin'
);

-- DIARY ENTRIES RLS
CREATE POLICY "Diary select policy"
ON diary_entries FOR SELECT USING (
  (get_current_user_role() = 'salesman' AND salesman_id = auth.uid())
  OR (get_current_user_role() = 'manager' AND salesman_id IN (SELECT id FROM profiles WHERE team_id = get_current_user_team()))
  OR get_current_user_role() = 'admin'
);

CREATE POLICY "Diary write policy"
ON diary_entries FOR ALL USING (
  auth.uid() = salesman_id OR get_current_user_role() = 'admin'
);

-- PACKAGES RLS (Read by all authenticated, modified by admin only)
CREATE POLICY "Packages are readable by all"
ON packages FOR SELECT USING (true);

CREATE POLICY "Packages modified by admin only"
ON packages FOR ALL USING (get_current_user_role() = 'admin');

-- AUDIT LOGS RLS (Read-only for Admin, write via system)
CREATE POLICY "Audit logs readable by admin only"
ON audit_logs FOR SELECT USING (get_current_user_role() = 'admin');

CREATE POLICY "Audit logs insertable by all users"
ON audit_logs FOR INSERT WITH CHECK (auth.uid() = actor_id OR actor_id IS NULL);

-- 18. DEFAULT FRAUD RULES SEED
INSERT INTO fraud_rules (id, name, description, weight_points, is_enabled) VALUES
('duplicate_photo', 'Duplicate or Similar Photo (dHash <= 5 bits)', 'Detects identical or very close photos used across multiple visits.', 45, true),
('out_of_trail', 'Visit Far from Salesman GPS Trail', 'Flagged when recorded visit coordinates are > 250m away from the breadcrumb trail recorded near visit time.', 30, true),
('impossible_speed', 'Impossible Speed Between Consecutive Visits', 'Calculates velocity between consecutive customer visits (> 60 km/h in urban territory).', 35, true),
('no_recent_breadcrumbs', 'Missing Breadcrumb Trail Around Visit Time', 'Flagged when salesman device did not send any location points within 15 minutes of the visit.', 25, true),
('repeated_customer_creds', 'Repeated Phone or CNIC within Short Window', 'Detects duplicate entry attempts of same consumer details by the same team within 24 hours.', 20, true),
('mock_or_poor_gps', 'Mock Location or GPS Accuracy Worse than 100m', 'Flagged if device reports mock location provider or geolocation precision is inadequate.', 40, true),
('ai_synthetic_flag', 'AI-Generated or Screen Re-photo Hint', 'Vision model anomaly hint indicating photo taken of another smartphone or screen.', 30, true)
ON CONFLICT (id) DO NOTHING;

-- 19. DEFAULT SYSTEM SETTINGS SEED
INSERT INTO system_settings (key, value, description) VALUES
('tracking_interval_seconds', '45', 'Frequency of GPS breadcrumbs dispatched by salesman device while on shift'),
('silent_worker_threshold_minutes', '5', 'Duration after which a clocked-in worker is marked as Silent on live map'),
('photo_max_width_px', '800', 'Automatic client-side canvas resizing target to save bandwidth and compute dHash'),
('amber_threshold_score', '30', 'Visits with trust score >= 30 are categorized as Amber (Caution)'),
('red_threshold_score', '60', 'Visits with trust score >= 60 are categorized as Red (High Risk Fraud)')
ON CONFLICT (key) DO NOTHING;
