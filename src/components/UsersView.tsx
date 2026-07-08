import React, { useState, useEffect } from "react";
import { 
  Users, 
  GraduationCap, 
  Briefcase, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  AlertCircle, 
  Search,
  UserCheck,
  ShieldAlert
} from "lucide-react";
import { User, Student, Lecturer } from "../types";

interface UsersViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function UsersView({ user, onNavigate }: UsersViewProps) {
  const [activeTab, setActiveTab] = useState<"users" | "students" | "lecturers">("users");
  const [usersList, setUsersList] = useState<User[]>([]);
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [lecturersList, setLecturersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal forms
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form fields
  const [userForm, setUserForm] = useState({
    username: "",
    password: "",
    full_name: "",
    email: "",
    phone: "",
    role: "student" as any,
    student_code: "",
    class_name: "CNTT1",
    cohort: "K65",
    gpa: "3.2",
    lecturer_code: "",
    department: "Hệ thống thông tin",
    academic_title: "Thạc sĩ"
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === "users") {
        const res = await fetch("/api/admin/users");
        if (res.ok) setUsersList(await res.json());
      } else if (activeTab === "students") {
        const res = await fetch("/api/admin/students");
        if (res.ok) setStudentsList(await res.json());
      } else if (activeTab === "lecturers") {
        const res = await fetch("/api/admin/lecturers");
        if (res.ok) setLecturersList(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setUserForm({
      username: "",
      password: "123", // default
      full_name: "",
      email: "",
      phone: "",
      role: "student",
      student_code: "",
      class_name: "CNTT1",
      cohort: "K65",
      gpa: "3.2",
      lecturer_code: "",
      department: "Hệ thống thông tin",
      academic_title: "Thạc sĩ"
    });
    setShowAddUserModal(true);
  };

  const handleOpenEditModal = (u: User) => {
    setSelectedUser(u);
    setUserForm({
      username: u.username,
      password: "", // do not show
      full_name: u.full_name,
      email: u.email || "",
      phone: u.phone || "",
      role: u.role,
      student_code: u.student?.student_code || "",
      class_name: u.student?.class_name || "CNTT1",
      cohort: u.student?.cohort || "K65",
      gpa: u.student?.gpa?.toString() || "3.2",
      lecturer_code: u.lecturer?.lecturer_code || "",
      department: u.lecturer?.department || "Hệ thống thông tin",
      academic_title: u.lecturer?.academic_title || "Thạc sĩ"
    });
    setShowEditUserModal(true);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm)
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Thêm người dùng mới và phân quyền thành công!" });
        setShowAddUserModal(false);
        fetchData();
      } else {
        setMessage({ type: "error", text: data.error || "Lỗi tạo tài khoản" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm)
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Cập nhật tài khoản thành công!" });
        setShowEditUserModal(false);
        fetchData();
      } else {
        setMessage({ type: "error", text: data.error || "Lỗi cập nhật" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa tài khoản này và tất cả các thông tin liên quan?")) return;
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setMessage({ type: "success", text: "Xóa tài khoản thành công." });
        fetchData();
      } else {
        const data = await res.json();
        setMessage({ type: "error", text: data.error || "Lỗi khi xóa." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  // Searching filter
  const filteredUsers = usersList.filter((u) => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.email && u.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredStudents = studentsList.filter((s) => 
    s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.student_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.class_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredLecturers = lecturersList.filter((l) => 
    l.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.lecturer_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (user.role !== "admin") {
    return (
      <div className="bg-white p-12 text-center rounded-2xl border border-rose-100 flex flex-col items-center justify-center space-y-4">
        <ShieldAlert className="h-12 w-12 text-rose-500" />
        <h3 className="text-base font-extrabold text-slate-900">Từ chối truy cập</h3>
        <p className="text-xs text-slate-500">Chỉ Quản trị viên (Admin) mới có quyền truy cập vào phân mục Quản lý hệ thống nhân lực.</p>
      </div>
    );
  }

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

      {/* Intro Header & Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Quản lý Tài khoản & Nhân lực</h3>
            <p className="text-xs text-slate-500">
              Quản trị viên có toàn quyền kiểm soát danh sách người dùng, hồ sơ học tập sinh viên và thông tin bộ môn của giảng viên.
            </p>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm thành viên mới</span>
          </button>
        </div>

        {/* Tab Header Selector */}
        <div className="bg-slate-50/50 px-6 py-2.5 flex gap-2 border-b border-slate-100">
          <button
            onClick={() => { setActiveTab("users"); setSearchQuery(""); }}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              activeTab === "users" ? "bg-white border border-slate-200 text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Tài khoản hệ thống ({usersList.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab("students"); setSearchQuery(""); }}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              activeTab === "students" ? "bg-white border border-slate-200 text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Sinh viên ({studentsList.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab("lecturers"); setSearchQuery(""); }}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              activeTab === "lecturers" ? "bg-white border border-slate-200 text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Giảng viên ({lecturersList.length})</span>
          </button>
        </div>

        {/* Search tool block */}
        <div className="p-4 bg-white flex items-center">
          <div className="relative w-full max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="Tìm kiếm nhanh họ tên, mã số, phòng ban..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Main Table representation */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            {activeTab === "users" && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                    <th className="p-4">Tài khoản (Username)</th>
                    <th className="p-4">Họ và tên</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Vai trò (Role)</th>
                    <th className="p-4">Trạng thái</th>
                    <th className="p-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const resolvedRole = u.role || (u.role_id === 1 ? "admin" : u.role_id === 2 ? "lecturer" : "student");
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/50">
                        <td className="p-4 font-bold text-slate-900">{u.username}</td>
                        <td className="p-4 font-semibold text-slate-700">{u.full_name}</td>
                        <td className="p-4 text-slate-500">{u.email || "—"}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            resolvedRole === "admin" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                            resolvedRole === "lecturer" ? "bg-indigo-50 text-indigo-700 border border-indigo-100" :
                            "bg-blue-50 text-blue-700 border border-blue-100"
                          }`}>
                            {resolvedRole === "admin" ? "Admin" : resolvedRole === "lecturer" ? "Giảng viên" : "Sinh viên"}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                            <UserCheck className="h-3 w-3" />
                            Hoạt động
                          </span>
                        </td>
                        <td className="p-4 text-right space-x-1.5">
                          <button onClick={() => handleOpenEditModal(u)} className="p-1.5 hover:bg-slate-200 rounded text-slate-500 transition">
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDeleteUser(u.id)} className="p-1.5 hover:bg-rose-100 rounded text-rose-600 transition">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {activeTab === "students" && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                    <th className="p-4">Mã sinh viên</th>
                    <th className="p-4">Họ và tên</th>
                    <th className="p-4">Lớp quản lý</th>
                    <th className="p-4">Khóa</th>
                    <th className="p-4">Điểm GPA tích lũy</th>
                    <th className="p-4">Trạng thái đăng ký</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-bold text-slate-900">{s.student_code}</td>
                      <td className="p-4 font-semibold text-slate-700">{s.full_name}</td>
                      <td className="p-4 text-slate-600">{s.class_name}</td>
                      <td className="p-4 text-slate-500 font-mono">{s.cohort}</td>
                      <td className="p-4 font-mono font-bold text-blue-600">{s.gpa}</td>
                      <td className="p-4">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          s.active_thesis_title ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-slate-100 text-slate-500"
                        }`}>
                          {s.active_thesis_title ? "Đã ghép đề tài" : "Chưa đăng ký"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === "lecturers" && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                    <th className="p-4">Mã giảng viên</th>
                    <th className="p-4">Họ và tên</th>
                    <th className="p-4">Bộ môn quản lý</th>
                    <th className="p-4">Học hàm / Học vị</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Số điện thoại</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLecturers.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-bold text-slate-900">{l.lecturer_code}</td>
                      <td className="p-4 font-semibold text-slate-700">{l.full_name}</td>
                      <td className="p-4 text-slate-600 font-bold">{l.department}</td>
                      <td className="p-4 text-slate-500 font-medium">{l.academic_title}</td>
                      <td className="p-4 text-slate-500">{l.email || "—"}</td>
                      <td className="p-4 text-slate-500">{l.phone || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="text-base font-bold">Thành viên mới & Cấp tài khoản</h3>
              <button onClick={() => setShowAddUserModal(false)} className="text-slate-300 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Tài khoản (Username)</label>
                  <input
                    type="text"
                    required
                    value={userForm.username}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mật khẩu ban đầu</label>
                  <input
                    type="password"
                    required
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Họ và tên đầy đủ</label>
                  <input
                    type="text"
                    required
                    value={userForm.full_name}
                    onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Vai trò hệ thống</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="student">Sinh viên (Student)</option>
                    <option value="lecturer">Giảng viên (Lecturer)</option>
                    <option value="admin">Quản trị viên (Admin)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Thư điện tử (Email)</label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Số điện thoại</label>
                  <input
                    type="tel"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              {/* Conditional parameters based on role */}
              {userForm.role === "student" && (
                <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-xl space-y-4">
                  <h4 className="text-xs font-black text-blue-800 uppercase tracking-wider">Thông tin hồ sơ Sinh viên</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Mã sinh viên (MSSV)</label>
                      <input
                        type="text"
                        required
                        value={userForm.student_code}
                        onChange={(e) => setUserForm({ ...userForm, student_code: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Lớp niên chế</label>
                      <input
                        type="text"
                        required
                        value={userForm.class_name}
                        onChange={(e) => setUserForm({ ...userForm, class_name: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Khóa học (Cohort)</label>
                      <input
                        type="text"
                        required
                        value={userForm.cohort}
                        onChange={(e) => setUserForm({ ...userForm, cohort: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Điểm GPA tích lũy</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="4.0"
                        required
                        value={userForm.gpa}
                        onChange={(e) => setUserForm({ ...userForm, gpa: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {userForm.role === "lecturer" && (
                <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-4">
                  <h4 className="text-xs font-black text-indigo-800 uppercase tracking-wider">Thông tin bộ môn Giảng viên</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Mã giảng viên (MSGV)</label>
                      <input
                        type="text"
                        required
                        value={userForm.lecturer_code}
                        onChange={(e) => setUserForm({ ...userForm, lecturer_code: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Bộ môn công tác</label>
                      <select
                        value={userForm.department}
                        onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="Hệ thống thông tin">Hệ thống thông tin</option>
                        <option value="Công nghệ phần mềm">Công nghệ phần mềm</option>
                        <option value="Khoa học máy tính">Khoa học máy tính</option>
                        <option value="Mạng máy tính & Truyền thông">Mạng máy tính & Truyền thông</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Học hàm / Học vị</label>
                      <input
                        type="text"
                        required
                        placeholder="Thạc sĩ, Tiến sĩ, PGS.TS..."
                        value={userForm.academic_title}
                        onChange={(e) => setUserForm({ ...userForm, academic_title: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Xác nhận tạo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditUserModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="text-base font-bold">Chỉnh sửa Tài khoản</h3>
              <button onClick={() => setShowEditUserModal(false)} className="text-slate-300 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleUpdateUser} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Họ và tên đầy đủ</label>
                  <input
                    type="text"
                    required
                    value={userForm.full_name}
                    onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Mật khẩu mới (Để trống nếu giữ nguyên)</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Thư điện tử (Email)</label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Số điện thoại</label>
                  <input
                    type="tel"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              {/* Conditional profile blocks */}
              {selectedUser?.role === "student" && (
                <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-xl space-y-4">
                  <h4 className="text-xs font-black text-blue-800 uppercase tracking-wider">Thông tin Sinh viên</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Lớp niên chế</label>
                      <input
                        type="text"
                        required
                        value={userForm.class_name}
                        onChange={(e) => setUserForm({ ...userForm, class_name: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Khóa học (Cohort)</label>
                      <input
                        type="text"
                        required
                        value={userForm.cohort}
                        onChange={(e) => setUserForm({ ...userForm, cohort: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Điểm GPA tích lũy</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="4.0"
                        required
                        value={userForm.gpa}
                        onChange={(e) => setUserForm({ ...userForm, gpa: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedUser?.role === "lecturer" && (
                <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-4">
                  <h4 className="text-xs font-black text-indigo-800 uppercase tracking-wider">Thông tin Giảng viên</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Bộ môn công tác</label>
                      <select
                        value={userForm.department}
                        onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="Hệ thống thông tin">Hệ thống thông tin</option>
                        <option value="Công nghệ phần mềm">Công nghệ phần mềm</option>
                        <option value="Khoa học máy tính">Khoa học máy tính</option>
                        <option value="Mạng máy tính & Truyền thông">Mạng máy tính & Truyền thông</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Học hàm / Học vị</label>
                      <input
                        type="text"
                        required
                        value={userForm.academic_title}
                        onChange={(e) => setUserForm({ ...userForm, academic_title: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditUserModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer"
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
