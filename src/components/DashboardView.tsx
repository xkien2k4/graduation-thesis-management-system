import React, { useState, useEffect } from "react";
import { 
  Users, 
  GraduationCap, 
  BookOpen, 
  Layers, 
  CheckCircle, 
  Clock, 
  Award,
  Bell,
  Database
} from "lucide-react";
import { User, Notification } from "../types";

interface DashboardStats {
  totalStudents: number;
  totalLecturers: number;
  totalTopics: number;
  totalCommittees: number;
  totalActiveThesis: number;
  completedThesis: number;
  topicsByLecturer: { name: string; count: number }[];
  gradeRanges: {
    excellent: number;
    good: number;
    average: number;
    failed: number;
  };
}

interface DashboardViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function DashboardView({ user, onNavigate }: DashboardViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch statistics
    fetch("/api/stats")
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch((err) => console.error("Error fetching stats", err));

    // Fetch latest notifications
    fetch(`/api/notifications?receiver_id=${user.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setNotifications(data.slice(0, 5)); // Only show top 5 latest
        }
      })
      .catch((err) => console.error("Error fetching notifications", err))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <span className="bg-white/20 text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full backdrop-blur-md">
            Học kỳ 2 - Năm học 2025-2026 (Đang diễn ra)
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-3">
            Xin chào, {user.full_name}!
          </h2>
          <p className="mt-2 text-blue-100 text-sm md:text-base max-w-2xl">
            Hệ thống Quản lý Đồ án Tốt nghiệp CNTT giúp đồng bộ hóa toàn bộ quy trình từ đề xuất đề tài, duyệt sinh viên, theo dõi báo cáo tuần tự đến thành lập hội đồng và chấm điểm.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="bg-white/15 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md border border-white/10">
              Quyền: {user.role === "admin" ? "Quản trị viên" : user.role === "lecturer" ? "Giảng viên" : "Sinh viên"}
            </span>
            {user.student && (
              <span className="bg-white/15 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md border border-white/10">
                MSSV: {user.student.student_code} • Lớp: {user.student.class_name}
              </span>
            )}
            {user.lecturer && (
              <span className="bg-white/15 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md border border-white/10">
                Mã GV: {user.lecturer.lecturer_code} • Bộ môn: {user.lecturer.department}
              </span>
            )}
          </div>
        </div>
        <div className="absolute right-0 bottom-0 top-0 opacity-10 hidden lg:block select-none pointer-events-none">
          <GraduationCap className="w-96 h-96 -mr-10 -mt-10" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sinh viên</p>
            <h4 className="text-xl md:text-2xl font-black text-slate-900 mt-1">{stats?.totalStudents || 0}</h4>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Giảng viên</p>
            <h4 className="text-xl md:text-2xl font-black text-slate-900 mt-1">{stats?.totalLecturers || 0}</h4>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Đề tài</p>
            <h4 className="text-xl md:text-2xl font-black text-slate-900 mt-1">{stats?.totalTopics || 0}</h4>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Hội đồng</p>
            <h4 className="text-xl md:text-2xl font-black text-slate-900 mt-1">{stats?.totalCommittees || 0}</h4>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left/Middle Column: Quick Info & Distribution Charts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Progress Summary Cards */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-500" />
              <span>Tiến độ tổng quát học kỳ</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Đang thực hiện</span>
                  <h4 className="text-xl font-bold text-blue-700 mt-1">{stats?.totalActiveThesis || 0} đồ án</h4>
                </div>
                <Clock className="h-8 w-8 text-blue-500 opacity-60" />
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Đã hoàn thành bảo vệ</span>
                  <h4 className="text-xl font-bold text-emerald-700 mt-1">{stats?.completedThesis || 0} đồ án</h4>
                </div>
                <CheckCircle className="h-8 w-8 text-emerald-500 opacity-60" />
              </div>
            </div>

            {/* Topics statistics by Lecturer */}
            <div className="mt-6">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Số lượng đề tài đề xuất theo Giảng viên</h4>
              <div className="space-y-3">
                {stats?.topicsByLecturer.map((item, index) => (
                  <div key={index} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{item.name}</span>
                      <span>{item.count} đề tài</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full rounded-full" 
                        style={{ width: `${Math.min(item.count * 12.5, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Grade Distribution */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              <span>Phân bố điểm số bảo vệ</span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-4 rounded-xl bg-amber-50/30 border border-amber-100">
                <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Xuất sắc (≥ 9.0)</span>
                <h4 className="text-2xl font-black text-amber-600 mt-1">{stats?.gradeRanges.excellent || 0}</h4>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/30 border border-emerald-100">
                <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Khá/Giỏi (8.0-8.9)</span>
                <h4 className="text-2xl font-black text-emerald-600 mt-1">{stats?.gradeRanges.good || 0}</h4>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/30 border border-blue-100">
                <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">Trung bình (5.0-7.9)</span>
                <h4 className="text-2xl font-black text-blue-600 mt-1">{stats?.gradeRanges.average || 0}</h4>
              </div>

              <div className="p-4 rounded-xl bg-red-50/30 border border-red-100">
                <span className="text-[11px] font-bold text-red-800 uppercase tracking-wider">Không đạt (&lt; 5.0)</span>
                <h4 className="text-2xl font-black text-red-600 mt-1">{stats?.gradeRanges.failed || 0}</h4>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Latest Announcements / General Notifications */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bell className="h-5 w-5 text-indigo-500" />
                <span>Thông báo chung</span>
              </h3>
              <button 
                onClick={() => onNavigate("notifications")} 
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Xem tất cả
              </button>
            </div>

            <div className="flex-1 space-y-4">
              {notifications.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">
                  Chưa có thông báo nào mới.
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5 hover:bg-slate-100 transition">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-xs font-bold text-slate-800 line-clamp-1">{n.title}</span>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap">
                        {n.created_at ? new Date(n.created_at).toLocaleDateString("vi-VN") : ""}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2">{n.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
