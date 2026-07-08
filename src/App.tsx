import React, { useState, useEffect } from "react";
import { 
  User as UserIcon, 
  Lock, 
  LogOut, 
  BookOpen, 
  Users, 
  GraduationCap, 
  FolderKanban, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  FileText, 
  Database, 
  Bell, 
  Calendar, 
  Settings, 
  Award, 
  FileUp, 
  Plus, 
  Search, 
  Filter, 
  X,
  Menu
} from "lucide-react";
import { User, Topic, TopicRegistration, Notification } from "./types";

// Import our modular components
import DashboardView from "./components/DashboardView";
import TopicsView from "./components/TopicsView";
import RegistrationsView from "./components/RegistrationsView";
import ProgressView from "./components/ProgressView";
import DocumentsView from "./components/DocumentsView";
import CommitteesView from "./components/CommitteesView";
import ScoresView from "./components/ScoresView";
import UsersView from "./components/UsersView";
import NotificationsView from "./components/NotificationsView";
import ProfileView from "./components/ProfileView";
import fitLogo from "./assets/images/logo.png";

export default function App() {
  // Authentication State
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  
  // Login Form State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // App Navigation / View State
  const [currentView, setCurrentView] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Common State
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);

  // Load user session on start
  useEffect(() => {
    const savedUserStr = localStorage.getItem("user");
    const savedToken = localStorage.getItem("token");
    if (savedUserStr && savedToken) {
      const parsedUser = JSON.parse(savedUserStr);
      setUser(parsedUser);
      setToken(savedToken);

      // Refresh user details from server to get any database changes immediately
      fetch("/api/admin/users")
        .then((res) => res.json())
        .then((users) => {
          if (Array.isArray(users)) {
            const freshUser = users.find((u: any) => u.id === parsedUser.id);
            if (freshUser) {
              const mergedUser = {
                ...parsedUser,
                ...freshUser,
                // preserve nested relations if any
                student: parsedUser.student,
                lecturer: parsedUser.lecturer
              };
              setUser(mergedUser);
              localStorage.setItem("user", JSON.stringify(mergedUser));
            }
          }
        })
        .catch((err) => console.error("Error refreshing session user data", err));
    }
  }, []);

  // Fetch notifications count when logged in
  useEffect(() => {
    if (user) {
      fetch(`/api/notifications?receiver_id=${user.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setNotifications(data);
            setNotificationCount(data.filter((n: any) => n.is_read === 0).length);
          }
        })
        .catch((err) => console.error("Error fetching notifications", err));
    }
  }, [user, currentView]);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Đăng nhập không thành công.");
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);
      setCurrentView("dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Quick Login Utility
  const handleQuickLogin = (uname: string, pword: string) => {
    setUsername(uname);
    setPassword(pword);
    setError(null);
  };

  // Handle Logout
  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setUsername("");
    setPassword("");
    setCurrentView("dashboard");
  };

  // Auth Guard
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          {/* Logo / Heading */}
          <div className="flex justify-center">
            <img 
              src={fitLogo} 
              alt="FIT Logo" 
              className="h-24 w-24 rounded-full object-cover border-4 border-blue-600/10 shadow-lg bg-white shrink-0" 
              referrerPolicy="no-referrer" 
            />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-950 tracking-tight">
            Khoa Công Nghệ Thông Tin
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500">
            Hệ thống quản lý đồ án tốt nghiệp sinh viên
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-xl rounded-2xl border border-slate-100 sm:px-10">
            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg flex items-center text-sm gap-2">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form className="space-y-6" onSubmit={handleLogin}>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Tên đăng nhập
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="Nhập tài khoản"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  Mật khẩu
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-5 w-5" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition"
                >
                  {loading ? "Đang kết nối..." : "Đăng nhập hệ thống"}
                </button>
              </div>
            </form>

            {/* Quick Login Section for Developer Convenience */}
            <div className="mt-8 border-t border-slate-100 pt-6">
              <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider block text-center mb-4">
                ĐĂNG NHẬP NHANH (MẪU)
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleQuickLogin("admin", "admin")}
                  className="flex flex-col items-center justify-center p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
                >
                  <UserIcon className="h-5 w-5 text-amber-500" />
                  <span className="text-[11px] font-bold mt-1 text-slate-700">Admin</span>
                  <span className="text-[9px] font-mono text-slate-400">admin / admin</span>
                </button>
                <button
                  onClick={() => handleQuickLogin("hoangvn@dhhp.edu.vn", "123456")}
                  className="flex flex-col items-center justify-center p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
                >
                  <Users className="h-5 w-5 text-emerald-500" />
                  <span className="text-[11px] font-bold mt-1 text-slate-700">Giảng viên</span>
                  <span className="text-[9px] font-mono text-slate-400">@dhhp... / 123456</span>
                </button>
                <button
                  onClick={() => handleQuickLogin("223148201057", "123456")}
                  className="flex flex-col items-center justify-center p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
                >
                  <GraduationCap className="h-5 w-5 text-indigo-500" />
                  <span className="text-[11px] font-bold mt-1 text-slate-700">Sinh viên</span>
                  <span className="text-[9px] font-mono text-slate-400">2231482... / 123456</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Define navigation sections depending on Role
  const roleName = user.role; // 'admin', 'lecturer', 'student'

  const navigationItems = [
    { view: "dashboard", label: "Tổng quan", icon: FolderKanban, roles: ["admin", "lecturer", "student"] },
    { 
      view: "topics", 
      label: roleName === "student" ? "Danh mục đề tài" : "Quản lý đề tài", 
      icon: BookOpen, 
      roles: ["admin", "lecturer", "student"] 
    },
    { view: "registrations", label: "Đăng ký đề tài", icon: CheckCircle, roles: ["admin", "lecturer", "student"] },
    { view: "progress", label: "Tiến độ báo cáo", icon: Clock, roles: ["admin", "lecturer", "student"] },
    { view: "documents", label: "Tài liệu & Báo cáo", icon: FileText, roles: ["admin", "lecturer", "student"] },
    { view: "committees", label: "Hội đồng bảo vệ", icon: Users, roles: ["admin", "lecturer", "student"] },
    { view: "scores", label: "Kết quả chấm điểm", icon: Award, roles: ["admin", "lecturer", "student"] },
    { view: "users", label: "Tài khoản nhân sự", icon: UserIcon, roles: ["admin"] },
    { view: "notifications", label: "Bảng tin thông báo", icon: Bell, roles: ["admin", "lecturer", "student"] },
    { view: "profile", label: "Hồ sơ cá nhân", icon: Settings, roles: ["admin", "lecturer", "student"] }
  ].filter(item => item.roles.includes(roleName || ""));

  const getHeaderTitle = () => {
    switch (currentView) {
      case "dashboard": return "Hệ thống Quản lý Đồ án Tốt nghiệp CNTT";
      case "topics": return roleName === "student" ? "Danh mục đề tài" : "Quản lý đề tài";
      case "registrations": return "Duyệt & Đăng ký Đề tài";
      case "progress": return "Theo dõi Báo cáo Tiến độ";
      case "documents": return "Nộp & Quản lý Tài liệu Báo cáo";
      case "committees": return "Hội đồng Chuyên môn & Lịch bảo vệ";
      case "scores": return "Bảng điểm chi tiết Đồ án";
      case "users": return "Quản trị viên: Tài khoản & Hệ thống nhân sự";
      case "notifications": return "Thông báo nội bộ";
      case "profile": return "Hồ sơ cá nhân & Bảo mật";
      default: return "Khoa Công nghệ Thông tin";
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-white shrink-0">
        <div className="h-16 flex items-center gap-2.5 px-4 border-b border-slate-800">
          <img src={fitLogo} alt="FIT Logo" className="h-10 w-10 rounded-full object-cover border border-slate-700 bg-white shrink-0" referrerPolicy="no-referrer" />
          <div className="flex flex-col leading-none">
            <span className="font-black text-[12px] tracking-tight text-white uppercase">Khoa CNTT - FITHPUni</span>
            <span className="text-[10px] text-slate-400 font-bold mt-1">Hệ thống quản lý đồ án tốt nghiệp</span>
          </div>
        </div>
        
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
            {user.full_name.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-sm truncate w-40">{user.full_name}</div>
            <div className="text-xs text-slate-400 capitalize">
              {roleName === "admin" ? "Quản trị viên" : roleName === "lecturer" ? "Giảng viên" : "Sinh viên"}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                onClick={() => {
                  setCurrentView(item.view);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active 
                    ? "bg-blue-600 text-white" 
                    : "text-slate-300 hover:bg-slate-850 hover:text-white"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold text-red-400 hover:bg-slate-850 hover:text-white transition cursor-pointer"
          >
            <LogOut className="h-4.5 w-4.5 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 shrink-0 shadow-xs">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-base md:text-lg font-black text-slate-900 leading-none">
              {getHeaderTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Notification Badge */}
            <div className="relative cursor-pointer" onClick={() => setCurrentView("notifications")}>
              <Bell className="h-5.5 w-5.5 text-slate-500 hover:text-slate-800 transition" />
              {notificationCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] h-4 w-4 rounded-full flex items-center justify-center font-bold">
                  {notificationCount}
                </span>
              )}
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>

            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">{user.full_name}</span>
              <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded-sm font-bold uppercase tracking-wider">
                {roleName === "admin" ? "Admin" : roleName === "lecturer" ? "Giảng viên" : "Sinh viên"}
              </span>
            </div>
          </div>
        </header>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setSidebarOpen(false)}></div>
            <div className="relative w-64 bg-slate-900 text-white flex flex-col p-4">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <img src={fitLogo} alt="FIT Logo" className="h-9 w-9 rounded-full object-cover border border-slate-700 bg-white shrink-0" referrerPolicy="no-referrer" />
                  <div className="flex flex-col leading-none">
                    <span className="font-black text-[12px] tracking-tight text-white uppercase">Khoa Công nghệ thông tin</span>
                    <span className="text-[10px] text-slate-400 font-bold mt-1">Hệ thống quản lý Đồ án Tốt nghiệp</span>
                  </div>
                </div>
                <button onClick={() => setSidebarOpen(false)}>
                  <X className="h-6 w-6 text-slate-400" />
                </button>
              </div>

              <div className="p-2 border-b border-slate-800 mb-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                  {user.full_name.charAt(0)}
                </div>
                <div>
                  <div className="font-semibold text-sm truncate w-32">{user.full_name}</div>
                  <div className="text-xs text-slate-400 capitalize">{roleName}</div>
                </div>
              </div>

              <nav className="flex-1 space-y-1">
                {navigationItems.map((item) => {
                  const Icon = item.icon;
                  const active = currentView === item.view;
                  return (
                    <button
                      key={item.view}
                      onClick={() => {
                        setCurrentView(item.view);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        active 
                          ? "bg-blue-600 text-white" 
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-slate-800">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-xs font-bold text-red-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                >
                  <LogOut className="h-5 w-5 shrink-0" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* View Layout Renderer */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {currentView === "dashboard" && <DashboardView user={user} onNavigate={setCurrentView} />}
            {currentView === "topics" && <TopicsView user={user} onNavigate={setCurrentView} />}
            {currentView === "registrations" && <RegistrationsView user={user} onNavigate={setCurrentView} />}
            {currentView === "progress" && <ProgressView user={user} onNavigate={setCurrentView} />}
            {currentView === "documents" && <DocumentsView user={user} onNavigate={setCurrentView} />}
            {currentView === "committees" && <CommitteesView user={user} onNavigate={setCurrentView} />}
            {currentView === "scores" && <ScoresView user={user} onNavigate={setCurrentView} />}
            {currentView === "users" && <UsersView user={user} onNavigate={setCurrentView} />}
            {currentView === "notifications" && <NotificationsView user={user} onNavigate={setCurrentView} />}
            {currentView === "profile" && (
              <ProfileView 
                user={user} 
                onUpdateUser={(updatedUser) => {
                  setUser(updatedUser);
                  localStorage.setItem("user", JSON.stringify(updatedUser));
                }} 
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
