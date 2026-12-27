export type UserRole = "super_admin" | "admin" | "operator" | "siswa";
export type AttendanceStatus = "hadir" | "terlambat" | "izin" | "sakit" | "alpha";

export const ATTENDANCE_STATUSES: AttendanceStatus[] = ["hadir", "terlambat", "izin", "sakit", "alpha"];

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  timezone: string;
  late_time: string; // "HH:MM:SS"
  join_code: string;
  registration_open: boolean;
}

export interface Profile {
  id: string;
  tenant_id: string | null;
  full_name: string | null;
  email: string;
  role: UserRole;
  avatar_url: string | null;
  last_seen_at?: string | null;
  joined_at?: string | null;
}

export interface ClassRow {
  id: string;
  name: string;
  academic_year: string;
}

export interface StudentRow {
  id: string;
  class_id: string;
  nis: string;
  full_name: string;
  qr_token: string;
  is_active: boolean;
  claim_code?: string;
  user_id?: string | null;
  photo_path?: string | null;
  classes?: { name: string } | null;
}

export interface RegistrationRow {
  id: string;
  class_id: string;
  nis: string;
  full_name: string;
  email: string;
  account_name: string | null;
  status: "pending" | "approved" | "rejected";
  note: string | null;
  created_at: string;
  classes?: { name: string; academic_year: string } | null;
}

export interface DailyRow {
  student_id: string;
  nis: string;
  full_name: string;
  class_id: string;
  class_name: string;
  status: AttendanceStatus | null;
  check_in_time: string | null;
  notes: string | null;
  from_leave?: boolean;
}

export interface ReportRow {
  student_id: string;
  nis: string;
  full_name: string;
  class_name: string;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  alpha: number;
  hari_efektif: number;
}

export type ScanResult =
  | {
      result: "ok" | "duplicate";
      name: string;
      nis: string;
      class: string;
      status: AttendanceStatus;
      time: string | null;
      photo?: string | null;
      photoUrl?: string | null;
    }
  | { result: "inactive" | "wrong_class"; name: string; nis: string; class: string }
  | { result: "not_found" | "forbidden" | "invalid" | "error"; message?: string };
