import { handleUpload } from "@vercel/blob/client";
import { hasValidAdminSession } from "../../../lib/adminAuth";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!hasValidAdminSession(req)) {
    return res.status(401).json({ error: "Требуется авторизация администратора" });
  }

  try {
    const result = await handleUpload({
      request: req,
      body: req.body,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!hasValidAdminSession(req)) throw new Error("Требуется авторизация администратора");
        let payload = {};
        try { payload = JSON.parse(clientPayload || "{}"); } catch {}
        const reportKey = payload.reportKey;
        const expectedPrefix = `polair-report-imports/${reportKey}/`;
        if (!["2027", "archive"].includes(reportKey) || !pathname.startsWith(expectedPrefix)) {
          throw new Error("Некорректный путь загрузки отчёта");
        }
        if (!/\.(xlsx|xls)$/i.test(pathname)) throw new Error("Разрешены только файлы Excel");
        return {
          allowedContentTypes: [
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/vnd.ms-excel",
            "application/octet-stream",
          ],
          maximumSizeInBytes: 100 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return res.status(200).json(result);
  } catch (error) {
    console.error("Blob upload token error", error);
    return res.status(400).json({ error: error.message || "Не удалось подготовить загрузку" });
  }
}
