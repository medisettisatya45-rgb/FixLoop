export type UserRole = "customer" | "technician" | "admin";

export interface CustomerProfile {
  id: number;
  default_address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface TechnicianLocation {
  address: string;
  city?: string | null;
  latitude: number;
  longitude: number;
  service_radius_km: number;
}

export interface TechnicianProfile {
  id: number;
  user_id: number;
  technician_code: string;
  specialization: string;
  experience_years: number;
  service_location: string;
  city?: string | null;
  bio?: string | null;
  base_service_charge: number;
  is_available: boolean;
  is_verified: boolean;
  approval_status: "pending" | "approved" | "suspended";
  average_rating?: number | null;
  total_reviews: number;
  completed_jobs: number;
  location?: TechnicianLocation | null;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  role: UserRole;
  admin_code?: string | null;
  is_active: boolean;
  created_at: string;
  customer_profile?: CustomerProfile | null;
  technician_profile?: TechnicianProfile | null;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface TechnicianCard {
  id: number;
  user_id: number;
  technician_code: string;
  full_name: string;
  email: string;
  phone?: string | null;
  specialization: string;
  experience_years: number;
  service_location: string;
  city?: string | null;
  bio?: string | null;
  base_service_charge: number;
  is_available: boolean;
  is_verified: boolean;
  approval_status: "pending" | "approved" | "suspended";
  average_rating?: number | null;
  total_reviews: number;
  completed_jobs: number;
  latitude?: number | null;
  longitude?: number | null;
  distance_km?: number | null;
}

export interface ReviewItem {
  id: number;
  repair_request_id: number;
  customer_id: number;
  customer_name: string;
  technician_id: number;
  technician_name?: string | null;
  rating: number;
  comment?: string | null;
  admin_flagged: boolean;
  created_at: string;
}

export interface TechnicianDetail extends TechnicianCard {
  recent_reviews: ReviewItem[];
}

export interface DeviceImage {
  id: number;
  file_name: string;
  file_url: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_at: string;
}

export interface StatusHistoryItem {
  id: number;
  status: string;
  note?: string | null;
  created_at: string;
}

export interface DiagnosisResult {
  id: number;
  repair_request_id?: number | null;
  customer_id: number;
  device_category: string;
  device_brand?: string | null;
  device_model?: string | null;
  problem_description: string;
  image_url?: string | null;
  detected_issue: string;
  possible_categories: string[];
  explanation: string;
  estimated_cost_min: number;
  estimated_cost_max: number;
  recommended_steps: string[];
  diagnosis_note: string;
  confidence_score?: number | null;
  analysis_mode: string;
  is_ml_model_connected: boolean;
  model_name?: string | null;
  created_at: string;
}

export type RepairStatus =
  | "request_received"
  | "diagnosis_completed"
  | "technician_assigned"
  | "repair_in_progress"
  | "repair_completed"
  | "payment_completed"
  | "cancelled";

export interface RepairRequest {
  id: number;
  repair_code: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  assigned_technician_id?: number | null;
  technician_name?: string | null;
  technician_code?: string | null;
  technician_phone?: string | null;
  technician_specialization?: string | null;
  device_category: string;
  device_brand: string;
  device_model: string;
  problem_description: string;
  purchase_year?: number | null;
  customer_location: string;
  latitude?: number | null;
  longitude?: number | null;
  status: RepairStatus;
  estimated_cost_min?: number | null;
  estimated_cost_max?: number | null;
  final_cost?: number | null;
  service_charge: number;
  technician_notes?: string | null;
  images: DeviceImage[];
  latest_diagnosis?: DiagnosisResult | null;
  status_history: StatusHistoryItem[];
  has_paid_payment: boolean;
  has_review: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingItem {
  id: number;
  repair_request_id: number;
  repair_code: string;
  device_summary: string;
  repair_status: string;
  customer_id: number;
  customer_name: string;
  customer_phone?: string | null;
  technician_id: number;
  technician_name: string;
  technician_code: string;
  technician_specialization: string;
  scheduled_date: string;
  time_slot: string;
  service_address: string;
  status: "pending" | "confirmed" | "rejected" | "completed" | "cancelled";
  notes?: string | null;
  created_at: string;
}

export interface PaymentOrder {
  payment_record_id: number;
  invoice_number: string;
  repair_request_id: number;
  repair_code: string;
  order_id: string;
  amount_paise: number;
  currency: string;
  key_id: string;
  mode: string;
  repair_amount: number;
  service_charge: number;
  tax_amount: number;
  total_amount: number;
  demo_payment_id?: string | null;
  demo_signature?: string | null;
}

export interface PaymentItem {
  id: number;
  invoice_number: string;
  repair_request_id: number;
  repair_code: string;
  device_summary: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  technician_id?: number | null;
  technician_name?: string | null;
  repair_amount: number;
  service_charge: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  payment_mode: string;
  status: "created" | "paid" | "failed" | "refunded";
  failure_reason?: string | null;
  paid_at?: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: string;
  channel: string;
  related_repair_id?: number | null;
  is_read: boolean;
  created_at: string;
}

export interface ComplaintItem {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  repair_request_id?: number | null;
  subject: string;
  description: string;
  status: "open" | "in_review" | "resolved";
  admin_response?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminDashboard {
  total_customers: number;
  registered_technicians: number;
  pending_technicians: number;
  verified_technicians: number;
  total_repairs: number;
  active_repairs: number;
  completed_repairs: number;
  total_revenue: number;
  open_complaints: number;
  estimated_ewaste_saved_kg: number;
  status_breakdown: Record<string, number>;
  category_breakdown: Record<string, number>;
  recent_activity: Array<{
    id: number;
    repair_code: string;
    status: string;
    note: string;
    created_at: string;
  }>;
}
