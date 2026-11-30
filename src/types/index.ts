export type UserRole = 'salesman' | 'manager' | 'admin';
export type AccountStatus = 'pending' | 'active' | 'deactivated' | 'rejected';
export type TrustLevel = 'Green' | 'Amber' | 'Red';

export type VisitOutcome = 
  | 'Interested' 
  | 'Not interested' 
  | 'Already has PTCL' 
  | 'Come back later' 
  | 'No answer';

export type ApplicationStatus = 
  | 'Draft' 
  | 'Submitted' 
  | 'Received' 
  | 'Forwarded' 
  | 'Installed' 
  | 'Rejected' 
  | 'Correction Requested';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  team_id?: string;
  team_name?: string;
  approved_by?: string;
  approved_at?: string;
  deactivated_at?: string;
  deactivation_reason?: string;
  created_at: string;
}

export interface Zone {
  id: string;
  name: string;
  city: string;
  center_lat: number;
  center_lng: number;
  radius_meters: number;
  created_at?: string;
}

export interface Team {
  id: string;
  name: string;
  zone_id?: string;
  zone?: Zone;
  manager_id?: string;
  manager_name?: string;
  member_count?: number;
  created_at?: string;
}

export interface Shift {
  id: string;
  user_id: string;
  team_id?: string;
  clock_in_at: string;
  clock_in_lat: number;
  clock_in_lng: number;
  clock_in_accuracy?: number;
  clock_out_at?: string;
  clock_out_lat?: number;
  clock_out_lng?: number;
  clock_out_accuracy?: number;
  is_active: boolean;
  distance_meters: number;
  created_at?: string;
}

export interface LocationPoint {
  id: string;
  shift_id?: string;
  user_id: string;
  userName?: string;
  lat: number;
  lng: number;
  accuracy: number;
  battery_level?: number | null; // 0.0 - 1.0 or percentage
  is_charging?: boolean;
  is_mocked?: boolean;
  speed?: number | null;
  heading?: number | null;
  recorded_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  cnic?: string;
  address: string;
  area: string;
  total_visits: number;
  first_seen_at: string;
  last_seen_at: string;
}

export interface PackageItem {
  id: string;
  name: string;
  service_type: 'Flash Fiber' | 'Internet' | 'Telephone' | 'Other';
  speed_mbps: number;
  price_pkr: number;
  description: string;
  is_active: boolean;
}

export interface FraudReason {
  code: string;
  title: string;
  description: string;
  points: number;
}

export interface Visit {
  id: string; // UUID generated on form open
  reference_no: string; // e.g. VIS-2026-8921
  salesman_id: string;
  salesman_name?: string;
  team_id?: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  area: string;
  service_type: 'Flash Fiber' | 'Internet' | 'Telephone' | 'Other';
  outcome: VisitOutcome;
  notes?: string;
  follow_up_date?: string;
  
  // Geolocation
  lat: number;
  lng: number;
  accuracy: number;
  is_mocked: boolean;
  battery_level?: number;
  
  // Photo & fingerprint
  photo_url?: string;
  photo_hash: string; // 64-bit hexadecimal dHash
  
  // Fraud / Trust Engine
  trust_score: number; // 0 - 100
  trust_label: TrustLevel; // Green, Amber, Red
  fraud_reasons: FraudReason[];
  ai_hint?: string;
  
  // Review Status
  status: 'pending' | 'approved' | 'rejected' | 'explanation_requested' | 'false_alarm' | 'confirmed_fraud';
  reviewed_by?: string;
  reviewed_by_name?: string;
  reviewed_at?: string;
  manager_comment?: string;
  salesman_reply?: string;
  
  created_at: string;
  updated_at?: string;
}

export interface ApplicationRecord {
  id: string; // UUID
  reference_no: string; // APP-2026-XXXX
  salesman_id: string;
  salesman_name?: string;
  team_id?: string;
  package_id?: string;
  packageName?: string;
  packagePrice?: number;
  
  customer_name: string;
  customer_father_name?: string;
  customer_cnic: string;
  customer_phone: string;
  alt_phone?: string;
  email?: string;
  mother_maiden_name?: string;
  installation_address: string;
  landmark?: string;
  area: string;
  city: string;
  
  cnic_front_url?: string;
  cnic_back_url?: string;
  utility_bill_url?: string;
  ocr_extracted_data?: Record<string, string>;
  is_ocr_confirmed: boolean;
  
  lat: number;
  lng: number;
  accuracy?: number;
  
  status: ApplicationStatus;
  notes?: string;
  rejection_reason?: string;
  correction_details?: string;
  
  created_at: string;
  updated_at?: string;
}

export interface DiaryEntry {
  id: string;
  salesman_id: string;
  customer_name: string;
  phone: string;
  bill_month: string; // e.g. "October 2026"
  amount_pkr: number;
  notes?: string;
  follow_up_date?: string;
  is_completed: boolean;
  created_at: string;
}

export interface AppNotification {
  id: string;
  recipient_id: string;
  sender_name?: string;
  title: string;
  body: string;
  type: 'info' | 'warning' | 'action_required';
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface FraudRule {
  id: string;
  name: string;
  description: string;
  weight_points: number;
  is_enabled: boolean;
}

export interface SystemSettingsConfig {
  tracking_interval_seconds: number;
  silent_worker_threshold_minutes: number;
  photo_max_width_px: number;
  amber_threshold_score: number;
  red_threshold_score: number;
}

export interface AuditLogItem {
  id: string;
  actor_id?: string;
  actor_name?: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details?: Record<string, any>;
  ip_address?: string;
  created_at: string;
}

export interface WorkerLiveStatus {
  profile: Profile;
  lastPoint?: LocationPoint;
  shift?: Shift;
  status: 'Active' | 'Silent' | 'Offline';
  minutesSinceLastUpdate?: number;
  todayVisitsCount: number;
}
