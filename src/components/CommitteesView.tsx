import React, { useState, useEffect } from "react";
import { 
  Users, 
  Calendar, 
  Clock, 
  MapPin, 
  Plus, 
  Check, 
  AlertCircle, 
  ChevronRight,
  BookOpen,
  User as UserIcon,
  Inbox
} from "lucide-react";
import { User, Committee, DefenseSchedule } from "../types";

interface CommitteesViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function CommitteesView({ user, onNavigate }: CommitteesViewProps) {
  const [committees, setCommittees] = useState<Committee[]>([]);
  const [schedules, setSchedules] = useState<DefenseSchedule[]>([]);
  const [lecturers, setLecturers] = useState<any[]>([]);
  const [approvedStudents, setApprovedStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form states
  const [showAddCommittee, setShowAddCommittee] = useState(false);
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form states
  const [committeeForm, setCommitteeForm] = useState({
    committee_name: "",
    president_id: "",
    secretary_id: "",
    reviewer_id: "",
    academic_term_id: 2
  });

  const [scheduleForm, setScheduleForm] = useState({
    registration_id: "",
    committee_id: "",
    defense_date: "",
    start_time: "08:00",
    end_time: "08:45",
    room: ""
  });

  useEffect(() => {
    fetchCommitteesAndSchedules();
    if (user.role === "admin") {
      fetchLecturersAndStudents();
    }
  }, [user]);

  const fetchCommitteesAndSchedules = async () => {
    setLoading(true);
    try {
      const commRes = await fetch("/api/committees");
      const schedRes = await fetch("/api/schedules");
      
      if (commRes.ok && schedRes.ok) {
        setCommittees(await commRes.json());
        setSchedules(await schedRes.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLecturersAndStudents = async () => {
    try {
      const [lecRes, regRes] = await Promise.all([
        fetch("/api/admin/lecturers"),
        fetch("/api/registrations")
      ]);

      if (lecRes.ok) {
        setLecturers(await lecRes.json());
      }
      if (regRes.ok) {
        const regs = await regRes.json();
        // Only get approved registrations (which means active thesis)
        setApprovedStudents(regs.filter((r: any) => r.status === "approved"));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateCommittee = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    // Validate that members are distinct
    const ids = [
      committeeForm.president_id,
      committeeForm.secretary_id,
      committeeForm.reviewer_id
    ].filter(Boolean);

    if (new Set(ids).size !== ids.length) {
      setMessage({ type: "error", text: "Các thành viên trong Hội đồng không được trùng nhau!" });
      return;
    }

    try {
      const res = await fetch("/api/committees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          committee_name: committeeForm.committee_name,
          president_id: Number(committeeForm.president_id),
          secretary_id: Number(committeeForm.secretary_id),
          reviewer_id: Number(committeeForm.reviewer_id),
          academic_term_id: committeeForm.academic_term_id
        })
      });
      
      if (res.ok) {
        setMessage({ type: "success", text: "Thành lập Hội đồng bảo vệ thành công!" });
        setShowAddCommittee(false);
        setCommitteeForm({
          committee_name: "",
          president_id: "",
          secretary_id: "",
          reviewer_id: "",
          academic_term_id: 2
        });
        fetchCommitteesAndSchedules();
      } else {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registration_id: Number(scheduleForm.registration_id),
          committee_id: Number(scheduleForm.committee_id),
          defense_date: scheduleForm.defense_date,
          start_time: scheduleForm.start_time,
          end_time: scheduleForm.end_time,
          room: scheduleForm.room
        })
      });

      if (res.ok) {
        setMessage({ type: "success", text: "Xếp lịch bảo vệ thành công!" });
        setShowAddSchedule(false);
        setScheduleForm({
          registration_id: "",
          committee_id: "",
          defense_date: "",
          start_time: "08:00",
          end_time: "08:45",
          room: ""
        });
        fetchCommitteesAndSchedules();
      } else {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Lỗi xếp lịch" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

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
        </div>
      )}

      {/* Control Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Hội đồng & Lịch bảo vệ Đồ án</h3>
          <p className="text-xs text-slate-500">
            Xem danh sách hội đồng chuyên môn được thành lập và tra cứu phòng bảo vệ, thời gian trình bày đồ án tốt nghiệp.
          </p>
        </div>

        {user.role === "admin" && (
          <div className="flex gap-2 w-full md:w-auto">
            <button
              onClick={() => setShowAddCommittee(true)}
              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              <Users className="h-4 w-4" />
              <span>Thành lập Hội đồng</span>
            </button>
            <button
              onClick={() => setShowAddSchedule(true)}
              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              <Calendar className="h-4 w-4" />
              <span>Xếp lịch bảo vệ</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Col: List of Active Committees */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs h-full">
            <h4 className="text-sm font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <Users className="h-4.5 w-4.5 text-blue-500" />
              <span>Hội đồng Khoa CNTT</span>
            </h4>

            {loading ? (
              <div className="text-center py-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : committees.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">
                Chưa thành lập hội đồng nào.
              </div>
            ) : (
              <div className="space-y-4">
                {committees.map((comm) => (
                  <div key={comm.id} className="p-4 rounded-xl bg-slate-50 border border-slate-150 space-y-3">
                    <span className="text-xs font-black text-slate-900 block border-b border-slate-200 pb-1">{comm.committee_name}</span>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Chủ tịch:</span>
                        <span className="font-bold text-slate-700">{comm.president_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Thư ký:</span>
                        <span className="font-bold text-slate-700">{comm.secretary_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Phản biện:</span>
                        <span className="font-bold text-slate-700">{comm.reviewer_name}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 2 Cols: Defense Schedules Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs h-full">
            <h4 className="text-sm font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-indigo-500" />
              <span>Lịch trình diện báo cáo bảo vệ</span>
            </h4>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : schedules.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Inbox className="h-12 w-12 mx-auto text-slate-200 mb-3" />
                <p className="text-xs font-medium">Chưa có lịch bảo vệ nào được lên lịch.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {schedules.map((sched) => (
                  <div key={sched.id} className="p-4 rounded-xl border border-slate-150 bg-white hover:border-slate-300 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-3 flex-1 min-w-0">
                      {/* DateTime & Room block */}
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 font-semibold">
                        <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md border border-indigo-100 font-mono">
                          <Calendar className="h-3.5 w-3.5" />
                          {sched.defense_date ? new Date(sched.defense_date).toLocaleDateString("vi-VN") : ""}
                        </span>
                        <span className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2.5 py-1 rounded-md border border-amber-100 font-mono">
                          <Clock className="h-3.5 w-3.5" />
                          {sched.start_time} - {sched.end_time}
                        </span>
                        <span className="flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          Phòng: {sched.room}
                        </span>
                      </div>

                      {/* Student & Topic Info */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                          <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                          <span>Sinh viên: {sched.student_name} ({sched.student_code}) • Lớp {sched.class_name}</span>
                        </div>
                        <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5 min-w-0">
                          <BookOpen className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                          <span className="truncate" title={sched.topic_name}>{sched.topic_name}</span>
                        </p>
                      </div>
                    </div>

                    {/* Committee badge designation */}
                    <div className="border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4 flex flex-col items-start md:items-end gap-1 text-right shrink-0">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Hội đồng phụ trách</span>
                      <span className="text-xs font-black text-slate-800">{sched.committee_name}</span>
                      <span className="text-[10px] text-indigo-600 font-semibold">{sched.president_name} (Chủ tịch)</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Committee Modal */}
      {showAddCommittee && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="text-base font-bold">Thành lập Hội đồng mới</h3>
              <button onClick={() => setShowAddCommittee(false)} className="text-slate-300 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateCommittee} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Tên hội đồng</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Hội đồng chuyên môn số 1 - Hệ thống thông tin"
                  value={committeeForm.committee_name}
                  onChange={(e) => setCommitteeForm({ ...committeeForm, committee_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Chủ tịch hội đồng</label>
                  <select
                    required
                    value={committeeForm.president_id}
                    onChange={(e) => setCommitteeForm({ ...committeeForm, president_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">-- Chọn --</option>
                    {lecturers.map((l) => (
                      <option key={l.id} value={l.id}>{l.full_name} ({l.lecturer_code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Thư ký hội đồng</label>
                  <select
                    required
                    value={committeeForm.secretary_id}
                    onChange={(e) => setCommitteeForm({ ...committeeForm, secretary_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">-- Chọn --</option>
                    {lecturers.map((l) => (
                      <option key={l.id} value={l.id}>{l.full_name} ({l.lecturer_code})</option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Giảng viên Phản biện</label>
                  <select
                    required
                    value={committeeForm.reviewer_id}
                    onChange={(e) => setCommitteeForm({ ...committeeForm, reviewer_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">-- Chọn --</option>
                    {lecturers.map((l) => (
                      <option key={l.id} value={l.id}>{l.full_name} ({l.lecturer_code})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddCommittee(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Xác nhận thành lập
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Schedule Modal */}
      {showAddSchedule && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="text-base font-bold">Xếp lịch trình diện bảo vệ</h3>
              <button onClick={() => setShowAddSchedule(false)} className="text-slate-300 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateSchedule} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Sinh viên & Đề tài bảo vệ</label>
                <select
                  required
                  value={scheduleForm.registration_id}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, registration_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:outline-none"
                >
                  <option value="">-- Chọn đề án sinh viên --</option>
                  {approvedStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      SV: {s.student_name} ({s.student_code}) - {s.topic_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Chỉ định Hội đồng phụ trách chấm</label>
                <select
                  required
                  value={scheduleForm.committee_id}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, committee_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:outline-none"
                >
                  <option value="">-- Chọn hội đồng --</option>
                  {committees.map((c) => (
                    <option key={c.id} value={c.id}>{c.committee_name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Ngày bảo vệ</label>
                  <input
                    type="date"
                    required
                    value={scheduleForm.defense_date}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, defense_date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phòng học bảo vệ</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: C.102, C.103"
                    value={scheduleForm.room}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, room: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Giờ bắt đầu</label>
                  <input
                    type="time"
                    required
                    value={scheduleForm.start_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, start_time: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Giờ kết thúc (dự kiến)</label>
                  <input
                    type="time"
                    required
                    value={scheduleForm.end_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, end_time: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSchedule(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Xác nhận xếp lịch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
