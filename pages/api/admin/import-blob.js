import { get, del } from "@vercel/blob";
import { readStore, writeStoreWithMeta, getReportKey } from "../../../lib/store";
import { parseWorkbook } from "../../../lib/parseReport";
import { requireAdminSession } from "../../../lib/adminAuth";
import { dedupeByTicket } from "../../../lib/dataUtils";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (requireAdminSession(req, res)) return;

  const { pathname, reportKey: rawKey, fileName } = req.body || {};
  const reportKey = getReportKey(rawKey);
  const allowedPrefix = `polair-report-imports/${rawKey}/`;
  if (!reportKey || !["2027", "archive"].includes(rawKey) ||
      typeof pathname !== "string" || !pathname.startsWith(allowedPrefix) ||
      !/\.(xlsx|xls)$/i.test(pathname)) {
    return res.status(400).json({ error: "Некорректные параметры импортируемого файла" });
  }

  try {
    const blob = await get(pathname, { access: "private", useCache: false });
    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return res.status(404).json({ error: "Загруженный файл не найден в хранилище" });
    }

    const chunks = [];
    for await (const chunk of blob.stream) chunks.push(Buffer.from(chunk));
    const rows = parseWorkbook(Buffer.concat(chunks));
    if (!rows.length) {
      return res.status(400).json({ error: "В файле не найдено ни одной строки с данными заявок." });
    }

    const store = await readStore();
    store.reports[reportKey] = {
      fileName: typeof fileName === "string" ? fileName.slice(0, 240) : "report.xlsx",
      uploadedAt: new Date().toISOString(),
      rows,
    };
    const saved = await writeStoreWithMeta(store);
    if (!saved.saved) {
      return res.status(500).json({ error: "Данные обработаны, но не удалось сохранить их в хранилище." });
    }

    try { await del(pathname); } catch (cleanupError) {
      console.warn("Could not remove temporary report upload", cleanupError);
    }

    return res.status(200).json({
      success: true,
      uniqueTicketCount: dedupeByTicket(rows).length,
      warning: saved.usingDurableStorage
        ? null
        : "Данные сохранены только во временную память сервера — постоянное хранилище Vercel Blob недоступно.",
    });
  } catch (error) {
    console.error("Report import failed", error);
    return res.status(500).json({ error: error.message || "Ошибка при обработке файла" });
  }
}
