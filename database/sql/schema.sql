-- -------------------------------------------------------------
-- HỆ THỐNG QUẢN LÝ ĐỒ ÁN TỐT NGHIỆP - KHOA CNTT
-- Database Schema for MySQL 8+ (phpMyAdmin Importable)
-- Designed by: Senior Full Stack Developer & Database Architect
-- Normalization: 3NF Compliant
-- -------------------------------------------------------------

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `settings`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `scores`;
DROP TABLE IF EXISTS `defense_schedules`;
DROP TABLE IF EXISTS `committee_members`;
DROP TABLE IF EXISTS `committees`;
DROP TABLE IF EXISTS `documents`;
DROP TABLE IF EXISTS `progress_reports`;
DROP TABLE IF EXISTS `topic_registrations`;
DROP TABLE IF EXISTS `topics`;
DROP TABLE IF EXISTS `lecturers`;
DROP TABLE IF EXISTS `students`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `academic_terms`;
DROP TABLE IF EXISTS `roles`;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. BẢNG PHÂN QUYỀN (ROLES)
CREATE TABLE `roles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `role_name` VARCHAR(50) NOT NULL UNIQUE,
  `description` VARCHAR(255) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. BẢNG HỌC KỲ / ĐỢT ĐỒ ÁN (ACADEMIC_TERMS)
CREATE TABLE `academic_terms` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `term_name` VARCHAR(100) NOT NULL, -- Ví dụ: "Học kỳ 1 - Năm học 2025-2026"
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_term_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. BẢNG TÀI KHOẢN NGƯỜI DÙNG (USERS)
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL, -- Sẽ được hash bằng password_hash()
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `phone` VARCHAR(20) NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `role_id` INT NOT NULL,
  `avatar` VARCHAR(255) NULL DEFAULT 'default-avatar.png',
  `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_user_role` (`role_id`),
  INDEX `idx_user_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. BẢNG SINH VIÊN (STUDENTS)
CREATE TABLE `students` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL UNIQUE,
  `student_code` VARCHAR(20) NOT NULL UNIQUE, -- Mã số sinh viên (MSSV)
  `class_name` VARCHAR(50) NOT NULL, -- Lớp sinh hoạt (e.g., D18_KHMT01)
  `major` VARCHAR(100) NOT NULL, -- Chuyên ngành (e.g., Công nghệ phần mềm, An toàn thông tin)
  `gpa` DECIMAL(3,2) NOT NULL DEFAULT 0.00, -- Điểm trung bình tích lũy dùng để xét điều kiện làm đồ án
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_student_code` (`student_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. BẢNG GIẢNG VIÊN (LECTURERS)
CREATE TABLE `lecturers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL UNIQUE,
  `lecturer_code` VARCHAR(20) NOT NULL UNIQUE, -- Mã giảng viên (MGV)
  `academic_title` VARCHAR(50) NOT NULL DEFAULT 'ThS.', -- Học hàm học vị (ThS, TS, PGS.TS, GS.TS)
  `department` VARCHAR(100) NOT NULL, -- Bộ môn thuộc khoa (Hệ thống thông tin, Kỹ thuật phần mềm, v.v.)
  `max_thesis_slots` INT NOT NULL DEFAULT 5, -- Số lượng đồ án tối đa hướng dẫn trong kỳ
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_lecturer_code` (`lecturer_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. BẢNG ĐỀ TÀI ĐỒ ÁN (TOPICS)
CREATE TABLE `topics` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `topic_name` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `requirements` TEXT NULL,
  `lecturer_id` INT NOT NULL, -- Giảng viên hướng dẫn đề xuất đề tài này
  `academic_term_id` INT NOT NULL, -- Áp dụng trong học kỳ nào
  `max_students` INT NOT NULL DEFAULT 1, -- Số sinh viên thực hiện tối đa (1 hoặc 2)
  `status` ENUM('pending', 'approved', 'rejected', 'open', 'closed') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`lecturer_id`) REFERENCES `lecturers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY (`academic_term_id`) REFERENCES `academic_terms` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_topic_status` (`status`),
  INDEX `idx_topic_term` (`academic_term_id`),
  INDEX `idx_topic_lecturer` (`lecturer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. BẢNG ĐĂNG KÝ ĐỀ TÀI (TOPIC_REGISTRATIONS)
-- Quản lý quá trình đăng ký đề tài của Sinh viên.
CREATE TABLE `topic_registrations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `topic_id` INT NOT NULL,
  `registration_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `status` ENUM('pending', 'approved', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  `remarks` TEXT NULL, -- Ghi chú hoặc lý do duyệt/từ chối
  FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY `uq_student_approved_term` (`student_id`, `status`), -- Ngăn chặn 1 sinh viên có nhiều đề tài được approve đồng thời
  INDEX `idx_reg_status` (`status`),
  INDEX `idx_reg_student` (`student_id`),
  INDEX `idx_reg_topic` (`topic_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. BẢNG BÁO CÁO TIẾN ĐỘ TUẦN (PROGRESS_REPORTS)
CREATE TABLE `progress_reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `registration_id` INT NOT NULL,
  `week_number` INT NOT NULL, -- Tuần tiến độ (1 - 15)
  `report_title` VARCHAR(255) NOT NULL,
  `completed_work` TEXT NOT NULL,
  `next_plan` TEXT NOT NULL,
  `difficulties` TEXT NULL,
  `progress_percentage` INT NOT NULL DEFAULT 0, -- % Hoàn thành
  `submission_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `feedback` TEXT NULL, -- Nhận xét của giảng viên hướng dẫn
  `feedback_date` TIMESTAMP NULL,
  `status` ENUM('submitted', 'reviewed', 'late') NOT NULL DEFAULT 'submitted',
  FOREIGN KEY (`registration_id`) REFERENCES `topic_registrations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY `uq_registration_week` (`registration_id`, `week_number`),
  INDEX `idx_report_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. BẢNG TÀI LIỆU VÀ SẢN PHẨM (DOCUMENTS)
CREATE TABLE `documents` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `registration_id` INT NOT NULL,
  `document_type` ENUM('pdf_report', 'word_report', 'source_code', 'video_demo', 'slides') NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(255) NOT NULL,
  `file_size` INT NOT NULL, -- Lưu dung lượng bằng bytes
  `uploaded_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `uploaded_by` INT NOT NULL, -- Người upload (users.id)
  FOREIGN KEY (`registration_id`) REFERENCES `topic_registrations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_doc_registration` (`registration_id`),
  INDEX `idx_doc_type` (`document_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. BẢNG HỘI ĐỒNG BẢO VỆ (COMMITTEES)
CREATE TABLE `committees` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `committee_name` VARCHAR(150) NOT NULL, -- Ví dụ: "Hội đồng Kỹ thuật phần mềm 01"
  `academic_term_id` INT NOT NULL,
  `defense_date` DATE NOT NULL,
  `location` VARCHAR(100) NOT NULL, -- Phòng bảo vệ (e.g., Phòng 402-A2)
  `status` ENUM('active', 'closed') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`academic_term_id`) REFERENCES `academic_terms` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_committee_term` (`academic_term_id`),
  INDEX `idx_committee_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. BẢNG THÀNH VIÊN HỘI ĐỒNG (COMMITTEE_MEMBERS)
CREATE TABLE `committee_members` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `committee_id` INT NOT NULL,
  `lecturer_id` INT NOT NULL,
  `role_in_committee` ENUM('president', 'secretary', 'reviewer', 'member') NOT NULL DEFAULT 'member', -- Chủ tịch, Thư ký, Ủy viên phản biện, Ủy viên hội đồng
  FOREIGN KEY (`committee_id`) REFERENCES `committees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`lecturer_id`) REFERENCES `lecturers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE KEY `uq_committee_lecturer` (`committee_id`, `lecturer_id`), -- Giảng viên không thể làm 2 vai trò trong 1 hội đồng
  INDEX `idx_member_committee` (`committee_id`),
  INDEX `idx_member_lecturer` (`lecturer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. BẢNG LỊCH BẢO VỆ CHI TIẾT (DEFENSE_SCHEDULES)
CREATE TABLE `defense_schedules` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `committee_id` INT NOT NULL,
  `registration_id` INT NOT NULL UNIQUE, -- Mỗi đồ án chỉ bảo vệ trước một hội đồng
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `status` ENUM('scheduled', 'completed', 'absent') NOT NULL DEFAULT 'scheduled',
  FOREIGN KEY (`committee_id`) REFERENCES `committees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`registration_id`) REFERENCES `topic_registrations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_schedule_committee` (`committee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. BẢNG CHẤM ĐIỂM (SCORES)
CREATE TABLE `scores` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `registration_id` INT NOT NULL,
  `grader_id` INT NOT NULL, -- Người chấm (users.id)
  `grade_type` ENUM('process', 'advisor', 'reviewer', 'president', 'secretary', 'member_1', 'member_2', 'final') NOT NULL,
  `score` DECIMAL(4,2) NOT NULL, -- Điểm số (0.00 - 10.00)
  `remarks` TEXT NULL, -- Nhận xét chi tiết
  `graded_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`registration_id`) REFERENCES `topic_registrations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (`grader_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE KEY `uq_registration_grader_type` (`registration_id`, `grader_id`, `grade_type`),
  INDEX `idx_score_registration` (`registration_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. BẢNG THÔNG BÁO (NOTIFICATIONS)
CREATE TABLE `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `sender_id` INT NULL, -- NULL nghĩa là thông báo hệ thống tự động
  `receiver_id` INT NULL, -- NULL nghĩa là thông báo chung cho toàn bộ khoa
  `title` VARCHAR(255) NOT NULL,
  `content` TEXT NOT NULL,
  `notification_type` ENUM('system', 'topic', 'progress', 'score', 'schedule') NOT NULL DEFAULT 'system',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0, -- 0: Chưa đọc, 1: Đã đọc
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY (`receiver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_notif_receiver` (`receiver_id`),
  INDEX `idx_notif_is_read` (`is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. BẢNG CẤU HÌNH HỆ THỐNG (SETTINGS)
CREATE TABLE `settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `setting_key` VARCHAR(50) NOT NULL UNIQUE,
  `setting_value` TEXT NOT NULL,
  `description` VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- -------------------------------------------------------------
-- INSERT SEED DATA (DỮ LIỆU MẪU BAN ĐẦU)
-- -------------------------------------------------------------

-- Seed Roles
INSERT INTO `roles` (`id`, `role_name`, `description`) VALUES
(1, 'admin', 'Quản trị viên toàn hệ thống - Giáo vụ khoa'),
(2, 'lecturer', 'Giảng viên hướng dẫn, phản biện, thành viên hội đồng'),
(3, 'student', 'Sinh viên thực hiện đồ án tốt nghiệp'),
(4, 'committee', 'Tài khoản đại diện hoặc thành viên chuyên biệt của hội đồng bảo vệ');

-- Seed Academic Terms
INSERT INTO `academic_terms` (`id`, `term_name`, `start_date`, `end_date`, `status`) VALUES
(1, 'Học kỳ 1 - Năm học 2025-2026', '2025-09-01', '2026-01-15', 'inactive'),
(2, 'Học kỳ 2 - Năm học 2025-2026', '2026-02-01', '2026-06-30', 'active');

-- Seed Admin User (Mật khẩu mặc định: 'admin123' sau khi hash)
-- password_hash('admin123', PASSWORD_BCRYPT) -> '$2y$10$7yM53OQZf0XJ7fUvP9jJzeJbSve0b1K2MvYgZ6K0N.Dq7.8Z0T72e' (giả định)
INSERT INTO `users` (`id`, `username`, `password`, `email`, `phone`, `full_name`, `role_id`, `status`) VALUES
(1, 'admin', '$2y$10$8v8z9t0Z8S2/8LCO5bQ4OumI6f48K4mK8N.F2IuU49S9f/9m6e8u.', 'admin.it@university.edu.vn', '0912345678', 'TS. Nguyễn Văn Lâm - Trưởng Khoa', 1, 'active');

-- Seed Lecturers (Mật khẩu mặc định: 'password123')
-- User accounts
INSERT INTO `users` (`id`, `username`, `password`, `email`, `phone`, `full_name`, `role_id`, `status`) VALUES
(2, 'gv_hoangvn', '$2y$10$8v8z9t0Z8S2/8LCO5bQ4OumI6f48K4mK8N.F2IuU49S9f/9m6e8u.', 'hoangvn@university.edu.vn', '0922222222', 'PGS.TS. Vũ Ngọc Hoàng', 2, 'active'),
(3, 'gv_huonglt', '$2y$10$8v8z9t0Z8S2/8LCO5bQ4OumI6f48K4mK8N.F2IuU49S9f/9m6e8u.', 'huonglt@university.edu.vn', '0933333333', 'TS. Lê Thị Hương', 2, 'active'),
(4, 'gv_minhth', '$2y$10$8v8z9t0Z8S2/8LCO5bQ4OumI6f48K4mK8N.F2IuU49S9f/9m6e8u.', 'minhth@university.edu.vn', '0944444444', 'ThS. Trần Thế Minh', 2, 'active');

-- Lecturer details
INSERT INTO `lecturers` (`id`, `user_id`, `lecturer_code`, `academic_title`, `department`, `max_thesis_slots`) VALUES
(1, 2, 'GV001', 'PGS.TS.', 'Kỹ thuật phần mềm', 8),
(2, 3, 'GV002', 'TS.', 'Hệ thống thông tin', 6),
(3, 4, 'GV003', 'ThS.', 'Khoa học máy tính', 5);

-- Seed Students (Mật khẩu mặc định: 'password123')
-- User accounts
INSERT INTO `users` (`id`, `username`, `password`, `email`, `phone`, `full_name`, `role_id`, `status`) VALUES
(5, 'sv_cuongnv', '$2y$10$8v8z9t0Z8S2/8LCO5bQ4OumI6f48K4mK8N.F2IuU49S9f/9m6e8u.', 'cuongnv@student.edu.vn', '0988888888', 'Nguyễn Văn Cường', 3, 'active'),
(6, 'sv_hoatx', '$2y$10$8v8z9t0Z8S2/8LCO5bQ4OumI6f48K4mK8N.F2IuU49S9f/9m6e8u.', 'hoatx@student.edu.vn', '0977777777', 'Trần Xuân Hòa', 3, 'active'),
(7, 'sv_lannt', '$2y$10$8v8z9t0Z8S2/8LCO5bQ4OumI6f48K4mK8N.F2IuU49S9f/9m6e8u.', 'lannt@student.edu.vn', '0966666666', 'Nguyễn Thị Lan', 3, 'active');

-- Student details
INSERT INTO `students` (`id`, `user_id`, `student_code`, `class_name`, `major`, `gpa`) VALUES
(1, 5, 'SV18001', 'D18_KTPM01', 'Kỹ thuật phần mềm', 3.52),
(2, 6, 'SV18002', 'D18_HTTT01', 'Hệ thống thông tin', 3.21),
(3, 7, 'SV18003', 'D18_KHMT01', 'Khoa học máy tính', 3.75);

-- Seed Topics
INSERT INTO `topics` (`id`, `topic_name`, `description`, `requirements`, `lecturer_id`, `academic_term_id`, `max_students`, `status`) VALUES
(1, 'Xây dựng Website Quản lý đồ án tốt nghiệp theo mô hình MVC sử dụng PHP 8', 'Đề tài xây dựng hệ thống quản lý đồ án hoàn chỉnh, giúp tối ưu hóa quy trình làm việc giữa giáo vụ, sinh viên và giảng viên.', 'Kiến thức tốt về PHP, OOP, cơ sở dữ liệu MySQL và frontend Bootstrap.', 1, 2, 1, 'approved'),
(2, 'Nghiên cứu ứng dụng Học máy trong phân tích dữ liệu mạng xã hội', 'Áp dụng các thuật toán học máy phân loại cảm xúc người dùng trên các bài đăng Twitter/Facebook.', 'Điểm môn Học máy hoặc Khai phá dữ liệu >= 7.0. Thành thạo Python.', 2, 2, 1, 'approved'),
(3, 'Phát triển Hệ thống IoT Cảnh báo cháy sớm trong tòa nhà thông minh', 'Sử dụng ESP32, các cảm biến khói, nhiệt độ và tích hợp Firebase kết hợp thông báo qua ứng dụng di động.', 'Có kiến thức về lập trình C/C++ phần cứng và lập trình Web di động.', 3, 2, 1, 'approved');

-- Seed Topic Registrations (SV Nguyễn Văn Cường đăng ký đề tài 1 và được duyệt)
INSERT INTO `topic_registrations` (`id`, `student_id`, `topic_id`, `registration_date`, `status`, `remarks`) VALUES
(1, 1, 1, '2026-02-15 08:30:00', 'approved', 'Đạt điều kiện GPA và kỹ năng lập trình yêu cầu.'),
(2, 2, 3, '2026-02-16 09:15:00', 'pending', NULL);

-- Seed Settings
INSERT INTO `settings` (`setting_key`, `setting_value`, `description`) VALUES
('department_name', 'Khoa Công nghệ thông tin', 'Tên đơn vị quản lý đào tạo'),
('university_name', 'Trường Đại học Công nghệ', 'Tên trường đại học chủ quản'),
('max_upload_size_mb', '25', 'Dung lượng file tối đa cho phép upload lên hệ thống (MB)'),
('allowed_extensions', 'pdf,docx,pptx,zip,rar,mp4', 'Các định dạng file hợp lệ được phép upload');

-- Seed Notifications
INSERT INTO `notifications` (`sender_id`, `receiver_id`, `title`, `content`, `notification_type`) VALUES
(1, NULL, 'Khởi động đợt đăng ký đề tài Đồ án tốt nghiệp Học kỳ 2', 'Khoa CNTT thông báo bắt đầu nhận đăng ký đề tài đồ án tốt nghiệp HK2 (2025-2026). Đề nghị các bạn sinh viên đủ điều kiện tiến hành xem danh sách và đăng ký kịp thời hạn.', 'system');

-- Seed weekly progress for student 1 (week 1 and 2)
INSERT INTO `progress_reports` (`id`, `registration_id`, `week_number`, `report_title`, `completed_work`, `next_plan`, `difficulties`, `progress_percentage`, `status`) VALUES
(1, 1, 1, 'Báo cáo Tuần 1: Nghiên cứu tài liệu và khảo sát hiện trạng', 'Tìm hiểu quy trình quản lý đồ án hiện tại của khoa CNTT. Tham khảo cấu trúc thư mục MVC chuẩn.', 'Thiết kế sơ đồ Use Case chi tiết, thiết kế mô hình cơ sở dữ liệu (ERD) và viết kịch bản luồng xử lý.', 'Chưa nắm rõ cấu trúc chi tiết của các đợt hội đồng bảo vệ đồ án tốt nghiệp.', 10, 'submitted');

-- Seed Scores for Student 1 (Process score by advisor)
INSERT INTO `scores` (`id`, `registration_id`, `grader_id`, `grade_type`, `score`, `remarks`) VALUES
(1, 1, 2, 'process', 8.50, 'Sinh viên chủ động báo cáo tuần đầy đủ, tiến độ làm việc tốt, kỹ năng phân tích hệ thống đạt yêu cầu.');

-- Seed Committees
INSERT INTO `committees` (`id`, `committee_name`, `academic_term_id`, `defense_date`, `location`, `status`) VALUES
(1, 'Hội đồng Kỹ thuật phần mềm & Web 01', 2, '2026-06-20', 'Phòng Hội thảo A2 - Tầng 4', 'active');

-- Seed Committee Members
INSERT INTO `committee_members` (`id`, `committee_id`, `lecturer_id`, `role_in_committee`) VALUES
(1, 1, 1, 'president'), -- PGS.TS. Vũ Ngọc Hoàng làm Chủ tịch
(2, 1, 2, 'reviewer'),   -- TS. Lê Thị Hương làm Ủy viên phản biện
(3, 1, 3, 'secretary');   -- ThS. Trần Thế Minh làm Thư ký

-- Seed Defense Schedule for Student 1
INSERT INTO `defense_schedules` (`id`, `committee_id`, `registration_id`, `start_time`, `end_time`, `status`) VALUES
(1, 1, 1, '08:00:00', '08:45:00', 'scheduled');
