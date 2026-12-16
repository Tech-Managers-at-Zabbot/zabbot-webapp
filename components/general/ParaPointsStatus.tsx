"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { refreshParaPointsQueries } from "@/lib/points/refreshParaPointsQueries";
import axiosInstance from "@/services/axiosInstance";

type PointsStatus = "processed" | "pending" | "unavailable" | "disabled";

/** Only retry a server-verified, durable pending Pàrà event. Never submit a
 * fabricated score or claim an award from the browser.
 */
export default function ParaPointsStatus({ status }: { status?: PointsStatus }) {
  const queryClient = useQueryClient();
  const [updated, setUpdated] = useState<PointsStatus | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");
  const current = updated || status;
  if (current !== "pending" && current !== "unavailable") return null;

  const retry = async () => {
    setRetrying(true);
    setError("");
    try {
      const response = await axiosInstance.post("/pronunciation/pronunciations/points/reconcile");
      if (Number(response.data?.data?.pending ?? 1) === 0) {
        setUpdated("processed");
        await refreshParaPointsQueries(queryClient, "processed");
      } else {
        setError("Your verified points are still queued. You can try again later.");
      }
    } catch {
      setError("Points verification is temporarily unavailable. Your pronunciation score is still valid.");
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div role="status" className="my-3 max-w-md rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <p>{current === "pending"
        ? "Your pronunciation score is ready, but points are awaiting verification."
        : "Your pronunciation score is ready, but points could not be recorded. Please contact support if this persists."}</p>
      {current === "pending" && (
        <button type="button" onClick={() => void retry()} disabled={retrying}
          className="mt-2 font-semibold underline disabled:opacity-50">
          {retrying ? "Checking points…" : "Retry points verification"}
        </button>
      )}
      {error && <p className="mt-2">{error}</p>}
    </div>
  );
}
