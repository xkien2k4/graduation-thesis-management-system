import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { createServer as createViteServer } from "vite";
import {
  readDatabase,
  writeDatabase,
  verifyPassword,
  hashPassword,
  User,
  Student,
  Lecturer,
  Topic,
  TopicRegistration,
  ProgressReport,
  Document,
  Committee,
  CommitteeMember,
  DefenseSchedule,
  Score,
  Notification
} from "./server/db.js";

const app = express();
const PORT = 3000;

// Setup Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure uploads folder structure exists
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
const subdirs = ["pdf_report", "word_report", "source_code", "video_demo", "slides"];
subdirs.forEach(sub => {
  const dir = path.join(UPLOADS_DIR, sub);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure Multer Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const docType = req.body.document_type || "pdf_report";
    const destDir = path.join(UPLOADS_DIR, docType);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    cb(null, destDir);
  },
  filename: (req, file, cb) => {
    // Clean filename and append timestamp
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, "_");
    cb(null, `${baseName}_${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // Max 100MB (setting config defaults to 25MB but we allow overhead)
  }
});

// Static folder for uploaded files
app.use("/uploads", express.static(UPLOADS_DIR));

// ============================================================================
// API ROUTES
// ============================================================================

// 1. AUTHENTICATION & SESSIONS
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "Vui lòng nhập đầy đủ tài khoản và mật khẩu." });
    return;
  }

  try {
    const db = readDatabase();
    
    // Support logging in by username, email, or student_code / lecturer_code
    let user = db.users.find(u => 
      u.username.toLowerCase() === username.trim().toLowerCase() || 
      (u.email && u.email.toLowerCase() === username.trim().toLowerCase())
    );

    if (!user) {
      // Check if student_code matches
      const student = db.students.find(s => s.student_code.toLowerCase() === username.trim().toLowerCase());
      if (student) {
        user = db.users.find(u => u.id === student.user_id);
      }
    }

    if (!user) {
      // Check if lecturer_code matches
      const lecturer = db.lecturers.find(l => l.lecturer_code.toLowerCase() === username.trim().toLowerCase());
      if (lecturer) {
        user = db.users.find(u => u.id === lecturer.user_id);
      }
    }

    if (!user) {
      res.status(401).json({ error: "Tài khoản không tồn tại trong hệ thống." });
      return;
    }

    if (user.status !== "active") {
      res.status(403).json({ error: "Tài khoản đang bị khóa. Vui lòng liên hệ Admin." });
      return;
    }

    const isMatch = verifyPassword(password, user.password || "");
    if (!isMatch) {
      res.status(401).json({ error: "Mật khẩu không chính xác." });
      return;
    }

    // Identify details based on role
    let studentDetails: Student | null = null;
    let lecturerDetails: Lecturer | null = null;

    if (user.role_id === 3) {
      studentDetails = db.students.find(s => s.user_id === user.id) || null;
    } else if (user.role_id === 2) {
      lecturerDetails = db.lecturers.find(l => l.user_id === user.id) || null;
    }

    const roleName = db.roles.find(r => r.id === user.role_id)?.role_name || "unknown";

    // Return user info and mock session token
    const { password: _, ...userWithoutPassword } = user;
    res.json({
      message: "Đăng nhập thành công",
      user: {
        ...userWithoutPassword,
        role: roleName,
        student: studentDetails,
        lecturer: lecturerDetails
      },
      token: `mock-session-token-${user.id}-${Date.now()}`
    });
  } catch (error: any) {
    res.status(500).json({ error: "Lỗi máy chủ: " + error.message });
  }
});

// 2. PROFILE MANAGEMENT
app.post("/api/profile/update", (req, res) => {
  const { userId, email, phone, full_name, password } = req.body;
  if (!userId) {
    res.status(400).json({ error: "Thiếu thông tin người dùng (userId)." });
    return;
  }

  try {
    const db = readDatabase();
    const userIndex = db.users.findIndex(u => u.id === Number(userId));

    if (userIndex === -1) {
      res.status(404).json({ error: "Không tìm thấy người dùng." });
      return;
    }

    const user = db.users[userIndex];
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (full_name) user.full_name = full_name;
    if (password) {
      user.password = hashPassword(password);
    }

    db.users[userIndex] = user;
    writeDatabase(db);

    // Identify details based on role
    let studentDetails: Student | null = null;
    let lecturerDetails: Lecturer | null = null;

    if (user.role_id === 3) {
      studentDetails = db.students.find(s => s.user_id === user.id) || null;
    } else if (user.role_id === 2) {
      lecturerDetails = db.lecturers.find(l => l.user_id === user.id) || null;
    }

    const roleName = db.roles.find(r => r.id === user.role_id)?.role_name || "unknown";

    const { password: _, ...userWithoutPassword } = user;
    res.json({
      message: "Cập nhật hồ sơ thành công.",
      user: {
        ...userWithoutPassword,
        role: roleName,
        student: studentDetails,
        lecturer: lecturerDetails
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: "Lỗi cập nhật hồ sơ: " + error.message });
  }
});

// 3. STATS & DASHBOARD
app.get("/api/stats", (req, res) => {
  try {
    const db = readDatabase();
    const totalStudents = db.students.length;
    const totalLecturers = db.lecturers.length;
    const totalTopics = db.topics.length;
    const totalCommittees = db.committees.length;

    // Thesis status stats
    const activeRegistrations = db.topic_registrations.filter(r => r.status === "approved");
    const totalActiveThesis = activeRegistrations.length;

    // Defense status completed
    const completedThesis = db.defense_schedules.filter(s => s.status === "completed").length;

    // Group topics by lecturer
    const topicsByLecturer = db.lecturers.map(l => {
      const u = db.users.find(usr => usr.id === l.user_id);
      const count = db.topics.filter(t => t.lecturer_id === l.id).length;
      return {
        name: u ? u.full_name : `GV ${l.lecturer_code}`,
        count
      };
    });

    // Student grades distribution
    const scoresList = db.scores.filter(s => s.grade_type === "final");
    const gradeRanges = {
      excellent: 0, // >= 9.0
      good: 0,      // 8.0 - 8.9
      average: 0,   // 5.0 - 7.9
      failed: 0     // < 5.0
    };

    scoresList.forEach(s => {
      if (s.score >= 9.0) gradeRanges.excellent++;
      else if (s.score >= 8.0) gradeRanges.good++;
      else if (s.score >= 5.0) gradeRanges.average++;
      else gradeRanges.failed++;
    });

    res.json({
      totalStudents,
      totalLecturers,
      totalTopics,
      totalCommittees,
      totalActiveThesis,
      completedThesis,
      topicsByLecturer,
      gradeRanges
    });
  } catch (error: any) {
    res.status(500).json({ error: "Lỗi tải thống kê: " + error.message });
  }
});

// 4. USERS MANAGEMENT (ADMIN CRUD)
app.get("/api/admin/users", (req, res) => {
  try {
    const db = readDatabase();
    const usersWithRoles = db.users.map(u => {
      const role = db.roles.find(r => r.id === u.role_id);
      const { password, ...safeUser } = u;
      return {
        ...safeUser,
        role: role ? role.role_name : "unknown",
        role_name: role ? role.role_name : "unknown",
        role_description: role ? role.description : ""
      };
    });
    res.json(usersWithRoles);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/admin/users", (req, res) => {
  const { 
    username, password, email, phone, full_name, role, role_id, status,
    student_code, class_name, cohort, gpa,
    lecturer_code, department, academic_title
  } = req.body;

  if (!username || !password || !email || !full_name) {
    res.status(400).json({ error: "Vui lòng cung cấp đầy đủ thông tin bắt buộc." });
    return;
  }

  let finalRoleId = Number(role_id);
  if (!finalRoleId) {
    if (role === "admin") finalRoleId = 1;
    else if (role === "lecturer") finalRoleId = 2;
    else if (role === "student") finalRoleId = 3;
  }

  if (!finalRoleId) {
    res.status(400).json({ error: "Vui lòng xác định vai trò của người dùng." });
    return;
  }

  try {
    const db = readDatabase();
    if (db.users.some(u => u.username === username)) {
      res.status(400).json({ error: "Tên đăng nhập đã tồn tại." });
      return;
    }
    if (db.users.some(u => u.email === email)) {
      res.status(400).json({ error: "Email này đã được sử dụng." });
      return;
    }

    if (finalRoleId === 3) {
      if (!student_code) {
        res.status(400).json({ error: "Vui lòng nhập Mã số sinh viên (MSSV)." });
        return;
      }
      if (db.students.some(s => s.student_code === student_code)) {
        res.status(400).json({ error: "Mã số sinh viên (MSSV) đã tồn tại." });
        return;
      }
    }

    if (finalRoleId === 2) {
      if (!lecturer_code) {
        res.status(400).json({ error: "Vui lòng nhập Mã số giảng viên (MSGV)." });
        return;
      }
      if (db.lecturers.some(l => l.lecturer_code === lecturer_code)) {
        res.status(400).json({ error: "Mã số giảng viên (MSGV) đã tồn tại." });
        return;
      }
    }

    const newUserId = db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1;
    const newUser: User = {
      id: newUserId,
      username,
      password: hashPassword(password),
      email,
      phone,
      full_name,
      role_id: finalRoleId,
      status: status || "active",
      avatar: "default-avatar.png",
      created_at: new Date().toISOString()
    };

    db.users.push(newUser);

    // Create corresponding profiles if necessary
    if (finalRoleId === 3) {
      const newStudent: Student = {
        id: db.students.length > 0 ? Math.max(...db.students.map(s => s.id)) + 1 : 1,
        user_id: newUserId,
        student_code,
        class_name: class_name || "CNTT1",
        major: "Công nghệ thông tin",
        gpa: Number(gpa) || 0.0,
        cohort: cohort || "K65"
      };
      db.students.push(newStudent);
    } else if (finalRoleId === 2) {
      const newLecturer: Lecturer = {
        id: db.lecturers.length > 0 ? Math.max(...db.lecturers.map(l => l.id)) + 1 : 1,
        user_id: newUserId,
        lecturer_code,
        academic_title: academic_title || "ThS.",
        department: department || "Hệ thống thông tin",
        max_thesis_slots: 5
      };
      db.lecturers.push(newLecturer);
    }

    writeDatabase(db);

    const { password: _, ...safeUser } = newUser;
    res.status(201).json({ message: "Tạo tài khoản thành công", user: safeUser });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/admin/users/:id", (req, res) => {
  const { id } = req.params;
  const { 
    email, phone, full_name, role, role_id, status, password,
    student_code, class_name, cohort, gpa,
    lecturer_code, department, academic_title
  } = req.body;

  try {
    const db = readDatabase();
    const index = db.users.findIndex(u => u.id === Number(id));
    if (index === -1) {
      res.status(404).json({ error: "Không tìm thấy người dùng." });
      return;
    }

    const user = db.users[index];
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (full_name) user.full_name = full_name;
    if (status) user.status = status;
    if (password) user.password = hashPassword(password);

    let finalRoleId = Number(role_id);
    if (!finalRoleId && role) {
      if (role === "admin") finalRoleId = 1;
      else if (role === "lecturer") finalRoleId = 2;
      else if (role === "student") finalRoleId = 3;
    }

    if (finalRoleId) {
      user.role_id = finalRoleId;
    }

    const targetRoleId = user.role_id;

    // Handle student profile updates
    if (targetRoleId === 3) {
      let studentIndex = db.students.findIndex(s => s.user_id === user.id);
      if (studentIndex === -1) {
        const newStudent: Student = {
          id: db.students.length > 0 ? Math.max(...db.students.map(s => s.id)) + 1 : 1,
          user_id: user.id,
          student_code: student_code || `SV${user.id}`,
          class_name: class_name || "CNTT1",
          major: "Công nghệ thông tin",
          gpa: Number(gpa) || 0.0,
          cohort: cohort || "K65"
        };
        db.students.push(newStudent);
      } else {
        const student = db.students[studentIndex];
        if (student_code) student.student_code = student_code;
        if (class_name) student.class_name = class_name;
        if (cohort) student.cohort = cohort;
        if (gpa !== undefined) student.gpa = Number(gpa);
        db.students[studentIndex] = student;
      }
    } else {
      // If role changed from student, remove student entry
      db.students = db.students.filter(s => s.user_id !== user.id);
    }

    // Handle lecturer profile updates
    if (targetRoleId === 2) {
      let lecturerIndex = db.lecturers.findIndex(l => l.user_id === user.id);
      if (lecturerIndex === -1) {
        const newLecturer: Lecturer = {
          id: db.lecturers.length > 0 ? Math.max(...db.lecturers.map(l => l.id)) + 1 : 1,
          user_id: user.id,
          lecturer_code: lecturer_code || `GV${user.id}`,
          academic_title: academic_title || "ThS.",
          department: department || "Hệ thống thông tin",
          max_thesis_slots: 5
        };
        db.lecturers.push(newLecturer);
      } else {
        const lecturer = db.lecturers[lecturerIndex];
        if (lecturer_code) lecturer.lecturer_code = lecturer_code;
        if (academic_title) lecturer.academic_title = academic_title;
        if (department) lecturer.department = department;
        db.lecturers[lecturerIndex] = lecturer;
      }
    } else {
      // If role changed from lecturer, remove lecturer entry
      db.lecturers = db.lecturers.filter(l => l.user_id !== user.id);
    }

    db.users[index] = user;
    writeDatabase(db);

    const { password: _, ...safeUser } = user;
    res.json({ message: "Cập nhật thành công", user: safeUser });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/admin/users/:id", (req, res) => {
  const { id } = req.params;
  try {
    const db = readDatabase();
    const index = db.users.findIndex(u => u.id === Number(id));
    if (index === -1) {
      res.status(404).json({ error: "Không tìm thấy tài khoản." });
      return;
    }

    db.users.splice(index, 1);
    // Also clean up referenced student/lecturer entries
    db.students = db.students.filter(s => s.user_id !== Number(id));
    db.lecturers = db.lecturers.filter(l => l.user_id !== Number(id));

    writeDatabase(db);
    res.json({ message: "Xóa tài khoản thành công." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. STUDENTS MANAGEMENT (ADMIN CRUD)
app.get("/api/admin/students", (req, res) => {
  try {
    const db = readDatabase();
    const studentsFull = db.students.map(s => {
      const user = db.users.find(u => u.id === s.user_id);
      return {
        ...s,
        full_name: user ? user.full_name : "N/A",
        email: user ? user.email : "N/A",
        phone: user ? user.phone : "N/A",
        status: user ? user.status : "inactive"
      };
    });
    res.json(studentsFull);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/admin/students", (req, res) => {
  const { username, password, email, phone, full_name, student_code, class_name, major, gpa } = req.body;
  if (!username || !password || !email || !full_name || !student_code || !class_name || !major) {
    res.status(400).json({ error: "Vui lòng điền đầy đủ các trường thông tin." });
    return;
  }

  try {
    const db = readDatabase();
    if (db.users.some(u => u.username === username)) {
      res.status(400).json({ error: "Tên đăng nhập đã tồn tại." });
      return;
    }
    if (db.students.some(s => s.student_code === student_code)) {
      res.status(400).json({ error: "Mã sinh viên đã tồn tại." });
      return;
    }

    const newUserId = db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1;
    const newUser: User = {
      id: newUserId,
      username,
      password: hashPassword(password),
      email,
      phone,
      full_name,
      role_id: 3, // Role student
      status: "active",
      avatar: "default-avatar.png",
      created_at: new Date().toISOString()
    };

    const newStudent: Student = {
      id: db.students.length > 0 ? Math.max(...db.students.map(s => s.id)) + 1 : 1,
      user_id: newUserId,
      student_code,
      class_name,
      major,
      gpa: Number(gpa) || 0
    };

    db.users.push(newUser);
    db.students.push(newStudent);
    writeDatabase(db);

    res.status(201).json({ message: "Thêm sinh viên thành công.", student: newStudent });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/admin/students/:id", (req, res) => {
  const { id } = req.params;
  const { email, phone, full_name, class_name, major, gpa, student_code } = req.body;

  try {
    const db = readDatabase();
    const studentIndex = db.students.findIndex(s => s.id === Number(id));
    if (studentIndex === -1) {
      res.status(404).json({ error: "Không tìm thấy sinh viên." });
      return;
    }

    const student = db.students[studentIndex];
    if (class_name) student.class_name = class_name;
    if (major) student.major = major;
    if (gpa !== undefined) student.gpa = Number(gpa);
    if (student_code) student.student_code = student_code;

    const userIndex = db.users.findIndex(u => u.id === student.user_id);
    if (userIndex !== -1) {
      if (email) db.users[userIndex].email = email;
      if (phone) db.users[userIndex].phone = phone;
      if (full_name) db.users[userIndex].full_name = full_name;
    }

    db.students[studentIndex] = student;
    writeDatabase(db);
    res.json({ message: "Cập nhật sinh viên thành công." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 6. LECTURERS MANAGEMENT (ADMIN CRUD)
app.get("/api/admin/lecturers", (req, res) => {
  try {
    const db = readDatabase();
    const lecturersFull = db.lecturers.map(l => {
      const user = db.users.find(u => u.id === l.user_id);
      return {
        ...l,
        full_name: user ? user.full_name : "N/A",
        email: user ? user.email : "N/A",
        phone: user ? user.phone : "N/A",
        status: user ? user.status : "inactive"
      };
    });
    res.json(lecturersFull);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/admin/lecturers", (req, res) => {
  const { username, password, email, phone, full_name, lecturer_code, academic_title, department, max_thesis_slots } = req.body;
  if (!username || !password || !email || !full_name || !lecturer_code || !department) {
    res.status(400).json({ error: "Vui lòng điền đầy đủ thông tin bắt buộc." });
    return;
  }

  try {
    const db = readDatabase();
    if (db.users.some(u => u.username === username)) {
      res.status(400).json({ error: "Tên đăng nhập đã tồn tại." });
      return;
    }
    if (db.lecturers.some(l => l.lecturer_code === lecturer_code)) {
      res.status(400).json({ error: "Mã giảng viên đã tồn tại." });
      return;
    }

    const newUserId = db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1;
    const newUser: User = {
      id: newUserId,
      username,
      password: hashPassword(password),
      email,
      phone,
      full_name,
      role_id: 2, // Role lecturer
      status: "active",
      avatar: "default-avatar.png",
      created_at: new Date().toISOString()
    };

    const newLecturer: Lecturer = {
      id: db.lecturers.length > 0 ? Math.max(...db.lecturers.map(l => l.id)) + 1 : 1,
      user_id: newUserId,
      lecturer_code,
      academic_title: academic_title || "ThS.",
      department,
      max_thesis_slots: Number(max_thesis_slots) || 5
    };

    db.users.push(newUser);
    db.lecturers.push(newLecturer);
    writeDatabase(db);

    res.status(201).json({ message: "Thêm giảng viên thành công.", lecturer: newLecturer });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/admin/lecturers/:id", (req, res) => {
  const { id } = req.params;
  const { email, phone, full_name, academic_title, department, max_thesis_slots, lecturer_code } = req.body;

  try {
    const db = readDatabase();
    const lecturerIndex = db.lecturers.findIndex(l => l.id === Number(id));
    if (lecturerIndex === -1) {
      res.status(404).json({ error: "Không tìm thấy giảng viên." });
      return;
    }

    const lecturer = db.lecturers[lecturerIndex];
    if (academic_title) lecturer.academic_title = academic_title;
    if (department) lecturer.department = department;
    if (max_thesis_slots !== undefined) lecturer.max_thesis_slots = Number(max_thesis_slots);
    if (lecturer_code) lecturer.lecturer_code = lecturer_code;

    const userIndex = db.users.findIndex(u => u.id === lecturer.user_id);
    if (userIndex !== -1) {
      if (email) db.users[userIndex].email = email;
      if (phone) db.users[userIndex].phone = phone;
      if (full_name) db.users[userIndex].full_name = full_name;
    }

    db.lecturers[lecturerIndex] = lecturer;
    writeDatabase(db);
    res.json({ message: "Cập nhật thông tin giảng viên thành công." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 7. TOPICS MANAGEMENT (CRUD, APPROVE, SEARCH, FILTER)
app.get("/api/lecturers", (req, res) => {
  try {
    const db = readDatabase();
    const lecturersFull = db.lecturers.map(l => {
      const user = db.users.find(u => u.id === l.user_id);
      return {
        id: l.id,
        full_name: user ? user.full_name : "N/A",
        academic_title: l.academic_title || "ThS.",
        department: l.department || "N/A"
      };
    });
    res.json(lecturersFull);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/topics", (req, res) => {
  try {
    const db = readDatabase();
    const topicsFull = db.topics.map(t => {
      const lecturer = db.lecturers.find(l => l.id === t.lecturer_id);
      const lecturerUser = lecturer ? db.users.find(u => u.id === lecturer.user_id) : null;
      const term = db.academic_terms.find(atm => atm.id === t.academic_term_id);
      
      const reg = db.topic_registrations.find(r => r.topic_id === t.id && r.remarks === "Đề tài do sinh viên tự đề xuất");

      return {
        ...t,
        lecturer_name: lecturerUser ? `${lecturer?.academic_title} ${lecturerUser.full_name}` : "N/A",
        term_name: term ? term.term_name : "N/A",
        proposed_by_student_id: reg ? reg.student_id : null
      };
    });
    res.json(topicsFull);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/topics", (req, res) => {
  const { topic_name, description, requirements, lecturer_id, academic_term_id, max_students, status, proposed_by_student_id } = req.body;
  if (!topic_name || !description || !lecturer_id || !academic_term_id) {
    res.status(400).json({ error: "Vui lòng nhập đầy đủ các trường bắt buộc." });
    return;
  }

  try {
    const db = readDatabase();
    const newTopic: Topic = {
      id: db.topics.length > 0 ? Math.max(...db.topics.map(t => t.id)) + 1 : 1,
      topic_name,
      description,
      requirements: requirements || "",
      lecturer_id: Number(lecturer_id),
      academic_term_id: Number(academic_term_id),
      max_students: Number(max_students) || 1,
      status: status || "pending",
      created_at: new Date().toISOString()
    };

    db.topics.push(newTopic);

    // If proposed by a student, automatically create a registration in pending state
    if (proposed_by_student_id) {
      const newReg: TopicRegistration = {
        id: db.topic_registrations.length > 0 ? Math.max(...db.topic_registrations.map(r => r.id)) + 1 : 1,
        student_id: Number(proposed_by_student_id),
        topic_id: newTopic.id,
        registration_date: new Date().toISOString(),
        status: "pending",
        remarks: "Đề tài do sinh viên tự đề xuất"
      };
      db.topic_registrations.push(newReg);
    }

    writeDatabase(db);

    // Notify student/system if approved or proposed
    res.status(201).json({ message: "Thêm đề tài thành công.", topic: newTopic });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/topics/:id", (req, res) => {
  const { id } = req.params;
  const { topic_name, description, requirements, max_students, status } = req.body;

  try {
    const db = readDatabase();
    const idx = db.topics.findIndex(t => t.id === Number(id));
    if (idx === -1) {
      res.status(404).json({ error: "Không tìm thấy đề tài." });
      return;
    }

    const topic = db.topics[idx];
    if (topic_name) topic.topic_name = topic_name;
    if (description) topic.description = description;
    if (requirements !== undefined) topic.requirements = requirements;
    if (max_students !== undefined) topic.max_students = Number(max_students);
    if (status) topic.status = status;

    db.topics[idx] = topic;
    writeDatabase(db);
    res.json({ message: "Cập nhật đề tài thành công.", topic });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/topics/:id", (req, res) => {
  const { id } = req.params;
  try {
    const db = readDatabase();
    db.topics = db.topics.filter(t => t.id !== Number(id));
    writeDatabase(db);
    res.json({ message: "Xóa đề tài thành công." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 8. TOPIC REGISTRATIONS (STUDENT SUBMISSIONS & LECTURER APPROVAL)
app.get("/api/registrations", (req, res) => {
  const { student_id, lecturer_id } = req.query;
  try {
    const db = readDatabase();
    let list = db.topic_registrations.map(r => {
      const student = db.students.find(s => s.id === r.student_id);
      const studentUser = student ? db.users.find(u => u.id === student.user_id) : null;
      const topic = db.topics.find(t => t.id === r.topic_id);
      const lecturer = topic ? db.lecturers.find(l => l.id === topic.lecturer_id) : null;
      const lecturerUser = lecturer ? db.users.find(u => u.id === lecturer.user_id) : null;
      
      const reviewer = (r as any).reviewer_id ? db.lecturers.find(l => l.id === (r as any).reviewer_id) : null;
      const reviewerUser = reviewer ? db.users.find(u => u.id === reviewer.user_id) : null;

      return {
        ...r,
        student_code: student?.student_code || "N/A",
        student_name: studentUser?.full_name || "N/A",
        student_class: student?.class_name || "N/A",
        gpa: student?.gpa || 0,
        topic_name: topic?.topic_name || "N/A",
        topic_description: topic?.description || "",
        topic_requirements: topic?.requirements || "",
        lecturer_name: lecturerUser ? `${lecturer?.academic_title} ${lecturerUser.full_name}` : "N/A",
        lecturer_id: topic?.lecturer_id,
        reviewer_id: (r as any).reviewer_id || null,
        reviewer_name: reviewerUser ? `${reviewer?.academic_title} ${reviewerUser.full_name}` : "Chưa phân công"
      };
    });

    if (student_id) {
      list = list.filter(r => r.student_id === Number(student_id));
    }
    if (lecturer_id) {
      list = list.filter(r => r.lecturer_id === Number(lecturer_id) || r.reviewer_id === Number(lecturer_id));
    }

    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/registrations", (req, res) => {
  const { student_id, topic_id } = req.body;
  if (!student_id || !topic_id) {
    res.status(400).json({ error: "Thiếu thông tin đăng ký." });
    return;
  }

  try {
    const db = readDatabase();
    
    // Check if student already has an approved registration
    const alreadyApproved = db.topic_registrations.some(
      r => r.student_id === Number(student_id) && r.status === "approved"
    );
    if (alreadyApproved) {
      res.status(400).json({ error: "Bạn đã có đề tài được phê duyệt trước đó." });
      return;
    }

    // Check if student has a pending registration
    const alreadyPending = db.topic_registrations.some(
      r => r.student_id === Number(student_id) && r.status === "pending" && r.topic_id === Number(topic_id)
    );
    if (alreadyPending) {
      res.status(400).json({ error: "Bạn đang chờ duyệt đề tài này." });
      return;
    }

    const newReg: TopicRegistration & { reviewer_id: number | null } = {
      id: db.topic_registrations.length > 0 ? Math.max(...db.topic_registrations.map(r => r.id)) + 1 : 1,
      student_id: Number(student_id),
      topic_id: Number(topic_id),
      registration_date: new Date().toISOString(),
      status: "pending",
      remarks: null,
      reviewer_id: null
    };

    db.topic_registrations.push(newReg as any);
    writeDatabase(db);
    res.status(201).json({ message: "Đăng ký đề tài thành công! Chờ giảng viên phê duyệt.", registration: newReg });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/registrations/:id", (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;

  try {
    const db = readDatabase();
    const idx = db.topic_registrations.findIndex(r => r.id === Number(id));
    if (idx === -1) {
      res.status(404).json({ error: "Không tìm thấy lượt đăng ký." });
      return;
    }

    const reg = db.topic_registrations[idx];
    reg.status = status;
    if (remarks !== undefined) reg.remarks = remarks;

    // If approved, reject all other registrations of this student
    if (status === "approved") {
      db.topic_registrations.forEach((r, i) => {
        if (r.student_id === reg.student_id && r.id !== reg.id && r.status === "pending") {
          db.topic_registrations[i].status = "rejected";
          db.topic_registrations[i].remarks = "Hệ thống tự động từ chối do bạn đã được duyệt đề tài khác.";
        }
      });

      // Automatically approve the topic if it was pending (proposed by student)
      const topicIndex = db.topics.findIndex(t => t.id === reg.topic_id);
      if (topicIndex !== -1 && db.topics[topicIndex].status === "pending") {
        db.topics[topicIndex].status = "approved";
      }
    } else if (status === "rejected") {
      // If rejected, reject the topic as well if it was pending (proposed by student)
      const topicIndex = db.topics.findIndex(t => t.id === reg.topic_id);
      if (topicIndex !== -1 && db.topics[topicIndex].status === "pending") {
        db.topics[topicIndex].status = "rejected";
      }
    }

    db.topic_registrations[idx] = reg;
    writeDatabase(db);
    res.json({ message: "Cập nhật trạng thái đăng ký thành công.", registration: reg });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Admin-only endpoint to assign/reassign Advisor and Reviewer
app.put("/api/registrations/:id/assign", (req, res) => {
  const { id } = req.params;
  const { lecturer_id, reviewer_id } = req.body;

  try {
    const db = readDatabase();
    const idx = db.topic_registrations.findIndex(r => r.id === Number(id));
    if (idx === -1) {
      res.status(404).json({ error: "Không tìm thấy lượt đăng ký." });
      return;
    }

    const reg = db.topic_registrations[idx];
    
    // Update Advisor (lecturer_id on Topic)
    if (lecturer_id) {
      const topicIndex = db.topics.findIndex(t => t.id === reg.topic_id);
      if (topicIndex !== -1) {
        db.topics[topicIndex].lecturer_id = Number(lecturer_id);
      }
    }

    // Update Reviewer (reviewer_id on TopicRegistration)
    if (reviewer_id !== undefined) {
      (reg as any).reviewer_id = reviewer_id ? Number(reviewer_id) : null;
    }

    db.topic_registrations[idx] = reg;
    writeDatabase(db);
    res.json({ message: "Phân công giảng viên hướng dẫn & phản biện thành công.", registration: reg });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 9. PROGRESS REPORTS (WEEKLY SUBMISSION & FEEDBACK)
app.get("/api/progress", (req, res) => {
  const { registration_id, student_id, lecturer_id } = req.query;
  try {
    const db = readDatabase();
    let reports = db.progress_reports;
    
    if (registration_id) {
      reports = reports.filter(r => r.registration_id === Number(registration_id));
    }
    if (student_id) {
      const studentRegIds = db.topic_registrations.filter(r => r.student_id === Number(student_id)).map(r => r.id);
      reports = reports.filter(r => studentRegIds.includes(r.registration_id));
    }
    if (lecturer_id) {
      const lecturerTopicIds = db.topics.filter(t => t.lecturer_id === Number(lecturer_id)).map(t => t.id);
      const lecturerRegIds = db.topic_registrations.filter(r => lecturerTopicIds.includes(r.topic_id) || (r as any).reviewer_id === Number(lecturer_id)).map(r => r.id);
      reports = reports.filter(r => lecturerRegIds.includes(r.registration_id));
    }

    const enriched = reports.map(r => {
      const reg = db.topic_registrations.find(tr => tr.id === r.registration_id);
      const student = reg ? db.students.find(s => s.id === reg.student_id) : null;
      const studentUser = student ? db.users.find(u => u.id === student.user_id) : null;
      const topic = reg ? db.topics.find(t => t.id === reg.topic_id) : null;

      return {
        ...r,
        completed_tasks: r.completed_work,
        ongoing_tasks: r.next_plan,
        problems: r.difficulties,
        percent_completed: r.progress_percentage,
        report_date: r.submission_date,
        student_name: studentUser ? studentUser.full_name : "N/A",
        student_code: student ? student.student_code : "N/A",
        topic_name: topic ? topic.topic_name : "N/A"
      };
    });

    res.json(enriched);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/progress", (req, res) => {
  const registration_id = Number(req.body.registration_id);
  const week_number = Number(req.body.week_number);
  const completed_work = req.body.completed_work || req.body.completed_tasks;
  const next_plan = req.body.next_plan || req.body.ongoing_tasks || "";
  const difficulties = req.body.difficulties || req.body.problems || "";
  const progress_percentage = Number(req.body.progress_percentage !== undefined ? req.body.progress_percentage : req.body.percent_completed) || 0;
  const report_title = req.body.report_title || `Báo cáo Tuần ${week_number}`;

  if (!registration_id || !week_number || !completed_work) {
    res.status(400).json({ error: "Vui lòng nhập đầy đủ các thông tin báo cáo bắt buộc." });
    return;
  }

  try {
    const db = readDatabase();
    
    // Check if report for this week already exists
    const existsIdx = db.progress_reports.findIndex(
      r => r.registration_id === Number(registration_id) && r.week_number === Number(week_number)
    );

    const newReport: ProgressReport = {
      id: existsIdx !== -1 ? db.progress_reports[existsIdx].id : (db.progress_reports.length > 0 ? Math.max(...db.progress_reports.map(r => r.id)) + 1 : 1),
      registration_id: Number(registration_id),
      week_number: Number(week_number),
      report_title,
      completed_work,
      next_plan,
      difficulties: difficulties || "",
      progress_percentage: Number(progress_percentage) || 0,
      submission_date: new Date().toISOString(),
      status: "submitted",
      feedback: existsIdx !== -1 ? db.progress_reports[existsIdx].feedback : null,
      feedback_date: existsIdx !== -1 ? db.progress_reports[existsIdx].feedback_date : null
    };

    if (existsIdx !== -1) {
      db.progress_reports[existsIdx] = newReport;
    } else {
      db.progress_reports.push(newReport);
    }

    writeDatabase(db);
    res.status(201).json({ message: "Nộp báo cáo tiến độ thành công.", report: newReport });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/progress/:id/feedback", (req, res) => {
  const { id } = req.params;
  const { feedback } = req.body;

  try {
    const db = readDatabase();
    const idx = db.progress_reports.findIndex(r => r.id === Number(id));
    if (idx === -1) {
      res.status(404).json({ error: "Không tìm thấy báo cáo." });
      return;
    }

    db.progress_reports[idx].feedback = feedback;
    db.progress_reports[idx].feedback_date = new Date().toISOString();
    db.progress_reports[idx].status = "reviewed";

    writeDatabase(db);
    res.json({ message: "Gửi nhận xét thành công.", report: db.progress_reports[idx] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 10. DOCUMENTS UPLOAD & LISTING
app.get("/api/documents", (req, res) => {
  const { registration_id, student_id, lecturer_id } = req.query;
  try {
    const db = readDatabase();
    let docs = db.documents;
    
    if (registration_id) {
      docs = docs.filter(d => d.registration_id === Number(registration_id));
    }
    if (student_id) {
      const studentRegIds = db.topic_registrations.filter(r => r.student_id === Number(student_id)).map(r => r.id);
      docs = docs.filter(d => studentRegIds.includes(d.registration_id));
    }
    if (lecturer_id) {
      const lecturerTopicIds = db.topics.filter(t => t.lecturer_id === Number(lecturer_id)).map(t => t.id);
      const lecturerRegIds = db.topic_registrations.filter(r => lecturerTopicIds.includes(r.topic_id) || (r as any).reviewer_id === Number(lecturer_id)).map(r => r.id);
      docs = docs.filter(d => lecturerRegIds.includes(d.registration_id));
    }

    const enriched = docs.map(d => {
      const reg = db.topic_registrations.find(r => r.id === d.registration_id);
      const student = reg ? db.students.find(s => s.id === reg.student_id) : null;
      const studentUser = student ? db.users.find(u => u.id === student.user_id) : null;

      return {
        ...d,
        student_name: studentUser ? studentUser.full_name : "N/A",
        student_code: student ? student.student_code : "N/A"
      };
    });

    res.json(enriched);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/documents/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Vui lòng chọn file cần tải lên." });
    return;
  }

  const { registration_id, document_type, uploaded_by } = req.body;
  if (!registration_id || !document_type) {
    res.status(400).json({ error: "Thiếu thông tin đính kèm tài liệu." });
    return;
  }

  let finalUploadedBy = Number(uploaded_by);
  if (!finalUploadedBy && registration_id) {
    try {
      const db = readDatabase();
      const reg = db.topic_registrations.find(r => r.id === Number(registration_id));
      if (reg) {
        const student = db.students.find(s => s.id === reg.student_id);
        if (student) {
          finalUploadedBy = student.user_id;
        }
      }
    } catch (e) {}
  }

  if (!finalUploadedBy) {
    res.status(400).json({ error: "Thiếu thông tin người đăng tải tài liệu." });
    return;
  }

  try {
    const db = readDatabase();
    const file_path = `/uploads/${document_type}/${req.file.filename}`;

    const newDoc: Document = {
      id: db.documents.length > 0 ? Math.max(...db.documents.map(d => d.id)) + 1 : 1,
      registration_id: Number(registration_id),
      document_type,
      file_name: req.file.originalname,
      file_path,
      file_size: req.file.size,
      uploaded_by: finalUploadedBy,
      uploaded_at: new Date().toISOString()
    };

    db.documents.push(newDoc);
    writeDatabase(db);

    res.status(201).json({ message: "Tải tài liệu lên thành công.", document: newDoc });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 11. COMMITTEES, MEMBERS & DEFENSE SCHEDULES
app.get("/api/committees", (req, res) => {
  try {
    const db = readDatabase();
    const list = db.committees.map(c => {
      const term = db.academic_terms.find(atm => atm.id === c.academic_term_id);
      const members = db.committee_members.filter(cm => cm.committee_id === c.id).map(cm => {
        const lect = db.lecturers.find(l => l.id === cm.lecturer_id);
        const user = lect ? db.users.find(u => u.id === lect.user_id) : null;
        return {
          ...cm,
          lecturer_name: user ? `${lect?.academic_title} ${user.full_name}` : "N/A"
        };
      });

      const pres = members.find(m => m.role_in_committee === "president");
      const sec = members.find(m => m.role_in_committee === "secretary");
      const rev = members.find(m => m.role_in_committee === "reviewer");

      return {
        ...c,
        term_name: term ? term.term_name : "N/A",
        members,
        president_name: pres ? pres.lecturer_name : "N/A",
        secretary_name: sec ? sec.lecturer_name : "N/A",
        reviewer_name: rev ? rev.lecturer_name : "N/A",
        commissioner_name: "N/A"
      };
    });
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/committees", (req, res) => {
  const { 
    committee_name, 
    academic_term_id, 
    defense_date, 
    location, 
    status, 
    members,
    president_id,
    secretary_id,
    reviewer_id
  } = req.body;

  if (!committee_name || !academic_term_id) {
    res.status(400).json({ error: "Vui lòng nhập đầy đủ thông tin hội đồng." });
    return;
  }

  try {
    const db = readDatabase();
    const newId = db.committees.length > 0 ? Math.max(...db.committees.map(c => c.id)) + 1 : 1;

    const newCommittee: Committee = {
      id: newId,
      committee_name,
      academic_term_id: Number(academic_term_id),
      defense_date: defense_date || "2026-06-30",
      location: location || "Chưa xác định",
      status: status || "active"
    };

    db.committees.push(newCommittee);

    // Add members from direct params
    if (president_id) {
      const memId = db.committee_members.length > 0 ? Math.max(...db.committee_members.map(cm => cm.id)) + 1 : 1;
      db.committee_members.push({
        id: memId,
        committee_id: newId,
        lecturer_id: Number(president_id),
        role_in_committee: "president"
      });
    }

    if (secretary_id) {
      const memId = db.committee_members.length > 0 ? Math.max(...db.committee_members.map(cm => cm.id)) + 1 : 1;
      db.committee_members.push({
        id: memId,
        committee_id: newId,
        lecturer_id: Number(secretary_id),
        role_in_committee: "secretary"
      });
    }

    if (reviewer_id) {
      const memId = db.committee_members.length > 0 ? Math.max(...db.committee_members.map(cm => cm.id)) + 1 : 1;
      db.committee_members.push({
        id: memId,
        committee_id: newId,
        lecturer_id: Number(reviewer_id),
        role_in_committee: "reviewer"
      });
    }

    // Add members from array if any (skipping commissioner/member role)
    if (Array.isArray(members)) {
      members.forEach((m: any) => {
        if (m.role_in_committee === "member") return;
        const exists = db.committee_members.some(cm => cm.committee_id === newId && cm.role_in_committee === m.role_in_committee);
        if (!exists) {
          const memId = db.committee_members.length > 0 ? Math.max(...db.committee_members.map(cm => cm.id)) + 1 : 1;
          db.committee_members.push({
            id: memId,
            committee_id: newId,
            lecturer_id: Number(m.lecturer_id),
            role_in_committee: m.role_in_committee
          });
        }
      });
    }

    writeDatabase(db);
    res.status(201).json({ message: "Thành lập hội đồng thành công.", committee: newCommittee });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/schedules", (req, res) => {
  try {
    const db = readDatabase();
    const list = db.defense_schedules.map(s => {
      const committee = db.committees.find(c => c.id === s.committee_id);
      const reg = db.topic_registrations.find(r => r.id === s.registration_id);
      const student = reg ? db.students.find(st => st.id === reg.student_id) : null;
      const studentUser = student ? db.users.find(u => u.id === student.user_id) : null;
      const topic = reg ? db.topics.find(t => t.id === reg.topic_id) : null;

      return {
        ...s,
        committee_name: committee ? committee.committee_name : "N/A",
        location: committee ? committee.location : "N/A",
        defense_date: committee ? committee.defense_date : "N/A",
        student_code: student?.student_code || "N/A",
        student_name: studentUser?.full_name || "N/A",
        topic_name: topic?.topic_name || "N/A"
      };
    });
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/schedules", (req, res) => {
  const { committee_id, registration_id, start_time, end_time, status } = req.body;
  if (!committee_id || !registration_id || !start_time || !end_time) {
    res.status(400).json({ error: "Vui lòng nhập đầy đủ thông tin lịch bảo vệ." });
    return;
  }

  try {
    const db = readDatabase();
    
    // Check if already scheduled
    const existIdx = db.defense_schedules.findIndex(s => s.registration_id === Number(registration_id));

    const newSched: DefenseSchedule = {
      id: existIdx !== -1 ? db.defense_schedules[existIdx].id : (db.defense_schedules.length > 0 ? Math.max(...db.defense_schedules.map(s => s.id)) + 1 : 1),
      committee_id: Number(committee_id),
      registration_id: Number(registration_id),
      start_time,
      end_time,
      status: status || "scheduled"
    };

    if (existIdx !== -1) {
      db.defense_schedules[existIdx] = newSched;
    } else {
      db.defense_schedules.push(newSched);
    }

    writeDatabase(db);
    res.status(201).json({ message: "Phân lịch bảo vệ thành công.", schedule: newSched });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 12. SCORES & GRADING
app.get("/api/scores", (req, res) => {
  const { registration_id, student_id, lecturer_id } = req.query;
  try {
    const db = readDatabase();
    
    // Get all approved registrations to see who needs grading
    let regs = db.topic_registrations.filter(r => r.status === "approved");
    
    if (registration_id) {
      regs = regs.filter(r => r.id === Number(registration_id));
    }
    if (student_id) {
      regs = regs.filter(r => r.student_id === Number(student_id));
    }
    if (lecturer_id) {
      regs = regs.filter(r => {
        const topic = db.topics.find(t => t.id === r.topic_id);
        return (topic && topic.lecturer_id === Number(lecturer_id)) || (r as any).reviewer_id === Number(lecturer_id);
      });
    }

    const aggregatedScores = regs.map(reg => {
      const student = db.students.find(s => s.id === reg.student_id);
      const studentUser = student ? db.users.find(u => u.id === student.user_id) : null;
      const topic = db.topics.find(t => t.id === reg.topic_id);
      
      const presidentScoreObj = db.scores.find(s => s.registration_id === reg.id && s.grade_type === "president");
      const reviewerScoreObj = db.scores.find(s => s.registration_id === reg.id && s.grade_type === "reviewer");
      const secretaryScoreObj = db.scores.find(s => s.registration_id === reg.id && s.grade_type === "secretary");
      const finalScoreObj = db.scores.find(s => s.registration_id === reg.id && s.grade_type === "final");
      
      const p_score = presidentScoreObj ? presidentScoreObj.score : 0;
      const r_score = reviewerScoreObj ? reviewerScoreObj.score : 0;
      const s_score = secretaryScoreObj ? secretaryScoreObj.score : 0;
      
      const calculated_final = Number(((p_score + r_score + s_score) / 3).toFixed(1));
      const final_score = finalScoreObj ? finalScoreObj.score : calculated_final;
      
      return {
        id: reg.id,
        registration_id: reg.id,
        topic_name: topic?.topic_name || "N/A",
        student_name: studentUser?.full_name || "N/A",
        student_code: student?.student_code || "N/A",
        class_name: student?.class_name || "N/A",
        president_score: p_score,
        reviewer_score: r_score,
        secretary_score: s_score,
        final_score: final_score,
        feedback: finalScoreObj?.remarks || secretaryScoreObj?.remarks || ""
      };
    });
    
    res.json(aggregatedScores);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/scores", (req, res) => {
  const { 
    registration_id, 
    grader_id, 
    grade_type, 
    score, 
    remarks,
    president_score,
    reviewer_score,
    secretary_score,
    final_score,
    feedback
  } = req.body;

  try {
    const db = readDatabase();
    const resolvedGraderId = Number(grader_id || req.body.grader_id || 1);

    // If this is a unified score update from ScoresView.tsx
    if (president_score !== undefined || reviewer_score !== undefined || secretary_score !== undefined) {
      if (!registration_id) {
        res.status(400).json({ error: "Thiếu registration_id để chấm điểm." });
        return;
      }

      const upsertScore = (type: string, val: number, rems: string) => {
        const existIdx = db.scores.findIndex(
          s => s.registration_id === Number(registration_id) && s.grade_type === type
        );
        const scoreId = existIdx !== -1 ? db.scores[existIdx].id : (db.scores.length > 0 ? Math.max(...db.scores.map(s => s.id)) + 1 : 1);
        const newScoreObj = {
          id: scoreId,
          registration_id: Number(registration_id),
          grader_id: resolvedGraderId,
          grade_type: type as any,
          score: Number(val || 0),
          remarks: rems || "",
          graded_at: new Date().toISOString()
        };

        if (existIdx !== -1) {
          db.scores[existIdx] = newScoreObj;
        } else {
          db.scores.push(newScoreObj);
        }
      };

      const p_val = Number(president_score || 0);
      const r_val = Number(reviewer_score || 0);
      const s_val = Number(secretary_score || 0);
      const calculated_final = Number(((p_val + r_val + s_val) / 3).toFixed(1));

      upsertScore("president", p_val, "");
      upsertScore("reviewer", r_val, "");
      upsertScore("secretary", s_val, feedback || "");
      upsertScore("final", calculated_final, feedback || "");

      writeDatabase(db);
      res.status(201).json({ message: "Nhập điểm tổng hợp thành công." });
      return;
    }

    // Otherwise, this is a single score record update
    if (!registration_id || !resolvedGraderId || !grade_type || score === undefined) {
      res.status(400).json({ error: "Vui lòng cung cấp đầy đủ thông tin chấm điểm." });
      return;
    }

    const existIdx = db.scores.findIndex(
      s => s.registration_id === Number(registration_id) && 
           s.grader_id === Number(resolvedGraderId) && 
           s.grade_type === grade_type
    );

    const newScore: Score = {
      id: existIdx !== -1 ? db.scores[existIdx].id : (db.scores.length > 0 ? Math.max(...db.scores.map(s => s.id)) + 1 : 1),
      registration_id: Number(registration_id),
      grader_id: Number(resolvedGraderId),
      grade_type,
      score: Number(score),
      remarks: remarks || "",
      graded_at: new Date().toISOString()
    };

    if (existIdx !== -1) {
      db.scores[existIdx] = newScore;
    } else {
      db.scores.push(newScore);
    }

    writeDatabase(db);
    res.status(201).json({ message: "Nhập điểm thành công.", score: newScore });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 13. NOTIFICATIONS SYSTEM
app.get("/api/notifications", (req, res) => {
  const { receiver_id } = req.query;
  try {
    const db = readDatabase();
    let list = db.notifications;
    if (receiver_id) {
      list = list.filter(n => n.receiver_id === null || n.receiver_id === Number(receiver_id));
    }
    res.json(list.sort((a, b) => b.id - a.id)); // Sort by newest
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/notifications", (req, res) => {
  const { sender_id, receiver_id, title, content, notification_type } = req.body;
  if (!title || !content) {
    res.status(400).json({ error: "Thiếu tiêu đề hoặc nội dung thông báo." });
    return;
  }

  try {
    const db = readDatabase();
    const newNotif: Notification = {
      id: db.notifications.length > 0 ? Math.max(...db.notifications.map(n => n.id)) + 1 : 1,
      sender_id: sender_id ? Number(sender_id) : null,
      receiver_id: receiver_id ? Number(receiver_id) : null,
      title,
      content,
      notification_type: notification_type || "system",
      is_read: 0,
      created_at: new Date().toISOString()
    };

    db.notifications.push(newNotif);
    writeDatabase(db);
    res.status(201).json(newNotif);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/notifications/:id/read", (req, res) => {
  const { id } = req.params;
  try {
    const db = readDatabase();
    const idx = db.notifications.findIndex(n => n.id === Number(id));
    if (idx !== -1) {
      db.notifications[idx].is_read = 1;
      writeDatabase(db);
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 14. ACADEMIC TERMS & SETTINGS
app.get("/api/terms", (req, res) => {
  try {
    const db = readDatabase();
    res.json(db.academic_terms);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/settings", (req, res) => {
  try {
    const db = readDatabase();
    res.json(db.settings);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// VITE CLIENT INTEGRATION
// ============================================================================
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});
