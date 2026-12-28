"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTileCopy } from "@/lib/dashboard/tileCopy";
import type { TileAccessState } from "./tileAccess";

/**
 * Non-destructive presentation overlay for Steps, Journeys, and lesson tiles.
 * Overlay selection MUST follow resolveTileAccess() in tileAccess.ts:
 * an admin-disabled item never advertises a paid unlock.
 *
 * This component does not authorize API access. The backend must enforce it.
 */
export function SubscriptionTileOverlay({
  state,
}: {
  state: TileAccessState;
}) {
  const { currentLanguage } = useLanguage();
  const copy = getTileCopy(currentLanguage);
  const compactYoruba = currentLanguage === "yoruba";
  if (state === "accessible") return null;

  if (state === "loading") {
    return (
      <div
        aria-label="Checking learning access"
        className="absolute inset-0 z-10 flex items-center justify-center rounded-[14px] bg-slate-950/40"
      >
        <span className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900">
          Checking access…
        </span>
      </div>
    );
  }

  if (state === "unavailable") {
    return (
      <div
        aria-label="Unable to check subscription"
        className="absolute inset-0 z-10 flex items-center justify-center rounded-[14px] bg-slate-950/55 p-4 text-center"
      >
        <div className="rounded-lg bg-white px-4 py-3 text-slate-900 shadow-md">
          <p className="text-sm font-semibold">Access check unavailable</p>
          <p className="mt-1 text-xs">Please refresh and try again.</p>
        </div>
      </div>
    );
  }

  if (state === "admin_inactive") {
    return (
      <div
        aria-label={copy.comingSoonAria}
        className={`absolute inset-0 z-10 flex items-center justify-center rounded-[14px] bg-slate-950/60 text-center ${compactYoruba ? "p-2 sm:p-4" : "p-4"}`}
      >
        <div className={`max-h-full max-w-full min-w-0 overflow-y-auto [overflow-wrap:anywhere] rounded-xl bg-white/95 text-slate-900 shadow-md ${compactYoruba ? "px-2 py-2 sm:px-4 sm:py-3" : "px-4 py-3"}`}>
          <p className="text-base font-semibold">{copy.comingSoon}</p>
          <p className="mt-1 text-xs">{copy.notAvailable}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={copy.subscriptionAria}
      className={`absolute inset-0 z-10 flex items-center justify-center rounded-[14px] bg-[#002557]/75 text-center ${compactYoruba ? "p-2 sm:p-4" : "p-4"}`}
    >
      <div className={`max-h-full max-w-full min-w-0 overflow-y-auto [overflow-wrap:anywhere] rounded-xl border border-white/30 bg-white text-[#002557] shadow-lg ${compactYoruba ? "px-2 py-2 sm:px-4 sm:py-3" : "px-4 py-3"}`}>
        <p className="text-base font-semibold">{copy.unlock}</p>
        <p className="mt-1 text-xs">{copy.trial}</p>
        <Link
          href="/#pricing"
          onClick={(event) => event.stopPropagation()}
          className={`inline-block max-w-full rounded-lg bg-[#0089C8] text-sm font-semibold text-white hover:bg-[#006CA0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0089C8] ${compactYoruba ? "mt-2 px-2 py-1.5 leading-tight sm:mt-3 sm:px-4 sm:py-2" : "mt-3 px-4 py-2"}`}
        >
          {copy.viewPlans}
        </Link>
      </div>
    </div>
  );
}
