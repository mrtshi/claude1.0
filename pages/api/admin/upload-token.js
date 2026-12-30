import { issueSignedToken, presignUrl } from "@vercel/blob";
import { requireAdminSession } from "../../../lib/adminAuth";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const XLS_TYPE = "application/vnd.ms-excel";
const MAX_FILE_SIZE = 100 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (requireAdminSession(req, res)) return;

  const { pathname, reportKey, contentType } = req.body || {};
  const prefix = `polair-report-imports/${reportKey}/`;
  const allowedTypes = [XLSX_TYPE, XLS_TYPE, "application/octet-stream"];
  if (!["2027", "archive"].includes(reportKey) ||
      typeof pathname !== "string" || !pathname.startsWith(prefix) ||
      !/\.(xlsx|xls)$/i.test(pathname) || !allowedTypes.includes(contentType)) {
    return res.status(400).json({ error: "Некорректные параметры загрузки Excel-файла" });
  }

  try {
    // issueSignedToken uses the Vercel OIDC connection already used by
    // this project for private Blob reads/writes; no extra RW token is needed.
    const validUntil = Date.now() + 10 * 60 * 1000;
    const token = await issueSignedToken({
      pathname,
      operations: ["put"],
      allowedContentTypes: [contentType],
      maximumSizeInBytes: MAX_FILE_SIZE,
      validUntil,
    });
    const signed = await presignUrl(token, {
      operation: "put",
      pathname,
      access: "private",
      allowedContentTypes: [contentType],
      maximumSizeInBytes: MAX_FILE_SIZE,
      validUntil,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return res.status(200).json({ uploadUrl: signed.presignedUrl });
  } catch (error) {
    console.error("Could not create Blob upload URL", error);
    return res.status(500).json({ error: error.message || "Не удалось создать защищённую ссылку загрузки" });
  }
}
