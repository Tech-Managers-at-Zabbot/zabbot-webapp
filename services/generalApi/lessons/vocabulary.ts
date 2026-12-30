import axiosInstance from "../../axiosInstance";
import { isVocabularyCatalogueRow, type VocabularyCatalogueRow } from "@/lib/lessons/vocabularyCatalogue";

// ADMIN-only read projection; no media, quiz answers or learner data.
export async function getAdminVocabularyCatalogue(signal?: AbortSignal): Promise<VocabularyCatalogueRow[]> {
  const response = await axiosInstance.get("/lessons/lessons/admin/vocabulary-catalogue", { signal });
  const rows: unknown = response.data?.data;
  if (!Array.isArray(rows) || !rows.every(isVocabularyCatalogueRow)) throw new Error("Invalid administrator vocabulary response");
  return rows;
}
