import React, { useState, useEffect } from "react";
import { 
  Search, 
  Filter, 
  Plus, 
  Edit2, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  BookOpen, 
  Info,
  ChevronDown
} from "lucide-react";
import { User, Topic } from "../types";

interface TopicsViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function TopicsView({ user, onNavigate }: TopicsViewProps) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTerm, setActiveTerm] = useState<number>(2); // Default to term 2 (active)
  const [terms, setTerms] = useState<any[]>([]);
  const [lecturers, setLecturers] = useState<any[]>([]);

  // Modal / Form States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  
  const [formData, setFormData] = useState({
    topic_name: "",
    description: "",
    requirements: "",
    lecturer_id: user.lecturer?.id || 1,
    academic_term_id: 2,
    max_students: 1,
    status: "pending" as any
  });

  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetchTopics();
    fetchTerms();
    fetchLecturers();
  }, []);

  const fetchTopics = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/topics");
      if (res.ok) {
        const data = await res.json();
        setTopics(data);
      }
    } catch (err) {
      console.error("Error fetching topics", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTerms = async () => {
    try {
      const res = await fetch("/api/terms");
      if (res.ok) {
        const data = await res.json();
        setTerms(data);
      }
    } catch (err) {
      console.error("Error terms", err);
    }
  };

  const fetchLecturers = async () => {
    try {
      const res = await fetch("/api/lecturers");
      if (res.ok) {
        const data = await res.json();
        setLecturers(data);
      }
    } catch (err) {
      console.error("Error fetching lecturers", err);
    }
  };

  const handleOpenAddModal = () => {
    setFormData({
      topic_name: "",
      description: "",
      requirements: "",
      lecturer_id: user.role === "student" ? (lecturers[0]?.id || 1) : (user.lecturer?.id || 1),
      academic_term_id: activeTerm,
      max_students: 1,
      status: user.role === "admin" ? "approved" : "pending"
    });
    setShowAddModal(true);
  };

  const handleOpenEditModal = (topic: Topic) => {
    setSelectedTopic(topic);
    setFormData({
      topic_name: topic.topic_name,
      description: topic.description,
      requirements: topic.requirements,
      lecturer_id: topic.lecturer_id,
      academic_term_id: topic.academic_term_id,
      max_students: topic.max_students,
      status: topic.status
    });
    setShowEditModal(true);
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const bodyData = {
        ...formData,
        proposed_by_student_id: user.role === "student" ? user.student?.id : undefined
      };
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData)
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ 
          type: "success", 
          text: user.role === "student" 
            ? "Đề xuất đề tài thành công! Chờ giảng viên và khoa phê duyệt." 
            : "Thêm đề tài mới thành công!" 
        });
        setShowAddModal(false);
        fetchTopics();
      } else {
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleUpdateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopic) return;
    setMessage(null);
    try {
      const res = await fetch(`/api/topics/${selectedTopic.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Cập nhật đề tài thành công!" });
        setShowEditModal(false);
        fetchTopics();
      } else {
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleDeleteTopic = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa đề tài này?")) return;
    setMessage(null);
    try {
      const res = await fetch(`/api/topics/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setMessage({ type: "success", text: "Xóa đề tài thành công." });
        fetchTopics();
      } else {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Lỗi xóa đề tài." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleStatusChange = async (topicId: number, status: string) => {
    try {
      const res = await fetch(`/api/topics/${topicId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setMessage({ type: "success", text: "Thay đổi trạng thái đề tài thành công." });
        fetchTopics();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterTopic = async (topicId: number) => {
    if (!user.student) {
      alert("Chỉ sinh viên mới thực hiện đăng ký đề tài.");
      return;
    }
    setMessage(null);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: user.student.id,
          topic_id: topicId
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Đăng ký đề tài thành công! Chờ giảng viên và khoa phê duyệt.");
        onNavigate("registrations");
      } else {
        alert(data.error || "Đăng ký thất bại.");
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Search & Filter processing
  const filteredTopics = topics.filter((t) => {
    const matchesSearch = 
      t.topic_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.lecturer_name && t.lecturer_name.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    
    // Admin & Lecturer see all status. Students can only see approved/open topics OR topics proposed by themselves
    const isVisibleToRole = 
      user.role !== "student" || 
      t.status === "approved" || 
      t.status === "open" ||
      (user.student && (t as any).proposed_by_student_id === user.student.id);

    return matchesSearch && matchesStatus && isVisibleToRole;
  });

  return (
    <div className="space-y-6">
      {/* Alert Message Banner */}
      {message && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-sm ${
          message.type === "success" 
            ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
            : "bg-red-50 border-red-200 text-red-800"
        }`}>
          {message.type === "success" ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span className="font-medium">{message.text}</span>
          <button onClick={() => setMessage(null)} className="ml-auto hover:opacity-75">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Control Header Row */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="Tìm kiếm đề tài, mô tả, giảng viên..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Filter className="h-4 w-4" />
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-9 pr-8 py-2 border border-slate-200 rounded-lg text-slate-700 text-sm focus:outline-none bg-white appearance-none cursor-pointer"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="pending">Chờ phê duyệt</option>
              <option value="approved">Đã phê duyệt</option>
              <option value="rejected">Từ chối</option>
            </select>
          </div>
        </div>

        {/* Add Button depending on role */}
        {(user.role === "admin" || user.role === "lecturer" || user.role === "student") && (
          <button
            onClick={handleOpenAddModal}
            className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{user.role === "student" ? "Tự đề xuất đề tài" : "Đề xuất đề tài mới"}</span>
          </button>
        )}
      </div>

      {/* Grid List representation of Topics */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
          <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-medium">Không tìm thấy đề tài nào phù hợp.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredTopics.map((topic) => {
            const isOwner = user.role === "lecturer" && topic.lecturer_id === user.lecturer?.id;
            const isAdmin = user.role === "admin";
            return (
              <div key={topic.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col hover:shadow-md transition">
                <div className="p-6 flex-1 space-y-4">
                  {/* Badge & Topic title */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-start gap-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        topic.status === "approved" 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          : topic.status === "pending"
                          ? "bg-amber-50 text-amber-700 border border-amber-100"
                          : "bg-rose-50 text-rose-700 border border-rose-100"
                      }`}>
                        {topic.status === "approved" ? "Đã duyệt" : topic.status === "pending" ? "Chờ duyệt" : "Từ chối"}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        Học kỳ {topic.academic_term_id}
                      </span>
                    </div>
                    <h4 className="text-base font-extrabold text-slate-900 tracking-tight leading-snug">
                      {topic.topic_name}
                    </h4>
                  </div>

                  {/* Lecturer profile / author info */}
                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="h-7 w-7 rounded-full bg-slate-200 text-slate-600 font-bold text-xs flex items-center justify-center">
                      GV
                    </span>
                    <div className="text-xs">
                      <span className="font-bold text-slate-700 block">{topic.lecturer_name}</span>
                      <span className="text-slate-400">Giảng viên hướng dẫn</span>
                    </div>
                  </div>

                  {/* Description & Requirement details */}
                  <div className="space-y-3">
                    <div>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Mô tả đề tài</span>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{topic.description}</p>
                    </div>

                    {topic.requirements && (
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Yêu cầu chuyên môn</span>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 italic">{topic.requirements}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="px-6 py-4 bg-slate-50 rounded-b-2xl border-t border-slate-100 flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold text-slate-500">
                    Tối đa: {topic.max_students} Sinh viên
                  </span>

                  <div className="flex items-center gap-2">
                    {/* Student registers approved topics */}
                    {user.role === "student" && topic.status === "approved" && (
                      <button
                        onClick={() => handleRegisterTopic(topic.id)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                      >
                        Đăng ký đề tài này
                      </button>
                    )}

                    {/* Admin status approval switch */}
                    {isAdmin && topic.status === "pending" && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleStatusChange(topic.id, "approved")}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Duyệt
                        </button>
                        <button
                          onClick={() => handleStatusChange(topic.id, "rejected")}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Từ chối
                        </button>
                      </div>
                    )}

                    {/* Lecturer / Admin update & delete rights */}
                    {(isAdmin || isOwner) && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEditModal(topic)}
                          className="p-1.5 hover:bg-slate-200 text-slate-500 rounded-lg transition"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTopic(topic.id)}
                          className="p-1.5 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Proposal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Đề xuất Đề tài Đồ án mới</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-300 hover:text-white">
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTopic} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Tên đề tài</label>
                <input
                  type="text"
                  required
                  value={formData.topic_name}
                  onChange={(e) => setFormData({ ...formData, topic_name: e.target.value })}
                  placeholder="Ví dụ: Xây dựng Website thương mại điện tử tích hợp thanh toán Stripe"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mô tả mục tiêu & phạm vi</label>
                <textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ghi rõ quy mô, công nghệ ứng dụng chính, sản phẩm dự kiến bàn giao..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {user.role !== "student" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Yêu cầu đối với sinh viên</label>
                  <textarea
                    rows={2}
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    placeholder="Kiến thức nền tảng cần có, điểm môn học yêu cầu tối thiểu..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Số sinh viên thực hiện</label>
                  <select
                    value={formData.max_students}
                    onChange={(e) => setFormData({ ...formData, max_students: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                  >
                    <option value={1}>1 Sinh viên</option>
                    <option value={2}>2 Sinh viên</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Học kỳ / Đợt</label>
                  <select
                    value={formData.academic_term_id}
                    onChange={(e) => setFormData({ ...formData, academic_term_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                  >
                    {terms.map((t) => (
                      <option key={t.id} value={t.id}>{t.term_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {(user.role === "student" || user.role === "admin") && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Giảng viên hướng dẫn mong muốn</label>
                  <select
                    value={formData.lecturer_id}
                    onChange={(e) => setFormData({ ...formData, lecturer_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                  >
                    {lecturers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.academic_title} {l.full_name} ({l.department})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold cursor-pointer"
                >
                  Gửi đề xuất
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Chỉnh sửa Đề tài Đồ án</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-300 hover:text-white">
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTopic} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Tên đề tài</label>
                <input
                  type="text"
                  required
                  value={formData.topic_name}
                  onChange={(e) => setFormData({ ...formData, topic_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mô tả mục tiêu & phạm vi</label>
                <textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {user.role !== "student" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Yêu cầu đối với sinh viên</label>
                  <textarea
                    rows={2}
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Số sinh viên thực hiện</label>
                  <select
                    value={formData.max_students}
                    onChange={(e) => setFormData({ ...formData, max_students: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white"
                  >
                    <option value={1}>1 Sinh viên</option>
                    <option value={2}>2 Sinh viên</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Trạng thái đề tài</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    disabled={user.role !== "admin"}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white disabled:opacity-50"
                  >
                    <option value="pending">Chờ duyệt (Pending)</option>
                    <option value="approved">Đã phê duyệt (Approved)</option>
                    <option value="rejected">Từ chối (Rejected)</option>
                    <option value="open">Mở đăng ký (Open)</option>
                    <option value="closed">Đã đóng (Closed)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
