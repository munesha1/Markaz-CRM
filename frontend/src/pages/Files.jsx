import { useEffect, useRef, useState } from "react";
import { apiFetch, apiRequest, getUserRole } from "../utils/api";

const ACCEPTED_TYPES = ".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx";
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function formatSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n)) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

function Files() {
  const role = getUserRole();
  const canDelete = role === "Admin" || role === "Manager";

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;

    const loadInitialFiles = async () => {
      try {
        const data = await apiRequest("/files");
        if (active) setFiles(data.files || []);
      } catch (err) {
        if (active) setError(err.message || "Failed to load files");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInitialFiles();

    return () => {
      active = false;
    };
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("Choose a file first");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError("File size exceeds the 5 MB limit");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    try {
      const data = await apiRequest("/files/upload", {
        method: "POST",
        body: formData,
      });
      setFiles((prev) => [data.file, ...prev]);
      setMessage(`Uploaded "${data.file.original_name}" to cloud storage`);
      fileInputRef.current.value = "";
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (file) => {
    setError("");
    setBusyId(file.id);
    try {
      const response = await apiFetch(`/files/${file.id}/download`);
      if (!response.ok) {
        throw new Error("Download failed");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.original_name || "download";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Download failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`Delete "${file.original_name}"? This cannot be undone.`)) {
      return;
    }
    setError("");
    setMessage("");
    setBusyId(file.id);
    try {
      await apiRequest(`/files/${file.id}`, { method: "DELETE" });
      setFiles((prev) => prev.filter((item) => item.id !== file.id));
      setMessage(`Deleted "${file.original_name}"`);
    } catch (err) {
      setError(err.message || "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Files</h1>
        <p className="mt-1 text-sm text-slate-500">
          Documents are stored in a private Amazon S3 bucket. Max 5 MB.
        </p>
      </div>

      <form
        onSubmit={handleUpload}
        className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-6 shadow-sm"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          className="text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200"
        />
        <button
          type="submit"
          disabled={uploading}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Size</th>
              <th className="px-6 py-3">Uploaded</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  Loading files…
                </td>
              </tr>
            )}
            {!loading && files.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  No files uploaded yet.
                </td>
              </tr>
            )}
            {files.map((file) => (
              <tr key={file.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-medium text-slate-900">{file.original_name}</td>
                <td className="px-6 py-4 text-slate-600">{file.mime_type || "—"}</td>
                <td className="px-6 py-4 text-slate-600">{formatSize(file.size_bytes)}</td>
                <td className="px-6 py-4 text-slate-600">{formatDate(file.created_at)}</td>
                <td className="space-x-2 px-6 py-4 text-right">
                  <button
                    onClick={() => handleDownload(file)}
                    disabled={busyId === file.id}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                  >
                    Download
                  </button>
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(file)}
                      disabled={busyId === file.id}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Files;
