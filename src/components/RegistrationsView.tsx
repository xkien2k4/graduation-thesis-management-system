import React, { useState, useEffect } from "react";
import { 
  Check, 
  X, 
  Clock, 
  User as UserIcon, 
  BookOpen, 
  FileText, 
  AlertCircle,
  TrendingUp,
  Inbox
} from "lucide-react";
import { User, TopicRegistration } from "../types";

interface RegistrationsViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function RegistrationsView({ user, onNavigate }: RegistrationsViewProps) {
  const [registrations, setRegistrations] = useState<TopicRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Assignment states for Admin
  const [lecturers, setLecturers] = useState<any[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedRegForAssign, setSelectedRegForAssign] = useState<TopicRegistration | null>(null);
  const [assignAdvisorId, setAssignAdvisorId] = useState("");
  const [assignReviewerId, setAssignReviewerId] = useState("");

  useEffect(() => {
    fetchRegistrations();
    if (user.role === "admin") {
      fetchLecturers();
    }
  }, [user]);

  const fetchLecturers = async () => {
    try {
      const res = await fetch("/api/lecturers");
      if (res.ok) {
        setLecturers(await res.json());
      }
    } catch (err) {
      console.error("Error fetching lecturers", err);
    }
  };

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      let url = "/api/registrations";
      // Filter endpoint logic client-side or specify parameters
      if (user.role === "student") {
        url = `/api/registrations?student_id=${user.student?.id}`;
      } else if (user.role === "lecturer") {
        url = `/api/registrations?lecturer_id=${user.lecturer?.id}`;
      }
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setRegistrations(data);
      }
    } catch (err) {
      console.error("Error fetching registrations", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRegForAssign) return;

    setMessage(null);
    try {
      const res = await fetch(`/api/registrations/${selectedRegForAssign.id}/assign`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lecturer_id: assignAdvisorId ? Number(assignAdvisorId) : null,
          reviewer_id: assignReviewerId ? Number(assignReviewerId) : null
        })
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Phân công giảng viên thành công!" });
        setShowAssignModal(false);
        fetchRegistrations();
      } else {
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra khi phân công" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleUpdateStatus = async (id: number, status: string, feedback: string = "") => {
    setMessage(null);
    try {
      const res = await fetch(`/api/registrations/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, feedback })
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ 
          type: "success", 
          text: `Đã ${status === "approved" ? "phê duyệt" : "từ chối"} yêu cầu đăng ký thành công!` 
        });
        fetchRegistrations();
      } else {
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const filtered = registrations.filter((r) => {
    if (filter === "all") return true;
    return r.status === filter;
  });

  return (
    <div className="space-y-6">
      {/* Messages */}
      {message && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-sm ${
          message.type === "success" 
            ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
            : "bg-red-50 border-red-200 text-red-800"
        }`}>
          {message.type === "success" ? <Check className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span className="font-medium">{message.text}</span>
          <button onClick={() => setMessage(null)} className="ml-auto hover:opacity-75">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Intro Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-1">
          {user.role === "student" ? "Đăng ký của tôi" : user.role === "lecturer" ? "Duyệt sinh viên đăng ký đề tài" : "Quản lý Đăng ký Đề tài"}
        </h3>
        <p className="text-xs text-slate-500">
          {user.role === "student" 
            ? "Theo dõi tiến trình phê duyệt của bạn từ giảng viên hướng dẫn và Khoa." 
            : "Xem danh sách các đề xuất ghép cặp nhóm / đề tài từ sinh viên để duyệt hướng dẫn chính thức."}
        </p>

        {/* Filters */}
        <div className="flex gap-2 mt-4">
          {["all", "pending", "approved", "rejected"].map((opt) => (
            <button
              key={opt}
              onClick={() => setFilter(opt)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${
                filter === opt 
                  ? "bg-slate-900 text-white" 
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {opt === "all" ? "Tất cả" : opt === "pending" ? "Chờ duyệt" : opt === "approved" ? "Đã nhận" : "Từ chối"}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
          <Inbox className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-medium">Chưa có bản ghi đăng ký nào ở mục này.</p>
          {user.role === "student" && (
            <button
              onClick={() => onNavigate("topics")}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
            >
              Xem danh sách Đề tài
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((reg) => (
            <div 
              key={reg.id} 
              className={`bg-white p-5 rounded-2xl border transition hover:shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6 ${
                reg.status === "approved" 
                  ? "border-emerald-200 bg-emerald-50/10" 
                  : reg.status === "rejected"
                  ? "border-rose-100 bg-rose-50/10"
                  : "border-slate-200"
              }`}
            >
              {/* Left Column: Student & Topic Detail */}
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    reg.status === "approved" 
                      ? "bg-emerald-100 text-emerald-800" 
                      : reg.status === "rejected"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-amber-100 text-amber-800"
                  }`}>
                    {reg.status === "approved" && <Check className="h-3 w-3" />}
                    {reg.status === "rejected" && <X className="h-3 w-3" />}
                    {reg.status === "pending" && <Clock className="h-3 w-3" />}
                    {reg.status === "approved" ? "Được nhận" : reg.status === "rejected" ? "Từ chối" : "Chờ duyệt"}
                  </span>

                  <span className="text-[10px] text-slate-400 font-medium font-mono">
                    Đăng ký ngày: {reg.registration_date ? new Date(reg.registration_date).toLocaleDateString("vi-VN") : ""}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Tên đề tài</span>
                  <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-blue-500 shrink-0" />
                    <span>{reg.topic_name}</span>
                  </h4>
                </div>

                {(user.role === "admin" || user.role === "lecturer") && reg.topic_description && (
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 text-xs text-slate-600 space-y-2 mt-2">
                    <div>
                      <span className="font-bold text-slate-700 block mb-0.5">Mô tả đề tài:</span>
                      <p className="whitespace-pre-line text-slate-500">{reg.topic_description}</p>
                    </div>
                    {reg.topic_requirements && (
                      <div className="pt-2 border-t border-slate-200">
                        <span className="font-bold text-slate-700 block mb-0.5">Yêu cầu đối với sinh viên:</span>
                        <p className="whitespace-pre-line text-slate-500">{reg.topic_requirements}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Additional student details (for lecturer/admin view) */}
                {user.role !== "student" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-semibold">Sinh viên:</span>
                      <span>{reg.student_name} ({reg.student_code})</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <FileText className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-semibold">Lớp:</span>
                      <span>{reg.class_name} • GPA: {reg.gpa}</span>
                    </div>
                  </div>
                )}

                {/* Advisor and Reviewer assignments display for admin/lecturer */}
                {user.role !== "student" && reg.status === "approved" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <UserIcon className="h-3.5 w-3.5 text-indigo-500" />
                      <span className="font-semibold">GV hướng dẫn:</span>
                      <span className="font-medium text-slate-800">{reg.lecturer_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <UserIcon className="h-3.5 w-3.5 text-purple-500" />
                      <span className="font-semibold">GV phản biện:</span>
                      <span className="font-medium text-slate-800">{reg.reviewer_name || "Chưa phân công"}</span>
                    </div>
                  </div>
                )}

                {/* Advisor and Reviewer assignments display for student */}
                {user.role === "student" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <UserIcon className="h-3.5 w-3.5 text-indigo-500" />
                      <span className="font-semibold">GV hướng dẫn:</span>
                      <span className="font-medium text-slate-800">{reg.lecturer_name}</span>
                    </div>
                    {reg.status === "approved" && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <UserIcon className="h-3.5 w-3.5 text-purple-500" />
                        <span className="font-semibold">GV phản biện:</span>
                        <span className="font-medium text-slate-800">{reg.reviewer_name || "Chưa phân công"}</span>
                      </div>
                    )}
                  </div>
                )}

                {reg.feedback && (
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-500 mt-2">
                    <span className="font-bold text-slate-700 block mb-0.5">Phản hồi từ người duyệt:</span>
                    {reg.feedback}
                  </div>
                )}
              </div>

              {/* Right Column: Actions */}
              <div className="flex md:flex-col gap-2 shrink-0">
                {/* Admin/Lecturer actions for pending registrations */}
                {(user.role === "admin" || user.role === "lecturer") && reg.status === "pending" && (
                  <>
                    <button
                      onClick={() => handleUpdateStatus(reg.id, "approved")}
                      className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Duyệt nhận</span>
                    </button>
                    <button
                      onClick={() => {
                        const reason = prompt("Nhập lý do từ chối (không bắt buộc):") || "";
                        handleUpdateStatus(reg.id, "rejected", reason);
                      }}
                      className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Từ chối</span>
                    </button>
                  </>
                )}

                {/* Admin-only action to assign/reassign lecturers for approved registrations */}
                {user.role === "admin" && reg.status === "approved" && (
                  <button
                    onClick={() => {
                      setSelectedRegForAssign(reg);
                      setAssignAdvisorId(reg.lecturer_id?.toString() || "");
                      setAssignReviewerId(reg.reviewer_id?.toString() || "");
                      setShowAssignModal(true);
                    }}
                    className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    <UserIcon className="h-3.5 w-3.5" />
                    <span>Phân công GV</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignModal && selectedRegForAssign && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <h4 className="text-sm font-black text-slate-900 mb-2 uppercase tracking-wide">Phân công Giảng viên</h4>
            <p className="text-xs text-slate-500 mb-4">
              Sinh viên: <strong className="text-slate-800">{selectedRegForAssign.student_name}</strong><br />
              Đề tài: <span className="italic text-slate-600">{selectedRegForAssign.topic_name}</span>
            </p>

            <form onSubmit={handleSaveAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Giảng viên Hướng dẫn</label>
                <select
                  required
                  value={assignAdvisorId}
                  onChange={(e) => setAssignAdvisorId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">-- Chọn giảng viên hướng dẫn --</option>
                  {lecturers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.academic_title} {l.full_name} ({l.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Giảng viên Phản biện</label>
                <select
                  value={assignReviewerId}
                  onChange={(e) => setAssignReviewerId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">-- Chưa phân công / Trống --</option>
                  {lecturers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.academic_title} {l.full_name} ({l.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Xác nhận phân công
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
