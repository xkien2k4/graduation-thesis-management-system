import React, { useState } from "react";
import { 
  User as UserIcon, 
  Lock, 
  Mail, 
  Phone, 
  Check, 
  AlertCircle, 
  Key,
  GraduationCap,
  Briefcase
} from "lucide-react";
import { User } from "../types";

interface ProfileViewProps {
  user: User;
  onUpdateUser: (updatedUser: User) => void;
}

export default function ProfileView({ user, onUpdateUser }: ProfileViewProps) {
  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (password && password !== confirmPassword) {
      setMessage({ type: "error", text: "Mật khẩu xác nhận không khớp!" });
      return;
    }

    try {
      const res = await fetch("/api/profile/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          full_name: fullName,
          email,
          phone,
          password: password || undefined
        })
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Cập nhật hồ sơ cá nhân thành công!" });
        setPassword("");
        setConfirmPassword("");
        onUpdateUser(data.user);
      } else {
        setMessage({ type: "error", text: data.error || "Có lỗi xảy ra" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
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

      {/* Header Profile card summary */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-950 rounded-2xl p-6 text-white flex flex-col md:flex-row items-center gap-6 shadow-md border border-slate-700">
        <div className="h-16 w-16 md:h-20 md:w-20 rounded-full bg-blue-600 border-4 border-slate-700 flex items-center justify-center font-black text-2xl">
          {user.full_name.charAt(0)}
        </div>

        <div className="space-y-2 text-center md:text-left flex-1">
          <h3 className="text-xl font-extrabold tracking-tight">{user.full_name}</h3>
          <div className="flex flex-wrap justify-center md:justify-start gap-2">
            <span className="bg-slate-800 text-slate-300 text-xs px-2.5 py-1 rounded-md border border-slate-750">
              Tài khoản: <strong className="text-white font-mono">{user.username}</strong>
            </span>
            <span className="bg-slate-800 text-slate-300 text-xs px-2.5 py-1 rounded-md border border-slate-750 font-bold capitalize">
              {user.role === "admin" ? "Quản trị viên" : user.role === "lecturer" ? "Giảng viên" : "Sinh viên"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Fixed profile credentials read-only metadata */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1.5">HỒ SƠ HỆ THỐNG</h4>
            
            {user.student && (
              <div className="space-y-3.5 text-xs text-slate-700">
                <div className="flex items-start gap-2">
                  <GraduationCap className="h-4.5 w-4.5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Mã sinh viên</span>
                    <p className="font-bold font-mono text-slate-900">{user.student.student_code}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <UserIcon className="h-4.5 w-4.5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Lớp học niên chế</span>
                    <p className="font-semibold text-slate-900">{user.student.class_name}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <UserIcon className="h-4.5 w-4.5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Khóa</span>
                    <p className="font-semibold text-slate-900">{user.student.cohort}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Check className="h-4.5 w-4.5 text-blue-500 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">GPA tích lũy</span>
                    <p className="font-black text-blue-600 font-mono text-sm">{user.student.gpa}</p>
                  </div>
                </div>
              </div>
            )}

            {user.lecturer && (
              <div className="space-y-3.5 text-xs text-slate-700">
                <div className="flex items-start gap-2">
                  <Briefcase className="h-4.5 w-4.5 text-indigo-500 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Mã giảng viên</span>
                    <p className="font-bold font-mono text-slate-900">{user.lecturer.lecturer_code}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Briefcase className="h-4.5 w-4.5 text-indigo-500 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Bộ môn khoa</span>
                    <p className="font-semibold text-slate-900">{user.lecturer.department}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Briefcase className="h-4.5 w-4.5 text-indigo-500 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Học hàm / Học vị</span>
                    <p className="font-semibold text-slate-900">{user.lecturer.academic_title}</p>
                  </div>
                </div>
              </div>
            )}

            {!user.student && !user.lecturer && (
              <p className="text-slate-400 italic text-xs">Hồ sơ quản trị viên cao cấp, không liên kết phòng ban học vụ.</p>
            )}
          </div>
        </div>

        {/* Right Columns: Edit inputs */}
        <div className="md:col-span-2">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <h4 className="text-sm font-bold text-slate-900 mb-4 border-b border-slate-100 pb-2">Thiết lập & Bảo mật tài khoản</h4>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Họ và tên</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <UserIcon className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Số điện thoại</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Phone className="h-4 w-4" />
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Thư điện tử (Email)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Mail className="h-4 w-4" />
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Password update fields */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-4 mt-4">
                <h5 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Key className="h-4 w-4 text-blue-500" />
                  <span>Thay đổi mật khẩu đăng nhập</span>
                </h5>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Mật khẩu mới</label>
                    <input
                      type="password"
                      placeholder="Để trống nếu giữ nguyên"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="px-3 py-2 w-full border border-slate-200 bg-white rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Xác nhận mật khẩu mới</label>
                    <input
                      type="password"
                      placeholder="Để trống nếu giữ nguyên"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="px-3 py-2 w-full border border-slate-200 bg-white rounded-lg text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer transition shadow-xs"
                >
                  Lưu thay đổi hồ sơ
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
