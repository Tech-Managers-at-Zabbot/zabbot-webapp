"use client";

import React, { useEffect, useMemo, useState } from "react";
import FoundationVocabulary from "@/components/admin/vocabulary/FoundationVocabulary";
import Link from "next/link";
import { ArrowLeft, Download, RefreshCw, Search } from "lucide-react";
import { useTheme } from "@/contexts/ThemeProvider";
import { getAdminVocabularyCatalogue } from "@/services/generalApi/lessons/vocabulary";
import {
  buildVocabularyCatalogue, filterVocabulary, vocabularyCsv, emptyVocabularyFilters,
  journeyKey, stepKey, VocabularyCatalogueRow, VocabularyEntry, VocabularyFilters,
} from "@/lib/lessons/vocabularyCatalogue";

const PAGE_SIZE = 25;
const statusLabels = { active: "Active", inactive: "Inactive", unassigned: "Unassigned" } as const;
const control = "w-full min-w-0 rounded-md border border-gray-300 bg-white text-[#012657] px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500";
function statusStyle(status: VocabularyEntry["status"]) {
  return status === "active" ? "bg-emerald-100 text-emerald-800" :
    status === "inactive" ? "bg-gray-100 text-gray-700" : "bg-amber-100 text-amber-900";
}
function Status({ entry }: { entry: VocabularyEntry }) {
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(entry.status)}`}>{statusLabels[entry.status]}</span>;
}
function Repeats({ entry }: { entry: VocabularyEntry }) {
  if (!entry.repeats.length) return <span className="text-sm text-gray-500">—</span>;
  return <ul className="space-y-1">
    {entry.repeats.map(repeat => <li key={repeat.phrase} className="text-xs text-amber-900 bg-amber-50 px-2 py-1 rounded break-words">{repeat.phrase}: {repeat.count} records</li>)}
  </ul>;
}
function Wording({ entry }: { entry: VocabularyEntry }) {
  return <span className="font-medium whitespace-pre-wrap break-words">{entry.wording || "No vocabulary text recorded"}</span>;
}

export default function VocabularyCataloguePage() {
  const [mode, setMode] = useState<'bites'|'foundation'>('bites');
  const { theme } = useTheme();
  const [raw, setRaw] = useState<VocabularyCatalogueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [filters, setFilters] = useState<VocabularyFilters>(emptyVocabularyFilters);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError(false);
    setRaw([]);
    getAdminVocabularyCatalogue(abort.signal).then(rows => {
      if (!abort.signal.aborted) setRaw(rows);
    }).catch(() => {
      if (!abort.signal.aborted) setError(true);
    }).finally(() => {
      if (!abort.signal.aborted) setLoading(false);
    });
    return () => abort.abort();
  }, [refresh]);

  const catalogue = useMemo(() => buildVocabularyCatalogue(raw), [raw]);
  const filtered = useMemo(() => filterVocabulary(catalogue, filters), [catalogue, filters]);
  const journeys = useMemo(() => [...new Map(catalogue.map(row => [journeyKey(row), row.journeyTitle ?? "Unassigned"])).entries()], [catalogue]);
  const steps = useMemo(() => [...new Map(catalogue.filter(row => !filters.journey || journeyKey(row) === filters.journey)
    .map(row => [stepKey(row), (row.stepNumber !== null ? `Step ${row.stepNumber}: ` : "") + (row.stepTitle ?? "Unassigned")])).entries()], [catalogue, filters.journey]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const update = (next: Partial<VocabularyFilters>) => {
    setFilters(previous => ({ ...previous, ...next }));
    setPage(1);
  };
  const reload = () => { setPage(1); setRefresh(n => n + 1); };
  const exportCsv = () => {
    if (loading || error || filtered.length === 0) return;
    const url = URL.createObjectURL(new Blob([vocabularyCsv(filtered)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "Zabbot-Vocabulary-Catalogue.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const repeatCount = catalogue.filter(row => row.repeats.length).length;
  const unassignedCount = catalogue.filter(row => row.status === "unassigned").length;

  return (
    <div className="min-h-screen px-[5%] pt-6 pb-12" style={{ fontFamily: "Lexend", backgroundColor: theme === "dark" ? "#012657" : "#dff9fb" }}>
      <header className="relative z-10 mb-8" style={{ color: theme === "dark" ? "#dff9fb" : "#012657" }}>
        <Link href="/admin" className="inline-flex items-center gap-2 mb-4 text-sm font-medium hover:underline"><ArrowLeft size={17} /> Admin Management</Link>
        <h1 className="text-2xl sm:text-3xl font-bold">Master Vocabulary Catalogue</h1>
        <p className="mt-2 text-sm">Search vocabulary across active and inactive Journeys and Steps. Repeats are informational only.</p>
      </header>
      <div className="relative z-20 flex gap-2 mb-4"><button type="button" aria-pressed={mode==="bites"} onClick={()=>setMode("bites")} className="rounded bg-white border px-4 py-2 text-[#012657]">Vocabulary Bites</button><button type="button" aria-pressed={mode==="foundation"} onClick={()=>setMode("foundation")} className="rounded bg-white border px-4 py-2 text-[#012657]">Foundation Vocabulary</button></div>
      {mode==="foundation" ? <FoundationVocabulary/> : <section className="relative z-20 bg-white rounded-lg shadow-sm p-4 sm:p-6 mt-24 md:mt-12 text-[#012657]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4 mb-4">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-live="polite">
            {!loading && !error && <>
              <span><strong>{catalogue.length}</strong> vocabulary records</span>
              <span><strong>{repeatCount}</strong> with repeats</span>
              <span><strong>{unassignedCount}</strong> unassigned</span>
            </>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={reload} disabled={loading} className="inline-flex items-center gap-2 border border-gray-300 rounded-md px-3 py-2.5 text-sm font-medium disabled:opacity-50"><RefreshCw size={16} />Refresh</button>
            <button type="button" onClick={exportCsv} disabled={loading || error || filtered.length === 0} className="inline-flex items-center gap-2 bg-[#012657] rounded-md px-3 py-2.5 text-white text-sm font-medium disabled:opacity-50"><Download size={16} />Export CSV</button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <label className="sm:col-span-2 xl:col-span-1 text-sm font-medium">Search vocabulary
            <span className="relative block mt-1"><Search size={17} className="absolute left-3 top-3.5 text-gray-500" aria-hidden="true" />
              <input className={control + " pl-10"} placeholder="English or Yorùbá" value={filters.search} onChange={e => update({ search: e.target.value })} />
            </span>
          </label>
          <label className="text-sm font-medium">Journey
            <select className={control + " mt-1"} value={filters.journey} onChange={e => update({ journey: e.target.value, step: "" })}>
              <option value="">All Journeys</option>
              {journeys.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Step
            <select className={control + " mt-1"} value={filters.step} onChange={e => update({ step: e.target.value })}>
              <option value="">All Steps</option>
              {steps.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Status
            <select className={control + " mt-1"} value={filters.status} onChange={e => update({ status: e.target.value as VocabularyFilters["status"] })}>
              <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="unassigned">Unassigned</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-gray-200">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="w-4 h-4 accent-[#012657]" checked={filters.repeated} onChange={e => update({ repeated: e.target.checked })} />Show repeated phrases only</label>
          <button type="button" className="text-sm text-blue-800 underline p-2" onClick={() => { setFilters(emptyVocabularyFilters); setPage(1); }}>Clear filters</button>
        </div>
        {loading ? <p role="status" className="py-12 text-center text-gray-600">Loading vocabulary…</p> :
          error ? <div role="alert" className="py-10 text-center"><p>Unable to load the vocabulary catalogue.</p><button type="button" className="text-blue-800 underline p-3" onClick={reload}>Try again</button></div> :
          filtered.length === 0 ? <p role="status" className="py-12 text-center text-gray-600">{catalogue.length ? "No matching vocabulary." : "No vocabulary records found."}</p> :
          <>
            <p className="text-sm text-gray-600 py-3" role="status">Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} records. Export includes all filtered records.</p>
            <div className="hidden md:block w-full overflow-x-auto">
              <table className="w-full table-fixed text-sm text-left">
                <thead className="bg-gray-50 text-gray-700"><tr>
                  <th scope="col" className="w-[20%] px-3 py-3">Journey</th>
                  <th scope="col" className="w-[20%] px-3 py-3">Step</th>
                  <th scope="col" className="w-[30%] px-3 py-3">Vocabulary (as saved)</th>
                  <th scope="col" className="w-[12%] px-3 py-3">Status</th>
                  <th scope="col" className="w-[18%] px-3 py-3">Repeated phrases</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-200">
                  {visible.map(entry => <tr key={entry.id} className="align-top">
                    <td className="px-3 py-4 break-words">{entry.journeyTitle ?? "Unassigned"}</td>
                    <td className="px-3 py-4 break-words">{entry.stepNumber !== null ? `Step ${entry.stepNumber}: ` : ""}{entry.stepTitle ?? "Unassigned"}</td>
                    <td className="px-3 py-4"><Wording entry={entry} /></td>
                    <td className="px-3 py-4"><Status entry={entry} /></td>
                    <td className="px-3 py-4"><Repeats entry={entry} /></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <ul className="md:hidden divide-y divide-gray-200">
              {visible.map(entry => <li key={entry.id} className="py-4 space-y-2">
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs text-gray-600 break-words">{entry.journeyTitle ?? "Unassigned"} · {entry.stepNumber !== null ? `Step ${entry.stepNumber}: ` : ""}{entry.stepTitle ?? "Unassigned"}</p><div className="mt-2"><Wording entry={entry} /></div></div><Status entry={entry} /></div>
                {entry.repeats.length > 0 && <Repeats entry={entry} />}
              </li>)}
            </ul>
            <div className="flex items-center justify-between gap-2 pt-4 text-sm">
              <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="px-3 py-2 border rounded-md disabled:opacity-40">Previous</button>
              <span>Page {currentPage} of {pages}</span>
              <button type="button" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="px-3 py-2 border rounded-md disabled:opacity-40">Next</button>
            </div>
          </>
        }
      </section>}
    </div>
  );
}
