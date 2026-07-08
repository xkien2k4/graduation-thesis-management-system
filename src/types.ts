export interface Role {
  id: number;
  role_name: string;
  description: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  phone?: string;
  full_name: string;
  role_id: number;
  avatar?: string;
  status: "active" | "inactive";
  role?: string;
  student?: Student | null;
  lecturer?: Lecturer | null;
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

export interface ThesisDocument {
  id: number;
  file_name: string;
  file_size: number;
  file_path: string;
  document_type: string;
  uploaded_at?: string;
  student_name?: string;
  student_code?: string;
}

export interface ThesisScore {
  id: number;
  registration_id: number;
  president_score: number;
  reviewer_score: number;
  secretary_score: number;
  final_score: number;
  feedback?: string;
  student_name?: string;
  student_code?: string;
  class_name?: string;
  topic_name?: string;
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
  lecturer_name?: string;
  term_name?: string;
}

export interface TopicRegistration {
  id: number;
  student_id: number;
  topic_id: number;
  registration_date?: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  remarks?: string | null;
  student_code?: string;
  student_name?: string;
  student_class?: string;
  topic_name?: string;
  topic_description?: string;
  topic_requirements?: string;
  lecturer_name?: string;
  lecturer_id?: number;
  reviewer_id?: number | null;
  reviewer_name?: string;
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
  term_name?: string;
  members?: {
    id: number;
    committee_id: number;
    lecturer_id: number;
    role_in_committee: "president" | "secretary" | "reviewer" | "member";
    lecturer_name: string;
  }[];
}

export interface DefenseSchedule {
  id: number;
  committee_id: number;
  registration_id: number;
  start_time: string;
  end_time: string;
  status: "scheduled" | "completed" | "absent";
  committee_name?: string;
  location?: string;
  defense_date?: string;
  student_code?: string;
  student_name?: string;
  topic_name?: string;
}

export interface Score {
  id: number;
  registration_id: number;
  grader_id: number;
  grade_type: "process" | "advisor" | "reviewer" | "president" | "secretary" | "member_1" | "member_2" | "final" | "committee";
  score: number;
  remarks?: string | null;
  graded_at?: string;
  grader_name?: string;
}

export interface Notification {
  id: number;
  sender_id: number | null;
  receiver_id: number | null;
  title: string;
  content: string;
  notification_type: "system" | "topic" | "progress" | "score" | "schedule";
  is_read: number;
  created_at?: string;
}

export interface Setting {
  id: number;
  setting_key: string;
  setting_value: string;
  description?: string | null;
}
