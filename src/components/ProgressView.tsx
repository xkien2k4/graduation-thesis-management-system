import React, { useState, useEffect } from "react";
import { 
  Plus, 
  Check, 
  MessageSquare, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle,
  Send,
  User as UserIcon,
  BookOpen
} from "lucide-react";
import { User, ProgressReport } from "../types";

interface ProgressViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function ProgressView({ user, onNavigate }: ProgressViewProps) {
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ProgressReport | null>(null);
  
  // New report form state
  const [formData, setFormData] = useState({
    registration_id: 0, // Need to find approved registration
    week_number: 1,
    completed_tasks: "",
    ongoing_tasks: "",
    problems: "",
    percent_completed: 10
  });

  const [feedbackText, setFeedbackText] = useState("");
  const [approvedRegId, setApprovedRegId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetchReports();
    if (user.role === "student") {
      checkApprovedRegistration();
    }
  }, [user]);

  const checkApprovedRegistration = async () => {
    try {
      const res = await fetch(`/api/registrations?student_id=${user.student?.id}`);
      if (res.ok) {
        const data = await res.json();
        const approved = data.find((r: any) => r.status === "approved");
        if (approved) {
          setApprovedRegId(approved.id);
          setFormData((prev) => ({ ...prev, registration_id: approved.id }));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      let url = "/api/progress";
      if (user.role === "student") {
        url = `/api/progress?student_id=${user.student?.id}`;
      } else if (user.role === "lecturer") {
        url = `/api/progress?lecturer_id=${user.lecturer?.id}`;
      }

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setReports(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvedRegId) {
      alert("Bạn chưa được duyệt nhận đề tài nào, không thể báo cáo tiến độ.");
      return;
    }
    setMessage(null);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Gửi báo cáo tiến độ tuần thành công!" });
        setShowAddForm(false);
        setFormData({
          registration_id: approvedRegId,
          week_number: formData.week_number + 1, // Auto-increment week
          completed_tasks: "",
          ongoing_tasks: "",
          problems: "",
          percent_completed: Math.min(formData.percent_completed + 10, 100)
        });
        fetchReports();
      } else {
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    try {
      const res = await fetch(`/api/progress/${selectedReport.id}/feedback`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: feedbackText })
      });
      if (res.ok) {
        alert("Gửi phản hồi đánh giá thành công!");
        setFeedbackText("");
        setSelectedReport(null);
        fetchReports();
      } else {
        alert("Lỗi khi gửi phản hồi.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Notifications/Alert banners */}
      {message && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-sm ${
          message.type === "success" 
            ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
            : "bg-red-50 border-red-200 text-red-800"
        }`}>
          <Check className="h-5 w-5" />
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      {/* Main Header / Control */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Báo cáo Tiến độ Đồ án</h3>
          <p className="text-xs text-slate-500">
            {user.role === "student" 
              ? "Báo cáo tiến độ hàng tuần từ tuần 1 đến tuần 15 và nhận phản hồi trực tiếp của giảng viên." 
              : "Xem, đánh giá và viết nhận xét cho các báo cáo tuần của sinh viên thuộc bộ môn bạn hướng dẫn."}
          </p>
        </div>

        {user.role === "student" && approvedRegId && !showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo báo cáo tuần mới</span>
          </button>
        )}
      </div>

      {/* Grid container with double layout or side-by-side details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Main lists of progress or forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* Add Form (Student only) */}
          {showAddForm && (
            <div className="bg-white p-6 rounded-2xl border border-slate-300 shadow-md">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-extrabold text-slate-900">Báo cáo tiến độ tuần mới</h4>
                <button 
                  onClick={() => setShowAddForm(false)} 
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Đóng lại
                </button>
              </div>

              <form onSubmit={handleSubmitReport} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Báo cáo Tuần số</label>
                    <select
                      value={formData.week_number}
                      onChange={(e) => setFormData({ ...formData, week_number: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {Array.from({ length: 15 }, (_, i) => i + 1).map((w) => (
                        <option key={w} value={w}>Tuần {w}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mức độ hoàn thành đề tài (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      required
                      value={formData.percent_completed}
                      onChange={(e) => setFormData({ ...formData, percent_completed: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Công việc đã hoàn thành tuần này</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.completed_tasks}
                    onChange={(e) => setFormData({ ...formData, completed_tasks: e.target.value })}
                    placeholder="Những kết quả, code, tài liệu, thiết kế nào đã đạt được..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Kế hoạch triển khai tuần tới</label>
                  <textarea
                    required
                    rows={2}
                    value={formData.ongoing_tasks}
                    onChange={(e) => setFormData({ ...formData, ongoing_tasks: e.target.value })}
                    placeholder="Dự định làm gì tiếp theo trong tuần tới..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Khó khăn, vướng mắc cần hỗ trợ</label>
                  <textarea
                    rows={2}
                    value={formData.problems}
                    onChange={(e) => setFormData({ ...formData, problems: e.target.value })}
                    placeholder="Ghi rõ lỗi lập trình, khó khăn về giải thuật hoặc tài liệu nếu cần thầy cô định hướng..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Gửi báo cáo
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* List reports */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <h4 className="text-sm font-bold text-slate-900 mb-4">Lịch sử Báo cáo tuần</h4>

            {loading ? (
              <div className="text-center py-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                Chưa có báo cáo tuần nào được tạo.
              </div>
            ) : (
              <div className="space-y-4">
                {reports.map((report) => (
                  <div 
                    key={report.id}
                    onClick={() => setSelectedReport(report)}
                    className={`p-4 rounded-xl border cursor-pointer transition flex justify-between items-start gap-4 ${
                      selectedReport?.id === report.id 
                        ? "border-blue-500 bg-blue-50/20" 
                        : "border-slate-150 hover:bg-slate-50"
                    }`}
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-slate-900 text-white font-mono text-[10px] font-bold rounded">
                          TUẦN {report.week_number}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {report.report_date ? new Date(report.report_date).toLocaleDateString("vi-VN") : ""}
                        </span>
                        <span className="text-xs font-semibold text-blue-600">
                          {report.percent_completed}% hoàn thành
                        </span>
                      </div>

                      <div className="space-y-1">
                        {user.role !== "student" && (
                          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5 mb-1.5">
                            <UserIcon className="h-3 w-3 text-slate-400" />
                            {report.student_name} ({report.student_code})
                          </span>
                        )}
                        <h5 className="text-xs font-bold text-slate-700">Đề tài: {report.topic_name}</h5>
                        <p className="text-xs text-slate-500 line-clamp-2"><strong>Đã làm:</strong> {report.completed_tasks}</p>
                      </div>

                      {report.feedback ? (
                        <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Đã đánh giá</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500">
                          <AlertTriangle className="h-3 w-3" />
                          <span>Chưa đánh giá</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 col: Feedback panel / Detailed view */}
        <div>
          {selectedReport ? (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs sticky top-4 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <span className="text-xs font-black text-slate-900">Chi tiết Báo cáo Tuần {selectedReport.week_number}</span>
                <button 
                  onClick={() => setSelectedReport(null)}
                  className="text-slate-400 hover:text-slate-600 text-xs"
                >
                  Đóng
                </button>
              </div>

              <div className="space-y-3.5 text-xs text-slate-700">
                <div>
                  <span className="font-bold text-slate-400 block uppercase tracking-widest text-[9px] mb-1">Mức độ hoàn thành đề tài</span>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full rounded-full" style={{ width: `${selectedReport.percent_completed}%` }}></div>
                    </div>
                    <span className="font-mono font-bold text-blue-600">{selectedReport.percent_completed}%</span>
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-400 block uppercase tracking-widest text-[9px] mb-0.5">Sinh viên</span>
                  <p className="font-bold text-slate-900">{selectedReport.student_name} ({selectedReport.student_code})</p>
                </div>

                <div>
                  <span className="font-bold text-slate-400 block uppercase tracking-widest text-[9px] mb-0.5">Đề tài</span>
                  <p className="font-medium text-slate-800">{selectedReport.topic_name}</p>
                </div>

                <div>
                  <span className="font-bold text-slate-400 block uppercase tracking-widest text-[9px] mb-0.5">Công việc đã hoàn thành</span>
                  <p className="bg-slate-50 p-2 rounded-lg border border-slate-100 leading-relaxed text-slate-600 whitespace-pre-line">{selectedReport.completed_tasks}</p>
                </div>

                <div>
                  <span className="font-bold text-slate-400 block uppercase tracking-widest text-[9px] mb-0.5">Kế hoạch tiếp theo</span>
                  <p className="bg-slate-50 p-2 rounded-lg border border-slate-100 leading-relaxed text-slate-600 whitespace-pre-line">{selectedReport.ongoing_tasks}</p>
                </div>

                {selectedReport.problems && (
                  <div>
                    <span className="font-bold text-rose-400 block uppercase tracking-widest text-[9px] mb-0.5">Khó khăn vướng mắc</span>
                    <p className="bg-rose-50/55 p-2 rounded-lg border border-rose-100 leading-relaxed text-rose-700 whitespace-pre-line">{selectedReport.problems}</p>
                  </div>
                )}

                {/* Feedback section */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <span className="font-bold text-slate-400 block uppercase tracking-widest text-[9px]">Phản hồi từ GV hướng dẫn</span>
                  {selectedReport.feedback ? (
                    <p className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-lg whitespace-pre-line">
                      {selectedReport.feedback}
                    </p>
                  ) : user.role === "lecturer" ? (
                    <form onSubmit={handleSendFeedback} className="space-y-2">
                      <textarea
                        required
                        rows={3}
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Viết đánh giá, góp ý, sửa đổi thiết kế hoặc phân công công việc..."
                        className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                      />
                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-1.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        <Send className="h-3 w-3" />
                        <span>Gửi nhận xét</span>
                      </button>
                    </form>
                  ) : (
                    <p className="text-slate-400 italic">Chưa có đánh giá nhận xét.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6 text-center text-slate-400 text-xs">
              <MessageSquare className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              Chọn một báo cáo tiến độ tuần ở danh sách để xem chi tiết hoặc viết phản hồi hướng dẫn.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
