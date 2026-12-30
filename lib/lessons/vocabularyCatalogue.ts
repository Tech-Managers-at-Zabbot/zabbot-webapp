export interface VocabularyCatalogueRow {
  id: string;
  languageId: string;
  journeyId: string | null;
  journeyTitle: string | null;
  journeyActive: boolean | null;
  stepId: string | null;
  stepTitle: string | null;
  stepNumber: number | null;
  stepActive: boolean | null;
  customText: string | null;
  phrases: Array<{ english: string | null; yoruba: string | null }>;
}

export type VocabularyStatus = "active" | "inactive" | "unassigned";
export interface VocabularyEntry extends VocabularyCatalogueRow {
  wording: string;
  status: VocabularyStatus;
  repeats: Array<{ phrase: string; count: number }>;
}
export interface VocabularyFilters {
  search: string;
  journey: string;
  step: string;
  status: "" | VocabularyStatus;
  repeated: boolean;
}
export const emptyVocabularyFilters: VocabularyFilters = {
  search: "", journey: "", step: "", status: "", repeated: false,
};
export const UNASSIGNED = "__unassigned__";
export const journeyKey = (row: VocabularyCatalogueRow) => row.journeyId ?? UNASSIGNED;
export const stepKey = (row: VocabularyCatalogueRow) => row.stepId ?? UNASSIGNED;

// The inert template is never attached to the document. Only text is returned,
// with tags, scripts, styles and other non-content markup excluded.
export function vocabularyPlainText(value: unknown): string {
  if (typeof value !== "string") return "";
  const clean = (text: string) => text.replace(/\s+/gu, " ").trim();
  if (!/<(?:[a-z][\w:-]*\b|\/[a-z]|!--|!doctype)|&(?:#\d+|#x[\da-f]+|[a-z][\da-z]+);/i.test(value)) {
    return clean(value);
  }
  if (typeof document === "undefined") return "";
  const template = document.createElement("template");
  template.innerHTML = value;
  const ignored = new Set(["SCRIPT","STYLE","TEMPLATE","NOSCRIPT","IFRAME","OBJECT","SVG","MATH"]);
  const blocks = new Set(["BR","P","DIV","LI","UL","OL","TD","TH","TR","TABLE","SECTION","ARTICLE","H1","H2","H3","H4","H5","H6"]);
  function read(node: Node): string {
    if (node.nodeType === 3) return node.textContent ?? "";
    const name = node.nodeName.toUpperCase();
    if (ignored.has(name)) return "";
    const joined = Array.from(node.childNodes, read).join("");
    return blocks.has(name) ? ` ${joined} ` : joined;
  }
  return clean(read(template.content));
}

// Search is deliberately accent-insensitive; repeat detection is not, because
// tone and dot-below distinctions may change the meaning of Yorùbá words.
export const searchKey = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().replace(/\s+/gu," ").trim();
export const repeatKey = (value: string) => value.normalize("NFC").toLocaleLowerCase().replace(/[’‘]/g,"'").replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu,"").replace(/\s+/gu," ").trim();

function phraseParts(text: string): string[] {
  // Legacy records vary: English – Yorùbá, Yorùbá — English, unspaced
  // hyphen pairs, and Yorùbá (English). Do not guess which side is English.
  const split = text.split(/\s*[–—]\s*|\s+-\s+/u);
  if (split.length > 1) return split;
  if ((text.match(/-/g) ?? []).length === 1) return text.split("-");
  const parenthetical = text.match(/^(.+?)\s*\(([^()]+)\)$/u);
  return parenthetical ? [parenthetical[1], parenthetical[2]] : [text];
}

export function buildVocabularyCatalogue(rows: VocabularyCatalogueRow[]): VocabularyEntry[] {
  const occurrences = new Map<string, Set<string>>();
  const items = rows.map(row => {
    const custom = vocabularyPlainText(row.customText);
    const structured = row.phrases.map(p => [vocabularyPlainText(p.english), vocabularyPlainText(p.yoruba)].filter(Boolean));
    const wording = [custom, ...structured.map(pair => pair.join(" – "))].filter(Boolean).join(" | ");
    const candidates = new Map<string, string>();
    for (const phrase of [...(custom ? phraseParts(custom) : []), ...structured.flat()]) {
      const key = repeatKey(phrase);
      if (!key) continue;
      const scoped = `${row.languageId}\u0000${key}`;
      candidates.set(scoped, phrase.trim());
      const ids = occurrences.get(scoped) ?? new Set<string>();
      ids.add(row.id);
      occurrences.set(scoped, ids);
    }
    const status: VocabularyStatus = !row.journeyId || !row.stepId ? "unassigned" :
      row.journeyActive && row.stepActive ? "active" : "inactive";
    return { row, wording, candidates, status };
  });
  return items.map(({ row, wording, candidates, status }) => ({
    ...row, wording, status,
    repeats: [...candidates.entries()].flatMap(([key, phrase]) => {
      const count = occurrences.get(key)?.size ?? 0;
      return count > 1 ? [{ phrase, count }] : [];
    }),
  }));
}

export function filterVocabulary(rows: VocabularyEntry[], filters: VocabularyFilters): VocabularyEntry[] {
  const term = searchKey(filters.search);
  return rows.filter(row =>
    (!term || [row.wording, row.journeyTitle ?? "", row.stepTitle ?? ""].some(value => searchKey(value).includes(term))) &&
    (!filters.journey || journeyKey(row) === filters.journey) &&
    (!filters.step || stepKey(row) === filters.step) &&
    (!filters.status || row.status === filters.status) &&
    (!filters.repeated || row.repeats.length > 0)
  );
}

// UTF-8 BOM is intentional for spreadsheet import; protect formula-like
// cell contents and preserve punctuation/diacritics without editing records.
function csvCell(value: string): string {
  const safe = /^[\s\uFEFF]*[=+\-@\t\r\n]/u.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function vocabularyCsv(rows: VocabularyEntry[]): string {
  const headers = ["Journey", "Step", "Vocabulary as saved", "Status", "Repeated phrases (catalogue-wide)", "Bite ID"];
  return "\uFEFF" + [headers, ...rows.map(row => [
    row.journeyTitle ?? "Unassigned",
    row.stepTitle ?? "Unassigned",
    row.wording,
    row.status,
    row.repeats.map(r => `${r.phrase} (${r.count})`).join("; "),
    row.id,
  ])].map(line => line.map(csvCell).join(",")).join("\r\n");
}

export function isVocabularyCatalogueRow(value: unknown): value is VocabularyCatalogueRow {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  const nullableString = (v: unknown) => v === null || typeof v === "string";
  const nullableBoolean = (v: unknown) => v === null || typeof v === "boolean";
  return typeof r.id === "string" && typeof r.languageId === "string" &&
    ["journeyId","journeyTitle","stepId","stepTitle","customText"].every(k => nullableString(r[k])) &&
    ["journeyActive","stepActive"].every(k => nullableBoolean(r[k])) &&
    (r.stepNumber === null || typeof r.stepNumber === "number") && Array.isArray(r.phrases) &&
    r.phrases.every(p => p && typeof p === "object" && nullableString(p.english) && nullableString(p.yoruba));
}
