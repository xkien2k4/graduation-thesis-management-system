import React, { useState, useEffect } from "react";
import { 
  Bell, 
  Send, 
  Trash2, 
  Check, 
  AlertCircle, 
  Inbox,
  Clock,
  User as UserIcon
} from "lucide-react";
import { User, Notification } from "../types";

interface NotificationsViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function NotificationsView({ user, onNavigate }: NotificationsViewProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [receiverRole, setReceiverRole] = useState("all"); // all, student, lecturer
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetchNotifications();
  }, [user]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/notifications?receiver_id=${user.id}`);
      if (res.ok) {
        setNotifications(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePostNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: user.id,
          title,
          content,
          receiver_role: receiverRole
        })
      });

      if (res.ok) {
        setMessage({ type: "success", text: "Đăng thông báo thành công!" });
        setTitle("");
        setContent("");
        fetchNotifications();
      } else {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra" });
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

      {/* Intro block */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-1">Thông báo chung & Chỉ thị</h3>
        <p className="text-xs text-slate-500">
          Nơi cập nhật thông tin chỉ dẫn, thời hạn nộp bài, phân loại lịch bảo vệ đồ án tốt nghiệp đến từ Văn phòng Khoa và ban chủ nhiệm.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form: Broadcast Notification (For Admin or Lecturer only) */}
        {(user.role === "admin" || user.role === "lecturer") && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs h-fit space-y-4">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Send className="h-4.5 w-4.5 text-blue-500" />
              <span>Đăng tin thông báo mới</span>
            </h4>

            <form onSubmit={handlePostNotification} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Tiêu đề thông báo</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Thông báo dời hạn nộp báo cáo đồ án học kỳ 2"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Nhóm người nhận</label>
                <select
                  value={receiverRole}
                  onChange={(e) => setReceiverRole(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
                >
                  <option value="all">Tất cả thành viên</option>
                  <option value="student">Chỉ riêng Sinh viên</option>
                  <option value="lecturer">Chỉ riêng Giảng viên</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Nội dung chi tiết</label>
                <textarea
                  required
                  rows={5}
                  placeholder="Nhập nội dung thông báo cụ thể..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer transition"
              >
                Gửi và Đăng tải
              </button>
            </form>
          </div>
        )}

        {/* Right List representation */}
        <div className={(user.role === "admin" || user.role === "lecturer") ? "lg:col-span-2" : "lg:col-span-3"}>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs h-full">
            <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Bell className="h-4.5 w-4.5 text-blue-500 animate-swing" />
              <span>Bảng tin thông báo</span>
            </h4>

            {loading ? (
              <div className="text-center py-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Inbox className="h-12 w-12 mx-auto text-slate-200 mb-3" />
                <p className="text-xs font-medium">Chưa có thông báo nào được lưu trữ.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {notifications.map((n) => (
                  <div key={n.id} className="p-4 rounded-xl border border-slate-150 bg-slate-50/20 hover:border-slate-300 transition space-y-2">
                    <div className="flex justify-between items-start gap-4">
                      <h5 className="text-sm font-extrabold text-slate-900">{n.title}</h5>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0 font-mono">
                        <Clock className="h-3 w-3" />
                        {n.created_at ? new Date(n.created_at).toLocaleString("vi-VN") : ""}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{n.content}</p>
                    
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold">
                      <UserIcon className="h-3 w-3" />
                      <span>Được gửi bởi: {n.sender_name || "Văn phòng khoa"}</span>
                      <span>•</span>
                      <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded uppercase">Nhóm: {n.receiver_role === "all" ? "Tất cả" : n.receiver_role === "student" ? "Sinh viên" : "Giảng viên"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
