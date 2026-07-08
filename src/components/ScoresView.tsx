import React, { useState, useEffect } from "react";
import { 
  Award, 
  Check, 
  AlertCircle, 
  Edit2, 
  Plus, 
  ChevronRight,
  BookOpen,
  User as UserIcon,
  Inbox
} from "lucide-react";
import { User, ThesisScore } from "../types";

interface ScoresViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function ScoresView({ user, onNavigate }: ScoresViewProps) {
  const [scores, setScores] = useState<ThesisScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [approvedStudents, setApprovedStudents] = useState<any[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Score Form State
  const [formData, setFormData] = useState({
    registration_id: "",
    president_score: 8.0,
    reviewer_score: 8.0,
    secretary_score: 8.0,
    feedback: ""
  });

  useEffect(() => {
    fetchScores();
    if (user.role !== "student") {
      fetchApprovedStudents();
    }
  }, [user]);

  const fetchScores = async () => {
    setLoading(true);
    try {
      let url = "/api/scores";
      if (user.role === "student") {
        url = `/api/scores?student_id=${user.student?.id}`;
      } else if (user.role === "lecturer") {
        url = `/api/scores?lecturer_id=${user.lecturer?.id}`;
      }
      
      const res = await fetch(url);
      if (res.ok) {
        setScores(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchApprovedStudents = async () => {
    try {
      const res = await fetch("/api/registrations");
      if (res.ok) {
        const data = await res.json();
        // Only student registrations approved
        setApprovedStudents(data.filter((r: any) => r.status === "approved"));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateScore = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    // Calculate final score: (President + Reviewer + Secretary) / 3
    const final_score = parseFloat((
      (Number(formData.president_score) + 
       Number(formData.reviewer_score) + 
       Number(formData.secretary_score)) / 3
    ).toFixed(1));

    try {
      const res = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registration_id: Number(formData.registration_id),
          president_score: Number(formData.president_score),
          reviewer_score: Number(formData.reviewer_score),
          secretary_score: Number(formData.secretary_score),
          final_score,
          feedback: formData.feedback
        })
      });

      if (res.ok) {
        setMessage({ type: "success", text: "Nhập điểm và đánh giá đồ án thành công!" });
        setShowAddForm(false);
        setFormData({
          registration_id: "",
          president_score: 8.0,
          reviewer_score: 8.0,
          secretary_score: 8.0,
          feedback: ""
        });
        fetchScores();
      } else {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Lỗi nhập điểm" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const getGradeClassification = (score: number) => {
    if (score >= 9.0) return { label: "Xuất sắc (A+)", color: "bg-amber-100 text-amber-800" };
    if (score >= 8.5) return { label: "Giỏi (A)", color: "bg-emerald-100 text-emerald-800" };
    if (score >= 7.0) return { label: "Khá (B)", color: "bg-blue-100 text-blue-800" };
    if (score >= 5.5) return { label: "Trung bình (C)", color: "bg-slate-100 text-slate-800" };
    if (score >= 4.0) return { label: "Yếu (D)", color: "bg-orange-100 text-orange-800" };
    return { label: "Không đạt (F)", color: "bg-rose-100 text-rose-800" };
  };

  return (
    <div className="space-y-6">
      {/* Alert Messages */}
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
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Kết quả & Điểm số Đồ án</h3>
          <p className="text-xs text-slate-500">
            {user.role === "student" 
              ? "Bảng điểm chi tiết đồ án tốt nghiệp từ Giảng viên hướng dẫn, Giảng viên phản biện và Hội đồng chấm." 
              : "Quản lý điểm quá trình, điểm hướng dẫn, phản biện và chấm điểm hội đồng chính thức cho sinh viên."}
          </p>
        </div>

        {user.role !== "student" && !showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Nhập điểm đồ án mới</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form: Inputting grades (For admin/lecturer/committee) */}
        {showAddForm && (
          <div className="bg-white p-6 rounded-2xl border border-slate-300 shadow-md h-fit space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h4 className="text-sm font-extrabold text-slate-900">Phiếu đánh giá & chấm điểm</h4>
              <button 
                onClick={() => setShowAddForm(false)} 
                className="text-xs font-bold text-slate-500 hover:text-slate-700"
              >
                Đóng
              </button>
            </div>

            <form onSubmit={handleCreateScore} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Sinh viên bảo vệ</label>
                <select
                  required
                  value={formData.registration_id}
                  onChange={(e) => setFormData({ ...formData, registration_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">-- Chọn sinh viên --</option>
                  {approvedStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.student_name} ({s.student_code}) - {s.topic_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs text-slate-700 font-semibold">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Chủ tịch HĐ</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    required
                    value={formData.president_score}
                    onChange={(e) => setFormData({ ...formData, president_score: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Phản biện</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    required
                    value={formData.reviewer_score}
                    onChange={(e) => setFormData({ ...formData, reviewer_score: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Thư ký</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    required
                    value={formData.secretary_score}
                    onChange={(e) => setFormData({ ...formData, secretary_score: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100 flex justify-between items-center text-xs">
                <span className="font-bold text-blue-800">Điểm tổng kết ước tính:</span>
                <span className="font-black text-blue-700 text-sm font-mono">
                  {parseFloat((
                    (Number(formData.president_score) + 
                     Number(formData.reviewer_score) + 
                     Number(formData.secretary_score)) / 3
                  ).toFixed(1))}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Nhận xét chi tiết (Nhược điểm, Ưu điểm)</label>
                <textarea
                  required
                  rows={3}
                  value={formData.feedback}
                  onChange={(e) => setFormData({ ...formData, feedback: e.target.value })}
                  placeholder="Ghi nhận xét của Hội đồng về tính thực tiễn, mức độ hoàn thiện sản phẩm..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Xác nhận lưu điểm
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Right List of Scores */}
        <div className={showAddForm ? "lg:col-span-2" : "lg:col-span-3"}>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs h-full space-y-4">
            <h4 className="text-sm font-extrabold text-slate-900">Danh sách bảng điểm chính thức</h4>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : scores.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Inbox className="h-12 w-12 mx-auto text-slate-200 mb-3" />
                <p className="text-xs font-medium">Chưa có kết quả điểm số đồ án tốt nghiệp nào được cập nhật.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {scores.map((sc) => {
                  const classification = getGradeClassification(sc.final_score);
                  return (
                    <div key={sc.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                      {/* Title block */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-3">
                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 font-semibold font-mono">Mã bản ghi điểm: #{sc.id}</span>
                          <h5 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                            <BookOpen className="h-4 w-4 text-blue-500 shrink-0" />
                            <span>Đề tài: {sc.topic_name}</span>
                          </h5>
                          <div className="flex items-center gap-1 text-xs text-slate-600">
                            <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                            <span className="font-bold">Sinh viên: {sc.student_name} ({sc.student_code}) • Lớp {sc.class_name}</span>
                          </div>
                        </div>

                        {/* Average Score Badge */}
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right">
                            <span className="text-[9px] text-slate-400 font-bold uppercase block">ĐIỂM TỔNG KẾT</span>
                            <span className="text-2xl font-black text-blue-600 font-mono">{sc.final_score}</span>
                          </div>
                          <span className={`px-2.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider ${classification.color}`}>
                            {classification.label}
                          </span>
                        </div>
                      </div>

                      {/* Score breakdown metrics grids */}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 bg-white border border-slate-200 rounded-xl text-center">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Chủ tịch Hội đồng</span>
                          <span className="text-base font-black text-slate-800 font-mono mt-1 block">{sc.president_score}</span>
                        </div>
                        <div className="p-3 bg-white border border-slate-200 rounded-xl text-center">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Ủy viên Phản biện</span>
                          <span className="text-base font-black text-slate-800 font-mono mt-1 block">{sc.reviewer_score}</span>
                        </div>
                        <div className="p-3 bg-white border border-slate-200 rounded-xl text-center">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Ủy viên Thư ký</span>
                          <span className="text-base font-black text-slate-800 font-mono mt-1 block">{sc.secretary_score}</span>
                        </div>
                      </div>

                      {/* Reviewer / committee feedback comments */}
                      {sc.feedback && (
                        <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
                          <span className="font-black text-slate-800 block mb-1">Nhận xét chi tiết từ Hội đồng:</span>
                          <p className="text-slate-600 whitespace-pre-line leading-relaxed">{sc.feedback}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
