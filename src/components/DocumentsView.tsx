import React, { useState, useEffect, useRef } from "react";
import { 
  Upload, 
  File, 
  FileText, 
  Archive, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  Inbox,
  User as UserIcon
} from "lucide-react";
import { User, ThesisDocument } from "../types";

interface DocumentsViewProps {
  user: User;
  onNavigate: (view: string) => void;
}

export default function DocumentsView({ user, onNavigate }: DocumentsViewProps) {
  const [documents, setDocuments] = useState<ThesisDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState("outline"); // outline, source_code, final_report, slides
  const [approvedRegId, setApprovedRegId] = useState<number | null>(null);
  const [topicName, setTopicName] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDocuments();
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
          setTopicName(approved.topic_name);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      let url = "/api/documents";
      if (user.role === "student") {
        url = `/api/documents?student_id=${user.student?.id}`;
      } else if (user.role === "lecturer") {
        url = `/api/documents?lecturer_id=${user.lecturer?.id}`;
      }
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data);
      }
    } catch (err) {
      console.error("Error fetching documents", err);
    } finally {
      setLoading(false);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    if (!approvedRegId) {
      alert("Bạn chưa được duyệt nhận đề tài, không thể upload tài liệu.");
      return;
    }

    setMessage(null);
    const formData = new FormData();
    formData.append("registration_id", approvedRegId.toString());
    formData.append("document_type", documentType);
    formData.append("uploaded_by", user.id.toString());
    formData.append("file", selectedFile);

    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Nộp tài liệu/báo cáo thành công!" });
        setSelectedFile(null);
        fetchDocuments();
      } else {
        setMessage({ type: "error", text: data.error || "Nộp tài liệu thất bại" });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (ext === "pdf") return <FileText className="h-6 w-6 text-red-500" />;
    if (["zip", "rar", "7z"].includes(ext || "")) return <Archive className="h-6 w-6 text-yellow-500" />;
    if (["doc", "docx"].includes(ext || "")) return <File className="h-6 w-6 text-blue-500" />;
    return <File className="h-6 w-6 text-slate-500" />;
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getDocTypeLabel = (type: string) => {
    switch (type) {
      case "outline": return "Đề cương chi tiết";
      case "source_code": return "Mã nguồn ứng dụng";
      case "final_report": return "Báo cáo Đồ án tốt nghiệp (PDF)";
      case "slides": return "Slide thuyết trình";
      default: return "Tài liệu đính kèm";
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
          {message.type === "success" ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      {/* Intro Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-1">Nộp Báo cáo & Tài liệu Đồ án</h3>
        <p className="text-xs text-slate-500">
          Sinh viên nộp các file sản phẩm: Đề cương chi tiết, mã nguồn nén (.zip/.rar), báo cáo đồ án bản mềm (.pdf) và file trình chiếu slide (.pptx) phục vụ hội đồng chấm điểm.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form: Upload block (Student only) */}
        {user.role === "student" && (
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h4 className="text-sm font-bold text-slate-900">Khu vực nộp file</h4>
              
              {approvedRegId ? (
                <form onSubmit={handleUploadSubmit} className="space-y-4">
                  <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 space-y-1">
                    <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Đề tài hiện tại</span>
                    <p className="text-xs font-bold text-slate-800">{topicName}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Loại tài liệu nộp</label>
                    <select
                      value={documentType}
                      onChange={(e) => setDocumentType(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="outline">Đề cương chi tiết (Outline)</option>
                      <option value="final_report">Báo cáo Đồ án bản mềm (PDF)</option>
                      <option value="source_code">Mã nguồn chương trình (Zip/Rar)</option>
                      <option value="slides">Slide báo cáo Hội đồng (PPTX/PDF)</option>
                    </select>
                  </div>

                  {/* Drag and Drop Zone */}
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                      dragActive ? "border-blue-600 bg-blue-50/20" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input 
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.zip,.rar,.7z,.ppt,.pptx"
                    />

                    <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    
                    {selectedFile ? (
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-800 truncate">{selectedFile.name}</p>
                        <p className="text-[10px] text-slate-500">{formatBytes(selectedFile.size)}</p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-700">Kéo thả file vào đây hoặc click để chọn</p>
                        <p className="text-[10px] text-slate-400">Chấp nhận: PDF, Word, PPTX, ZIP, RAR tối đa 50MB</p>
                      </div>
                    )}
                  </div>

                  {selectedFile && (
                    <button
                      type="submit"
                      className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer transition"
                    >
                      Xác nhận nộp tài liệu
                    </button>
                  )}
                </form>
              ) : (
                <div className="p-4 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs flex gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>Bạn chưa có đề tài được duyệt chính thức nên chưa thể nộp tài liệu/báo cáo tốt nghiệp.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right list: file list */}
        <div className={user.role === "student" ? "lg:col-span-2" : "lg:col-span-3"}>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs h-full">
            <h4 className="text-sm font-bold text-slate-900 mb-4">Danh sách tài liệu đã nộp</h4>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Inbox className="h-12 w-12 mx-auto text-slate-200 mb-3" />
                <p className="text-xs font-medium">Chưa có tài liệu/báo cáo nào được tải lên.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div key={doc.id} className="p-4 rounded-xl border border-slate-150 flex items-center justify-between gap-4 hover:bg-slate-50 transition">
                    <div className="flex items-center gap-3 min-w-0">
                      {getFileIcon(doc.file_name)}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate" title={doc.file_name}>
                          {doc.file_name}
                        </p>
                        <div className="flex flex-wrap gap-x-2 text-[10px] text-slate-400 mt-0.5">
                          <span className="font-bold text-indigo-600">{getDocTypeLabel(doc.document_type)}</span>
                          <span>•</span>
                          <span>{formatBytes(doc.file_size)}</span>
                          <span>•</span>
                          <span>Ngày nộp: {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleString("vi-VN") : ""}</span>
                        </div>

                        {/* Extra details if Admin/Lecturer viewing */}
                        {user.role !== "student" && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium mt-1">
                            <UserIcon className="h-3 w-3" />
                            <span>SV: {doc.student_name} ({doc.student_code})</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <a
                      href={doc.file_path}
                      download={doc.file_name}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition shrink-0"
                    >
                      <Download className="h-4 w-4" />
                    </a>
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