import { readStoreWithMeta } from "../../../lib/store";
import { requireAdminSession } from "../../../lib/adminAuth";
import { dedupeByTicket } from "../../../lib/dataUtils";

export default async function handler(req, res) {
  if (requireAdminSession(req, res)) return;

  const { store, usingDurableStorage } = await readStoreWithMeta();
  const summarize = (r = {}) => ({
    fileName: r.fileName || null,
    uploadedAt: r.uploadedAt || null,
    rowCount: r.rows ? r.rows.length : 0,
    uniqueTicketCount: r.rows ? dedupeByTicket(r.rows).length : 0,
  });

  const legacy2026 = store.reports["2026"] || {};
  const legacyArchive = store.reports.archive_2024_2025 || {};
  const combinedArchive = store.reports.archive_2024_2026 || {
    fileName: [legacyArchive.fileName, legacy2026.fileName].filter(Boolean).join(" + ") || null,
    uploadedAt: [legacyArchive.uploadedAt, legacy2026.uploadedAt].filter(Boolean).sort().at(-1) || null,
    rows: [...(legacyArchive.rows || []), ...(legacy2026.rows || [])],
  };

  return res.status(200).json({
    "2027": summarize(store.reports["2027"]),
    archive_2024_2026: summarize(combinedArchive),
    durableStorage: usingDurableStorage,
  });
}
