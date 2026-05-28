export interface DetectedVehicle {
  track_id: number;
  class_name: string;
  confidence: number;
  bbox: { x1: number; y1: number; x2: number; y2: number };
  speed_kmh?: number;
  plate_number?: string;
  plate_confidence?: number;
}

export interface DetectionResult {
  frame_id: number;
  timestamp: string;
  vehicles: DetectedVehicle[];
  fps: number;
  total_count: number;
}

export interface Violation {
  id: string;
  violation_type: string;
  speed?: number;
  image_url?: string;
  proof_image_url?: string;
  location?: string;
  plate_number?: string;
  owner_name?: string;
  owner_email?: string;
  owner_phone?: string;
  vehicle_type?: string;
  fine_amount?: number;
  output_video_url?: string;
  timestamp: string;
  status: string;
  notification_sent?: boolean;
  is_demo_data?: boolean;
}

export interface Camera {
  id: string;
  camera_name: string;
  stream_url: string;
  status: "online" | "offline" | "maintenance";
  location: string;
}

export interface AnalyticsData {
  id: string;
  traffic_count: number;
  violation_count: number;
  avg_speed: number;
  created_at: string;
}

export type UserRole = "super_admin" | "traffic_authority" | "operator" | "analyst";

export interface AppUser {
  id: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface VideoProcessResult {
  status: string;
  job_id: string;
  input_video: string;
  output_video_url: string;
  total_frames: number;
  total_vehicles: number;
  total_violations: number;
  violations: Violation[];
}
