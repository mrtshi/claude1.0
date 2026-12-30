import { useRef, useState } from "react";

export default function UploadCard({ title, reportKey, status, onChanged }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".xlsx") && !lowerName.endsWith(".xls")) {
      setMessageType("error");
      setMessage("Выберите файл Excel в формате .xlsx или .xls");
      return;
    }

    setUploading(true);
    setProgress(0);
    setMessage("");

    let uploadedPathname = null;
    try {
      const safeName = file.name.replace(/[^a-zA-Zа-яА-Я0-9._-]/g, "_");
      const pathname = `polair-report-imports/${reportKey}/${Date.now()}-${safeName}`;

      const contentType = file.type ||
        (lowerName.endsWith(".xlsx")
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/vnd.ms-excel");

      const tokenResponse = await fetch("/api/admin/get-upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathname, reportKey, contentType }),
      });
      const tokenText = await tokenResponse.text();
      let tokenData = {};
      try { tokenData = tokenText ? JSON.parse(tokenText) : {}; } catch {}
      if (!tokenResponse.ok) {
        throw new Error(tokenData.error || `Не удалось подготовить загрузку (${tokenResponse.status})`);
      }

      const uploadResponse = await fetch(tokenData.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!uploadResponse.ok) {
        const uploadError = await uploadResponse.text().catch(() => "");
        throw new Error(uploadError || `Хранилище отклонило файл (${uploadResponse.status})`);
      }
      const uploadedPathname = pathname;

      const res = await fetch("/api/admin/import-blob", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pathname: uploadedPathname,
          reportKey,
          fileName: file.name,
        }),
      });
      const responseText = await res.text();
      let data = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = { error: responseText };
      }

      if (!res.ok) {
        throw new Error(data.error || data.message || `Ошибка обработки файла (${res.status})`);
      }

      setMessageType(data.warning ? "warning" : "success");
      setMessage(
        data.warning
          ? `Уникальных заявок: ${data.uniqueTicketCount}. ${data.warning}`
          : `Уникальных заявок: ${data.uniqueTicketCount}`
      );
      onChanged?.();
    } catch (err) {
      console.error("Report upload failed", err);
      setMessageType("error");
      setMessage(err?.message || "Не удалось загрузить или обработать файл");
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleDelete() {
    if (!confirm(`Удалить загруженный файл «${status?.fileName}»?`)) return;
    try {
      const res = await fetch("/api/admin/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportKey }),
      });
      if (res.ok) {
        setMessage("");
        onChanged?.();
      } else {
        const data = await res.json().catch(() => ({}));
        setMessageType("error");
        setMessage(data.error || "Не удалось удалить файл");
      }
    } catch {
      setMessageType("error");
      setMessage("Не удалось удалить файл");
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col gap-3">
      <h3 className="font-semibold text-gray-800">{title}</h3>
      {status?.fileName ? (
        <div className="text-sm bg-polair-light rounded-lg px-3 py-2 flex flex-col gap-1">
          <span className="text-gray-700 font-medium truncate">{status.fileName}</span>
          <span className="text-gray-500 text-xs">
            Уникальных заявок: {status.uniqueTicketCount} · Загружен:{" "}
            {status.uploadedAt ? new Date(status.uploadedAt).toLocaleString("ru-RU") : "—"}
          </span>
        </div>
      ) : (
        <div className="text-sm text-gray-400 italic">Файл ещё не загружен</div>
      )}

      <div className="flex gap-2 flex-wrap">
        <label className="cursor-pointer bg-polair-blue hover:bg-polair-dark transition-colors text-white text-sm font-medium rounded-lg px-4 py-2">
          {uploading ? `Загрузка… ${progress}%` : status?.fileName ? "Заменить файл" : "Загрузить файл"}
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>
        {status?.fileName && (
          <button
            onClick={handleDelete}
            disabled={uploading}
            className="bg-red-50 hover:bg-red-100 transition-colors text-red-600 text-sm font-medium rounded-lg px-4 py-2 disabled:opacity-50"
          >
            Удалить
          </button>
        )}
      </div>

      {uploading && (
        <div className="h-2 overflow-hidden rounded-full bg-blue-100">
          <div className="h-full bg-polair-blue transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {message && (
        <div className={`text-xs rounded-lg px-3 py-2 ${
          messageType === "error" ? "bg-red-50 text-red-600" :
          messageType === "warning" ? "bg-amber-50 text-amber-700" :
          "bg-green-50 text-green-700"
        }`}>
          {message}
        </div>
      )}
    </div>
  );
}
