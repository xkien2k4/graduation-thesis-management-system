import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

// Database file path
const DB_FILE = path.join(process.cwd(), "database", "db.json");

// Ensure the database file and folder exist
function initDbFolder() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Interfaces corresponding to the 3NF schema
export interface Role {
  id: number;
  role_name: string;
  description: string;
}

export interface AcademicTerm {
  id: number;
  term_name: string;
  start_date: string;
  end_date: string;
  status: "active" | "inactive";
}

export interface User {
  id: number;
  username: string;
  password?: string; // Keep optional so we can omit it when sending to client
  email: string;
  phone?: string;
  full_name: string;
  role_id: number;
  avatar?: string;
  status: "active" | "inactive";
  created_at?: string;
}

export interface Student {
  id: number;
  user_id: number;
  student_code: string;
  class_name: string;
  major: string;
  gpa: number;
  cohort?: string;
}

export interface Lecturer {
  id: number;
  user_id: number;
  lecturer_code: string;
  academic_title: string;
  department: string;
  max_thesis_slots: number;
}

export interface Topic {
  id: number;
  topic_name: string;
  description: string;
  requirements: string;
  lecturer_id: number;
  academic_term_id: number;
  max_students: number;
  status: "pending" | "approved" | "rejected" | "open" | "closed";
  created_at?: string;
}

export interface TopicRegistration {
  id: number;
  student_id: number;
  topic_id: number;
  registration_date?: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  remarks?: string | null;
}

export interface ProgressReport {
  id: number;
  registration_id: number;
  week_number: number;
  report_title: string;
  completed_work: string;
  next_plan: string;
  difficulties?: string | null;
  progress_percentage: number;
  submission_date?: string;
  feedback?: string | null;
  feedback_date?: string | null;
  status: "submitted" | "reviewed" | "late";
}

export interface Document {
  id: number;
  registration_id: number;
  document_type: "pdf_report" | "word_report" | "source_code" | "video_demo" | "slides";
  file_name: string;
  file_path: string;
  file_size: number;
  uploaded_at?: string;
  uploaded_by: number;
}

export interface Committee {
  id: number;
  committee_name: string;
  academic_term_id: number;
  defense_date: string;
  location: string;
  status: "active" | "closed";
}

export interface CommitteeMember {
  id: number;
  committee_id: number;
  lecturer_id: number;
  role_in_committee: "president" | "secretary" | "reviewer" | "member";
}

export interface DefenseSchedule {
  id: number;
  committee_id: number;
  registration_id: number;
  start_time: string;
  end_time: string;
  status: "scheduled" | "completed" | "absent";
}

export interface Score {
  id: number;
  registration_id: number;
  grader_id: number;
  grade_type: "process" | "advisor" | "reviewer" | "president" | "secretary" | "member_1" | "member_2" | "final" | "committee";
  score: number;
  remarks?: string | null;
  graded_at?: string;
}

export interface Notification {
  id: number;
  sender_id: number | null;
  receiver_id: number | null;
  title: string;
  content: string;
  notification_type: "system" | "topic" | "progress" | "score" | "schedule";
  is_read: number; // 0 or 1
  created_at?: string;
}

export interface Setting {
  id: number;
  setting_key: string;
  setting_value: string;
  description?: string | null;
}

export interface DatabaseSchema {
  roles: Role[];
  academic_terms: AcademicTerm[];
  users: User[];
  students: Student[];
  lecturers: Lecturer[];
  topics: Topic[];
  topic_registrations: TopicRegistration[];
  progress_reports: ProgressReport[];
  documents: Document[];
  committees: Committee[];
  committee_members: CommitteeMember[];
  defense_schedules: DefenseSchedule[];
  scores: Score[];
  notifications: Notification[];
  settings: Setting[];
}

export function readDatabase(): DatabaseSchema {
  initDbFolder();
  if (!fs.existsSync(DB_FILE)) {
    throw new Error("Database file db.json does not exist!");
  }
  const data = fs.readFileSync(DB_FILE, "utf-8");
  return JSON.parse(data) as DatabaseSchema;
}

export function writeDatabase(db: DatabaseSchema): void {
  initDbFolder();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

// -------------------------------------------------------------
// SECURE USER AUTHENTICATION & CREDENTIAL CHECK
// -------------------------------------------------------------
export function verifyPassword(input: string, hashed: string): boolean {
  // Convert standard PHP $2y$ prefix to $2a$ for bcryptjs support
  const compatibleHash = hashed.startsWith("$2y$")
    ? hashed.replace("$2y$", "$2a$")
    : hashed;
  try {
    return bcrypt.compareSync(input, compatibleHash);
  } catch (error) {
    // Fallback simple comparison if hashing issues occur
    return input === hashed;
  }
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}
